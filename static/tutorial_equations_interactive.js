/**
 * Interactive Equations Tutorial - JavaScript Module
 * Provides engaging, zyBooks-style interactivity for grade 6 students
 */

// ==================== STATE MANAGEMENT ====================
const EquationsTutorialState = {
    currentActivity: null,
    completedActivities: new Set(),
    activityScores: {},
    totalActivities: 5,
    startTime: null,

    init() {
        const saved = localStorage.getItem('equations_tutorial_progress');
        if (saved) {
            const data = JSON.parse(saved);
            this.completedActivities = new Set(data.completed || []);
            this.activityScores = data.scores || {};
        }
        this.startTime = Date.now();
        this.updateProgressBar();
    },

    completeActivity(activityId, stars = 3) {
        this.completedActivities.add(activityId);
        this.activityScores[activityId] = stars;
        this.save();
        this.updateProgressBar();
    },

    save() {
        const data = {
            completed: Array.from(this.completedActivities),
            scores: this.activityScores
        };
        localStorage.setItem('equations_tutorial_progress', JSON.stringify(data));
    },

    updateProgressBar() {
        const percentage = (this.completedActivities.size / this.totalActivities) * 100;
        const progressBar = document.getElementById('tutorial-progress-bar');
        const progressText = document.getElementById('tutorial-progress-text');

        if (progressBar) {
            progressBar.style.width = `${percentage}%`;
            progressBar.setAttribute('aria-valuenow', percentage);
        }

        if (progressText) {
            progressText.textContent = `${this.completedActivities.size} / ${this.totalActivities} Activities Completed`;
        }
    },

    reset() {
        this.completedActivities = new Set();
        this.activityScores = {};
        localStorage.removeItem('equations_tutorial_progress');
        this.updateProgressBar();
    }
};

// ==================== BALANCE SCALE VISUALIZER ====================
class BalanceScale {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.leftSide = 5;
        this.rightSide = 5;
        this.attempts = 0;
        this.init();
    }

    init() {
        if (!this.container) return;
        this.createControls();
        this.renderScale();
    }

    createControls() {
        const controls = document.createElement('div');
        controls.className = 'balance-controls';
        controls.innerHTML = `
            <div class="instruction-text">
                <p><strong>Balance the scale!</strong> Make both sides equal.</p>
            </div>
            <div class="side-controls">
                <div class="control-group">
                    <label>Left Side:</label>
                    <input type="number" id="left-side" min="0" max="20" value="5" class="form-control">
                </div>
                <div class="equals-large">=</div>
                <div class="control-group">
                    <label>Right Side:</label>
                    <input type="number" id="right-side" min="0" max="20" value="5" class="form-control">
                </div>
            </div>
            <button class="btn btn-success" id="update-scale-btn">⚖️ Update Scale</button>
        `;
        this.container.appendChild(controls);

        const updateBtn = controls.querySelector('#update-scale-btn');
        updateBtn.onclick = () => this.updateScale();
    }

    renderScale() {
        let scaleArea = this.container.querySelector('.scale-area');
        if (!scaleArea) {
            scaleArea = document.createElement('div');
            scaleArea.className = 'scale-area';
            this.container.appendChild(scaleArea);
        }

        const diff = this.leftSide - this.rightSide;
        const balanced = diff === 0;

        scaleArea.innerHTML = `
            <div class="scale-visual ${balanced ? 'balanced' : diff > 0 ? 'left-heavy' : 'right-heavy'}">
                <div class="scale-beam"></div>
                <div class="scale-sides">
                    <div class="scale-pan left-pan">
                        <div class="weight-display">${this.leftSide}</div>
                        <div class="weight-visual">${'☐'.repeat(this.leftSide)}</div>
                    </div>
                    <div class="scale-fulcrum">△</div>
                    <div class="scale-pan right-pan">
                        <div class="weight-display">${this.rightSide}</div>
                        <div class="weight-visual">${'☐'.repeat(this.rightSide)}</div>
                    </div>
                </div>
            </div>
            <div class="balance-status ${balanced ? 'status-balanced' : 'status-unbalanced'}">
                ${balanced ? '✓ Balanced!' : diff > 0 ? '⬅ Left side heavier' : 'Right side heavier ➡'}
            </div>
        `;
    }

    updateScale() {
        this.leftSide = parseInt(document.getElementById('left-side').value) || 0;
        this.rightSide = parseInt(document.getElementById('right-side').value) || 0;

        this.renderScale();
        this.attempts++;

        if (this.leftSide === this.rightSide && this.attempts >= 2) {
            celebrateEqSuccess(3);
            EquationsTutorialState.completeActivity('balance_scale', 3);

            const activityCard = this.container.closest('.activity-card');
            if (activityCard) {
                activityCard.classList.add('activity-complete');
                const badge = activityCard.querySelector('.completion-badge');
                if (badge) {
                    badge.innerHTML = `<span class="stars">⭐⭐⭐</span>`;
                    badge.style.display = 'block';
                }
            }
        }
    }
}

