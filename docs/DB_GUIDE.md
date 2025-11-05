# Database Guide — AlegbrAI

This guide explains how the project’s SQLite database is structured, created, seeded, and how to interact with it via SQLAlchemy and the SQLite CLI.

## Overview

- Database: SQLite (file-based), managed via SQLAlchemy ORM
- Default URL: `sqlite:///src.db` (created at project root when the app starts)
- Configurable via `DATABASE_URL` (can point to any `.db` file or use memory for tests)
- Tables:
  - `students`: user accounts
  - `items`: problem bank
  - `attempts`: submitted answers and metadata
  - `mastery`: concept-level mastery by student

## Where the DB Is Configured

- `src/__init__.py`: sets `app.config['DATABASE_URL']` (defaults to `sqlite:///src.db`)
- `src/db.py`: creates the engine, session factory, and tables; seeds data from `data/items.csv` if empty

## Initialize & Run

- Starting the app creates the DB if it doesn’t exist and seeds problems from `data/items.csv`.

```
python app.py
```

- Open the app in your browser:
  - Default: `http://localhost:8080`
  - Update the port in `app.py` if needed.

## Configure a Custom DB Location

- You can override the default DB location using the `DATABASE_URL` environment variable before starting the app.

```
export DATABASE_URL=sqlite:///custom_src.db
```

- Memory DB (non-persistent; useful for local testing):

```
export DATABASE_URL=sqlite:///:memory:
```

## Schema Summary

- `students(id, username, created_at)`
- `items(id, prompt, answer, concepts, prereqs, difficulty, hint1, hint2, solution)`
- `attempts(id, student_id, item_id, correct, time_sec, hints_used, ts)`
- `mastery(id, student_id, concept, p_mastery)`

Relationships:
- `Student` → has many `Attempt`, `Mastery`
- `Item` → has many `Attempt`
- `Attempt` → belongs to `Student` and `Item`
- `Mastery` → belongs to `Student`

## Inspect the DB (SQLite CLI)

- Open the DB with the SQLite CLI:

```
sqlite3 src.db
```

Useful commands inside SQLite:
- `.tables` — list tables
- `PRAGMA table_info(items);` — show columns
- `SELECT COUNT(*) FROM items;` — check seed count
- `SELECT * FROM students LIMIT 5;` — peek at students

Delete a user and everything associated with them:

```
sqlite3 its.db "DELETE FROM students WHERE username='rako';"
```

Confirm if user is deleted:

```
sqlite3 its.db "SELECT * FROM students WHERE username='rako';"
```

Show the list of all users:

```
sqlite3 its.db "SELECT * FROM students;"
```

To exit:
```
.exit
```

## Seed Data

- On first run, if `items` table is empty, the app will load `data/items.csv`.
- You can re-seed manually by calling the loader:

```
python -c "from src.csv_loader import load_items_from_csv; from src.db import get_db_session; import os; s=get_db_session(); load_items_from_csv(os.path.join('data','items.csv'), s); s.close()"
```

- Or use the Admin UI:
  - Go to `/admin` and upload a CSV following the required header format:
  - `id,prompt,answer,concepts,prereqs,difficulty,hint1,hint2,solution`

## Interact via SQLAlchemy (Python)

Below are common DB tasks using the app’s session helpers and models.

### Setup (Python REPL or a small script)
```python:examples%2Fdb_examples.py
from src import create_app
from src.db import get_db_session, get_or_create_student, get_student_mastery, update_student_mastery
from src.models import Student, Item, Attempt, Mastery

app = create_app()

# Get a session
session = get_db_session()
try:
    # Use the session...
    pass
finally:
    session.close()
```

### Create or Fetch a Student
```python:examples%2Fdb_examples.py
student = get_or_create_student("rako")
print(student.id, student.username)
```

### List Items and Filter by Concept
```python:examples%2Fdb_examples.py
items = session.query(Item).all()
print(len(items))

algebra_items = session.query(Item).filter(Item.concepts.contains("linear_equations")).all()
print([i.id for i in algebra_items])
```

### Record an Attempt
```python:examples%2Fdb_examples.py
from datetime import datetime

attempt = Attempt(
    student_id=student.id,
    item_id=algebra_items[0].id if algebra_items else 1,
    correct=True,
    time_sec=12.3,
    hints_used=1,
    ts=datetime.utcnow()
)
session.add(attempt)
session.commit()
```

### Read Attempts for a Student
```python:examples%2Fdb_examples.py
attempts = session.query(Attempt).filter_by(student_id=student.id).all()
for a in attempts:
    print(a.item_id, a.correct, a.time_sec, a.hints_used)
```

### Read & Update Mastery
```python:examples%2Fdb_examples.py
# Get mastery as a dict
m = get_student_mastery(student.id)
print(m)  # {'add_subtract': 0.3, 'multiply_divide': 0.3, ...}

# Update mastery for a concept (clamped to [0,1])
update_student_mastery(student.id, "linear_equations", 0.45)

# Verify update
m2 = get_student_mastery(student.id)
print(m2.get("linear_equations"))
```

### Add a New Item Programmatically
```python:examples%2Fdb_examples.py
new_item = Item(
    prompt="Solve: 2x + 5 = 15",
    answer="5",
    concepts="linear_equations",
    prereqs="add_subtract,multiply_divide",
    difficulty=0.5,
    hint1="Undo the +5 first.",
    hint2="Divide both sides by 2.",
    solution="2x+5=15 → 2x=10 → x=5."
)
session.add(new_item)
session.commit()
print(new_item.id)
```

## Admin UI

- Visit `/admin` (once logged in as any user; we should and will add password-based login later).
- Upload a CSV to bulk add or update items.
- Use `/dashboard` to view progress and mastery data.

## Testing with a Temporary DB

You can run tests without touching your local DB file. The test suite uses a temporary SQLite DB path and sets `DATABASE_URL` accordingly.

```
pytest tests/
```

## Reset & Rebuild the DB

If you want to start fresh:
1. Stop the app.
2. Delete `src.db` (or your custom DB file).
3. Start the app again to re-create tables and re-seed from `data/items.csv`.

```
rm -f src.db
```

## Tips & Good Practices

- Always `close()` sessions when done. In app code, use `try/finally` or request-scoped patterns.
- Avoid editing the DB file while the app is running.
- Keep `src.db` out of version control (already in `.gitignore`).
- Use CSV upload for content changes; code modifications for schema changes.

## Troubleshooting

- “No such table”: Your DB file may be stale. Delete `src.db` and restart the app.
- Items didn’t load: Check your CSV header. It must match exactly:
  `id,prompt,answer,concepts,prereqs,difficulty,hint1,hint2,solution`
- Wrong DB path: Verify `DATABASE_URL` and check that the file exists in your working directory.

---
We can can adjust the database URL in `.env` or per environment variables. The app defaults to `sqlite:///src.db` at the project root.