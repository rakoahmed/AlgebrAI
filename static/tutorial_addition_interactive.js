/**
 * Interactive Addition Tutorial - JavaScript Module
 * Provides engaging, zyBooks-style interactivity for grade 6 students
 */

// ==================== STATE MANAGEMENT ====================
const TutorialState = {
    currentActivity: null,
    completedActivities: new Set(),
    activityScores: {},
    totalActivities: 5,
    startTime: null,

    // Initialize from localStorage
    init() {
        const saved = localStorage.getItem('addition_tutorial_progress');
        if (saved) {
            const data = JSON.parse(saved);
            this.completedActivities = new Set(data.completed || []);
            this.activityScores = data.scores || {};
        }
        this.startTime = Date.now();
        this.updateProgressBar();
    },

    // Reset all progress (for debugging)
    reset() {
        this.completedActivities = new Set();
        this.activityScores = {};
        localStorage.removeItem('addition_tutorial_progress');
        this.updateProgressBar();
    },

    // Mark activity as complete with score
    completeActivity(activityId, stars = 3) {
        this.completedActivities.add(activityId);
        this.activityScores[activityId] = stars;
        this.save();
        this.updateProgressBar();
    },

    // Save to localStorage
    save() {
        const data = {
            completed: Array.from(this.completedActivities),
            scores: this.activityScores
        };
        localStorage.setItem('addition_tutorial_progress', JSON.stringify(data));
    },

    // Update progress bar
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
    }
};

// ==================== DRAG AND DROP SYSTEM ====================
class DragDropActivity {
    constructor(containerId, config) {
        this.container = document.getElementById(containerId);
        this.config = config;
        this.draggedElement = null;
        this.attempts = 0;
        this.init();
    }

    init() {
        if (!this.container) return;

        // Setup draggable items
        const draggables = this.container.querySelectorAll('.draggable-item');
        draggables.forEach(item => {
            item.setAttribute('draggable', 'true');
            item.addEventListener('dragstart', (e) => this.handleDragStart(e));
            item.addEventListener('dragend', (e) => this.handleDragEnd(e));
        });

        // Setup drop zones
        const dropZones = this.container.querySelectorAll('.drop-zone');
        dropZones.forEach(zone => {
            zone.addEventListener('dragover', (e) => this.handleDragOver(e));
            zone.addEventListener('drop', (e) => this.handleDrop(e));
            zone.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        });
    }

    handleDragStart(e) {
        this.draggedElement = e.target;
        e.target.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', e.target.innerHTML);
    }

    handleDragEnd(e) {
        e.target.classList.remove('dragging');
    }

    handleDragOver(e) {
        if (e.preventDefault) e.preventDefault();
        e.target.classList.add('drop-zone-active');
        e.dataTransfer.dropEffect = 'move';
        return false;
    }

    handleDragLeave(e) {
        e.target.classList.remove('drop-zone-active');
    }

    handleDrop(e) {
        if (e.stopPropagation) e.stopPropagation();
        e.preventDefault();

        e.target.classList.remove('drop-zone-active');

        if (this.draggedElement) {
            // Add the dragged item to the drop zone
            const clone = this.draggedElement.cloneNode(true);
            clone.setAttribute('draggable', 'false');
            e.target.appendChild(clone);

            // REMOVE the item from the source group
            this.draggedElement.remove();

            // Check if activity is complete
            this.checkCompletion();
        }

        return false;
    }

    checkCompletion() {
        const dropZones = this.container.querySelectorAll('.drop-zone');
        let allFilled = true;
        let totalItems = 0;

        dropZones.forEach(zone => {
            const items = zone.querySelectorAll('.draggable-item');
            totalItems += items.length;
            if (items.length === 0 && zone.dataset.required === 'true') {
                allFilled = false;
            }
        });

        if (allFilled && totalItems === this.config.expectedTotal) {
            this.attempts++;
            this.onSuccess();
        }
    }

    onSuccess() {
        const stars = this.attempts === 1 ? 3 : this.attempts === 2 ? 2 : 1;
        celebrateSuccess(stars);
        TutorialState.completeActivity(this.config.activityId, stars);

        // Mark activity as complete in UI
        const activityCard = this.container.closest('.activity-card');
        if (activityCard) {
            activityCard.classList.add('activity-complete');
            const badge = activityCard.querySelector('.completion-badge');
            if (badge) {
                badge.innerHTML = `<span class="stars">${'⭐'.repeat(stars)}</span>`;
                badge.style.display = 'block';
            }
        }
    }
}

