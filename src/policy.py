"""
Intelligent Tutoring policy for adaptive item selection
"""
from .db import get_unseen_items_for_concept, get_least_attempted_items_for_concept

# BKT policy constants
PREREQ_THRESH = 0.6    # Minimum mastery needed for prerequisites
ADVANCE_THRESH = 0.8   # Mastery threshold for advancement
MASTERY_EXCLUSION_THRESH = 0.95  # Threshold for excluding well-mastered concepts (95%)
MIN_ATTEMPTS_PER_CONCEPT = 3  # Minimum attempts before considering mastery
DIFFICULTY_PROGRESSION_FACTOR = 0.7  # How much mastery affects difficulty selection

def should_exclude_concept(concept: str, mastery: dict, attempt_counts: dict = None) -> bool:
    """
    Determine if a specific concept should be excluded from practice
    
    Args:
        concept: The concept name (e.g., 'add_subtract')
        mastery: Dictionary mapping concept -> mastery probability
        attempt_counts: Dictionary mapping concept -> number of attempts
    
    Returns:
        True if the concept should be excluded from practice
    """
    concept_mastery = mastery.get(concept, 0.0)
    concept_attempts = attempt_counts.get(concept, 0) if attempt_counts else 0
    
    # Exclude if mastery is 95%+ AND student has attempted it at least 5 times
    if concept_mastery >= MASTERY_EXCLUSION_THRESH and concept_attempts >= 5:
        return True
    
    # Special case: if mastery is 98%+ (essentially 100%), exclude regardless of attempts
    if concept_mastery >= 0.98:
        return True
        
    return False

def get_comprehensive_coverage_items(items: list, mastery: dict, student_id=None):
    """
    Get items that ensure comprehensive coverage of all problems.
    Prioritizes unseen problems for high-mastery concepts.
    
    Args:
        items: List of all available items
        mastery: Dictionary mapping concept -> mastery probability  
        student_id: Student ID for tracking coverage
    
    Returns:
        List of items prioritized for comprehensive coverage
    """
    if not student_id:
        return items
    
    # Find concepts with high mastery (80%+) that need comprehensive coverage
    high_mastery_concepts = [concept for concept, prob in mastery.items() if prob >= 0.8]
    #print(high_mastery_concepts)
    coverage_items = []
    #for i in items:
         #   print(i)
    for concept in high_mastery_concepts:
        # First priority: completely unseen problems
        unseen_items = get_unseen_items_for_concept(student_id, concept)
        #for i in unseen_items:
          #  print(i.id,concept)
        
        unseen_items = [item for item in unseen_items for item2 in items if item.id == item2.id]
        #for i in unseen_items:
         #   print(i.id,concept)
        if unseen_items:
            coverage_items.extend(unseen_items)
            continue
        
        # Second priority: least attempted problems (for rotation)
        least_attempted = get_least_attempted_items_for_concept(student_id, concept, limit=3)
        least_attempted = [item for item in least_attempted for item2 in items if item.id == item2.id]
        if least_attempted:
            coverage_items.extend(least_attempted)
        
    
    # If no high-mastery concepts or no coverage items, return all items
    return coverage_items if coverage_items else items

def prereqs_ok(item, mastery: dict) -> bool:
    """Check if student has sufficient mastery of prerequisites"""
    prereqs = item.get_prereqs_list()
    if not prereqs:
        return True
    return all(mastery.get(prereq, 0.0) >= PREREQ_THRESH for prereq in prereqs)

