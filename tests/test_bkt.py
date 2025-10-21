"""
Tests for Bayesian Knowledge Tracing (BKT) implementation
"""
import pytest
from its.bkt import bkt_update, update_mastery_from_attempt

def test_bkt_bounds():
    """Test that BKT keeps probabilities in [0, 1] bounds"""
    # Test with various initial probabilities
    for p_initial in [0.0, 0.3, 0.5, 0.8, 1.0]:
        # Test correct responses
        p_correct = bkt_update(p_initial, True)
        assert 0.0 <= p_correct <= 1.0, f"Correct response probability out of bounds: {p_correct}"
        
        # Test incorrect responses
        p_incorrect = bkt_update(p_initial, False)
        assert 0.0 <= p_incorrect <= 1.0, f"Incorrect response probability out of bounds: {p_incorrect}"

def test_bkt_monotonicity():
    """Test that correct answers tend to increase probability and incorrect tend to decrease"""
    p_initial = 0.5
    
    # Correct answer should generally increase probability
    p_after_correct = bkt_update(p_initial, True)
    assert p_after_correct >= p_initial, "Correct answer should not decrease probability"
    
    # Incorrect answer should generally decrease probability
    p_after_incorrect = bkt_update(p_initial, False)
    assert p_after_incorrect <= p_initial, "Incorrect answer should not increase probability"

def test_bkt_extreme_cases():
    """Test BKT behavior at extreme probabilities"""
    # Very low initial probability
    p_low = 0.01
    p_after_correct_low = bkt_update(p_low, True)
    assert p_after_correct_low > p_low, "Correct answer should increase very low probability"
    
    # Very high initial probability  
    p_high = 0.99
    p_after_incorrect_high = bkt_update(p_high, False)
    assert p_after_incorrect_high < p_high, "Incorrect answer should decrease very high probability"

def test_bkt_learning_effect():
    """Test that learning parameter increases probability over time"""
    p_initial = 0.5
    
    # Even with no new evidence, learning should occur
    # This is implicit in the learning transition
    p_after_correct = bkt_update(p_initial, True)
    p_after_incorrect = bkt_update(p_initial, False)
    
    # Both should be affected by learning transition
    assert p_after_correct != p_initial or p_after_incorrect != p_initial

def test_update_mastery_from_attempt():
    """Test mastery update for multiple concepts"""
    initial_mastery = {
        'add_subtract': 0.4,
        'multiply_divide': 0.6
    }
    
    concepts = ['add_subtract', 'multiply_divide']
    
    # Test correct attempt
    updated_correct = update_mastery_from_attempt(initial_mastery, concepts, True)
    for concept in concepts:
        assert updated_correct[concept] >= initial_mastery[concept], \
            f"Correct attempt should not decrease mastery for {concept}"
    
    # Test incorrect attempt
    updated_incorrect = update_mastery_from_attempt(initial_mastery, concepts, False)
    for concept in concepts:
        assert updated_incorrect[concept] <= initial_mastery[concept], \
            f"Incorrect attempt should not increase mastery for {concept}"

def test_new_concept_default():
    """Test that new concepts get default mastery value"""
    initial_mastery = {'existing_concept': 0.7}
    concepts = ['existing_concept', 'new_concept']
    
    updated = update_mastery_from_attempt(initial_mastery, concepts, True)
    
    assert 'new_concept' in updated
    # New concept should start with default and then be updated
    assert updated['new_concept'] >= 0.3  # Should be at least default initial value

def test_bkt_parameters():
    """Test BKT with custom parameters"""
    p_initial = 0.5
    
    # Test with different guess rates
    p_high_guess = bkt_update(p_initial, True, g=0.5)  # High guess rate
    p_low_guess = bkt_update(p_initial, True, g=0.1)   # Low guess rate
    
    # Higher guess rate should lead to smaller increase from correct answer
    assert p_low_guess > p_high_guess, "Lower guess rate should give more credit for correct answer"
    
    # Test with different slip rates
    p_high_slip = bkt_update(p_initial, False, s=0.3)  # High slip rate
    p_low_slip = bkt_update(p_initial, False, s=0.05)  # Low slip rate
    
    # Higher slip rate should lead to smaller decrease from incorrect answer
    assert p_high_slip > p_low_slip, "Higher slip rate should give less penalty for incorrect answer"

if __name__ == '__main__':
    pytest.main([__file__])