// ==================== NUMBER LINE INTERACTION ====================
class NumberLineActivity {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.startNum = 0;
        this.addNum = 0;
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
                <label for="num1-input">First Number:</label>
                <input type="number" id="num1-input" class="form-control" min="0" max="10" value="3" placeholder="Enter a number">
            </div>
            <span class="plus-sign-large">+</span>
            <div class="input-group">
                <label for="num2-input">Second Number:</label>
                <input type="number" id="num2-input" class="form-control" min="0" max="10" value="4" placeholder="Enter a number">
            </div>
            <button class="btn btn-success" id="animate-btn">🎬 Animate Addition!</button>
        `;
        this.container.appendChild(inputSection);

        // Add event listener to animate button
        const animateBtn = inputSection.querySelector('#animate-btn');
        animateBtn.onclick = () => this.startAnimation();

        // Update max attributes
        document.getElementById('num1-input').setAttribute('max', '10');
        document.getElementById('num2-input').setAttribute('max', '10');
    }

    createNumberLine() {
        const numberLineWrapper = document.createElement('div');
        numberLineWrapper.id = 'number-line-wrapper';
        numberLineWrapper.style.display = 'none';
        this.container.appendChild(numberLineWrapper);
    }

    startAnimation() {
        const num1 = parseInt(document.getElementById('num1-input').value) || 0;
        const num2 = parseInt(document.getElementById('num2-input').value) || 0;

        // Validate individual numbers and their sum
        if (num1 < 0 || num2 < 0) {
            alert('Please enter positive numbers!');
            return;
        }

        if (num1 > 10 || num2 > 10) {
            alert('Please enter numbers between 0 and 10!');
            return;
        }

        if (num1 + num2 > 20) {
            alert('The sum is too large! Please enter smaller numbers (sum should be 20 or less).');
            return;
        }

        this.startNum = num1;
        this.addNum = num2;
        this.result = num1 + num2;

        // Recreate the number line with new values
        const wrapper = document.getElementById('number-line-wrapper');
        wrapper.innerHTML = '';
        wrapper.style.display = 'block';

        const numberLine = document.createElement('div');
        numberLine.className = 'number-line';

        // Create number markers (0 to result + 2)
        const maxMarker = Math.min(this.result + 3, this.maxNumber);
        for (let i = 0; i <= maxMarker; i++) {
            const marker = document.createElement('div');
            marker.className = 'number-marker';
            marker.dataset.value = i;
            marker.innerHTML = `<span class="marker-number">${i}</span>`;
            numberLine.appendChild(marker);
        }

        // Create animated token
        const token = document.createElement('div');
        token.className = 'number-token';
        token.id = 'animated-token';
        token.textContent = '🔴';
        numberLine.appendChild(token);

        wrapper.appendChild(numberLine);

        // Start the animation
        setTimeout(() => this.animate(), 500);
    }

    async animate() {
        const token = document.getElementById('animated-token');
        if (!token) return;

        // Reset position
        this.currentPosition = 0;
        token.style.left = '0%';

        // Animate to start number
        await this.animateToPosition(this.startNum, token, '🔵');
        await this.delay(500);

        // Show addition
        const addText = document.createElement('div');
        addText.className = 'add-indicator';
        addText.textContent = `+${this.addNum}`;
        document.getElementById('number-line-wrapper').appendChild(addText);

        await this.delay(800);

        // Animate addition
        await this.animateToPosition(this.result, token, '🟢');

        // Celebrate
        await this.delay(500);
        celebrateSuccess(3);
        TutorialState.completeActivity('number_line_explorer', 3);

        // Show result
        const resultText = document.createElement('div');
        resultText.className = 'result-display';
        resultText.innerHTML = `<strong>${this.startNum} + ${this.addNum} = ${this.result}</strong>`;
        document.getElementById('number-line-wrapper').appendChild(resultText);
    }

    async animateToPosition(target, token, emoji) {
        token.textContent = emoji;
        const steps = Math.abs(target - this.currentPosition);
        const maxMarker = Math.min(this.result + 3, this.maxNumber);

        for (let i = 0; i < steps; i++) {
            this.currentPosition++;
            const percentage = (this.currentPosition / maxMarker) * 100;
            token.style.left = `${percentage}%`;
            await this.delay(300);
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// ==================== STEP-BY-STEP WALKTHROUGH ====================
class StepWalkthrough {
    constructor(containerId, steps) {
        this.container = document.getElementById(containerId);
        this.steps = steps;
        this.currentStep = 0;
        this.init();
    }

    init() {
        if (!this.container) return;
        this.renderStep();
    }

    renderStep() {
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
                    ${step.interactive ? step.interactive : ''}
                </div>
                <div class="step-actions">
                    ${this.currentStep > 0 ? '<button class="btn btn-secondary" onclick="walkthrough.previousStep()">← Previous</button>' : ''}
                    ${this.currentStep < this.steps.length - 1 ?
                '<button class="btn btn-primary" onclick="walkthrough.nextStep()">Next →</button>' :
                '<button class="btn btn-success" onclick="walkthrough.complete()">🎉 Complete!</button>'}
                </div>
            </div>
        `;
    }

    nextStep() {
        if (this.currentStep < this.steps.length - 1) {
            this.currentStep++;
            this.renderStep();
        }
    }

    previousStep() {
        if (this.currentStep > 0) {
            this.currentStep--;
            this.renderStep();
        }
    }

    complete() {
        celebrateSuccess(3);
        TutorialState.completeActivity('step_walkthrough', 3);
        const activityCard = this.container.closest('.activity-card');
        if (activityCard) {
            activityCard.classList.add('activity-complete');
        }
    }
}

