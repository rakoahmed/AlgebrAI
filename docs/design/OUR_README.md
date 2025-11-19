# AlgebrAI
https://github.com/cis3750-f25/project-setup-group9.git

An Intelligent Tutoring System for early algebra that adapts to student learning using Bayesian Knowledge Tracing.

## Features

- **Adaptive Problem Selection**: Uses Bayesian Knowledge Tracing (BKT) to model student knowledge and select optimal next problems
- **Tiered Hints**: Provides progressive hints with optional LLM enhancement (LLM is NOT integrated)
- **Progress Tracking**: Persistent student progress with concept-level mastery visualization
- **Simple Authentication**: Username-only login system (password and sign up page to be implemented!)
- **Admin Interface**: CSV upload for problem management

## Quick Start

### Installation

1. **Clone and setup environment:**
```
git clone <repository-url>
cd project-setup-group9
python3 -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r dependecies.txt
```

2. **Configure environment (optional):**
```
cp .env.example .env
# Edit .env to add LLM API keys if confirmed later by the team
```

3. **Run the application:**
```
python app.py
```

4. **Open your browser:**
Navigate to [http://localhost:8080](http://localhost:8080) -- Or navigate to `app.py` and set your own port #

### Demo Script (3 Steps)

1. **Login:** Enter any username (e.g., "student1") to create a new account
2. **Practice:** Solve problems - the system adapts based on your performance
3. **Dashboard:** View your progress and mastery levels for different concepts

## System Overview

### Bayesian Knowledge Tracing (BKT)

The system uses BKT to model student knowledge with three key parameters:
- **Guess (G=0.20)**: Probability of correct answer without knowing the concept  
- **Slip (S=0.10)**: Probability of incorrect answer despite knowing the concept
- **Learn (T=0.15)**: Learning rate per practice attempt

For each problem attempt, BKT updates the probability that the student knows each involved concept. This drives adaptive problem selection.

### Problem Selection Policy

The system selects problems using:
1. **Prerequisite checking**: Ensures students have sufficient mastery (≥60%) of prerequisite concepts
2. **Need scoring**: Prioritizes concepts with lower mastery levels
3. **Difficulty optimization**: Prefers problems near target difficulty (0.5)
4. **Fallback**: Chooses easiest available problem if no prerequisites are met

### Advancement Criteria

Students advance when all concepts reach ≥80% mastery probability.

## CSV Problem Format

Problems are loaded from CSV files with these exact headers:

```
id,prompt,answer,concepts,prereqs,difficulty,hint1,hint2,solution
```

### Field Descriptions

- **id**: Unique integer identifier
- **prompt**: Problem statement text
- **answer**: Correct answer (string or numeric)
- **concepts**: Comma-separated concept tags (e.g., "add_subtract,multiply_divide")
- **prereqs**: Comma-separated prerequisite concepts (empty string if none)
- **difficulty**: Float between 0.0 (easy) and 1.0 (hard)
- **hint1**: First hint text
- **hint2**: Second hint text  
- **solution**: Complete solution explanation

### Sample CSV Row

```csv
101,"Compute 7 × 8","56","multiply_divide","add_subtract",0.3,"Think repeated addition.","Use 7×8 = 56. Try grouping as (7×4)×2.","7×8 = 56 because 7×4=28 and 28×2=56."
```

## Optional LLM Integration

The system can enhance hints using Large Language Models:

1. **Enable in .env:**
```
USE_LLM=1
LLM_API_KEY=your_openai_api_key
LLM_PROVIDER=openai
```

2. **Fallback behavior:** If LLM fails or is disabled, original rule-based hints are used

**Note:** LLM integration is optional - the system works fully offline without it.

## Architecture
```
project-setup-group9/             # Intelligent Tutoring System - AlgebrAI --> project's root directory
├── app.py                        # Flask application entry point & server startup
├── requirements.txt              # Python dependencies (Flask, SQLAlchemy, python-dotenv, etc.)
├── .env.example                  # Environment variables template
├── .gitignore                    # Git ignore rules (includes .env, __pycache__, etc.)
├── README.md                     # Project documentation & setup instructions
│
├── data/
│   └── items.csv                 # Problem bank data (math problems with concepts)
│
├── src/                          # Main application package
│   ├── __init__.py               # Flask app factory & dotenv configuration
│   ├── models.py                 # SQLAlchemy database models (Student, Item, Attempt, Mastery)
│   ├── db.py                     # Database initialization & session management
│   ├── auth.py                   # Authentication system (session-based login/logout)
│   ├── bkt.py                    # Bayesian Knowledge Tracing algorithm
│   ├── policy.py                 # Problem selection policy & adaptive logic
│   ├── routes.py                 # Flask routes & API endpoints
│   ├── services.py               # Hint generation & LLM services
│   ├── csv_loader.py             # CSV data loading utilities
│   └── templates/                # Jinja2 HTML templates
│       ├── base.html             # Base template with navigation & common layout
│       ├── login.html            # User authentication form
│       ├── practice.html         # Main practice interface with AJAX hints & timer
│       ├── dashboard.html        # Student progress dashboard & mastery visualization
│       └── admin.html            # Admin interface for system management
├── static/                       # CSS and static assets
├── src.db/                       # SQLite database file (created at runtime)
└── tests/                        # Unit tests

```

## API Endpoints

- `GET /` - Home page (redirects to practice or login)
- `GET/POST /login` - User authentication
- `GET /logout` - User logout
- `GET /practice` - Main practice interface
- `POST /submit` - Submit problem answers
- `POST /hint` - Request hints
- `GET /dashboard` - Progress dashboard
- `GET /admin` - Admin interface
- `POST /admin/upload` - Upload CSV problems

## Testing

Run the test suite:

```
pytest tests/
```

Tests cover:
- **BKT Algorithm**: Probability bounds, monotonicity, learning effects
- **Policy Logic**: Prerequisite checking, need scoring, item selection
- **Routes**: Authentication, submission flow, database updates

## Database Schema

- **students**: User accounts and creation timestamps
- **items**: Problem bank with concepts, prerequisites, and hints
- **attempts**: Student responses with correctness and timing
- **mastery**: Current knowledge state per student per concept

## Customization

Key parameters can be adjusted in their respective modules:

### BKT Parameters (`bkt.py`)
```
GUESS = 0.20   # Guess rate
SLIP = 0.10    # Slip rate  
LEARN = 0.15   # Learning rate
```

### Policy Parameters (`policy.py`)
```
PREREQ_THRESH = 0.6    # Prerequisite mastery threshold
ADVANCE_THRESH = 0.8   # Advancement threshold
TARGET_DIFF = 0.5      # Target difficulty
DIFF_WEIGHT = 0.3      # Difficulty penalty weight
```

## Support

For issues or questions:
1. Check the test files for usage examples
2. Review the CSV format requirements
3. Ensure all required headers are present in CSV files
4. Verify Python version compatibility (3.11+)