// ==================== EQUATION SOLVER ====================
class EquationSolver {
    constructor(containerId, problems) {
        this.container = document.getElementById(containerId);
        this.problems = problems;
        this.currentProblem = 0;
        this.attempts = 0;
        this.hintsUsed = 0;
        this.correctAnswers = 0;
        this.init();
    }

    init() {
        if (!this.container) return;
        this.renderProblem();
    }

    renderProblem() {
        const problem = this.problems[this.currentProblem];
        this.currentProblemSolved = false;

        this.container.innerHTML = `
            <div class="practice-card">
                <div class="practice-header">
                    <span class="problem-counter">Equation ${this.currentProblem + 1} of ${this.problems.length}</span>
                </div>
                <div class="practice-content">
                    <h4 class="problem-text">${problem.equation}</h4>
                    <p class="solve-text">Solve for x:</p>
                    <div class="answer-section">
                        <div class="answer-wrapper">
                            <span class="answer-label">x =</span>
                            <input type="number"
                                   class="form-control answer-input"
                                   id="eq-practice-answer"
                                   placeholder="?"
                                   autocomplete="off">
                        </div>
                        <div class="button-group">
                            <button class="btn btn-success submit-answer" onclick="eqSolver.checkAnswer()">
                                ✓ Check Answer
                            </button>
                            <button class="btn btn-info hint-button" onclick="eqSolver.showHint()">
                                💡 Hint
                            </button>
                        </div>
                    </div>
                    <div class="hint-area" id="eq-hint-display" style="display: none;"></div>
                    <div class="feedback-area" id="eq-practice-feedback"></div>
                </div>
            </div>
        `;

        document.getElementById('eq-practice-answer').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.checkAnswer();
        });

        this.attempts = 0;
        this.hintsUsed = 0;
    }

    checkAnswer() {
        const input = document.getElementById('eq-practice-answer');
        const userAnswer = parseInt(input.value);
        const problem = this.problems[this.currentProblem];
        const feedback = document.getElementById('eq-practice-feedback');

        this.attempts++;

        if (isNaN(userAnswer)) {
            feedback.className = 'feedback-area feedback-warning';
            feedback.textContent = '⚠️ Please enter a number!';
            feedback.style.display = 'block';
            return;
        }

        if (userAnswer === problem.answer) {
            if (!this.currentProblemSolved) {
                this.correctAnswers++;
                this.currentProblemSolved = true;
            }

            const stars = this.attempts === 1 && this.hintsUsed === 0 ? 3 :
                this.attempts <= 2 && this.hintsUsed <= 1 ? 2 : 1;

            feedback.className = 'feedback-area feedback-success';
            feedback.innerHTML = `🎉 Correct! x = ${userAnswer} <span class="stars-inline">${'⭐'.repeat(stars)}</span>`;
            feedback.style.display = 'block';

            celebrateEqSuccess(stars);

            input.disabled = true;
            setTimeout(() => this.nextProblem(), 2000);

        } else {
            feedback.className = 'feedback-area feedback-error';
            feedback.innerHTML = `❌ Not quite! Try again.`;
            feedback.style.display = 'block';
            input.value = '';
            input.focus();
        }
    }

    showHint() {
        this.hintsUsed++;
        const problem = this.problems[this.currentProblem];
        const hintDisplay = document.getElementById('eq-hint-display');

        if (this.hintsUsed === 1) {
            hintDisplay.innerHTML = `💡 <strong>Hint:</strong> ${problem.hint1}`;
        } else if (this.hintsUsed === 2) {
            hintDisplay.innerHTML = `💡💡 <strong>More Help:</strong> ${problem.hint2}`;
        } else {
            hintDisplay.innerHTML = `💡💡💡 <strong>Solution:</strong> ${problem.solution}`;
        }

        hintDisplay.style.display = 'block';
    }

    nextProblem() {
        if (this.currentProblem < this.problems.length - 1) {
            this.currentProblem++;
            this.attempts = 0;
            this.renderProblem();
        } else {
            this.showCompletion();
        }
    }

    showCompletion() {
        const score = (this.correctAnswers / this.problems.length) * 100;
        const stars = this.correctAnswers;

        this.container.innerHTML = `
            <div class="completion-card">
                <h3>🎊 All Equations Solved!</h3>
                <div class="completion-stats">
                    <p>You got <strong>${this.correctAnswers}</strong> out of <strong>${this.problems.length}</strong> correct!</p>
                    <div class="stars-display">${'⭐'.repeat(stars)}</div>
                    <p class="score">Score: ${score.toFixed(0)}%</p>
                </div>
                <button class="btn btn-primary" onclick="eqSolver.restart()">🔄 Try Again</button>
            </div>
        `;

        EquationsTutorialState.completeActivity('equation_solver', stars);
        celebrateEqSuccess(stars);
    }

    restart() {
        this.currentProblem = 0;
        this.correctAnswers = 0;
        this.renderProblem();
    }
}

