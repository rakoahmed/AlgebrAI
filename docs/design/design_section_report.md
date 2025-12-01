# Design 

## 1.1 User Stories and Use Cases

### Most Representative User Stories

Our project implements several critical user stories that capture the essence of an intelligent tutoring system. The following are the most representative ones:

#### **User story-1: Adaptive Problem Selection (Student)**
> "As a student, I want the system to select problems appropriate for my current knowledge level so that I am neither overwhelmed nor bored."

**Why it's representative**: This user story encapsulates the core intelligence of our ITS. It directly maps to our BKT implementation and adaptive policy engine, which are the distinguishing features that make this an *intelligent* tutoring system rather than just a question bank.

**Implementation reflection**: Our prototype fully implements this through the `policy.py` module's `choose_next_item()` function, which:
- Checks prerequisite mastery before presenting problems
- Calculates need scores based on current mastery levels
- Selects problems targeting optimal difficulty (~0.5)
- Avoids repetition while ensuring comprehensive coverage

#### **User story-2: Real-Time Knowledge Tracking (Student)**
> "As a student, I want the system to track my understanding of different math concepts in real-time so I can see my progress and identify weak areas."

**Why it's representative**: This story represents the feedback loop that drives the entire adaptive system. Every student interaction updates their knowledge model, which then influences future problem selection.

**Implementation reflection**: Implemented via:
- `bkt.py`: Bayesian Knowledge Tracing algorithm that updates mastery probabilities after each attempt
- `Mastery` model: Stores per-concept knowledge probabilities
- `Attempt` model: Records all student responses for longitudinal tracking
- Analytics dashboard: Visualizes mastery across concepts

#### **User story-3: Progressive Hint System (Student)**
> "As a student, I want to receive tiered hints when I'm stuck on a problem so I can learn independently without immediately seeing the full solution."

**Why it's representative**: This demonstrates our scaffolding approach to learning, which is pedagogically sound and directly addresses requirement ReqID 54 (tiered hints) and ReqID 55 (worked solutions).

