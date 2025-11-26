/**
 * Interactive Subtraction Tutorial - JavaScript Module
 * Provides engaging, zyBooks-style interactivity for grade 6 students
 * Adapted from Addition tutorial with subtraction-specific behaviors
 */

// ==================== STATE MANAGEMENT ====================
const SubtractionTutorialState = {
    currentActivity: null,
    completedActivities: new Set(),
    activityScores: {},
    totalActivities: 5,
    startTime: null,

    init() {
        const saved = localStorage.getItem('subtraction_tutorial_progress');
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
        localStorage.setItem('subtraction_tutorial_progress', JSON.stringify(data));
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
        localStorage.removeItem('subtraction_tutorial_progress');
        this.updateProgressBar();
    }
};

// ==================== TAKING AWAY ACTIVITY ====================
class TakingAwayActivity {
    constructor(containerId, config) {
        this.container = document.getElementById(containerId);
        this.config = config;
        this.attempts = 0;
        this.init();
    }

    init() {
        if (!this.container) return;

        // Setup clickable items to remove
        const items = this.container.querySelectorAll('.removable-item');
        items.forEach(item => {
            item.addEventListener('click', (e) => this.handleRemoveClick(e));
        });
    }

    handleRemoveClick(e) {
        const item = e.target;

        // Add fade-out animation
        item.style.transition = 'opacity 0.5s, transform 0.5s';
        item.style.opacity = '0';
        item.style.transform = 'scale(0)';

        // Remove after animation
        setTimeout(() => {
            item.remove();
            this.checkCompletion();
        }, 500);
    }

    checkCompletion() {
        const remaining = this.container.querySelectorAll('.removable-item').length;
        const expected = this.config.expectedRemaining;

        if (remaining === expected) {
            this.attempts++;
            this.onSuccess();
        }
    }

    onSuccess() {
        const stars = this.attempts === 1 ? 3 : this.attempts === 2 ? 2 : 1;
        celebrateSubSuccess(stars);
        SubtractionTutorialState.completeActivity(this.config.activityId, stars);

        const activityCard = this.container.closest('.activity-card');
        if (activityCard) {
            activityCard.classList.add('activity-complete');
            const badge = activityCard.querySelector('.completion-badge');
            if (badge) {
                badge.innerHTML = `<span class=\"stars\">${'⭐'.repeat(stars)}</span>`;
                badge.style.display = 'block';
            }
        }
    }
}

