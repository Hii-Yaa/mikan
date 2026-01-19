// Main Game Class
class MikanGame {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');

        // Game dimensions
        this.width = 600;
        this.height = 800;
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        // Game state
        this.state = 'MENU'; // MENU, PLAYING, PAUSED, GAMEOVER
        this.endReason = null; // JAMMED or SHIP_OUT

        // Physics engine
        this.physics = new PhysicsEngine(this.width, this.height);

        // UI Manager
        this.ui = new UIManager(this);

        // Game stats
        this.deliveredCount = 0;
        this.freshSum = 0;
        this.rottenCount = 0;
        this.score = 0;
        this.effectiveFresh = 0;

        // Game over tracking
        this.dangerStartTime = null;
        this.gameOverLineY = 0;

        // Mouse tracking
        this.mouseX = this.width / 2;
        this.setupMouseControl();

        // Animation
        this.lastTime = Date.now();
        this.running = false;

        // Initialize
        this.init();
    }

    async init() {
        // Load config
        await configManager.loadConfig();

        // Try to load from localStorage first
        if (!configManager.loadFromLocalStorage()) {
            console.log('Using default config');
        }

        // Update game over line
        this.updateGameOverLine();

        // Spawn first fruit
        this.physics.spawnNextFruit();
        this.ui.updateNextFruitPreview(this.physics.nextFruit);

        // Start game
        this.state = 'PLAYING';
        this.running = true;
        this.gameLoop();
    }

    setupMouseControl() {
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
        });

        this.canvas.addEventListener('click', (e) => {
            if (this.state === 'PLAYING' && this.physics.canDrop) {
                this.dropFruit();
            }
        });

        // Arrow key control for fine adjustment
        document.addEventListener('keydown', (e) => {
            if (this.state === 'PLAYING') {
                if (e.key === 'ArrowLeft') {
                    this.mouseX = Math.max(50, this.mouseX - 10);
                } else if (e.key === 'ArrowRight') {
                    this.mouseX = Math.min(this.width - 50, this.mouseX + 10);
                }
            }
        });
    }

    dropFruit() {
        const fruit = this.physics.dropFruit(this.mouseX);
        if (fruit) {
            // Spawn next fruit
            this.physics.spawnNextFruit();
            this.ui.updateNextFruitPreview(this.physics.nextFruit);
        }
    }

    onMikanDelivered(freshness) {
        // Increment delivered count
        this.deliveredCount++;

        // Add to fresh sum
        this.freshSum += freshness;

        // Check if rotten
        if (configManager.isRotten(freshness)) {
            this.rottenCount++;
        }

        // Update score
        this.updateScore();

        // Update HUD
        this.updateHUD();
    }

    updateScore() {
        // Calculate effective freshness
        this.effectiveFresh = configManager.calculateEffectiveFresh(this.freshSum, this.rottenCount);

        // Calculate score
        this.score = configManager.calculateScore(this.effectiveFresh, this.deliveredCount);
    }

    updateHUD() {
        this.ui.updateHUD(this.score, this.deliveredCount, this.freshSum, this.rottenCount);
    }

    updateGameOverLine() {
        const config = configManager.getConfig();
        this.gameOverLineY = this.height * config.gameover.line_y;

        // Update visual line position
        const lineEl = document.getElementById('gameover-line');
        lineEl.style.top = `${this.gameOverLineY}px`;
    }

    checkGameOver() {
        if (this.state !== 'PLAYING') return;

        const config = configManager.getConfig();
        const isDanger = this.physics.checkGameOverLine(this.gameOverLineY);

        if (isDanger) {
            if (this.dangerStartTime === null) {
                this.dangerStartTime = Date.now();
            } else {
                const dangerDuration = Date.now() - this.dangerStartTime;
                if (dangerDuration >= config.gameover.grace_ms) {
                    this.gameOver('JAMMED');
                }
            }
        } else {
            this.dangerStartTime = null;
        }
    }

    gameOver(reason) {
        this.state = 'GAMEOVER';
        this.endReason = reason;

        const stats = {
            score: this.score,
            deliveredCount: this.deliveredCount,
            freshSum: this.freshSum,
            effectiveFresh: this.effectiveFresh,
            rottenCount: this.rottenCount
        };

        this.ui.showResultScreen(reason, stats);
        this.ui.showRestartButton();
    }

    shipOut() {
        if (this.state === 'PLAYING') {
            this.gameOver('SHIP_OUT');
        }
    }

    togglePause() {
        if (this.state === 'PLAYING') {
            this.state = 'PAUSED';
            alert('一時停止中\nESCキーで再開');
        } else if (this.state === 'PAUSED') {
            this.state = 'PLAYING';
            this.lastTime = Date.now(); // Reset time to avoid big delta
        }
    }

    restart() {
        // Reset stats
        this.deliveredCount = 0;
        this.freshSum = 0;
        this.rottenCount = 0;
        this.score = 0;
        this.effectiveFresh = 0;
        this.dangerStartTime = null;

        // Clear physics
        this.physics.clear();

        // Spawn new fruit
        this.physics.spawnNextFruit();
        this.ui.updateNextFruitPreview(this.physics.nextFruit);

        // Update HUD
        this.updateHUD();

        // Hide result screen and restart button
        this.ui.hideResultScreen();
        this.ui.hideRestartButton();

        // Start playing
        this.state = 'PLAYING';
        this.lastTime = Date.now();
    }

    update(deltaTime) {
        if (this.state !== 'PLAYING') return;

        // Update physics
        this.physics.update(deltaTime);

        // Process merges
        this.physics.processMerges(this);

        // Check game over
        this.checkGameOver();

        // Update HUD
        this.updateHUD();
    }

    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#fafafa';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Draw game over line
        this.ctx.strokeStyle = 'rgba(255, 0, 0, 0.3)';
        this.ctx.lineWidth = 3;
        this.ctx.setLineDash([10, 5]);
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.gameOverLineY);
        this.ctx.lineTo(this.width, this.gameOverLineY);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        // Draw danger zone if in danger
        if (this.dangerStartTime !== null) {
            const config = configManager.getConfig();
            const dangerDuration = Date.now() - this.dangerStartTime;
            const dangerRatio = dangerDuration / config.gameover.grace_ms;
            const alpha = 0.1 + dangerRatio * 0.2;

            this.ctx.fillStyle = `rgba(255, 0, 0, ${alpha})`;
            this.ctx.fillRect(0, 0, this.width, this.gameOverLineY);

            // Draw warning text
            this.ctx.fillStyle = 'rgba(255, 0, 0, 0.8)';
            this.ctx.font = 'bold 24px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('危険！', this.width / 2, 30);
        }

        // Draw physics bodies
        this.physics.draw(this.ctx);

        // Draw next fruit preview (ghost) at mouse position
        if (this.state === 'PLAYING' && this.physics.nextFruit && this.physics.canDrop) {
            const nextFruit = this.physics.nextFruit;
            const stage = fruitDefinition.getStage(nextFruit.stage);

            this.ctx.save();
            this.ctx.globalAlpha = 0.4;
            this.ctx.translate(this.mouseX, 50);

            // Draw simple circle preview
            this.ctx.fillStyle = stage.color;
            this.ctx.beginPath();
            this.ctx.arc(0, 0, stage.radius, 0, Math.PI * 2);
            this.ctx.fill();

            this.ctx.restore();
        }

        // Draw paused overlay
        if (this.state === 'PAUSED') {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            this.ctx.fillRect(0, 0, this.width, this.height);

            this.ctx.fillStyle = 'white';
            this.ctx.font = 'bold 48px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText('一時停止', this.width / 2, this.height / 2);

            this.ctx.font = '24px Arial';
            this.ctx.fillText('ESCキーで再開', this.width / 2, this.height / 2 + 50);
        }
    }

    gameLoop() {
        if (!this.running) return;

        const currentTime = Date.now();
        const deltaTime = Math.min(currentTime - this.lastTime, 100); // Cap at 100ms
        this.lastTime = currentTime;

        this.update(deltaTime);
        this.draw();

        requestAnimationFrame(() => this.gameLoop());
    }
}

// Start the game when page loads
let game = null;

window.addEventListener('load', () => {
    game = new MikanGame();
});
