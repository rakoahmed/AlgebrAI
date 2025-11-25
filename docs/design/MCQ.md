# Multiple-Choice Practice (MCQ) — Implementation Notes

This document walks through how the new multiple-choice question (MCQ) flow works on the practice page: what changed, how the pieces fit together, and what to keep in mind when maintaining or extending it.

## Overview

- Adds an **Answer Mode** toggle (MCQ / Typing) in `practice.html`, letting users switch between radio buttons and a free-response text field. The default is MCQ.
- Dynamically builds answer options per item using `generate_multiple_choice_options()`.
- The `/submit` endpoint works exactly as before—same string and numeric comparison logic.

## Files Changed

- **`src/services.py`**
  - Adds `generate_multiple_choice_options(item, num_options=4)` plus number-formatting helpers.
- **`src/routes.py`**
  - In `practice()`, calls the option generator and passes the result into the template.
- **`src/templates/practice.html`**
  - Swaps the single text input for a list of radio buttons named `answer`.

## Request Flow

1. User goes to `/practice`.
2. `practice()` loads items, mastery state, and selects a `next_item` via `choose_next_item()`.
3. `generate_multiple_choice_options(next_item)` returns 4 options (1 correct, 3 distractors), then shuffles them.
4. The template renders the options as radio buttons; the user’s choice is submitted as `answer` to `/submit`.
5. `submit_answer()` compares the submitted answer against `item.answer`:
   - First, a case-insensitive string comparison.
   - If that fails, a numeric comparison with tolerance `0.001`.
6. The attempt is logged, mastery is updated through BKT (`update_mastery_from_attempt()`), and the cycle continues.

## Option Generation Details

Function: **`src/services.py::generate_multiple_choice_options(item, num_options=4)`**

- Reads the canonical answer from `item.answer`.
- If the answer is numeric:
  - Produces nearby numeric distractors (±1, ±2, ±0.5, etc.).
  - Formats numbers cleanly (e.g., `5` instead of `5.0`).
- If the answer is text:
  - If the text contains numbers, creates variants with ±1 number substitutions.
  - Adds general-purpose distractors like “Not enough information” or “No solution.”
- Shuffles the final list and trims to `num_options`.

**Notes**

- The numeric-formatting logic ensures comparisons still work: e.g., a correct answer of `5.0` matches a displayed option `5`.
- Options are plain strings—no IDs or metadata needed.

## Template Changes

File: **`src/templates/practice.html`**

- Replaces the old text box with a set of radio inputs:
  - Name: `answer`
  - Value: option text
  - The first radio includes `required` to enforce a selection.
- The hint UI, timer, and progress bar are unchanged.

### Answer Mode Toggle (MCQ / Typing)

- UI: A small two-button toggle labeled **Answer mode**, switching between **MCQ** and **Typing**.
  - A hidden input (`answer_mode`) stores either `mcq` or `text` for analytics/debugging.
  - Two markup blocks:
    - `mcq-block`: the radio options
    - `text-block`: a single text input (hidden by default; MCQ is initially visible)

#### JavaScript behaviour

- `setAnswerMode(mode)` flips visibility and `required` attributes:
  - **MCQ mode:** show radios, hide text; mark radios `required`.
  - **Typing mode:** show text, hide radios; mark text input `required`.
- The active toggle button gets `.active`.
- On page load, the mode initializes to MCQ.

#### Submission

- **MCQ mode:** posts `answer=<selected option>`.
- **Typing mode:** posts `answer=<user text>`.
- The backend doesn’t need special handling for modes; the existing string/numeric comparison logic handles both.

#### Accessibility

- Radios are keyboard- and screen-reader-friendly.
- The text input inherits an appropriate `aria-label`.
- Active states on toggle buttons are visually clear.

## Correctness Checking

File: **`src/routes.py::submit_answer()`**

- Compares `user_answer` to `item.answer` using a case-insensitive string check.
- If they don’t match, falls back to a numeric comparison (`float(...)`) with tolerance `0.001`.
- This supports both numeric and textual answers, including cases where formatting differs (`5` vs. `5.0`).