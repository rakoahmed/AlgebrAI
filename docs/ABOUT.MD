## **AlgebrAI - Intelligent Tutoring System Overview**

This project is a an **Adaptive Math Tutoring System** built with Python (Flask) that uses **Bayesian Knowledge Tracing (BKT)** to personalize learning experiences for students.

### **Architecture & Structure**

**Core Application:**
<mcfile name="app.py" path=".../project-setup-group9/app.py"></mcfile> - Simple Flask entry point using application factory pattern
<mcfolder name="src/" path=".../project-setup-group9/src"></mcfolder> - Main application package containing all business logic

**Key Dependencies:**
- Flask 3.0.0 for web framework
- SQLAlchemy 2.0.23 for database ORM
- Bootstrap 5.3.0 for responsive UI
- Pytest for testing

### **Core Intelligence - Bayesian Knowledge Tracing**

The heart of this system is the <mcfile name="bkt.py" path=".../project-setup-group9/src/bkt.py"></mcfile> module implementing BKT with these parameters:
- **Guess (20%)**: Probability of correct answer without knowing concept
- **Slip (10%)**: Probability of incorrect answer despite knowing concept  
- **Learn (15%)**: Learning rate per practice attempt

***Note: the above percentages are subject to change during experiments and dubugging***

The <mcsymbol name="bkt_update" filename="bkt.py" path=".../project-setup-group9/src/bkt.py" startline="8" type="function"></mcsymbol> function continuously updates student knowledge probabilities based on their responses.

### **Adaptive Problem Selection**

The <mcfile name="policy.py" path=".../project-setup-group9/src/policy.py"></mcfile> module implements intelligent tutoring policies:

1. **Prerequisite Checking**: Ensures 60% (percentage is subject to change) mastery of prerequisite concepts
2. **Need Scoring**: Prioritizes concepts with lower mastery levels
3. **Difficulty Optimization**: Targets problems near 0.5 difficulty (subject to change & improvement)
4. **Anti-repetition**: Avoids serving the same problem consecutively (still in improvements)

### **Data Models**

<mcfile name="models.py" path=".../project-setup-group9/src/models.py"></mcfile> defines four main entities:
- **Student**: User accounts with relationships to attempts and mastery
- **Item**: Math problems with concepts, prerequisites, difficulty, and hints
- **Attempt**: Student responses with timing and hint usage tracking
- **Mastery**: Concept-level knowledge probabilities per student

### **User Interface**

**Templates** (<mcfolder name="templates/" path=".../project-setup-group9/src/templates"></mcfolder>):
- **Base Template**: Modern Bootstrap design with gradient navbar and SVG icons
- **Practice Page**: Main learning interface with problem display, hint system, and progress visualization
- **Analytics (formerly "Dashboard")**: Student progress overview with mastery charts
- **Admin Interface**: CSV upload for problem management

**Styling**: Custom CSS with modern gradients, smooth transitions, and responsive design

### **User Flow**

1. **Login**: Simple username-only authentication (creates account if new)
2. **Practice**: System selects optimal next problem based on BKT analysis
3. **Feedback**: Real-time response processing with mastery updates
4. **Hints**: Progressive hint system (2 levels per problem)
5. **Progress**: Visual mastery tracking with advancement criteria (80% threshold) (threshold is also subject to change)

### **Problem Management**

Problems are loaded from CSV files with this structure:
```
id,prompt,answer,concepts,prereqs,difficulty,hint1,hint2,solution
```

this sample data covers basic arithmetic (addition/subtraction, multiplication/division, linear equations) with progressive difficulty levels.

### **Testing Strategy**

Comprehensive test suite covering:
- **BKT Algorithm**: Probability bounds, monotonicity, learning effects
- **Policy Logic**: Prerequisite checking, need scoring, item selection
- **Routes**: HTTP endpoints and user interactions

### **Requirements Compliance**

this system addresses a lot of the 106 requirements from the specification, including:
- Multi-user support with role-based access (Admin needs to go on a seperate page to access the admin interface soon!)
- Adaptive problem selection and difficulty adjustment
- Progress tracking and session persistence
- Hint system and step-by-step solutions
- CSV-based content management
- Real-time feedback and validation


### **Tech stack**

- **Database**: SQLite with SQLAlchemy ORM for development
- **Session Management**: Flask sessions for user state
- **Error Handling**: Flash messages for user feedback
- **Security**: ____________ (to be implemented!)
- **Performance**: Efficient database queries with relationship loading

        