// ==================== SUBTRACTION NUMBER LINE ====================
class SubtractionNumberLine {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.startNum = 0;
        this.subtractNum = 0;
        this.result = 0;
        this.currentPosition = 0;
        this.maxNumber = 20;
        this.init();
    }

    init() {
        if (!this.container) return;
        this.createInputSection();
        this.createNumberLine();
    }

    createInputSection() {
        const inputSection = document.createElement('div');
        inputSection.className = 'number-line-inputs';
        inputSection.innerHTML = `
            <div class="input-group">
                <label for="sub-num1-input">Starting Number:</label>
                <input type="number" id="sub-num1-input" class="form-control" min="1" max="20" value="10" placeholder="Enter a number">
            </div>
            <span class="minus-sign-large">−</span>
            <div class="input-group">
                <label for="sub-num2-input">Subtract:</label>
                <input type="number" id="sub-num2-input" class="form-control" min="0" max="10" value="4" placeholder="Enter a number">
            </div>
            <button class="btn btn-danger" id="animate-sub-btn">🎬 Animate Subtraction!</button>
        `;
        this.container.appendChild(inputSection);

        const animateBtn = inputSection.querySelector('#animate-sub-btn');
        animateBtn.onclick = () => this.startAnimation();
    }

    createNumberLine() {
        const numberLineWrapper = document.createElement('div');
        numberLineWrapper.id = 'sub-number-line-wrapper';
        numberLineWrapper.style.display = 'none';
        this.container.appendChild(numberLineWrapper);
    }

    startAnimation() {
        const num1 = parseInt(document.getElementById('sub-num1-input').value) || 0;
        const num2 = parseInt(document.getElementById('sub-num2-input').value) || 0;

        if (num1 <= 0 || num1 > 20) {
            alert('Please enter a starting number between 1 and 20!');
            return;
        }

        if (num2 < 0 || num2 > num1) {
            alert('Subtract value must be between 0 and your starting number!');
            return;
        }

        this.startNum = num1;
        this.subtractNum = num2;
        this.result = num1 - num2;

        const wrapper = document.getElementById('sub-number-line-wrapper');
        wrapper.innerHTML = '';
        wrapper.style.display = 'block';

        const numberLine = document.createElement('div');
        numberLine.className = 'number-line';

        const maxMarker = Math.min(this.startNum + 2, this.maxNumber);
        for (let i = 0; i <= maxMarker; i++) {
            const marker = document.createElement('div');
            marker.className = 'number-marker';
            marker.dataset.value = i;
            marker.innerHTML = `<span class=\"marker-number\">${i}</span>`;
            numberLine.appendChild(marker);
        }

        const token = document.createElement('div');
        token.className = 'number-token';
        token.id = 'animated-sub-token';
        token.textContent = '🟢';
        numberLine.appendChild(token);

        wrapper.appendChild(numberLine);

        setTimeout(() => this.animate(), 500);
    }

    async animate() {
        const token = document.getElementById('animated-sub-token');
        if (!token) return;

        const maxMarker = Math.min(this.startNum + 2, this.maxNumber);

        // Start at the beginning number
        this.currentPosition = this.startNum;
        const startPercentage = (this.currentPosition / maxMarker) * 100;
        token.style.left = `${startPercentage}%`;

        await this.delay(500);

        // Show subtraction indicator
        const subText = document.createElement('div');
        subText.className = 'add-indicator';
        subText.style.background = '#dc3545';
        subText.textContent = `−${this.subtractNum}`;
        document.getElementById('sub-number-line-wrapper').appendChild(subText);

        await this.delay(800);

        // Animate BACKWARD
        token.textContent = '🔴';
        for (let i = 0; i < this.subtractNum; i++) {
            this.currentPosition--;
            const percentage = (this.currentPosition / maxMarker) * 100;
            token.style.left = `${percentage}%`;
            await this.delay(300);
        }

        // Celebrate
        await this.delay(500);
        token.textContent = '🟢';
        celebrateSubSuccess(3);
        SubtractionTutorialState.completeActivity('subtraction_number_line', 3);

        // Show result
        const resultText = document.createElement('div');
        resultText.className = 'result-display';
        resultText.innerHTML = `<strong>${this.startNum} − ${this.subtractNum} = ${this.result}</strong>`;
        document.getElementById('sub-number-line-wrapper').appendChild(resultText);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// ==================== SUBTRACTION PRACTICE ====================
class SubtractionPractice {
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
                    <span class="problem-counter">Problem ${this.currentProblem + 1} of ${this.problems.length}</span>
                    <div class="stars-earned" id="stars-display"></div>
                </div>
                <div class="practice-content">
                    <h4 class="problem-text">${problem.question}</h4>
                    <div class="answer-section">
                        <input type="number"
                               class="form-control answer-input"
                               id="sub-practice-answer"
                               placeholder="Your answer"
                               autocomplete="off">
                        <div class="button-group">
                            <button class="btn btn-success submit-answer" onclick="subPractice.checkAnswer()">
                                ✓ Submit
                            </button>
                            <button class="btn btn-info hint-button" onclick="subPractice.showHint()">
                                💡 Hint
                            </button>
                        </div>
                    </div>
                    <div class="hint-area" id="sub-hint-display" style="display: none;"></div>
                    <div class="feedback-area" id="sub-practice-feedback"></div>
                </div>
            </div>
        `;

        document.getElementById('sub-practice-answer').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.checkAnswer();
        });

        this.attempts = 0;
        this.hintsUsed = 0;
    }

    checkAnswer() {
        const input = document.getElementById('sub-practice-answer');
        const userAnswer = parseInt(input.value);
        const problem = this.problems[this.currentProblem];
        const feedback = document.getElementById('sub-practice-feedback');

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
            feedback.innerHTML = `🎉 Excellent! That's correct! <span class=\"stars-inline\">${'⭐'.repeat(stars)}</span>`;
            feedback.style.display = 'block';

            celebrateSubSuccess(stars);

            input.disabled = true;
            setTimeout(() => this.nextProblem(), 2000);

        } else {
            feedback.className = 'feedback-area feedback-error';
            feedback.innerHTML = `❌ Not quite! Try again. The answer is not ${userAnswer}.`;
            feedback.style.display = 'block';
            input.value = '';
            input.focus();
        }
    }

    showHint() {
        this.hintsUsed++;
        const problem = this.problems[this.currentProblem];
        const hintDisplay = document.getElementById('sub-hint-display');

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
                <h3>🎊 Practice Complete!</h3>
                <div class="completion-stats">
                    <p>You got <strong>${this.correctAnswers}</strong> out of <strong>${this.problems.length}</strong> correct!</p>
                    <div class="stars-display">${'⭐'.repeat(stars)}</div>
                    <p class="score">Score: ${score.toFixed(0)}%</p>
                </div>
                <button class="btn btn-primary" onclick="subPractice.restart()">🔄 Try Again</button>
            </div>
        `;

        SubtractionTutorialState.completeActivity('subtraction_practice', stars);
        celebrateSubSuccess(stars);
    }

    restart() {
        this.currentProblem = 0;
        this.correctAnswers = 0;
        this.renderProblem();
    }
}

// ==================== CELEBRATION EFFECTS ====================
function celebrateSubSuccess(stars = 3) {
    createSubConfetti(stars * 30);
    playSuccessSound();
    flashScreen();
}

function createSubConfetti(count) {
    const colors = ['#dc3545', '#fd7e14', '#ffc107', '#28a745', '#17a2b8', '#6f42c1'];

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
        // Audio not supported, silently fail
    }
}

function flashScreen() {
    const flash = document.createElement('div');
    flash.className = 'screen-flash';
    document.body.appendChild(flash);

    setTimeout(() => flash.remove(), 500);
}

// ==================== INITIALIZATION ====================
let takingAway, subNumberLine, subWalkthrough, subPractice;

document.addEventListener('DOMContentLoaded', function () {
    SubtractionTutorialState.init();

    // Activity 1: Taking Away
    takingAway = new TakingAwayActivity('taking-away-activity', {
        activityId: 'taking_away_apples',
        expectedRemaining: 3
    });

    // Activity 2: Subtraction Number Line
    if (document.getElementById('sub-number-line-activity')) {
        subNumberLine = new SubtractionNumberLine('sub-number-line-activity');
    }

    // Activity 3: Borrowing Walkthrough (reuse StepWalkthrough from addition)
    if (document.getElementById('sub-step-walkthrough-container')) {
        const steps = [
            {
                title: "Understanding Subtraction",
                content: `
                    <div class="place-value-demo">
                        <p>Subtraction means <strong>taking away</strong> or finding the <strong>difference</strong>.</p>
                        <p>When we subtract, we start with a larger number and remove a smaller amount.</p>
                        <div class="example-visual">
                            <h6>Example: 8 − 3 = ?</h6>
                            <p>Start with 8, take away 3, we have 5 left!</p>
                        </div>
                    </div>
                `
            },
            {
                title: "Subtracting with Borrowing",
                content: `
                    <pre class="math-problem">
  52
− 28
----
                    </pre>
                    <p>Sometimes we need to <strong>borrow</strong> from the tens place!</p>
                `
            },
            {
                title: "Step 1: Ones Place",
                content: `
                    <pre class="math-problem highlighted-ones">
  52
− 28
----
    ?  ← Can't do 2 − 8, need to borrow!
                    </pre>
                    <p>2 is smaller than 8, so we need to borrow 1 ten (10 ones) from the tens place.</p>
                `
            },
            {
                title: "Step 2: Borrowing",
                content: `
                    <pre class="math-problem highlighted-tens">
  ⁴₁₂
  52
− 28
----
   4  ← 12 − 8 = 4
                    </pre>
                    <p>Borrow 1 ten: 5 tens becomes 4 tens, and 2 ones becomes 12 ones!</p>
                    <p>Now: 12 − 8 = <strong>4</strong></p>
                `
            },
            {
                title: "Step 3: Tens Place",
                content: `
                    <pre class="math-problem highlighted-tens">
  ⁴₁₂
  52
− 28
----
  24  ← 4 − 2 = 2
                    </pre>
                    <p>Now subtract the tens: 4 − 2 = <strong>2</strong></p>
                `
            },
            {
                title: "Final Answer!",
                content: `
                    <pre class="math-problem complete">
  ⁴₁₂
  52
− 28
----
  24 ✓
                    </pre>
                    <p class="success-message">🎉 52 − 28 = 24! Great job!</p>
                `
            }
        ];

        // Reuse StepWalkthrough class from addition by creating similar structure
        subWalkthrough = {
            container: document.getElementById('sub-step-walkthrough-container'),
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
                            ${this.currentStep > 0 ? '<button class="btn btn-secondary" onclick="subWalkthrough.previousStep()">← Previous</button>' : ''}
                            ${this.currentStep < this.steps.length - 1 ?
                        '<button class="btn btn-primary" onclick="subWalkthrough.nextStep()">Next →</button>' :
                        '<button class="btn btn-success" onclick="subWalkthrough.complete()">🎉 Complete!</button>'}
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
                celebrateSubSuccess(3);
                SubtractionTutorialState.completeActivity('subtraction_walkthrough', 3);
                const activityCard = this.container.closest('.activity-card');
                if (activityCard) {
                    activityCard.classList.add('activity-complete');
                }
            }
        };
        subWalkthrough.renderStep();
    }

    // Activity 4: Practice Problems
    if (document.getElementById('sub-practice-container')) {
        const problems = [
            {
                question: "What is 9 − 4?",
                answer: 5,
                hint1: "Start at 9 and count back 4 steps.",
                hint2: "9 → 8, 7, 6, 5",
                solution: "9 − 4 = 5"
            },
            {
                question: "What is 15 − 8?",
                answer: 7,
                hint1: "Think about what you add to 8 to get 15.",
                hint2: "8 + 7 = 15, so 15 − 8 = 7",
                solution: "15 − 8 = 7"
            },
            {
                question: "What is 42 − 15?",
                answer: 27,
                hint1: "Line them up: ones (2−5 needs borrowing!) and tens.",
                hint2: "Borrow from tens: 12 − 5 = 7, then 3 − 1 = 2",
                solution: "42 − 15 = 27"
            },
            {
                question: "What is 63 − 28?",
                answer: 35,
                hint1: "You'll need to borrow for the ones place!",
                hint2: "13 − 8 = 5 (ones), then 5 − 2 = 3 (tens)",
                solution: "63 − 28 = 35"
            },
            {
                question: "What is 100 − 1?",
                answer: 99,
                hint1: "What comes right before 100?",
                hint2: "This is a special case!",
                solution: "100 − 1 = 99"
            }
        ];

        subPractice = new SubtractionPractice('sub-practice-container', problems);
    }
});
