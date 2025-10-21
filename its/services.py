"""
Services for hint generation and LLM integration
"""
import os
import requests
import json
from typing import Optional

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