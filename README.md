# AlgebrAI

An Intelligent Tutoring System for early algebra that adapts to student learning using Bayesian Knowledge Tracing.

## Features

- **Adaptive Problem Selection**: Uses Bayesian Knowledge Tracing (BKT) to model student knowledge and select optimal next problems
- **Tiered Hints**: Provides progressive hints with optional LLM enhancement (LLM is NOT integrated)
- **Progress Tracking**: Persistent student progress with concept-level mastery visualization
- **Accounts**: Sign up and log in with a username and password. Passwords are stored as salted hashes
- **Admin Interface**: CSV upload, problem editing and a student list, open to admin accounts only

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

2. **Set the admin account:** create a file named `.env` in the project root (git ignores it):
```
ADMIN_USERNAME=choose-a-name
ADMIN_PASSWORD=choose-a-strong-password
SECRET_KEY=a-long-random-string
```
See [Environment variables](#environment-variables) for what each one does.

3. **Run the application:**
```
python app.py
```

4. **Open your browser:**
Navigate to [http://localhost:8080](http://localhost:8080) -- Or navigate to `app.py` and set your own port #

### Demo Script (3 Steps)

1. **Sign up:** Create an account, then log in with it
2. **Practice:** Solve problems - the system adapts based on your performance
3. **Dashboard:** View your progress and mastery levels for different concepts

## Environment Variables

Set these in `.env` or in the shell. The app reads them when it starts.

| Variable | Purpose |
| --- | --- |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | The admin account. Set both. There is no default admin |
| `SECRET_KEY` | Signs login sessions. If unset, the app makes a random key each time it starts, so everyone is logged out on restart. Set it when deploying, and always when running more than one worker process. Generate one with `python -c "import secrets; print(secrets.token_hex(32))"` |
| `DATABASE_URL` | SQLAlchemy URL. Defaults to `sqlite:///src.db` |

How the admin account works:

- On start, the app creates the account if it does not exist. If it does, its password is set to `ADMIN_PASSWORD`, so change the variable and restart to change the password.
- If the username already belongs to a student, the app leaves that account alone and prints a message. Choose another name.
- Admins log in at `/adminlogin`. Signed-out visitors to an `/admin` page are sent there, and students get a 403.

**Upgrading an older database:** earlier versions created an admin named `admin` with a password that is in this repository's history. That account still works until you replace its password: start the app once with `ADMIN_USERNAME=admin` and a new `ADMIN_PASSWORD`. Passwords saved as plain text are hashed the next time each user logs in.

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
├── .env                          # Your environment variables (you create this; not in git)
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
│   ├── content.py                # Lesson outlines and reference notes for the five skills
│   └── templates/                # Jinja2 HTML templates
│       ├── base.html             # Shared layout and navigation
│       ├── _ui.html              # Macros: score bars, worked examples, admin tabs
│       ├── selection.html        # Landing page
│       ├── practice.html         # Practice, answered in place
│       ├── tutorials.html        # Lesson index
│       ├── lesson.html           # One template for all five lessons
│       ├── concepts.html         # Reference
│       ├── progress.html         # Progress (/analytics and /dashboard)
│       └── admin*.html, login.html, signup.html
├── static/
│   ├── styles.css                # Design system: yellow is ones, red is tens, blue is x
│   ├── logo/                     # Logo and icons
│   ├── vendor/                   # three.js, bundled for the 3D scale (MIT)
│   └── js/                       # ES modules, no build step
│       ├── scale.js              # The 3D balance scale
│       ├── kit.js                # Blocks, number line, arrays, column work, quizzes
│       ├── activities.js         # Activities used only in lessons
│       ├── picture.js            # Block drawings on the practice page
│       └── home, practice, lesson, concepts, progress, app
├── docs/logo/                    # Full logo set and usage guide
├── src.db/                       # SQLite database file (created at runtime)
└── tests/                        # Unit tests

```

## API Endpoints

- `GET /` - Home page (redirects to practice or login)
- `GET/POST /login` - User authentication
- `GET/POST /adminlogin` - Admin authentication
- `GET /logout` - User logout
- `GET /practice` - Main practice interface
- `POST /submit` - Submit problem answers
- `POST /hint` - Request hints
- `GET /dashboard` - Progress dashboard
- `GET /admin` - Admin interface (admin only, like every `/admin/...` route)
- `POST /admin/upload` - Upload CSV problems (admin only)

## Testing

Run the test suite:

```
pytest tests/
```

Tests cover:
- **BKT Algorithm**: Probability bounds, monotonicity, learning effects
- **Policy Logic**: Prerequisite checking, need scoring, item selection
- **Routes**: Authentication, submission flow, database updates
- **Access control**: Admin-only routes, password hashing, login redirects
- **Answer choices**: Four different options for every problem, always including the right one

Each test runs on its own temporary database, so your data is never touched.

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