// ==================== GAMIFIED PRACTICE ====================
class GamifiedPractice {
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
        this.currentProblemSolved = false; // Reset for new problem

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
                               id="practice-answer"
                               placeholder="Your answer"
                               autocomplete="off">
                        <div class="button-group">
                            <button class="btn btn-success submit-answer" onclick="practice.checkAnswer()">
                                ✓ Submit
                            </button>
                            <button class="btn btn-info hint-button" onclick="practice.showHint()">
                                💡 Hint
                            </button>
                        </div>
                    </div>
                    <div class="hint-area" id="hint-display" style="display: none;"></div>
                    <div class="feedback-area" id="practice-feedback"></div>
                </div>
            </div>
        `;

        // Add Enter key support
        document.getElementById('practice-answer').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.checkAnswer();
        });

        this.attempts = 0;
        this.hintsUsed = 0;
    }

    checkAnswer() {
        const input = document.getElementById('practice-answer');
        const userAnswer = parseInt(input.value);
        const problem = this.problems[this.currentProblem];
        const feedback = document.getElementById('practice-feedback');

        this.attempts++;

        if (isNaN(userAnswer)) {
            feedback.className = 'feedback-area feedback-warning';
            feedback.textContent = '⚠️ Please enter a number!';
            feedback.style.display = 'block';
            return;
        }

        if (userAnswer === problem.answer) {
            // Correct! Only increment if this is the first correct attempt for this problem
            if (!this.currentProblemSolved) {
                this.correctAnswers++;
                this.currentProblemSolved = true;
            }

            const stars = this.attempts === 1 && this.hintsUsed === 0 ? 3 :
                this.attempts <= 2 && this.hintsUsed <= 1 ? 2 : 1;

            feedback.className = 'feedback-area feedback-success';
            feedback.innerHTML = `🎉 Awesome! That's correct! <span class="stars-inline">${'⭐'.repeat(stars)}</span>`;
            feedback.style.display = 'block';

            celebrateSuccess(stars);

            // Disable input and show next button
            input.disabled = true;
            setTimeout(() => this.nextProblem(), 2000);

        } else {
            // Incorrect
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
        const hintDisplay = document.getElementById('hint-display');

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
            this.attempts = 0; // Reset attempts for next problem
            this.renderProblem();
        } else {
            this.showCompletion();
        }
    }

    showCompletion() {
        const score = (this.correctAnswers / this.problems.length) * 100;
        // Award 1 star per correct answer (max 5 stars for 5 problems)
        const stars = this.correctAnswers;

        this.container.innerHTML = `
            <div class="completion-card">
                <h3>🎊 Practice Complete!</h3>
                <div class="completion-stats">
                    <p>You got <strong>${this.correctAnswers}</strong> out of <strong>${this.problems.length}</strong> correct!</p>
                    <div class="stars-display">${'⭐'.repeat(stars)}</div>
                    <p class="score">Score: ${score.toFixed(0)}%</p>
                </div>
                <button class="btn btn-primary" onclick="practice.restart()">🔄 Try Again</button>
            </div>
        `;

        TutorialState.completeActivity('gamified_practice', stars);
        celebrateSuccess(stars);
    }

    restart() {
        this.currentProblem = 0;
        this.correctAnswers = 0;
        this.renderProblem();
    }
}