def calculate_target_difficulty(mastery: dict, concepts: list) -> float:
    """Calculate appropriate difficulty based on student mastery"""
    if not concepts:
        return 0.2  # Easy default
    
    # Get overall mastery level across all concepts (not just current item concepts)
    all_mastery_values = list(mastery.values())
    if all_mastery_values:
        overall_avg = sum(all_mastery_values) / len(all_mastery_values)
    else:
        overall_avg = 0.3
    
    # Average mastery for this item's concepts
    avg_mastery = sum(mastery.get(c, 0.3) for c in concepts) / len(concepts)
    
    # Use the higher of the two to encourage progression
    effective_mastery = max(overall_avg, avg_mastery)
    
    # More aggressive difficulty progression
    if effective_mastery < 0.5:
        return 0.15 + (effective_mastery * 0.4)  # 0.15-0.35 (Easy to Medium)
    elif effective_mastery < 0.8:
        return 0.35 + ((effective_mastery - 0.5) * 0.5)  # 0.35-0.50 (Medium to Hard)
    else:
        return 0.50 + ((effective_mastery - 0.8) * 0.5)  # 0.50-0.60+ (Hard+)

def need_score(item, mastery: dict, attempt_counts: dict = None) -> float:
    """Calculate how much this item is needed based on student mastery and attempts"""
    concepts = item.get_concepts_list()
    if not concepts:
        return -1.0  # deprioritize items with no concepts

    # Check if student has enough attempts on these concepts
    if attempt_counts:
        min_attempts = min(attempt_counts.get(c, 0) for c in concepts)
        if min_attempts < MIN_ATTEMPTS_PER_CONCEPT:
            # Prioritize getting minimum attempts first
            attempt_bonus = (MIN_ATTEMPTS_PER_CONCEPT - min_attempts) * 0.3
        else:
            attempt_bonus = 0.0
    else:
        attempt_bonus = 0.0

    # CRITICAL FIX: Concept-based exclusion for highly mastered concepts
    if any(should_exclude_concept(c, mastery, attempt_counts) for c in concepts):
        return -10.0  # Extremely negative score to ensure never selected
    
    # If all concepts are truly mastered (high mastery + enough attempts), skip
    if all(mastery.get(c, 0.0) >= ADVANCE_THRESH for c in concepts) and attempt_bonus == 0:
        return -1.0

    # MAJOR FIX: Don't keep practicing concepts that are already well-mastered
    avg_mastery = sum(mastery.get(c, 0.3) for c in concepts) / len(concepts)
    if avg_mastery >= 0.85 and attempt_bonus == 0:  # If concepts are well mastered
        return -0.5  # Strongly deprioritize
    
    # Calculate target difficulty for student's current level
    target_difficulty = calculate_target_difficulty(mastery, concepts)
    item_difficulty = item.difficulty if item.difficulty is not None else 0.5
    
    # Difficulty match score (prefer items close to target difficulty)
    difficulty_match = 1.0 - abs(item_difficulty - target_difficulty) * 2.0
    difficulty_match = max(0.0, difficulty_match)
    
    # IMPROVED: Use average mastery instead of min mastery to avoid getting stuck
    mastery_need = (1.0 - avg_mastery) * 0.6
    
    # Bonus for advancing to harder concepts (encourage progression)
    progression_bonus = 0.0
    if item_difficulty > 0.5:  # Hard problems
        progression_bonus = 0.2
    elif item_difficulty > 0.35:  # Medium problems
        progression_bonus = 0.1
    
    need_score = mastery_need + difficulty_match * 0.3 + attempt_bonus + progression_bonus
    
    return need_score