**Implementation reflection**: Fully implemented in `routes.py` via the `/hint` endpoint and `services.py`:
- Two-level hint system (hint1, hint2) followed by full solution
- Tracks hint usage per attempt for analytics
- Optional LLM integration for personalized hint rewriting (although we haven't used any LLM APIs to generate hints, we have left room for its implementation and integration in our design for future improvements)

#### **User story-4: Teacher Content Management (Teacher)**
> "As a teacher, I want to upload custom problems via CSV so I can tailor the system to my curriculum and teaching goals."

**Why it's representative**: This addresses the critical content creation challenge mentioned in our feedback. Without this capability, the system cannot function in real educational contexts.

**Implementation reflection**: Implemented through:
- Admin upload interface at `/admin/upload`
- CSV parser in `csv_loader.py`
- Database persistence via SQLAlchemy ORM
- CRUD operations for problem management

### Use Cases

#### **Use case-1: Student Completes Practice Session**

**Primary Actor**: Student  
**Goal**: Complete a practice session and improve mastery

**Preconditions**:
- Student is logged in
- Problems exist in the database

**Main Flow**:
1. Student navigates to `/practice`
2. System queries current mastery levels from database
3. System calls `choose_next_item()` with student's mastery profile
4. System presents selected problem with multiple-choice options
5. Student submits answer
6. System validates answer and records attempt
7. System updates mastery via `bkt_update()`
8. System provides immediate feedback and displays solution
9. Repeat from step 2 until student ends session

**Postconditions**:
- Attempt recorded in database
- Mastery probabilities updated
- Student can view updated progress

**Why it's representative**: This is the core learning loop that exercises all major system components: authentication, BKT, policy, database, and UI.

#### **Use case-2: Student Requests Hint**

**Primary Actor**: Student  
**Goal**: Receive progressive help on current problem

**Main Flow**:
1. Student clicks "Get Hint" button
2. System retrieves current hints_used count from session
3. System calls `get_hint_for_item()` with hints_used
4. If hints_used = 0, return hint1
5. If hints_used = 1, return hint2
6. If hints_used ≥ 2, return full solution
7. System increments hints_used in session
8. System displays hint via AJAX response

**Why it's representative**: Demonstrates our scaffolding approach and session state management.

#### **Use case-3: Teacher Uploads Problem Set**

**Primary Actor**: Teacher/Admin  
**Goal**: Add new problems to the system

**Main Flow**:
1. Teacher navigates to `/admin`
2. Teacher uploads CSV file
3. System validates CSV format
4. System parses rows using `load_items_from_csv()`
5. For each row, system creates Item object
6. System commits items to database
7. System displays success message with count

**Why it's representative**: Critical for content scalability and customization.

---

## 1.2 Technical Design

### Overview of Design Process

Our design evolved through three major phases:

**Phase 1: Requirements Analysis**  
We began by analyzing our 106 requirements and identifying three critical groupings:
1. **Core Intelligence** (ReqIDs 43, 48, 56): BKT-driven adaptive behavior
2. **Content Management** (ReqIDs 10, 12, 14): Teacher-facing content creation
3. **Student Experience** (ReqIDs 20, 21, 27, 54, 55): Practice interface and feedback

**Phase 2: Architecture Selection**  
We evaluated three architectural approaches:

| Approach | Pros | Cons | Decision |
|----------|------|------|----------|
| Monolithic Flask | Simple deployment, rapid development | Harder to test BKT separately | Rejected |
| Microservices | Independently scalable, clear boundaries | Overhead for semester project | Rejected |
| **Modular Monolith** | Testable modules, single deployment | Requires discipline in separation | **Selected** |

We chose a **modular monolith** architecture that separates concerns into distinct Python modules while maintaining deployment simplicity.

**Phase 3: Technology Stack Selection**

- **Backend Framework**: Flask (chosen for simplicity and team familiarity over Django)
- **Database**: SQLAlchemy ORM with SQLite (easy local development, production-ready with PostgreSQL swap)
- **Frontend**: Jinja2 templates + Bootstrap 5 (server-side rendering preferred over SPA for SEO and simplicity)
- **Testing**: Pytest (industry standard for Python, excellent fixture support)

### Architecture and Major Components

Our system follows a **layered architecture** with clear separation of concerns:

```
┌─────────────────────────────────────────┐
│         Presentation Layer              │
│  (Flask Routes, Jinja2 Templates)       │
└─────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│         Business Logic Layer            │
│  (BKT, Policy, Services)                │
└─────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│         Data Access Layer               │
│  (SQLAlchemy Models, DB Utils)          │
└─────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│         Database Layer                  │
│  (SQLite/PostgreSQL)                    │
└─────────────────────────────────────────┘
```

#### **Major Classes and Interfaces**

**Data Models** (`models.py`):
- `Student`: User entity with authentication and progress tracking
- `Item`: Problem entity with concepts, prerequisites, difficulty, and hints
- `Attempt`: Transaction record of student-item interactions
- `Mastery`: Knowledge state tracking (concept → probability)

**Core Intelligence** (`bkt.py`):
- `bkt_update(p_know, correct, g, s, t)`: Core Bayesian update function
- `update_mastery_from_attempt(mastery_dict, concepts, correct)`: Update all involved concepts

**Adaptive Policy** (`policy.py`):
- `choose_next_item(items, mastery, last_id, attempt_counts)`: Intelligent item selection
- `prereqs_ok(item, mastery)`: Prerequisite validation
- `need_score(item, mastery, attempt_counts)`: Prioritization heuristic
- `check_advancement(mastery, attempt_counts)`: Progression detection

**Business Services** (`services.py`):
- `get_hint_for_item(item, hints_used)`: Progressive hint retrieval
- `generate_multiple_choice_options(item)`: Distractor generation
- `rewrite_hint_friendly(hint, problem, mastery)`: Optional LLM enhancement

**Web Interface** (`routes.py`):
- Blueprint-based routing for modularity
- Session management for user state
- JSON APIs for AJAX interactions

### Structure Diagrams

> [!NOTE]
> The diagrams below use Mermaid syntax. To view them properly, you'll need a markdown preview extension in your editor or viewer (e.g., VS Code's built-in markdown preview, GitHub's renderer, or a browser extension for rendering Mermaid diagrams).

#### Class Diagram

```mermaid
classDiagram
    direction TB
    
    %% Data Layer - Domain Models
    class Student {
        +int id
        +string username
        +string password
        +string firstname
        +string lastname
        +datetime created_at
        +bool is_admin
    }
    
    class Item {
        +int id
        +string prompt
        +string answer
        +string concepts
        +string prereqs
        +float difficulty
        +string hint1
        +string hint2
        +string solution
        +get_concepts_list() List~string~
        +get_prereqs_list() List~string~
    }
    
    class Attempt {
        +int id
        +int student_id
        +int item_id
        +bool correct
        +float time_sec
        +int hints_used
        +datetime ts
    }
    
    class Mastery {
        +int id
        +int student_id
        +string concept
        +float p_mastery
    }
    
    %% Service Layer - Business Logic
    class BKTEngine {
        <<service>>
        +bkt_update(p_know, correct, g, s, t) float
        +update_mastery_from_attempt(mastery, concepts, correct) dict
    }
    
    class PolicyEngine {
        <<service>>
        +choose_next_item(items, mastery, last_id, counts) Item
        +prereqs_ok(item, mastery) bool
        +need_score(item, mastery, counts) float
        +calculate_target_difficulty(mastery, concepts) float
        +check_advancement(mastery, counts) bool
    }
    
    class HintService {
        <<service>>
        +get_hint_for_item(item, hints_used) string
        +generate_multiple_choice_options(item) List~string~
        +rewrite_hint_friendly(hint, problem, mastery) string
    }
    
    %% Relationships - Data Layer
    Student "1" --> "0..*" Attempt : makes
    Student "1" --> "0..*" Mastery : has
    Item "1" --> "0..*" Attempt : receives
    
    %% Relationships - Service Layer Dependencies
    BKTEngine ..> Mastery : updates
    BKTEngine ..> Attempt : reads
    
    PolicyEngine ..> Item : selects
    PolicyEngine ..> Mastery : reads
    PolicyEngine ..> Attempt : analyzes
    
    HintService ..> Item : generates_from
    
    %% Notes for clarity
    note for Student "Core user entity with\nauthentication and metadata"
    note for Mastery "Probabilistic knowledge state\n(0.0 - 1.0 per concept)"
    note for BKTEngine "Bayesian Knowledge Tracing\nimplementation"
```

#### Sequence Diagram: Student Answers Question

```mermaid
sequenceDiagram
    participant S as Student
    participant R as Routes
    participant P as Policy
    participant B as BKT
    participant DB as Database
    
    S->>R: POST /submit (answer)
    R->>DB: get_item_by_id(item_id)
    DB-->>R: Item
    R->>R: validate_answer(student_ans, correct_ans)
    
    alt Answer Correct
        R->>R: is_correct = True
    else Answer Incorrect
        R->>R: is_correct = False
    end
    
    R->>DB: create_attempt(student_id, item_id, is_correct)
    DB-->>R: Attempt
    
    R->>DB: get_mastery_dict(student_id)
    DB-->>R: mastery_dict
    
    R->>B: update_mastery_from_attempt(mastery_dict, concepts, is_correct)
    B->>B: bkt_update(p_know, is_correct)
    B-->>R: updated_mastery_dict
    
    R->>DB: save_mastery_updates(updated_mastery_dict)
    DB-->>R: success
    
    R->>P: choose_next_item(items, updated_mastery)
    P->>P: filter_by_prereqs(items, mastery)
    P->>P: calculate_need_scores(filtered, mastery)
    P-->>R: next_item
    
    R-->>S: JSON(feedback, solution, next_problem)
```

#### Use Case Diagram

```mermaid
graph LR
    Student((Student))
    
    subgraph "AlebrAI"
        direction TB
        UC1[Practice Problems]
        UC2[Request Hints]
        UC3[View Progress]
        UC4[View Analytics]
        space1[ ]
        UC5[Upload Problem CSV]
        UC6[Add/Edit Problems]
        space2[ ]
        UC7[Manage Students]
        UC8[Register Account]
        UC9[Login/Logout]
    end
  
    Teacher((Teacher))
    space3[ ]
    space4[ ]
    Admin((Admin))
    
    Student --> UC1
    Student --> UC2
    Student --> UC3
    Student --> UC4
    Student --> UC8
    Student --> UC9
    
    Teacher --> UC5
    Teacher --> UC6
    Teacher --> UC4
    Teacher --> UC9
    
    Admin --> UC7
    Admin --> UC5
    Admin --> UC6
    Admin --> UC9
    
    UC1 -.includes.-> UC9
    UC2 -.extends.-> UC1
    UC4 -.includes.-> UC9
    
    style space1 fill:none,stroke:none
    style space2 fill:none,stroke:none
    style space3 fill:none,stroke:none
    style space4 fill:none,stroke:none
```

#### System Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        Browser[Web Browser]
    end
    
    subgraph "Application Layer"
        Flask[Flask App - routes.py]
        Auth[Authentication - auth.py]
        Static[Static Files/Templates]
    end
    
    subgraph "Business Logic Layer"
        BKT[BKT Engine - bkt.py]
        Policy[Policy Engine - policy.py]
        Services[Services - services.py]
        Feedback[Feedback Generator - feedback.py]
    end
    
    subgraph "Data Layer"
        Models[SQLAlchemy Models - models.py]
        DB_Utils[DB Utilities - db.py]
        CSV_Loader[CSV Loader - csv_loader.py]
    end
    
    subgraph "Persistence Layer"
        Database[(SQLite Database)]
    end
    
    Browser <-->|HTTP| Flask
    Flask --> Auth
    Flask --> Static
    Flask --> BKT
    Flask --> Policy
    Flask --> Services
    Flask --> Feedback
    
    BKT --> Models
    Policy --> Models
    Services --> Models
    Feedback --> Models
    
    Models --> DB_Utils
    CSV_Loader --> DB_Utils
    DB_Utils --> Database
```

### Data Modeling

Our data model is designed around the core entities in an educational system with special attention to tracking knowledge state:

#### **Entity Relationship Design**

**Core Entities**:

1. **Student** (User accounts)
   - Stores authentication credentials (username/password)
   - Tracks account metadata (name, creation date, admin flag)
   - **Design choice**: Simple username/password auth for MVP; production would use hashed passwords + OAuth

2. **Item** (Problems/Questions)
   - Stores problem content (prompt, answer, solution, hints)
   - **Key design choice**: Comma-separated concepts/prerequisites as strings rather than normalized tables
     - **Rationale**: Simplifies querying and reduces joins for a small-scale system
     - **Trade-off**: Less flexible than many-to-many relationship tables, but faster for our use case

3. **Attempt** (Student-Item Interactions)
   - **Design choice**: Immutable transaction log
   - Records correctness, time, hints used, timestamp
   - **Rationale**: Preserves complete history for analytics and debugging

4. **Mastery** (Knowledge State)
   - **Unique design**: Stores probabilistic knowledge (0.0 - 1.0) per concept per student
   - **Design choice**: Separate table rather than JSON field in Student
     - **Rationale**: Enables efficient querying and indexing by concept

#### **Relationship Cardinalities**

- Student → Attempt: **One-to-Many** (one student, many attempts)
- Student → Mastery: **One-to-Many** (one student, many concepts)
- Item → Attempt: **One-to-Many** (one item, attempted by many students)

#### **Database Schema Diagram**

```mermaid
erDiagram
    STUDENT ||--o{ ATTEMPT : makes
    STUDENT ||--o{ MASTERY : has
    ITEM ||--o{ ATTEMPT : receives
    
    STUDENT {
        int id PK
        string username UK
        string password
        string firstname
        string lastname
        datetime created_at
        bool is_admin
    }
    
    ITEM {
        int id PK
        text prompt
        string answer
        string concepts
        string prereqs
        float difficulty
        text hint1
        text hint2
        text solution
    }
    
    ATTEMPT {
        int id PK
        int student_id FK
        int item_id FK
        bool correct
        float time_sec
        int hints_used
        datetime ts
    }
    
    MASTERY {
        int id PK
        int student_id FK
        string concept
        float p_mastery
    }
```

#### **Data Flow for Knowledge Tracking**

1. **Initial State**: New student starts with no mastery records
2. **First Attempt**: When student answers first problem on new concept:
   - System creates Mastery record with default p_mastery = 0.3 (configurable in `constants.py`)
3. **Update Flow**: After each attempt:
   - Retrieve current mastery dictionary from Mastery table
   - Call `bkt_update()` for each concept in the problem
   - Persist updated probabilities back to Mastery table
4. **Query Optimization**: Mastery records are loaded once per session and cached

#### **Design Alternatives Considered**

**Alternative 1: JSON Field for Mastery**
- Store all concept masteries as JSON in Student table
- **Rejected because**: Cannot efficiently query "all students with low mastery in concept X"

**Alternative 2: Normalized Concept Tables**
- Create separate Concept table with many-to-many relationships
- **Rejected because**: Over-engineering for current scale; concepts are strings, not complex entities

**Alternative 3: NoSQL (MongoDB)**
- Use document database for flexible schema
- **Rejected because**: Team familiarity with SQL, BKT benefits from relational guarantees

---

## 1.3 Machine Learning Component

### Task Being Solved

Our machine learning component addresses the **knowledge estimation problem**: determining, in real-time, the probability that a student has mastered each mathematical concept based on their pattern of correct and incorrect responses.

**Formal Problem Statement**:
Given:
- A student's sequence of attempts on problems
- Each problem's associated concepts
- Correctness of each attempt

Predict:
- Current probability P(mastered | attempts) for each concept
- Adapt problem selection to optimize learning efficiency

### Why Machine Learning?

We chose to use a machine learning algorithm (specifically Bayesian Knowledge Tracing) for this task because:

1. **Uncertainty Quantification**: Student knowledge is inherently probabilistic. A student might guess correctly or slip up on a known concept. BKT explicitly models this uncertainty.

2. **Real-Time Adaptation**: Traditional rule-based systems (e.g., "3 correct answers → mastered") cannot handle:
   - Guess vs. actual knowledge
   - Partial mastery
   - Forgetting over time
   - Concept interdependencies

3. **Principled Probabilistic Reasoning**: BKT uses Bayes' theorem to optimally update beliefs given evidence, rather than arbitrary thresholds.

4. **Personalization**: Each student's knowledge model is independent, allowing truly individualized learning paths.

5. **Educational Research Validation**: BKT has been extensively validated in real intelligent tutoring systems (e.g., Cognitive Tutor, ASSISTments) with proven learning gains.

**Alternative Approaches Rejected**:

| Approach | Why Rejected |
|----------|--------------|
| Rule-based (e.g., "3 correct → pass") | Cannot model guess/slip, overly rigid |
| Deep Learning (LSTM/Transformer) | Data-hungry (we have limited data), black-box, overkill for problem size |
| Collaborative Filtering | Requires large user base, doesn't model knowledge state |
| Item Response Theory (IRT) | Focuses on item difficulty calibration, not knowledge tracing over time |

### Machine Learning Algorithm: Bayesian Knowledge Tracing (BKT)

#### Algorithm Overview

Bayesian Knowledge Tracing is a **Hidden Markov Model (HMM)** that models each concept's knowledge state as a latent binary variable:
- **Latent State**: Known (K) or Unknown (¬K)
- **Observable**: Correct (C) or Incorrect (¬C) responses

#### Core Parameters

Our implementation uses these tuned parameters (defined in `constants.py`):

```python
BKT_GUESS = 0.20   # P(correct | not knowing) - probability of lucky guess
BKT_SLIP = 0.10    # P(incorrect | knowing) - probability of careless mistake
BKT_LEARN = 0.15   # P(transition to knowing) - learning rate per attempt
DEFAULT_INITIAL_MASTERY = 0.30  # Prior probability of knowing
```

**Parameter Justification**:
- **GUESS = 0.20**: With 4 multiple-choice options, pure guessing gives 0.25; we adjust down slightly assuming students eliminate obviously wrong answers
- **SLIP = 0.10**: Conservative slip rate; knowing students make mistakes ~10% due to carelessness
- **LEARN = 0.15**: Each practice attempt provides ~15% chance of transitioning from ¬K → K
- **Initial = 0.30**: Students start with some baseline knowledge from prior education

#### Mathematical Formulation

**Posterior Update (after observing response)**:

If student answers **correctly**:
```
P(K | C) = [P(K) × (1 - slip)] / [P(K) × (1 - slip) + (1 - P(K)) × guess]
```

If student answers **incorrectly**:
```
P(K | ¬C) = [P(K) × slip] / [P(K) × slip + (1 - P(K)) × (1 - guess)]
```

**Learning Transition**:
```
P(K_next) = P(K_current) + (1 - P(K_current)) × learn_rate
```

#### Implementation Details

**Code Location**: `src/bkt.py`

**Key Function**: 
```python
def bkt_update(p_know: float, correct: bool, g=0.20, s=0.10, t=0.15) -> float:
    # 1. Compute posterior after observing response
    if correct:
        numerator = p_know * (1 - s)
        denominator = p_know * (1 - s) + (1 - p_know) * g
    else:
        numerator = p_know * s
        denominator = p_know * s + (1 - p_know) * (1 - g)
    
    posterior = numerator / denominator if denominator > 0 else p_know
    
    # 2. Apply learning transition
    updated = posterior + (1 - posterior) * t
    
    # 3. Safety: cap maximum change to prevent instability
    change = updated - p_know
    if abs(change) > MAX_CHANGE_PER_UPDATE:  # 0.25
        updated = p_know + (0.25 if change > 0 else -0.25)
    
    # 4. Ensure bounds [0, 1]
    return max(0.0, min(1.0, updated))
```

**Stability Enhancement**:
- We add `MAX_CHANGE_PER_UPDATE = 0.25` to prevent dramatic jumps from single responses
- This smooths the learning curve and prevents overfitting to recent attempts

#### Integration with Adaptive Policy

The BKT output (mastery probabilities) directly drives our adaptive policy in `policy.py`:

1. **Prerequisite Gating**: Problems require P(prerequisite) ≥ 0.60
2. **Need Scoring**: Problems on low-mastery concepts get higher priority
3. **Difficulty Matching**: Target problems near student's mastery level
4. **Advancement Detection**: Student advances when P(concept) ≥ 0.80 for MIN_ATTEMPTS

#### Validation and Testing

**Unit Tests** (`tests/test_bkt.py`):
- Probability bounds: Output always in [0, 1]
- Monotonicity: Correct answers increase mastery, incorrect decrease
- Learning effect: Multiple correct answers → convergence toward 1.0
- Guess/slip handling: Prevents over-interpretation of single responses

**Empirical Validation**:
- Tested on sample student data
- Confirmed mastery curves match expected learning patterns
- Verified no numerical instabilities (division by zero, NaN)

#### Advantages of BKT for Our Use Case

1. **Data Efficiency**: Works with small amounts of data per student (critical for new users)
2. **Interpretability**: Parameters have clear educational meaning
3. **Real-Time**: Updates instantly after each response
4. **Proven**: Decades of research backing in ITS literature
5. **Lightweight**: No GPU required, runs in milliseconds


---

## Summary of Design Decisions

| Decision | Chosen Approach | Rationale |
|----------|----------------|-----------|
| **Architecture** | Modular Monolith | Testable modules, simple deployment |
| **Framework** | Flask + SQLAlchemy | Team familiarity, rapid development |
| **ML Algorithm** | Bayesian Knowledge Tracing | Proven, interpretable, data-efficient |
| **Data Model** | Relational (SQLite) | Strong consistency, team familiarity |
| **Frontend** | Server-side rendering | Simplicity, SEO, no SPA overhead |
| **Hint Strategy** | Progressive (2 hints + solution) | Scaffolding pedagogy |
| **Content Management** | CSV upload or Web form | Teacher-friendly, version-controllable |

Our design successfully balances academic rigor (BKT algorithm, principled architecture) with practical constraints (semester timeline, team size, deployment simplicity). The resulting system delivers on our core promise: **truly adaptive, intelligent tutoring powered by Bayesian knowledge estimation**.