// ==================== CELEBRATION EFFECTS ====================
function celebrateSuccess(stars = 3) {
    // Confetti burst
    createConfetti(stars * 30);

    // Sound effect (if enabled)
    playSuccessSound();

    // Screen flash
    flashScreen();
}

function createConfetti(count) {
    const colors = ['#667eea', '#764ba2', '#f093fb', '#28a745', '#ffc107', '#17a2b8'];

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
    // Create a simple beep using Web Audio API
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
let dragDropApples, numberLineDemo, walkthrough, practice;

document.addEventListener('DOMContentLoaded', function () {
    // Initialize state
    TutorialState.init();

    // Initialize Activity 1: Drag and Drop Apples
    dragDropApples = new DragDropActivity('drag-drop-activity-1', {
        activityId: 'drag_drop_apples',
        expectedTotal: 5
    });

    // Initialize Activity 2: Number Line (if container exists)
    if (document.getElementById('number-line-activity')) {
        numberLineDemo = new NumberLineActivity('number-line-activity');
    }

    // Initialize Activity 3: Step Walkthrough
    if (document.getElementById('step-walkthrough-container')) {
        const steps = [
            {
                title: "Understanding Place Values",
                content: `
                    <div class="place-value-demo">
                        <div class="number-display">
                            <span class="digit tens">3</span>
                            <span class="digit ones">7</span>
                        </div>
                        <div class="labels">
                            <span>Tens</span>
                            <span>Ones</span>
                        </div>
                    </div>
                    <p>The number 37 has <strong>3 tens</strong> and <strong>7 ones</strong>.</p>
                `
            },
            {
                title: "Lining Up the Numbers",
                content: `
                    <pre class="math-problem">
  37
+ 28
----
                    </pre>
                    <p>Make sure to line up the ones place and tens place!</p>
                `
            },
            {
                title: "Add the Ones Column",
                content: `
                    <pre class="math-problem highlighted-ones">
  37
+ 28
----
   5  ← 7 + 8 = 15 (write 5, carry 1)
                    </pre>
                    <p>7 + 8 = 15. Write down <strong>5</strong> and carry <strong>1</strong> to the tens column.</p>
                `
            },
            {
                title: "Add the Tens Column",
                content: `
                    <pre class="math-problem highlighted-tens">
  ¹
  37
+ 28
----
  65  ← 1 + 3 + 2 = 6
                    </pre>
                    <p>Don't forget the carried 1! Now add: 1 + 3 + 2 = <strong>6</strong></p>
                `
            },
            {
                title: "Final Answer!",
                content: `
                    <pre class="math-problem complete">
  ¹
  37
+ 28
----
  65 ✓
                    </pre>
                    <p class="success-message">🎉 37 + 28 = 65! You did it!</p>
                `
            }
        ];

        walkthrough = new StepWalkthrough('step-walkthrough-container', steps);
    }

    // Initialize Activity 4: Gamified Practice
    if (document.getElementById('practice-problems-container')) {
        const problems = [
            {
                question: "What is 5 + 3?",
                answer: 8,
                hint1: "Start with 5 and count up 3 more.",
                hint2: "5... 6, 7, 8!",
                solution: "5 + 3 = 8"
            },
            {
                question: "What is 12 + 7?",
                answer: 19,
                hint1: "You can think of it as 10 + 7 + 2.",
                hint2: "12 + 7 = (10 + 7) + 2 = 17 + 2",
                solution: "12 + 7 = 19"
            },
            {
                question: "What is 25 + 18?",
                answer: 43,
                hint1: "Add the ones: 5 + 8 = 13 (carry 1). Add the tens: 1 + 2 + 1 = 4",
                hint2: "Break it down: 20 + 10 = 30, then 5 + 8 = 13, so 30 + 13 = 43",
                solution: "25 + 18 = 43"
            },
            {
                question: "What is 47 + 36?",
                answer: 83,
                hint1: "Line them up: ones (7+6) and tens (4+3). Remember to carry!",
                hint2: "7 + 6 = 13 (write 3, carry 1). Then 1 + 4 + 3 = 8.",
                solution: "47 + 36 = 83"
            },
            {
                question: "What is 99 + 1?",
                answer: 100,
                hint1: "What comes right after 99?",
                hint2: "This is a special case - you're going into three digits!",
                solution: "99 + 1 = 100"
            }
        ];

        practice = new GamifiedPractice('practice-problems-container', problems);
    }
});
