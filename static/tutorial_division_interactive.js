/**
 * Interactive Division Tutorial - JavaScript Module
 * Provides engaging, zyBooks-style interactivity for grade 6 students
 */

// ==================== STATE MANAGEMENT ====================
const DivisionTutorialState = {
    currentActivity: null,
    completedActivities: new Set(),
    activityScores: {},
    totalActivities: 5,
    startTime: null,

    init() {
        const saved = localStorage.getItem('division_tutorial_progress');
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
        localStorage.setItem('division_tutorial_progress', JSON.stringify(data));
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
        localStorage.removeItem('division_tutorial_progress');
        this.updateProgressBar();
    }
};

// ==================== SHARING VISUALIZER ====================
class SharingVisualizer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.totalItems = 12;
        this.groups = 3;
        this.attempts = 0;
        this.init();
    }

    init() {
        if (!this.container) return;
        this.createControls();
        this.renderSharing();
    }

    createControls() {
        const controls = document.createElement('div');
        controls.className = 'sharing-controls';
        controls.innerHTML = `
            <div class="control-group">
                <label>Total Items:</label>
                <input type="number" id="total-items" min="4" max="30" value="12" class="form-control">
            </div>
            <div class="divide-symbol">÷</div>
            <div class="control-group">
                <label>Number of Groups:</label>
                <input type="number" id="num-groups" min="2" max="10" value="3" class="form-control">
            </div>
            <button class="btn btn-info" id="share-btn">📊 Share Equally!</button>
        `;
        this.container.appendChild(controls);

        const shareBtn = controls.querySelector('#share-btn');
        shareBtn.onclick = () => this.updateSharing();
    }

    renderSharing() {
        let sharingArea = this.container.querySelector('.sharing-area');
        if (!sharingArea) {
            sharingArea = document.createElement('div');
            sharingArea.className = 'sharing-area';
            this.container.appendChild(sharingArea);
        }

        sharingArea.innerHTML = '';

        const itemsPerGroup = Math.floor(this.totalItems / this.groups);
        const remainder = this.totalItems % this.groups;

        // Create groups
        for (let i = 0; i < this.groups; i++) {
            const group = document.createElement('div');
            group.className = 'share-group';
            group.innerHTML = `<div class="group-label">Group ${i + 1}</div>`;

            const itemsContainer = document.createElement('div');
            itemsContainer.className = 'items-container';

            for (let j = 0; j < itemsPerGroup; j++) {
                const item = document.createElement('div');
                item.className = 'share-item';
                item.textContent = '🟦';
                itemsContainer.appendChild(item);
            }

            group.appendChild(itemsContainer);
            sharingArea.appendChild(group);
        }

        // Show remainder if exists
        if (remainder > 0) {
            const remainderBox = document.createElement('div');
            remainderBox.className = 'remainder-box';
            remainderBox.innerHTML = `<div class="group-label">Left Over</div>`;

            const itemsContainer = document.createElement('div');
            itemsContainer.className = 'items-container';

            for (let j = 0; j < remainder; j++) {
                const item = document.createElement('div');
                item.className = 'share-item';
                item.textContent = '🟥';
                itemsContainer.appendChild(item);
            }

            remainderBox.appendChild(itemsContainer);
            sharingArea.appendChild(remainderBox);
        }

        // Show equation
        let equation = this.container.querySelector('.sharing-equation');
        if (!equation) {
            equation = document.createElement('div');
            equation.className = 'sharing-equation';
            this.container.appendChild(equation);
        }

        if (remainder > 0) {
            equation.innerHTML = `<strong>${this.totalItems} ÷ ${this.groups} = ${itemsPerGroup} R${remainder}</strong><br><small>Each group gets ${itemsPerGroup}, with ${remainder} left over</small>`;
        } else {
            equation.innerHTML = `<strong>${this.totalItems} ÷ ${this.groups} = ${itemsPerGroup}</strong><br><small>Each group gets ${itemsPerGroup} items</small>`;
        }
    }

    updateSharing() {
        this.totalItems = parseInt(document.getElementById('total-items').value) || 12;
        this.groups = parseInt(document.getElementById('num-groups').value) || 3;

        if (this.totalItems > 30 || this.groups > 10) {
            alert('Please use smaller numbers!');
            return;
        }

        if (this.groups < 1) {
            alert('You need at least 1 group!');
            return;
        }

        this.renderSharing();
        this.attempts++;

        if (this.attempts >= 2) {
            celebrateDivSuccess(3);
            DivisionTutorialState.completeActivity('sharing_visualizer', 3);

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

// ==================== DIVISION PRACTICE ====================
class DivisionPractice {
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
                               id="div-practice-answer"
                               placeholder="Your answer"
                               autocomplete="off">
                        <div class="button-group">
                            <button class="btn btn-success submit-answer" onclick="divPractice.checkAnswer()">
                                ✓ Submit
                            </button>
                            <button class="btn btn-info hint-button" onclick="divPractice.showHint()">
                                💡 Hint
                            </button>
                        </div>
                    </div>
                    <div class="hint-area" id="div-hint-display" style="display: none;"></div>
                    <div class="feedback-area" id="div-practice-feedback"></div>
                </div>
            </div>
        `;

        document.getElementById('div-practice-answer').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.checkAnswer();
        });

        this.attempts = 0;
        this.hintsUsed = 0;
    }

    checkAnswer() {
        const input = document.getElementById('div-practice-answer');
        const userAnswer = parseInt(input.value);
        const problem = this.problems[this.currentProblem];
        const feedback = document.getElementById('div-practice-feedback');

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
            feedback.innerHTML = `🎉 Perfect! That's correct! <span class="stars-inline">${'⭐'.repeat(stars)}</span>`;
            feedback.style.display = 'block';

            celebrateDivSuccess(stars);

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
        const hintDisplay = document.getElementById('div-hint-display');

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
                <button class="btn btn-primary" onclick="divPractice.restart()">🔄 Try Again</button>
            </div>
        `;

        DivisionTutorialState.completeActivity('division_practice', stars);
        celebrateDivSuccess(stars);
    }

    restart() {
        this.currentProblem = 0;
        this.correctAnswers = 0;
        this.renderProblem();
    }
}

// ==================== CELEBRATION EFFECTS ====================
function celebrateDivSuccess(stars = 3) {
    createDivConfetti(stars * 30);
    playSuccessSound();
    flashScreen();
}

function createDivConfetti(count) {
    const colors = ['#17a2b8', '#20c997', '#28a745', '#ffc107', '#fd7e14', '#dc3545'];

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
let sharingViz, divWalkthrough, divPractice;

document.addEventListener('DOMContentLoaded', function () {
    DivisionTutorialState.init();

    // Activity 1: Sharing Visualizer
    if (document.getElementById('sharing-visualizer')) {
        sharingViz = new SharingVisualizer('sharing-visualizer');
    }

    // Activity 3: Long Division Walkthrough
    if (document.getElementById('div-step-walkthrough-container')) {
        const steps = [
            {
                title: "What is Division?",
                content: `
                    <div class="explanation-box">
                        <p>Division means <strong>sharing equally</strong> or <strong>splitting into groups</strong>!</p>
                        <p>It's the opposite of multiplication.</p>
                        <div class="example-visual">
                            <h6>Example:</h6>
                            <p>12 cookies shared among 3 friends</p>
                            <p><strong>12 ÷ 3 = 4</strong> cookies each!</p>
                        </div>
                    </div>
                `
            },
            {
                title: "Long Division Setup",
                content: `
                    <div class="long-div-visual">
                        <div class="division-bracket">
                            3 ) 156
                        </div>
                    </div>
                    <p>We're dividing 156 by 3. Let's break it down step by step!</p>
                `
            },
            {
                title: "Step 1: Divide First Digit",
                content: `
                    <div class="long-div-visual">
                        <div class="division-bracket highlighted">
                            <span class="quotient">5</span><br>
                            3 ) <span class="dividend-highlight">1</span>56<br>
                            <span class="subtract-line">−15</span><br>
                            <span class="remainder-line">0</span>
                        </div>
                    </div>
                    <p>Can 3 go into 1? No! So we use 15.</p>
                    <p>3 × 5 = 15, so we write 5 above.</p>
                `
            },
            {
                title: "Step 2: Bring Down Next Digit",
                content: `
                    <div class="long-div-visual">
                        <div class="division-bracket highlighted">
                            <span class="quotient">52</span><br>
                            3 ) 156<br>
                            <span class="subtract-line">−15↓</span><br>
                            <span class="remainder-line">06</span>
                        </div>
                    </div>
                    <p>Bring down the 6. Now divide 6 by 3.</p>
                    <p>3 × 2 = 6, so we write 2 above.</p>
                `
            },
            {
                title: "Final Answer!",
                content: `
                    <div class="success-box">
                        <h4>🎉 156 ÷ 3 = 52</h4>
                        <p>You've mastered long division!</p>
                    </div>
                `
            }
        ];

        divWalkthrough = {
            container: document.getElementById('div-step-walkthrough-container'),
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
                            ${this.currentStep > 0 ? '<button class="btn btn-secondary" onclick="divWalkthrough.previousStep()">← Previous</button>' : ''}
                            ${this.currentStep < this.steps.length - 1 ?
                        '<button class="btn btn-primary" onclick="divWalkthrough.nextStep()">Next →</button>' :
                        '<button class="btn btn-success" onclick="divWalkthrough.complete()">🎉 Complete!</button>'}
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
                celebrateDivSuccess(3);
                DivisionTutorialState.completeActivity('division_walkthrough', 3);
                const activityCard = this.container.closest('.activity-card');
                if (activityCard) {
                    activityCard.classList.add('activity-complete');
                }
            }
        };
        divWalkthrough.renderStep();
    }

    // Activity 4: Practice Problems
    if (document.getElementById('div-practice-container')) {
        const problems = [
            {
                question: "What is 20 ÷ 4?",
                answer: 5,
                hint1: "How many groups of 4 fit into 20?",
                hint2: "Think: 4 × ? = 20",
                solution: "20 ÷ 4 = 5"
            },
            {
                question: "What is 56 ÷ 8?",
                answer: 7,
                hint1: "This is a times table fact! 8 × ? = 56",
                hint2: "Count by 8s: 8, 16, 24, 32, 40, 48, 56",
                solution: "56 ÷ 8 = 7"
            },
            {
                question: "What is 45 ÷ 9?",
                answer: 5,
                hint1: "9 times what equals 45?",
                hint2: "9 × 5 = 45",
                solution: "45 ÷ 9 = 5"
            },
            {
                question: "What is 72 ÷ 9?",
                answer: 8,
                hint1: "Think of the 9 times table",
                hint2: "9 × 8 = 72",
                solution: "72 ÷ 9 = 8"
            },
            {
                question: "What is 100 ÷ 10?",
                answer: 10,
                hint1: "Dividing by 10 is easy!",
                hint2: "Just remove a zero, or think 10 × 10 = 100",
                solution: "100 ÷ 10 = 10"
            }
        ];

        divPractice = new DivisionPractice('div-practice-container', problems);
    }
});
