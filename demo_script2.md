# AlgebrAI Demo Script (10 minutes total)


## Pre‑Demo Checklist (30–60 seconds)
- Start the app: `python app.py` and open `http://127.0.0.1:8080/`.
- Use a fresh demo account like `demo_user` to avoid prior mastery affecting results.
- Confirm data exists: practice items load, hint button appears, and `/analytics` renders.
- Optional: keep a second tab logged in as `student6` to show an account with existing activity if needed.

---

## 0:00–0:45 — Intro and Goals
- Spoken: “We’ll show three smart features in AlgebrAI: how it adapts using BKT, how hints support learning, and how analytics summarize progress. I’ll interact like a student, narrating what the system does.”

---

## 0:45–3:00 — Smart Feature #1: BKT‑Driven Adaptation on Practice Page

### Stage Directions
1. Log in with username `demo_user` (on `/login`).
2. Land on `/practice`. Point out the problem prompt, answer field, and hint button.
3. Do one incorrect attempt first; then a correct attempt. Then a short streak of 2 correct answers.

### What To Say
- “This page uses Bayesian Knowledge Tracing to update my concept mastery after each attempt.”
- “I’ll intentionally get this first question wrong to simulate learning in progress.”
- Submit a clearly wrong answer; then say: “The app records an attempt and lowers the probability I’ve mastered this concept.”
- “Now I’ll answer correctly.” Submit the correct answer.
- “Behind the scenes, BKT updates mastery upward. You’ll see immediate feedback (e.g., success message) and the tutor will pick an appropriate next item to practice.”
- “I’ll do two more correct answers in a row to show how a streak and rising mastery look.” Submit two correct attempts.

### What The Audience Sees
- Flash messages that acknowledge correctness and encouragement; occasional milestone lines for concepts crossing thresholds.
- The next problem chosen without repeating the last one (session remembers it) and aligned to current mastery state.
- If opening the progress area on practice (concept list), mastery percentages should start low and increase incrementally.

### Smart Claim (tie to code)
- “Updates happen in `its/routes.py` using BKT (`bkt_update`) and get persisted per concept; selection of the next item considers mastery and attempt counts. That’s what makes it adaptive rather than static.”

---

## 3:00–5:00 — Smart Feature #2: Smart Hints (Learner Support)

### Stage Directions
1. On the current practice problem, click the hint button once.
2. If still uncertain, click hint again (it escalates: first guidance, then more detail; optionally a solution after multiple requests).
3. Answer the question correctly.

### What To Say
- “Hints are designed to guide—not give away answers immediately. The first hint focuses on approach. If I need more, I can request another; the system escalates detail so I can learn step by step.”
- “Even though our base hints are stored in the CSV, the UI and flow assume intelligent hinting: context-aware and tiered. We’ve shaped the experience so students receive progressive support, and we can plug in smarter generation later.”
- “After using hints, notice the feedback acknowledges help used and still celebrates correctness—encouraging behavior that leads to mastery.”

### What The Audience Sees
- Hint text appears inline; after multiple clicks, guidance becomes more explicit.
- Feedback messages reflect hint usage and correctness.

### Smart Claim (tie to code)
- “The route `POST /hint` combines base hint lookup with a friendly rewrite, aligning the experience with an intelligent tutor. The submit flow flashes targeted messages via `feedback.py`.”

---

## 5:00–7:30 — Smart Feature #3: Learning Analytics (Dashboard of Progress)

### Stage Directions
1. Navigate to `/analytics` from the navbar.
2. Point to three blocks: Performance Overview, AI Insights, and Mastery Progress.
3. Scroll to Recent Activity and Smart Recommendations.

### What To Say
- “Analytics summarizes everything the tutor learns about the student.”
- “Performance Overview shows overall accuracy and streaks.”
- “AI Insights describes learning pattern and progress trend computed from recent vs. older attempts.”
- “Mastery Progress uses color thresholds to convey mastery—red at low levels, orange/yellow mid, and green high. Bars and badges update as BKT changes mastery.”
- “Recent Activity is a timeline of attempts with correctness, timing, and hints used.”
- “Smart Recommendations suggest focus areas based on low‑mastery concepts.”

### What The Audience Sees
- A clean summary page with adaptive color cues on mastery.
- Trend badge (Improving/Stable/Declining) based on recent windowed accuracy.
- Activity items with timestamps and hint counts.

### Smart Claim (tie to code)
- “`its/routes.py` calculates analytics, including trend from recent vs older attempts. The ‘Mastery Progress’ card uses thresholds for visual clarity. This page helps teachers and students make decisions fast.”

---

## 7:30–8:00 — Wrap‑Up
- “You’ve seen three smart aspects: adaptive BKT practice, tiered hints, and analytics summarizing progress. Combined, these drive learning momentum and confidence.”

---

## 8:00–10:00 — Q&A (Prepared Answers)
- “How does BKT update mastery?” → “On each attempt, BKT raises or lowers per‑concept mastery, and item selection adapts accordingly.”
- “Are hints generated by AI?” → “Today they’re CSV‑based with a smart escalation flow; the design supports plugging in generation for richer context.”
- “What defines the analytics trend?” → “Recent 5 vs older 5 attempts accuracy; thresholds decide improving/stable/declining.”
- “Can teachers tune mastery thresholds?” → “Yes, thresholds are configurable; the app already uses conventional cutoffs (e.g., 80% mastery).”
- “How do colors map to mastery?” → “Red for low, orange/yellow for mid, green for high; it matches intuitive progress cues.”

---

## Contingencies and Tips
- If items are missing, visit Admin to confirm CSV upload or use an existing user with attempts.
- If mastery looks flat, switch to a previously active user (e.g., `student6`) to showcase analytics with richer data.
- If time runs short, prioritize showing one incorrect, one correct, a hint, and the analytics page.
- Keep narration focused on student experience: seeing feedback, seeing mastery move, and seeing insights that inform next steps.