// ==================== CELEBRATION EFFECTS ====================
function celebrateEqSuccess(stars = 3) {
    createEqConfetti(stars * 30);
    playSuccessSound();
    flashScreen();
}

function createEqConfetti(count) {
    const colors = ['#6f42c1', '#6610f2', '#e83e8c', '#fd7e14', '#20c997', '#17a2b8'];

    for (let i = 0; i < count; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti-piece';
        confetti.style.left = Math.random() * 100 + 'vw';
        confetti.style.animationDelay = Math.random() * 0.5 + 's';
        confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        document.body.appendChild(confetti);

        setTimeout(() => confetti.remove(), 3000);
    }
}

function playSuccessSound() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = 800;
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    } catch (e) {
        // Audio not supported
    }
}

function flashScreen() {
    const flash = document.createElement('div');
    flash.className = 'screen-flash';
    document.body.appendChild(flash);

    setTimeout(() => flash.remove(), 500);
}

// ==================== INITIALIZATION ====================
let balanceScale, eqWalkthrough, eqSolver, twoStepSolver;

document.addEventListener('DOMContentLoaded', function () {
    EquationsTutorialState.init();

    // Activity 1: Balance Scale
    if (document.getElementById('balance-scale-activity')) {
        balanceScale = new BalanceScale('balance-scale-activity');
    }

    // Activity 2: Inverse Operations Walkthrough
    if (document.getElementById('eq-step-walkthrough-container')) {
        const steps = [
            {
                title: "What is an Equation?",
                content: `
                    <div class="explanation-box">
                        <p>An equation is like a <strong>balanced scale</strong>.</p>
                        <p>Both sides must be <strong>equal</strong>!</p>
                        <div class="example-visual">
                            <h6>Example:</h6>
                            <p style="font-size: 1.5rem;">x + 3 = 7</p>
                            <p>This means: "Some number plus 3 equals 7"</p>
                        </div>
                    </div>
                `
            },
            {
                title: "Understanding Inverse Operations",
                content: `
                    <div class="inverse-table">
                        <h6>Inverse operations undo each other!</h6>
                        <div class="inverse-pairs">
                            <div class="pair">
                                <span class="operation">Addition ➕</span>
                                <span class="reverse">↔️</span>
                                <span class="operation">Subtraction ➖</span>
                            </div>
                            <div class="pair">
                                <span class="operation">Multiplication ✖️</span>
                                <span class="reverse">↔️</span>
                                <span class="operation">Division ➗</span>
                            </div>
                        </div>
                    </div>
                `
            },
            {
                title: "Solving: x + 3 = 7",
                content: `
                    <div class="solution-steps">
                        <div class="step">
                            <div class="equation-line">x + 3 = 7</div>
                            <div class="explanation">We want to get x alone</div>
                        </div>
                        <div class="step">
                            <div class="equation-line">x + 3 − 3 = 7 − 3</div>
                            <div class="explanation">Subtract 3 from BOTH sides</div>
                        </div>
                        <div class="step final-step">
                            <div class="equation-line">x = 4 ✓</div>
                            <div class="explanation">Solution found!</div>
                        </div>
                    </div>
                `
            },
            {
                title: "Solving: 2x = 10",
                content: `
                    <div class="solution-steps">
                        <div class="step">
                            <div class="equation-line">2x = 10</div>
                            <div class="explanation">x is multiplied by 2</div>
                        </div>
                        <div class="step">
                            <div class="equation-line">2x ÷ 2 = 10 ÷ 2</div>
                            <div class="explanation">Divide BOTH sides by 2</div>
                        </div>
                        <div class="step final-step">
                            <div class="equation-line">x = 5 ✓</div>
                            <div class="explanation">Solution found!</div>
                        </div>
                    </div>
                `
            },
            {
                title: "Key Rule",
                content: `
                    <div class="key-rule-box">
                        <h4>⚖️ Golden Rule of Equations</h4>
                        <p><strong>Whatever you do to one side, you MUST do to the other!</strong></p>
                        <p>This keeps the equation balanced.</p>
                    </div>
                `
            }
        ];

        eqWalkthrough = {
            container: document.getElementById('eq-step-walkthrough-container'),
            steps: steps,
            currentStep: 0,
            renderStep: function () {
                const step = this.steps[this.currentStep];
                this.container.innerHTML = `
                    <div class="step-card">
                        <div class="step-header">
                            <span class="step-number">Step ${this.currentStep + 1} of ${this.steps.length}</span>
                            <div class="step-progress-dots">
                                ${this.steps.map((_, i) => `
                                    <span class="dot ${i < this.currentStep ? 'completed' : i === this.currentStep ? 'active' : ''}"></span>
                                `).join('')}
                            </div>
                        </div>
                        <div class="step-content">
                            <h5>${step.title}</h5>
                            <div class="step-visual">${step.content}</div>
                        </div>
                        <div class="step-actions">
                            ${this.currentStep > 0 ? '<button class="btn btn-secondary" onclick="eqWalkthrough.previousStep()">← Previous</button>' : ''}
                            ${this.currentStep < this.steps.length - 1 ?
                        '<button class="btn btn-primary" onclick="eqWalkthrough.nextStep()">Next →</button>' :
                        '<button class="btn btn-success" onclick="eqWalkthrough.complete()">🎉 Complete!</button>'}
                        </div>
                    </div>
                `;
            },
            nextStep: function () {
                if (this.currentStep < this.steps.length - 1) {
                    this.currentStep++;
                    this.renderStep();
                }
            },
            previousStep: function () {
                if (this.currentStep > 0) {
                    this.currentStep--;
                    this.renderStep();
                }
            },
            complete: function () {
                celebrateEqSuccess(3);
                EquationsTutorialState.completeActivity('inverse_operations', 3);
                const activityCard = this.container.closest('.activity-card');
                if (activityCard) {
                    activityCard.classList.add('activity-complete');
                }
            }
        };
        eqWalkthrough.renderStep();
    }

    // Activity 3: One-Step Equations
    if (document.getElementById('one-step-eq-container')) {
        const oneStepProblems = [
            {
                equation: "x + 5 = 12",
                answer: 7,
                hint1: "Subtract 5 from both sides",
                hint2: "12 − 5 = ?",
                solution: "x = 12 − 5 = 7"
            },
            {
                equation: "x − 3 = 10",
                answer: 13,
                hint1: "Add 3 to both sides",
                hint2: "10 + 3 = ?",
                solution: "x = 10 + 3 = 13"
            },
            {
                equation: "3x = 18",
                answer: 6,
                hint1: "Divide both sides by 3",
                hint2: "18 ÷ 3 = ?",
                solution: "x = 18 ÷ 3 = 6"
            },
            {
                equation: "x ÷ 4 = 5",
                answer: 20,
                hint1: "Multiply both sides by 4",
                hint2: "5 × 4 = ?",
                solution: "x = 5 × 4 = 20"
            },
            {
                equation: "x + 9 = 15",
                answer: 6,
                hint1: "What do you add to 9 to get 15?",
                hint2: "15 − 9 = ?",
                solution: "x = 15 − 9 = 6"
            }
        ];

        eqSolver = new EquationSolver('one-step-eq-container', oneStepProblems);
    }

    // Activity 4: Two-Step Equations
    if (document.getElementById('two-step-eq-container')) {
        const twoStepProblems = [
            {
                equation: "2x + 3 = 11",
                answer: 4,
                hint1: "First, subtract 3 from both sides",
                hint2: "Then divide by 2",
                solution: "2x = 8, so x = 4"
            },
            {
                equation: "3x − 2 = 13",
                answer: 5,
                hint1: "First, add 2 to both sides",
                hint2: "Then divide by 3",
                solution: "3x = 15, so x = 5"
            },
            {
                equation: "4x + 5 = 21",
                answer: 4,
                hint1: "Subtract 5 from both sides first",
                hint2: "Then divide by 4",
                solution: "4x = 16, so x = 4"
            },
            {
                equation: "5x − 10 = 15",
                answer: 5,
                hint1: "Add 10 to both sides",
                hint2: "Then divide by 5",
                solution: "5x = 25, so x = 5"
            },
            {
                equation: "6x + 3 = 27",
                answer: 4,
                hint1: "Subtract 3 first",
                hint2: "Then divide by 6",
                solution: "6x = 24, so x = 4"
            }
        ];

        twoStepSolver = new EquationSolver('two-step-eq-container', twoStepProblems);
    }
});
