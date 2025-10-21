"""
Tutoring policy for adaptive item selection
"""

# Policy parameters
PREREQ_THRESH = 0.6    # Minimum mastery needed for prerequisites
ADVANCE_THRESH = 0.8   # Mastery threshold for advancement
TARGET_DIFF = 0.5      # Target difficulty level
DIFF_WEIGHT = 0.3      # Penalty weight for difficulty distance

def prereqs_ok(item, mastery: dict) -> bool:
    """Check if student has sufficient mastery of prerequisites"""
    prereqs = item.get_prereqs_list()
    if not prereqs:
        return True
    return all(mastery.get(prereq, 0.0) >= PREREQ_THRESH for prereq in prereqs)

def need_score(item, mastery: dict) -> float:
    """Calculate how much this item is needed based on student mastery"""
    concepts = item.get_concepts_list()
    if not concepts:
        return -1.0  # deprioritize items with no concepts

    # If all concepts for this item are already mastered, skip it
    if all(mastery.get(c, 0.0) >= ADVANCE_THRESH for c in concepts):
        return -1.0

    # Need = highest lack of mastery across item concepts
    max_lack = max(1.0 - mastery.get(concept, 0.0) for concept in concepts)

    # Apply difficulty penalty
    difficulty = item.difficulty if item.difficulty is not None else 0.5
    diff_penalty = abs(difficulty - TARGET_DIFF) * DIFF_WEIGHT

    return max_lack - diff_penalty

def choose_next_item(items: list, mastery: dict, last_item_id=None):
    """
    Select the best next item for the student
    Args:
        items: List of Item objects
        mastery: dict concept -> mastery prob
        last_item_id: optional, last item served to student
    """
    if not items:
        return None

    # Filter by prerequisites
    candidates = [item for item in items if prereqs_ok(item, mastery)]

    if not candidates:
        # Fallback: easiest item
        return min(items, key=lambda item: item.difficulty or 0.0)

    # Exclude last item to prevent repeats
    if last_item_id is not None:
        candidates = [it for it in candidates if it.id != last_item_id] or candidates

    # Pick highest need score
    return max(candidates, key=lambda item: need_score(item, mastery))

def check_advancement(mastery: dict, target_concepts: list = None) -> bool:
    """Check if student is ready to advance to next level"""
    if target_concepts is None:
        target_concepts = list(mastery.keys())
    if not target_concepts:
        return False
    return all(mastery.get(concept, 0.0) >= ADVANCE_THRESH for concept in target_concepts)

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
