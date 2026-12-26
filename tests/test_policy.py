"""
Tests for tutoring policy and item selection
"""
import pytest
from unittest.mock import Mock
from src.policy import (
    prereqs_ok, need_score, choose_next_item, 
    check_advancement, get_mastery_summary,
    PREREQ_THRESH, ADVANCE_THRESH
)

def create_mock_item(item_id, concepts, prereqs, difficulty=0.5):
    """Create a mock item for testing"""
    item = Mock()
    item.id = item_id
    item.concepts = concepts
    item.prereqs = prereqs
    item.difficulty = difficulty
    
    # Mock the methods
    if concepts:
        item.get_concepts_list.return_value = [c.strip() for c in concepts.split(',')]
    else:
        item.get_concepts_list.return_value = []
    
    if prereqs:
        item.get_prereqs_list.return_value = [p.strip() for p in prereqs.split(',')]
    else:
        item.get_prereqs_list.return_value = []
    
    return item

def test_prereqs_ok():
    """Test prerequisite checking"""
    mastery = {
        'add_subtract': 0.8,  # Above threshold
        'multiply_divide': 0.4,  # Below threshold
        'basic_math': 0.9
    }
    
    # Item with no prerequisites
    item_no_prereqs = create_mock_item(1, 'algebra', '')
    assert prereqs_ok(item_no_prereqs, mastery) == True
    
    # Item with met prerequisites
    item_met_prereqs = create_mock_item(2, 'algebra', 'add_subtract,basic_math')
    assert prereqs_ok(item_met_prereqs, mastery) == True
    
    # Item with unmet prerequisites
    item_unmet_prereqs = create_mock_item(3, 'algebra', 'multiply_divide')
    assert prereqs_ok(item_unmet_prereqs, mastery) == False
    
    # Item with missing prerequisite concept
    item_missing_prereq = create_mock_item(4, 'algebra', 'unknown_concept')
    assert prereqs_ok(item_missing_prereq, mastery) == False

def test_need_score():
    """Test need score calculation"""
    mastery = {
        'add_subtract': 0.9,    # High mastery - low need
        'multiply_divide': 0.3,  # Low mastery - high need
        'algebra': 0.6          # Medium mastery
    }
    
    # Item targeting high mastery concept (low need)
    item_low_need = create_mock_item(1, 'add_subtract', '', 0.5)
    low_need = need_score(item_low_need, mastery)
    
    # Item targeting low mastery concept (high need)
    item_high_need = create_mock_item(2, 'multiply_divide', '', 0.5)
    high_need = need_score(item_high_need, mastery)
    
    assert high_need > low_need, "Item with lower mastery should have higher need score"
    
    # Several concepts are averaged, so the need lands in between
    item_mixed = create_mock_item(3, 'add_subtract,multiply_divide', '', 0.5)
    mixed_need = need_score(item_mixed, mastery)
    assert low_need < mixed_need < high_need

def test_need_score_difficulty_penalty():
    """Test that difficulty distance affects need score"""
    mastery = {'concept1': 0.2}  # Low mastery
    
    # Item at target difficulty
    item_target_diff = create_mock_item(1, 'concept1', '', 0.5)
    target_score = need_score(item_target_diff, mastery)
    
    # Item far from target difficulty
    item_far_diff = create_mock_item(2, 'concept1', '', 0.9)
    far_score = need_score(item_far_diff, mastery)
    
    assert target_score > far_score, "Items closer to target difficulty should have higher need score"

def test_choose_next_item():
    """Test item selection algorithm"""
    mastery = {
        'basic': 0.8,      # Above prereq threshold
        'intermediate': 0.3 # Below prereq threshold
    }
    
    items = [
        create_mock_item(1, 'intermediate', 'basic', 0.5),        # Prerequisites met, high need
        create_mock_item(2, 'advanced', 'intermediate', 0.5),     # Prerequisites not met
        create_mock_item(3, 'basic', '', 0.3),                   # Prerequisites met, low need
        create_mock_item(4, 'intermediate', 'basic', 0.8)        # Prerequisites met, high need, bad difficulty
    ]
    
    chosen_item = choose_next_item(items, mastery)
    
    # Should choose item 1 (high need, prerequisites met, good difficulty)
    assert chosen_item.id == 1, f"Expected item 1, got item {chosen_item.id}"

def test_choose_next_item_fallback():
    """Test fallback when no prerequisites are met"""
    mastery = {
        'basic': 0.2  # Below threshold for all prerequisites
    }
    
    items = [
        create_mock_item(1, 'advanced', 'basic', 0.8),   # Hard item, prereqs not met
        create_mock_item(2, 'advanced', 'basic', 0.2),   # Easy item, prereqs not met
        create_mock_item(3, 'advanced', 'basic', 0.5)    # Medium item, prereqs not met
    ]
    
    chosen_item = choose_next_item(items, mastery)
    
    # Something is still served, near the student's level, and never the hard one
    assert chosen_item.id in (2, 3), f"Expected an easier item, got item {chosen_item.id}"

def test_choose_next_item_empty_list():
    """Test behavior with empty item list"""
    mastery = {'concept': 0.5}
    items = []
    
    chosen_item = choose_next_item(items, mastery)
    assert chosen_item is None, "Should return None for empty item list"

def test_check_advancement():
    """Test advancement checking"""
    # All concepts above threshold
    high_mastery = {
        'concept1': 0.85,
        'concept2': 0.90,
        'concept3': 0.82
    }
    assert check_advancement(high_mastery) == True
    
    # Some concepts below threshold
    mixed_mastery = {
        'concept1': 0.85,
        'concept2': 0.70,  # Below threshold
        'concept3': 0.90
    }
    assert check_advancement(mixed_mastery) == False
    
    # Specific target concepts
    assert check_advancement(mixed_mastery, target_concepts=['concept1', 'concept3']) == True
    assert check_advancement(mixed_mastery, target_concepts=['concept1', 'concept2']) == False

def test_get_mastery_summary():
    """Test mastery summary statistics"""
    mastery = {
        'concept1': 0.9,   # Mastered
        'concept2': 0.6,   # Not mastered
        'concept3': 0.85   # Mastered
    }
    
    summary = get_mastery_summary(mastery)
    
    assert summary['total_concepts'] == 3
    assert summary['mastered'] == 2  # concept1 and concept3
    assert abs(summary['avg_mastery'] - 0.783) < 0.01  # (0.9 + 0.6 + 0.85) / 3
    assert summary['ready_to_advance'] == False  # Not all mastered

def test_get_mastery_summary_empty():
    """Test mastery summary with empty data"""
    summary = get_mastery_summary({})
    
    assert summary['total_concepts'] == 0
    assert summary['mastered'] == 0
    assert summary['avg_mastery'] == 0.0
    assert summary['ready_to_advance'] == False

def test_get_mastery_summary_all_mastered():
    """Test mastery summary when all concepts are mastered"""
    mastery = {
        'concept1': 0.85,
        'concept2': 0.90
    }
    
    summary = get_mastery_summary(mastery)
    assert summary['ready_to_advance'] == True

if __name__ == '__main__':
    pytest.main([__file__])