def choose_next_item(items: list, mastery: dict, last_item_id=None, attempt_counts: dict = None, student_id=None):
    """
    Select the best next item for the student using intelligent difficulty progression
    Args:
        items: List of Item objects
        mastery: dict concept -> mastery prob
        last_item_id: optional, last item served to student
        attempt_counts: dict concept -> number of attempts
    """
    
    if not items:
        return None

    # Filter by prerequisites
    candidates = [item for item in items if prereqs_ok(item, mastery)]
    
    if not candidates:
        # Fallback: easiest item
        return min(items, key=lambda item: item.difficulty or 0.0)

    

    # CRITICAL FIX: Concept-based exclusion for highly mastered concepts
    # Remove items that contain any excluded concepts
    def should_exclude_item(item):
        
        concepts = item.get_concepts_list()
        if not concepts:
            return False
        # Exclude if ANY concept in the item should be excluded
        return any(should_exclude_concept(c, mastery, attempt_counts) for c in concepts)

    candidates = [item for item in candidates if not should_exclude_item(item)]
        # COMPREHENSIVE COVERAGE: Prioritize unseen problems for high-mastery concepts
    if candidates:
        coverage_items = get_comprehensive_coverage_items(candidates, mastery, student_id)
        if coverage_items and len(coverage_items) < len(candidates):
            candidates = coverage_items
    # If all remaining items are excluded, we need to find non-excluded concepts
    elif not candidates:
        # Find items with concepts that are NOT excluded (ignore prerequisites for now)
        candidates = [item for item in items if not should_exclude_item(item)]
        
        # If still no candidates, this means ALL concepts are highly mastered
        # In this case, find the concept with the LOWEST mastery to continue practice
        if candidates:
            coverage_items = get_comprehensive_coverage_items(candidates, mastery, student_id)
            if coverage_items and len(coverage_items) < len(candidates):
                candidates = coverage_items
        if not candidates:
            print("DEBUG: All concepts are excluded! Finding lowest mastery concept...")
            # Find the concept with lowest mastery
            lowest_mastery_concept = min(mastery.keys(), key=lambda c: mastery[c]) if mastery else None
            if lowest_mastery_concept:
                print(f"DEBUG: Lowest mastery concept: {lowest_mastery_concept} with mastery {mastery[lowest_mastery_concept]}")
                # Find items that contain this concept
                candidates = [item for item in items if lowest_mastery_concept in item.get_concepts_list()]
            
            # Final fallback: just pick any item (this should rarely happen)
            if not candidates:
                candidates = [items[0]] if items else []
    
    # Exclude last item to prevent immediate repeats
    if last_item_id is not None and type(last_item_id)==type([]) and len(last_item_id)>=0:
        tepcandidates=candidates
        for  i in  range(len(last_item_id)):#reduce the scope of the exclusion until there is one candidates at least
            tepcandidates = [it for it in candidates if (not (it.id in last_item_id[i:]))]
            if  len(tepcandidates)>0:
                break
        if len(tepcandidates)>0:
            candidates=tepcandidates
    # Calculate scores for all candidates
    scored_items = [(item, need_score(item, mastery, attempt_counts)) for item in candidates]
    
    # Filter out items with negative scores (well-mastered concepts)
    positive_scored = [(item, score) for item, score in scored_items if score > 0]
    
    if not positive_scored:
        # If all items have negative scores, pick the least negative (best of the mastered)
        best_item = max(scored_items, key=lambda x: x[1])[0]
    else:
        # Pick the highest positive score
        best_item = max(positive_scored, key=lambda x: x[1])[0]
    
    return best_item

def check_advancement(mastery: dict, attempt_counts: dict = None, target_concepts: list = None) -> bool:
    """
    Check if student is ready to advance to next level
    Args:
        mastery: dict concept -> mastery prob
        attempt_counts: dict concept -> number of attempts
        target_concepts: list of concepts to check (if None, check all)
    """
    if target_concepts is None:
        target_concepts = list(mastery.keys())

    if not target_concepts:
        return False

    # All target concepts must be above advancement threshold AND have minimum attempts
    for concept in target_concepts:
        if mastery.get(concept, 0.0) < ADVANCE_THRESH:
            return False
        if attempt_counts and attempt_counts.get(concept, 0) < MIN_ATTEMPTS_PER_CONCEPT:
            return False
    
    return True

def get_mastery_summary(mastery: dict) -> dict:
    """Return mastery summary stats"""
    if not mastery:
        return {'total_concepts': 0, 'mastered': 0, 'avg_mastery': 0.0}
    mastered_count = sum(1 for p in mastery.values() if p >= ADVANCE_THRESH)
    avg_mastery = sum(mastery.values()) / len(mastery)
    return {
        'total_concepts': len(mastery),
        'mastered': mastered_count,
        'avg_mastery': avg_mastery,
        'ready_to_advance': mastered_count == len(mastery)
    }
