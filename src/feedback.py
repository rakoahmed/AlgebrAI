"""
Smart feedback system that provides contextual, encouraging messages
based on student performance patterns and learning progress.
"""

import random
from typing import Dict, List, Tuple
from .models import Attempt
from .db import get_db_session

class SmartFeedbackGenerator:
    """Generates intelligent, contextual feedback messages for students."""
    
    def __init__(self):
        self.success_messages = {
            'streak': [
                "That's {streak} in a row.",
                "{streak} right, one after another. Keep going.",
                "{streak} straight. This is sinking in."
            ],
            'improvement': [
                "You're getting more of these right than you were.",
                "Your last few are better than the ones before.",
                "The practice is paying off."
            ],
            'mastery': [
                "You know this well.",
                "You're well past the goal here.",
                "Solid. Time for something harder."
            ],
            'first_try': [
                "Quick, and no hints.",
                "Straight to it, no help needed.",
                "Fast and correct."
            ],
            'standard': [
                "Well worked out.",
                "That's the one.",
                "On to the next one."
            ]
        }

        self.encouragement_messages = {
            'hint_used': [
                "Using a hint was a good call.",
                "Hints are part of learning this.",
                "Good thinking to ask for a hint."
            ],
            'multiple_attempts': [
                "You stuck with it.",
                "Each try tells you something.",
                "Slow going is still going."
            ],
            'difficulty_jump': [
                "The next one is a bit harder.",
                "You've earned a tougher problem.",
                "Time to step up."
            ],
            'concept_switch': [
                "Next up, a different skill.",
                "Switching skills now.",
                "Something different next."
            ],
            'incorrect_answer': [
                "Not this time.",
                "Not quite.",
                "That one got away."
            ]
        }

        self.milestone_messages = {
            'first_correct': "Your first right answer.",
            'concept_mastery': "You just passed 80% in {concept}. You're at {mastery:.0%}.",
            'overall_progress': "You've passed 80% in {mastered} of {total} skills.",
            'ready_advance': "Every skill is past 80%. You're ready to move on."
        }

    def get_success_feedback(self, student_id: int, item_id: int, hints_used: int, 
                           time_sec: float, current_mastery: Dict[str, float]) -> str:
        """Generate contextual success feedback based on performance patterns."""
        
        session_obj = get_db_session()
        try:
            # Get recent attempts for pattern analysis
            recent_attempts = session_obj.query(Attempt)\
                .filter_by(student_id=student_id)\
                .order_by(Attempt.ts.desc())\
                .limit(10).all()
            
            # Analyze patterns
            streak = self._calculate_streak(recent_attempts)
            is_improving = self._check_improvement_trend(recent_attempts)
            avg_mastery = sum(current_mastery.values()) / len(current_mastery) if current_mastery else 0
            
            # Choose message type based on context
            if avg_mastery >= 0.8:
                message_type = 'mastery'
            elif streak >= 3:
                message_type = 'streak'
                return random.choice(self.success_messages[message_type]).format(streak=streak)
            elif hints_used == 0 and time_sec < 30:
                message_type = 'first_try'
            elif is_improving:
                message_type = 'improvement'
            else:
                message_type = 'standard'
            
            return random.choice(self.success_messages[message_type])
            
        finally:
            session_obj.close()

    def get_encouragement_feedback(self, context: str, **kwargs) -> str:
        """Get encouraging feedback for specific contexts."""
        if context in self.encouragement_messages:
            message = random.choice(self.encouragement_messages[context])
            return message.format(**kwargs)
        return "Keep going."

    def get_milestone_feedback(self, milestone_type: str, **kwargs) -> str:
        """Get celebration feedback for milestones."""
        if milestone_type in self.milestone_messages:
            return self.milestone_messages[milestone_type].format(**kwargs)
        return "You reached a milestone."

    def get_incorrect_answer_feedback(self, correct_answer: str) -> str:
        """Get encouraging feedback for incorrect answers with the correct answer."""
        encouraging_message = random.choice(self.encouragement_messages['incorrect_answer'])
        return f"{encouraging_message} The correct answer is {correct_answer}."

    def _calculate_streak(self, attempts: List[Attempt]) -> int:
        """Calculate current correct answer streak."""
        streak = 0
        for attempt in attempts:
            if attempt.correct:
                streak += 1
            else:
                break
        return streak

    def _check_improvement_trend(self, attempts: List[Attempt]) -> bool:
        """Check if student is showing improvement over recent attempts."""
        if len(attempts) < 4:
            return False
        
        recent_4 = attempts[:4]
        older_4 = attempts[4:8] if len(attempts) >= 8 else attempts[4:]
        
        if not older_4:
            return False
        
        recent_accuracy = sum(1 for a in recent_4 if a.correct) / len(recent_4)
        older_accuracy = sum(1 for a in older_4 if a.correct) / len(older_4)
        
        return recent_accuracy > older_accuracy

# Global instance
feedback_generator = SmartFeedbackGenerator()