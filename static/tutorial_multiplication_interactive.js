/**
 * Interactive Multiplication Tutorial - JavaScript Module
 * Provides engaging, zyBooks-style interactivity for grade 6 students
 */

// ==================== STATE MANAGEMENT ====================
const MultiplicationTutorialState = {
    currentActivity: null,
    completedActivities: new Set(),
    activityScores: {},
    totalActivities: 5,
    startTime: null,

    init() {
        const saved = localStorage.getItem('multiplication_tutorial_progress');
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
        localStorage.setItem('multiplication_tutorial_progress', JSON.stringify(data));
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
        localStorage.removeItem('multiplication_tutorial_progress');
        this.updateProgressBar();
    }
};

// ==================== ARRAY VISUALIZATION ====================
class ArrayVisualizer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.rows = 3;
        this.cols = 4;
        this.attempts = 0;
        this.init();
    }

    init() {
        if (!this.container) return;
        this.createControls();
        this.renderArray();
    }

    createControls() {
        const controls = document.createElement('div');
        controls.className = 'array-controls';
        controls.innerHTML = `
            <div class="control-group">
                <label>Number of Rows:</label>
                <input type="number" id="array-rows" min="1" max="10" value="3" class="form-control">
            </div>
            <div class="times-symbol">×</div>
            <div class="control-group">
                <label>Items per Row:</label>
                <input type="number" id="array-cols" min="1" max="10" value="4" class="form-control">
            </div>
            <button class="btn btn-warning" id="update-array-btn">Update Array</button>
        `;
        this.container.appendChild(controls);

        const updateBtn = controls.querySelector('#update-array-btn');
        updateBtn.onclick = () => this.updateArray();
    }

    renderArray() {
        // Remove old array if exists
        const oldArray = this.container.querySelector('.array-grid');
        if (oldArray) oldArray.remove();

        const arrayGrid = document.createElement('div');
        arrayGrid.className = 'array-grid';
        arrayGrid.style.gridTemplateColumns = `repeat(${this.cols}, 1fr)`;

        for (let i = 0; i < this.rows * this.cols; i++) {
            const item = document.createElement('div');
            item.className = 'array-item';
            item.textContent = '🟦';
            arrayGrid.appendChild(item);
        }

        this.container.appendChild(arrayGrid);

        // Update equation
        const total = this.rows * this.cols;
        let equation = this.container.querySelector('.array-equation');
        if (!equation) {
            equation = document.createElement('div');
            equation.className = 'array-equation';
            this.container.appendChild(equation);
        }
        equation.innerHTML = `<strong>${this.rows} × ${this.cols} = ${total}</strong>`;
    }

    updateArray() {
        const rowsInput = document.getElementById('array-rows');
        const colsInput = document.getElementById('array-cols');

        this.rows = parseInt(rowsInput.value) || 1;
        this.cols = parseInt(colsInput.value) || 1;

        if (this.rows > 10 || this.cols > 10) {
            alert('Please keep rows and columns at 10 or less!');
            return;
        }

        this.renderArray();
        this.attempts++;

        if (this.attempts >= 2) {
            celebrateMultSuccess(3);
            MultiplicationTutorialState.completeActivity('array_visualizer', 3);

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

// ==================== SKIP COUNTING NUMBER LINE ====================
class SkipCountingLine {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.skipBy = 3;
        this.times = 4;
        this.currentPosition = 0;
        this.init();
    }

    init() {
        if (!this.container) return;
        this.createControls();
        this.createNumberLine();
    }

    createControls() {
        const controls = document.createElement('div');
        controls.className = 'skip-controls';
        controls.innerHTML = `
            <div class="control-group">
                <label>Skip count by:</label>
                <input type="number" id="skip-by" min="1" max="10" value="3" class="form-control">
            </div>
            <div class="times-symbol">×</div>
            <div class="control-group">
                <label>How many times:</label>
                <input type="number" id="skip-times" min="1" max="10" value="4" class="form-control">
            </div>
            <button class="btn btn-warning" id="animate-skip-btn">🎬 Animate Skip Counting!</button>
        `;
        this.container.appendChild(controls);

        const animateBtn = controls.querySelector('#animate-skip-btn');
        animateBtn.onclick = () => this.startAnimation();
    }

    createNumberLine() {
        const wrapper = document.createElement('div');
        wrapper.id = 'skip-number-line-wrapper';
        wrapper.style.display = 'none';
        this.container.appendChild(wrapper);
    }

    startAnimation() {
        this.skipBy = parseInt(document.getElementById('skip-by').value) || 1;
        this.times = parseInt(document.getElementById('skip-times').value) || 1;

        if (this.skipBy > 10 || this.times > 10 || this.skipBy * this.times > 50) {
            alert('Please use smaller numbers (product should be 50 or less)!');
            return;
        }

        const result = this.skipBy * this.times;
        const wrapper = document.getElementById('skip-number-line-wrapper');
        wrapper.innerHTML = '';
        wrapper.style.display = 'block';

        const numberLine = document.createElement('div');
        numberLine.className = 'number-line';

        const maxMarker = Math.min(result + 5, 50);
        for (let i = 0; i <= maxMarker; i++) {
            const marker = document.createElement('div');
            marker.className = 'number-marker';
            marker.dataset.value = i;
            marker.innerHTML = `<span class="marker-number">${i}</span>`;
            numberLine.appendChild(marker);
        }

        const token = document.createElement('div');
        token.className = 'number-token';
        token.id = 'skip-token';
        token.textContent = '🟡';
        numberLine.appendChild(token);

        wrapper.appendChild(numberLine);

        setTimeout(() => this.animate(), 500);
    }

    async animate() {
        const token = document.getElementById('skip-token');
        if (!token) return;

        this.currentPosition = 0;
        token.style.left = '0%';

        const result = this.skipBy * this.times;
        const maxMarker = Math.min(result + 5, 50);

        await this.delay(500);

        // Skip count
        for (let i = 1; i <= this.times; i++) {
            // Show "+skipBy"
            const skipText = document.createElement('div');
            skipText.className = 'add-indicator';
            skipText.textContent = `+${this.skipBy}`;
            skipText.style.background = '#ff9800';
            document.getElementById('skip-number-line-wrapper').appendChild(skipText);

            await this.delay(500);

            // Move token
            for (let j = 0; j < this.skipBy; j++) {
                this.currentPosition++;
                const percentage = (this.currentPosition / maxMarker) * 100;
                token.style.left = `${percentage}%`;
                await this.delay(200);
            }

            skipText.remove();
            await this.delay(300);
        }

        // Show result
        const resultText = document.createElement('div');
        resultText.className = 'result-display';
        resultText.innerHTML = `<strong>${this.skipBy} × ${this.times} = ${result}</strong>`;
        document.getElementById('skip-number-line-wrapper').appendChild(resultText);

        celebrateMultSuccess(3);
        MultiplicationTutorialState.completeActivity('skip_counting', 3);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// ==================== MULTIPLICATION PRACTICE ====================
class MultiplicationPractice {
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
                </div>
                <div class="practice-content">
                    <h4 class="problem-text">${problem.question}</h4>
                    <div class="answer-section">
                        <input type="number"
                               class="form-control answer-input"
                               id="mult-practice-answer"
                               placeholder="Your answer"
                               autocomplete="off">
                        <div class="button-group">
                            <button class="btn btn-success submit-answer" onclick="multPractice.checkAnswer()">
                                ✓ Submit
                            </button>
                            <button class="btn btn-info hint-button" onclick="multPractice.showHint()">
                                💡 Hint
                            </button>
                        </div>
                    </div>
                    <div class="hint-area" id="mult-hint-display" style="display: none;"></div>
                    <div class="feedback-area" id="mult-practice-feedback"></div>
                </div>
            </div>
        `;

        document.getElementById('mult-practice-answer').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.checkAnswer();
        });

        this.attempts = 0;
        this.hintsUsed = 0;
    }

    checkAnswer() {
        const input = document.getElementById('mult-practice-answer');
        const userAnswer = parseInt(input.value);
        const problem = this.problems[this.currentProblem];
        const feedback = document.getElementById('mult-practice-feedback');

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
            feedback.innerHTML = `🎉 Fantastic! That's correct! <span class="stars-inline">${'⭐'.repeat(stars)}</span>`;
            feedback.style.display = 'block';

            celebrateMultSuccess(stars);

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
        const hintDisplay = document.getElementById('mult-hint-display');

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
                <button class="btn btn-primary" onclick="multPractice.restart()">🔄 Try Again</button>
            </div>
        `;

        MultiplicationTutorialState.completeActivity('multiplication_practice', stars);
        celebrateMultSuccess(stars);
    }

    restart() {
        this.currentProblem = 0;
        this.correctAnswers = 0;
        this.renderProblem();
    }
}

// ==================== CELEBRATION EFFECTS ====================
function celebrateMultSuccess(stars = 3) {
    createMultConfetti(stars * 30);
    playSuccessSound();
    flashScreen();
}

function createMultConfetti(count) {
    const colors = ['#ff9800', '#ffc107', '#ffeb3b', '#4caf50', '#2196f3', '#9c27b0'];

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
let arrayViz, skipLine, multWalkthrough, multPractice;

document.addEventListener('DOMContentLoaded', function () {
    MultiplicationTutorialState.init();

    // Activity 1: Array Visualizer
    if (document.getElementById('array-visualizer')) {
        arrayViz = new ArrayVisualizer('array-visualizer');
    }

    // Activity 2: Skip Counting
    if (document.getElementById('skip-counting-activity')) {
        skipLine = new SkipCountingLine('skip-counting-activity');
    }

    // Activity 3: Times Table Walkthrough
    if (document.getElementById('mult-step-walkthrough-container')) {
        const steps = [
            {
                title: "What is Multiplication?",
                content: `
                    <div class="explanation-box">
                        <p>Multiplication is <strong>repeated addition</strong>!</p>
                        <p>Instead of adding the same number over and over, we multiply.</p>
                        <div class="example-visual">
                            <h6>Example:</h6>
                            <p>3 + 3 + 3 + 3 = 12</p>
                            <p><strong>Same as: 3 × 4 = 12</strong></p>
                        </div>
                    </div>
                `
            },
            {
                title: "Multi-Digit Multiplication Setup",
                content: `
                    <pre class="math-problem">
   23
×  14
-----
                    </pre>
                    <p>When multiplying larger numbers, we multiply each digit step by step.</p>
                `
            },
            {
                title: "Step 1: Multiply by Ones Place",
                content: `
                    <pre class="math-problem highlighted-ones">
   23
×  14
-----
   92  ← 23 × 4
                    </pre>
                    <p>First, multiply 23 by 4 (the ones digit):</p>
                    <p>23 × 4 = 92</p>
                `
            },
            {
                title: "Step 2: Multiply by Tens Place",
                content: `
                    <pre class="math-problem highlighted-tens">
   23
×  14
-----
   92  ← 23 × 4
 230   ← 23 × 10 (add 0)
                    </pre>
                    <p>Then, multiply 23 by 1 (the tens digit):</p>
                    <p>23 × 1 = 23, but it's in tens place, so 230!</p>
                `
            },
            {
                title: "Step 3: Add Them Together",
                content: `
                    <pre class="math-problem complete">
   23
×  14
-----
   92
+230
-----
 322 ✓
                    </pre>
                    <p>Finally, add the two products together:</p>
                    <p>92 + 230 = <strong>322</strong></p>
                `
            },
            {
                title: "You Did It!",
                content: `
                    <div class="success-box">
                        <h4>🎉 23 × 14 = 322</h4>
                        <p>You've mastered multi-digit multiplication!</p>
                    </div>
                `
            }
        ];

        multWalkthrough = {
            container: document.getElementById('mult-step-walkthrough-container'),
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
                            ${this.currentStep > 0 ? '<button class="btn btn-secondary" onclick="multWalkthrough.previousStep()">← Previous</button>' : ''}
                            ${this.currentStep < this.steps.length - 1 ?
                        '<button class="btn btn-primary" onclick="multWalkthrough.nextStep()">Next →</button>' :
                        '<button class="btn btn-success" onclick="multWalkthrough.complete()">🎉 Complete!</button>'}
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
                celebrateMultSuccess(3);
                MultiplicationTutorialState.completeActivity('multiplication_walkthrough', 3);
                const activityCard = this.container.closest('.activity-card');
                if (activityCard) {
                    activityCard.classList.add('activity-complete');
                }
            }
        };
        multWalkthrough.renderStep();
    }

    // Activity 4: Practice Problems
    if (document.getElementById('mult-practice-container')) {
        const problems = [
            {
                question: "What is 6 × 3?",
                answer: 18,
                hint1: "Think of it as 6 + 6 + 6",
                hint2: "Or count by 6s: 6, 12, 18",
                solution: "6 × 3 = 18"
            },
            {
                question: "What is 7 × 8?",
                answer: 56,
                hint1: "This is a times table fact. 7 × 8 is one to memorize!",
                hint2: "You can also do 7 × 10 = 70, then subtract 7 × 2 = 14",
                solution: "7 × 8 = 56"
            },
            {
                question: "What is 12 × 5?",
                answer: 60,
                hint1: "12 × 5 = 12 × 10 ÷ 2",
                hint2: "Or: 10 × 5 = 50, plus 2 × 5 = 10",
                solution: "12 × 5 = 60"
            },
            {
                question: "What is 9 × 9?",
                answer: 81,
                hint1: "This is 9 squared!",
                hint2: "81 is a perfect square",
                solution: "9 × 9 = 81"
            },
            {
                question: "What is 11 × 11?",
                answer: 121,
                hint1: "11 × 11 has a Pattern: the digits are 1, 2, 1",
                hint2: "121 is also a perfect square",
                solution: "11 × 11 = 121"
            }
        ];

        multPractice = new MultiplicationPractice('mult-practice-container', problems);
    }

    // Activity 5: Interactive Times Table
    const timesTable = document.querySelector('.times-table');
    if (timesTable) {
        const cells = timesTable.querySelectorAll('td');
        cells.forEach(cell => {
            cell.addEventListener('click', function () {
                // Remove previous highlights
                timesTable.querySelectorAll('td, th').forEach(c => c.classList.remove('highlighted', 'highlighted-row', 'highlighted-col'));

                // Get row and column
                const row = this.parentElement;
                const rowIndex = Array.from(row.parentElement.children).indexOf(row) + 1;
                const colIndex = Array.from(row.children).indexOf(this);

                // Highlight this cell
                this.classList.add('highlighted');

                // Highlight row header
                const rowHeader = row.querySelector('th');
                if (rowHeader) rowHeader.classList.add('highlighted-row');

                // Highlight column header
                const colHeaders = timesTable.querySelectorAll('thead th');
                if (colHeaders[colIndex]) colHeaders[colIndex].classList.add('highlighted-col');

                // Show equation
                const rowNum = parseInt(rowHeader?.textContent || rowIndex);
                const colNum = colIndex;
                const result = parseInt(this.textContent);

                // Create or update equation display
                let equationDisplay = document.querySelector('.times-table-equation');
                if (!equationDisplay) {
                    equationDisplay = document.createElement('div');
                    equationDisplay.className = 'times-table-equation';
                    timesTable.parentElement.insertBefore(equationDisplay, timesTable.nextSibling);
                }

                equationDisplay.innerHTML = `
                    <div class="equation-large">
                        <span class="num1">${rowNum}</span>
                        <span class="operator">×</span>
                        <span class="num2">${colNum}</span>
                        <span class="equals">=</span>
                        <span class="result">${result}</span>
                    </div>
                `;
                equationDisplay.style.display = 'block';
            });
        });
    }
});
