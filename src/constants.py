"""
Centralized constants for the ITS system
"""

# Default mastery probability for new concepts
# This value is used across the entire system for consistency
DEFAULT_INITIAL_MASTERY = 0.45  # 45% - higher baseline for better UX

# BKT Algorithm Parameters
BKT_GUESS = 0.15  # P(correct | not knowing)
BKT_SLIP = 0.10   # P(incorrect | knowing) 
BKT_LEARN = 0.003  # Learning rate per practice

# Mastery change limits (for demo purposes, keeping dramatic changes)
MAX_CHANGE_PER_UPDATE = 0.30  # Disabled cap - shows authentic BKT learning (0.3% per problem)

# Policy thresholds
PREREQ_THRESH = 0.6    # Minimum mastery needed for prerequisites
ADVANCE_THRESH = 0.8   # Mastery threshold for advancement
MASTERY_EXCLUSION_THRESH = 0.95  # Threshold for excluding well-mastered concepts