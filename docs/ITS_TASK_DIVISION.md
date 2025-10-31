Team Member Roles (7 people):
Rako – Project Architect | Tech Lead | Code reviewer
● Focus: High-level architecture decisions, code reviews, integration
● Tasks:
○ Refine the core Bayesian Knowledge Tracing (BKT) algorithm
○ Oversee integration between backend, frontend, and database layers
○ Conduct final system testing and validation
● Time: ~30% coding, 70% coordination/reviews
Mann, Ritwij, Ekansh, Matthew — Content Management Developers (4 People)
● Requirements: #12, #14, #35, #36 (admin features, content upload)
● Tasks:
○ Implement Concepts Page and Tutorial Page
○ Extend the Admin Panel for in-app problem management
○ Maintain and test problem set consistency in CSV and database
● Estimated: TBD
● Details:
1. Concepts Page
● Add a new page titled “Concepts” accessible from the navigation bar.
● On this page, display individual concepts such as Addition, Subtraction,
Multiplication, Division, Geometry, etc.
● When a user clicks on a specific concept, redirect them to a filtered version of the
Practice page, where only problems related to that concept appear (no mixed
questions).
● Include navigation options:
○ A button labelled “⇐ Back to Concepts” to return to the main concepts
page.
○ A button labelled “Exit” to return to the dashboard.
2. Tutorial Page
● Create a new page called “Tutorial” where users can actively learn specific
concepts.
● Each concept (e.g., Addition) should include different difficulty tiers:
○ Single-digit addition
○ Multiple-digit addition
○ Similar breakdowns for other operations
● How you design and implement the tutorial is up to you (it can include interactive
steps, visuals, or examples).
● The goal is to provide a place where users can learn before practising—not just
answer questions.
3. Admin Panel Enhancements
● Extend the current Admin Panel so that admins can add or remove individual
problems directly from a UI, not just upload via CSV.
● Keep the same headers as the CSV (id, prompt, answer, concepts, prereqs,
difficulty, hints, solution).
● Add functionality for the admin to choose between:
○ Loading problems from an uploaded CSV file.
○ Loading problems entered through the Admin UI.
● When admins enter new problems via UI, hitting “Save Problems” should
automatically generate or overwrite the existing /data/items.csv.
● Add a section for Student Management, where the admin can view all registered
students along with their IDs.
Summary:
The main objective for your group is to make the system’s learning content more
dynamic and organized. Users should be able to:
1. Select a concept to focus on.
2. Learn it through tutorials.
3. Practise it through the concept-specific quiz.
4. Admins should easily manage problems and students through a user-friendly
panel.
Mann & Ritwij – Frontend/UI Developers (2 people)
● Requirements: #67 (font sizes), #74 (high contrast), #85 (backgrounds)
● Tasks:
○ Maintain UI/UX consistency across all pages
○ Improve responsiveness and accessibility (mobile-friendly). You have to make
sure responsiveness stays consistent while new UIs are added by others
○ Add kid-friendly interactions (success badges, messages, or gentle animations)
● Estimated: TBD
● Details:
○ Ensure consistent colour palettes, button styles, and layout spacing.
○ Verify accessibility compliance (contrast ratios, text scaling).
Focus on user experience suitable for Grade 6 learners, engaging but simple.
Matthew & Cameron — Testing & Observation (2 people)
● Tasks:
○ Expand test coverage and conduct integration testing across the app.
○ Identify, report, and fix major bugs related to the Bayesian Knowledge Tracing
(BKT) algorithm and item selection logic.
○ Continuously test user-facing behaviour and performance of the “Practice”
feature.
● Focus: Improving BKT’s performance & fixing its Bugs
● Estimated: TBD
● Details:
Your main responsibility is to thoroughly test the application to ensure that the adaptive
tutoring system behaves as expected. Specifically, you should:
● Deep dive into how its/bkt.py and its/policy.py work.
● Use the web app’s “Practice” page to observe and document any abnormal
behaviours in problem selection.
Key Testing Objectives:
1. Problem Distribution:
○ Some problems in our problem bank (data/items.csv) rarely or never
appear (e.g., tough linear equation problems near the end of the file).
○ Investigate why this happens and determine whether it’s due to
algorithmic bias or data weighting.
2. Problem Repetition:
○ Occasionally, the system repeats the same two problems in a loop, even
though we’ve implemented functions to avoid this.
○ Identify which functions (e.g., in policy.py or session tracking) are failing
and propose targeted fixes.
3. Algorithm Behaviour:
○ Each time a problem is answered, analyze how mastery probabilities
change in the database.
○ Determine if the BKT updates are behaving realistically (i.e., mastery
increases with correct answers and decreases slightly with wrong ones).
Workflow:
● Continuously test by creating new user accounts (fresh starts) to observe how
problem progression evolves.
● Record your findings in a shared Trello report that includes:
○ The issue observed.
○ Hypothesis on why it’s happening.
○ Code section(s) affected.
○ Proposed fix or next steps.
● Once you implement a fix, test thoroughly on your local branch before pushing.
● Push changes only to your own remote branches.
Never push directly to the main repository.
Goal:
Provide ongoing quality assurance and make sure that every system update improves, not
breaks, the adaptive learning experience.
Daniel – Authentication | Security Lead | Code reviewer (1 person)
● Requirements: #5, #6, #7, #9, #16, #17 (user management & security)
● Tasks: Role-based access, password security, session management
● Estimated: TBD
● Details:
Feature: User Authentication System
1. Overview
Implement a complete login and signup system that differentiates between User and
Admin accounts. The system should include authentication, password-based login,
role-based access, and proper UI navigation flow.
2. Roles
● Regular User: Can sign up, log in, and access the main app features (but not
Admin features).
● Admin: Has a pre-created account by the superadmin (us, the programmers) and
can log in only through the Admin Login option. Admins have access to an extra
tab called “Admin” in the navigation bar.
3. Functional Requirements
3.1. Login Page
● Default landing page on website load.
● Contains:
○ Two buttons:
■ User Login
■ Admin Login
○ Corresponding login forms are displayed based on which button is
selected.
User Login Form
● Fields:
○ Username
○ Password
● Buttons:
○ Login
○ Beneath the form, show a text:
“Don’t have an account? Sign up.”
→ Clicking “Sign up” navigates to the Sign Up page.
Admin Login Form
● Fields:
○ Username
○ Password
● Buttons:
○ Login
● Below the form, display this static text (non-clickable):
“If you’re looking to create an admin (teacher/parent/guardian) account, please
contact the administrators at [rako@uoguelph.ca OR another email].”
3.2. Sign Up Page
● Accessible only through the “Don’t have an account? Sign up.” link.
● Fields:
○ First Name
○ Last Name
○ Username
○ Password
○ Confirm Password
● Buttons:
○ Sign Up
○ Beneath form:
“Already have an account? Log in.” (link navigates back to login page)
● Validation:
○ Password and Confirm Password must match.
○ Username must be unique.
3.3. Navigation Bar Behaviour
● After user login:
○ Navbar should show general app sections.
○ Hide or disable the “Admin” tab.
● After admin login:
○ Navbar should include an Admin tab that links to the Admin Dashboard.
4. Admin Dashboard
● Accessible only to logged-in Admin users.
● Functionality (for now):
○ Page with a form or upload button to “Add New Problems”.
○ Simple placeholder UI is sufficient if the backend is not yet implemented.
5. Example Flow:
1. Visitor lands on site → sees login page.
2. Chooses User Login → enters credentials.
3. If no account → clicks “Sign Up” → fills form → redirected back to login after
success.
4. Chooses Admin Login → enters admin credentials → gains access to Admin
Dashboard.
5. Regular users never see the Admin tab.
