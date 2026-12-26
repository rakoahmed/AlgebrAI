"""
Services for hint generation and LLM integration
"""
import os
import requests
import json
from typing import Optional, List
import random

def _format_number(n: float) -> str:
    """Format numbers nicely for display in options."""
    if abs(n - round(n)) < 1e-9:
        return str(int(round(n)))
    # Limit to at most 3 decimal places
    return f"{n:.3f}".rstrip('0').rstrip('.')

def generate_multiple_choice_options(item, num_options: int = 4) -> List[str]:
    """
    Generate multiple-choice options for an item, including the correct answer
    and plausible distractors. Returns a shuffled list of option strings.

    Heuristics:
    - If the correct answer is numeric, produce close numeric distractors.
    - If the answer contains numbers in text (e.g., "x = 5"), vary those numbers slightly.
    - Otherwise, provide general-purpose distractors.
    """
    correct = (item.answer or "").strip()
    options: List[str] = []

    # Try pure numeric first
    is_numeric = False
    try:
        correct_num = float(correct)
        is_numeric = True
    except ValueError:
        is_numeric = False

    if is_numeric:
        base = correct_num
        # Create distinct numeric distractors near the correct value
        candidates = set()
        # Whole answers get whole distractors (off by a little, or by a lost ten).
        # A stray 82.5 next to 64 + 18 would rule itself out.
        whole = base == round(base)
        deltas = [1, -1, 2, -2, 10, -10] if whole else [1, -1, 2, -2, 0.5, -0.5]
        # Below zero is only a believable miss when solving for x
        floor = 0 if base >= 0 and 'x' not in (item.prompt or '') else float('-inf')
        for d in deltas:
            if base + d >= floor:
                candidates.add(_format_number(base + d))

        # Ensure we have enough distractors
        while len(candidates) < max(3, num_options - 1):
            jitter = random.choice([0.25, 0.75, 1.5, -1.25, 2.5, -2.0])
            candidates.add(_format_number(base + jitter))

        distractors = [c for c in candidates if c != _format_number(base)]
        random.shuffle(distractors)
        distractors = distractors[: max(3, num_options - 1)]
        options = [_format_number(base)] + distractors
    else:
        # If the answer has embedded numbers, vary them slightly
        import re
        numbers = re.findall(r"[-+]?\d+(?:\.\d+)?", correct)
        variants = set()
        if numbers:
            for n in numbers:
                try:
                    v = float(n)
                    variants.add(correct.replace(n, _format_number(v + 1)))
                    variants.add(correct.replace(n, _format_number(v - 1)))
                except Exception:
                    continue
        
        # General-purpose textual distractors
        generic = [
            "Not enough information",
            "No solution",
            "None of the above",
            "I can't determine"
        ]
        for g in generic:
            if g != correct:
                variants.add(g)

        # Build options
        options = [correct] + list(variants)
        # Trim to desired count, ensure at least 4
        if len(options) < num_options:
            # add simple case variations
            alt1 = correct.upper()
            alt2 = correct.lower()
            for alt in [alt1, alt2, correct + "!"]:
                if alt != correct:
                    options.append(alt)
                if len(options) >= num_options:
                    break

    # Trim before shuffling, so the correct answer (first) is never dropped
    options = options[:num_options]
    random.shuffle(options)
    return options

def get_hint_for_item(item, hints_used: int) -> str:
    """
    Get appropriate hint for the item based on how many hints already used
    
    Args:
        item: Item object with hint1, hint2 attributes
        hints_used: Number of hints already provided
    
    Returns:
        Hint text
    """
    if hints_used == 0:
        return item.hint1 or "Try breaking the problem into smaller steps."
    elif hints_used == 1:
        return item.hint2 or "Look at the solution approach more carefully."
    else:
        return item.solution or "Review the complete solution and try again."

def rewrite_hint_friendly(hint_text: str, problem_text: str, mastery_dict: dict) -> str:
    """
    Optionally rewrite hint using LLM to be more student-friendly
    
    Args:
        hint_text: Original hint text
        problem_text: The problem statement
        mastery_dict: Student's current mastery levels
    
    Returns:
        Rewritten hint text (or original if LLM not available/fails)
    """
    # Check if LLM is enabled and configured
    if not os.getenv("USE_LLM") or os.getenv("USE_LLM") == "0":
        return hint_text
    
    api_key = os.getenv("LLM_API_KEY")
    if not api_key:
        return hint_text
    
    try:
        return _call_llm_for_hint(hint_text, problem_text, mastery_dict, api_key)
    except Exception as e:
        print(f"LLM hint rewrite failed: {e}")
        return hint_text  # Fallback to original hint

def _call_llm_for_hint(hint_text: str, problem_text: str, mastery_dict: dict, api_key: str) -> str:
    """
    Call LLM API to rewrite hint (internal function)
    """
    provider = os.getenv("LLM_PROVIDER", "openai").lower()
    
    if provider == "openai":
        return _call_openai_for_hint(hint_text, problem_text, mastery_dict, api_key)
    else:
        # Add other providers here if needed
        return hint_text

def _call_openai_for_hint(hint_text: str, problem_text: str, mastery_dict: dict, api_key: str) -> str:
    """
    Call OpenAI API to rewrite hint
    """
    # Create context about student's mastery
    mastery_context = ""
    if mastery_dict:
        strong_concepts = [k for k, v in mastery_dict.items() if v > 0.7]
        weak_concepts = [k for k, v in mastery_dict.items() if v < 0.4]
        
        if strong_concepts:
            mastery_context += f"Student is strong in: {', '.join(strong_concepts)}. "
        if weak_concepts:
            mastery_context += f"Student needs work on: {', '.join(weak_concepts)}. "
    
    system_prompt = """You are a helpful math tutor. Rewrite the given hint to be more encouraging and student-friendly while keeping the same mathematical guidance. Make it conversational but clear."""
    
    user_prompt = f"""
Problem: {problem_text}

Original hint: {hint_text}

{mastery_context}

Please rewrite this hint to be more encouraging and student-friendly, but keep the same mathematical guidance. Keep it under 50 words.
"""
    
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    data = {
        "model": "gpt-3.5-turbo",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "max_tokens": 100,
        "temperature": 0.7,
        "timeout": 10
    }
    
    response = requests.post(
        "https://api.openai.com/v1/chat/completions",
        headers=headers,
        json=data,
        timeout=10
    )
    
    if response.status_code == 200:
        result = response.json()
        if 'choices' in result and len(result['choices']) > 0:
            return result['choices'][0]['message']['content'].strip()
    
    # Fallback to original hint if API call fails
    return hint_text