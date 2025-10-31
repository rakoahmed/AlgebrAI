"""
Bayesian Knowledge Tracing (BKT) implementation for mastery estimation
"""
from .constants import BKT_GUESS, BKT_SLIP, BKT_LEARN, MAX_CHANGE_PER_UPDATE, DEFAULT_INITIAL_MASTERY

# BKT parameters - imported from centralized constants
GUESS = BKT_GUESS  # P(correct | not knowing) - reduced to minimize posterior jumps
SLIP = BKT_SLIP   # P(incorrect | knowing) - reduced for more stable updates
LEARN = BKT_LEARN  # Learning rate per practice - conservative for stability

def bkt_update(p_know: float, correct: bool, g: float = GUESS, s: float = SLIP, t: float = LEARN) -> float:
    """
    Update knowledge probability using Bayesian Knowledge Tracing
    
    Args:
        p_know: Prior probability of knowing the concept
        correct: Whether the student answered correctly
        g: Guess parameter (chance of correct answer without knowing)
        s: Slip parameter (chance of wrong answer despite knowing)
        t: Learning transition rate
    
    Returns:
        Updated probability of knowing the concept
    """
    # Compute posterior probability after observing the response
    if correct:
        # Student got it right
        numerator = p_know * (1 - s)
        denominator = p_know * (1 - s) + (1 - p_know) * g
    else:
        # Student got it wrong
        numerator = p_know * s
        denominator = p_know * s + (1 - p_know) * (1 - g)
    
    # Avoid division by zero
    if denominator <= 0:
        posterior = p_know
    else:
        posterior = numerator / denominator
    
    # Apply learning transition
    # P(know_next) = P(know_now) + (1 - P(know_now)) * learning_rate
    updated_p_know = posterior + (1 - posterior) * t
    
    # Cap maximum change per update to prevent dramatic jumps
    change = updated_p_know - p_know
    if abs(change) > MAX_CHANGE_PER_UPDATE:
        if change > 0:
            updated_p_know = p_know + MAX_CHANGE_PER_UPDATE
        else:
            updated_p_know = p_know - MAX_CHANGE_PER_UPDATE
    
    # Ensure result is within [0, 1]
    return max(0.0, min(1.0, updated_p_know))

def update_mastery_from_attempt(current_mastery: dict, item_concepts: list, correct: bool) -> dict:
    """
    Update mastery probabilities for all concepts involved in an item
    
    Args:
        current_mastery: Dictionary mapping concept -> probability
        item_concepts: List of concepts tested by the item
        correct: Whether the student answered correctly
    
    Returns:
        Updated mastery dictionary
    """
    updated_mastery = current_mastery.copy()
    
    for concept in item_concepts:
        old_p = current_mastery.get(concept, DEFAULT_INITIAL_MASTERY)  # Default initial mastery - higher baseline
        new_p = bkt_update(old_p, correct)
        updated_mastery[concept] = new_p
    
    return updated_mastery