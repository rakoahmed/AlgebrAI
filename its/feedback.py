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
                "🔥 You're on fire! {streak} correct in a row!",
                "⚡ Amazing streak! Keep the momentum going!",
                "🌟 Fantastic! You're really mastering this concept!",
                "🚀 Incredible! Your understanding is really taking off!"
            ],
            'improvement': [
                "📈 Great progress! You're getting stronger at this!",
                "💪 Nice improvement! Your hard work is paying off!",
                "🎯 You're getting more accurate! Keep it up!",
                "✨ Excellent growth! You're becoming a math wizard!"
            ],
            'mastery': [
                "🏆 Outstanding! You've mastered this concept!",
                "👑 Brilliant! You're ready for the next challenge!",
                "🎉 Congratulations! You've conquered this topic!",
                "⭐ Perfect! You've achieved mastery level!"
            ],
            'first_try': [
                "🎯 Bullseye! Perfect on the first try!",
                "⚡ Lightning fast and correct! Impressive!",
                "🌟 Nailed it! Your understanding is solid!",
                "🔥 First attempt success! You're really getting this!"
            ],
            'standard': [
                "✅ Correct! Well done!",
                "👍 Great job! Keep going!",
                "🎉 Nice work! You got it!",
                "💯 Excellent! Moving forward!"
            ]
        }
        
        self.encouragement_messages = {
            'hint_used': [
                "💡 Smart move using the hint! Learning is about getting help when needed.",
                "🤝 Good strategy! Hints are there to guide your learning.",
                "🧠 Wise choice! Using hints shows you're thinking strategically.",
                "📚 Perfect! Hints help build understanding step by step."
            ],
            'multiple_attempts': [
                "🎯 Persistence pays off! You didn't give up and that's what matters!",
                "💪 Great determination! Every attempt teaches you something new.",
                "🌱 Learning takes practice! You're building stronger understanding.",
                "🔄 Excellent perseverance! This is how real learning happens!"
            ],
            'difficulty_jump': [
                "🚀 Ready for a challenge? This next problem will stretch your skills!",
                "⬆️ Level up! You've earned a more challenging problem.",
                "🎢 Time to climb higher! Your mastery has unlocked harder problems.",
                "🏔️ Adventure time! Let's tackle something more advanced!"
            ],
            'concept_switch': [
                "🔄 New concept ahead! Let's explore a different area of math.",
                "🌈 Variety time! Switching to a new mathematical concept.",
                "🎭 Plot twist! Time to practice a different skill.",
                "🗺️ New territory! Let's venture into a fresh concept."
            ],
            'incorrect_answer': [
                "🤔 Not quite there yet, but you get there!",
                "💭 Close! Every attempt helps you understand better.",
                "🎯 Good effort! Learning happens through practice.",
                "🌟 Keep going! You're building your math skills with each try.",
                "💪 Nice try! Each mistake is a step toward mastery.",
                "🧠 Great attempt! Your brain is working hard to learn this.",
                "🔍 Almost there! Take another look and try again.",
                "⭐ Good thinking! Let's work through this together."
            ]
        }
        
        self.milestone_messages = {
            'first_correct': "🎊 First success! You're off to a great start!",
            'concept_mastery': "🏅 Concept mastered! You've achieved {mastery:.0%} proficiency in {concept}!",
            'overall_progress': "📊 Amazing progress! You've mastered {mastered} out of {total} concepts!",
            'ready_advance': "🎓 Outstanding! You're ready to advance to the next level!"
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
        return "Keep going! You're doing great!"

    def get_milestone_feedback(self, milestone_type: str, **kwargs) -> str:
        """Get celebration feedback for milestones."""
        if milestone_type in self.milestone_messages:
            return self.milestone_messages[milestone_type].format(**kwargs)
        return "🎉 Milestone achieved! Keep up the excellent work!"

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