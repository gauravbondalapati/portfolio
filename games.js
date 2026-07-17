/**
 * Terminal Games Suite: Snake, Tetris, Pong
 */

const GameSuite = {
    activeGame: null,
    keydownHandler: null,
    animationFrameId: null,

    initGameContainer(title, width, height) {
        // Stop any currently running game
        this.stopCurrentGame();

        const terminal = document.getElementById('terminal');
        const container = document.createElement('div');
        container.className = 'game-container';
        container.id = 'game-screen';
        container.innerHTML = `
            <div class="game-header">
                <span>🎮 Terminal Games: ${title}</span>
                <button class="game-btn" onclick="GameSuite.stopCurrentGame()" style="background:var(--accent-red);color:#fff;padding:4px 10px;font-size:11px;">Quit (ESC)</button>
            </div>
            <div class="game-canvas-wrapper">
                <canvas class="game-canvas" id="game-canvas" width="${width}" height="${height}"></canvas>
                <div class="game-overlay" id="game-overlay">
                    <h2 id="overlay-title">Press Start</h2>
                    <p id="overlay-subtitle">Use keyboard controls to play</p>
                    <button class="game-btn" id="start-game-btn">Start Game</button>
                </div>
            </div>
        `;

        terminal.appendChild(container);
        
        // Hide prompt container scroll
        document.getElementById('output-container').style.opacity = '0';

        // Add ESC listener to quit
        this.keydownHandler = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                this.stopCurrentGame();
            }
        };
        window.addEventListener('keydown', this.keydownHandler);
    },

    stopCurrentGame() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }

        if (this.keydownHandler) {
            window.removeEventListener('keydown', this.keydownHandler);
            this.keydownHandler = null;
        }

        const screen = document.getElementById('game-screen');
        if (screen) screen.remove();

        document.getElementById('output-container').style.opacity = '1';
        this.activeGame = null;

        setTimeout(() => {
            const input = document.getElementById('input');
            if (input) input.focus();
        }, 50);
    },

    // ----------------------------------------------------
    // SNAKE
    // ----------------------------------------------------
    startSnake() {
        this.initGameContainer('Snake', 400, 400);
        const canvas = document.getElementById('game-canvas');
        const ctx = canvas.getContext('2d');
        const overlay = document.getElementById('game-overlay');
        const overlayTitle = document.getElementById('overlay-title');
        const overlaySubtitle = document.getElementById('overlay-subtitle');
        const startBtn = document.getElementById('start-game-btn');

        const gridSize = 20;
        const tileCount = canvas.width / gridSize;
        
        let snake = [];
        let food = { x: 5, y: 5 };
        let dx = gridSize;
        let dy = 0;
        let score = 0;
        let gameInterval = null;
        let isGameOver = false;

        const initSnake = () => {
            snake = [
                { x: gridSize * 5, y: gridSize * 5 },
                { x: gridSize * 4, y: gridSize * 5 },
                { x: gridSize * 3, y: gridSize * 5 }
            ];
            dx = gridSize;
            dy = 0;
            score = 0;
            isGameOver = false;
            spawnFood();
        };

        const spawnFood = () => {
            food.x = Math.floor(Math.random() * tileCount) * gridSize;
            food.y = Math.floor(Math.random() * tileCount) * gridSize;
            // Check if food spawned on snake
            for (let part of snake) {
                if (part.x === food.x && part.y === food.y) {
                    spawnFood();
                    break;
                }
            }
        };

        const gameLoop = () => {
            if (isGameOver) {
                overlayTitle.textContent = "GAME OVER";
                overlaySubtitle.textContent = `Final Score: ${score}`;
                startBtn.textContent = "Restart";
                overlay.style.display = 'flex';
                clearInterval(gameInterval);
                return;
            }

            // Move snake
            const head = { x: snake[0].x + dx, y: snake[0].y + dy };
            
            // Collision walls
            if (head.x < 0 || head.x >= canvas.width || head.y < 0 || head.y >= canvas.height) {
                isGameOver = true;
            }

            // Collision self
            for (let part of snake) {
                if (part.x === head.x && part.y === head.y) {
                    isGameOver = true;
                }
            }

            if (!isGameOver) {
                snake.unshift(head);
                // Check food
                if (head.x === food.x && head.y === food.y) {
                    score += 10;
                    spawnFood();
                } else {
                    snake.pop();
                }
            }

            // Draw Board
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Draw Snake
            snake.forEach((part, index) => {
                ctx.fillStyle = index === 0 ? 'var(--accent-cyan)' : 'var(--accent-green)';
                ctx.strokeStyle = '#000';
                ctx.fillRect(part.x, part.y, gridSize - 1, gridSize - 1);
                ctx.strokeRect(part.x, part.y, gridSize - 1, gridSize - 1);
            });

            // Draw Food
            ctx.fillStyle = 'var(--accent-red)';
            ctx.fillRect(food.x, food.y, gridSize - 1, gridSize - 1);

            // Draw Score
            ctx.fillStyle = '#fff';
            ctx.font = '14px monospace';
            ctx.fillText(`Score: ${score}`, 10, 20);
        };

        const keyHandler = (e) => {
            switch (e.key) {
                case 'ArrowUp':
                case 'w':
                case 'W':
                    if (dy === 0) { dx = 0; dy = -gridSize; }
                    e.preventDefault();
                    break;
                case 'ArrowDown':
                case 's':
                case 'S':
                    if (dy === 0) { dx = 0; dy = gridSize; }
                    e.preventDefault();
                    break;
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    if (dx === 0) { dx = -gridSize; dy = 0; }
                    e.preventDefault();
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    if (dx === 0) { dx = gridSize; dy = 0; }
                    e.preventDefault();
                    break;
            }
        };

        window.addEventListener('keydown', keyHandler);
        // Clean keyHandler when stopping
        const prevQuit = this.stopCurrentGame.bind(this);
        this.stopCurrentGame = () => {
            clearInterval(gameInterval);
            window.removeEventListener('keydown', keyHandler);
            prevQuit();
        };

        startBtn.onclick = () => {
            overlay.style.display = 'none';
            initSnake();
            if (gameInterval) clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, 100);
        };
    },

    // ----------------------------------------------------
    // TETRIS
    // ----------------------------------------------------
    startTetris() {
        this.initGameContainer('Tetris', 240, 400); // 12 columns x 20 rows of 20px
        const canvas = document.getElementById('game-canvas');
        const ctx = canvas.getContext('2d');
        const overlay = document.getElementById('game-overlay');
        const overlayTitle = document.getElementById('overlay-title');
        const overlaySubtitle = document.getElementById('overlay-subtitle');
        const startBtn = document.getElementById('start-game-btn');

        const COLS = 12;
        const ROWS = 20;
        const BLOCK_SIZE = 20;

        let board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
        let score = 0;
        let gameInterval = null;
        let isGameOver = false;

        const SHAPES = [
            [], // Empty
            [[1, 1, 1, 1]], // I
            [[1, 1, 1], [0, 1, 0]], // T
            [[1, 1, 1], [1, 0, 0]], // L
            [[1, 1, 1], [0, 0, 1]], // J
            [[1, 1], [1, 1]], // O
            [[1, 1, 0], [0, 1, 1]], // Z
            [[0, 1, 1], [1, 1, 0]]  // S
        ];

        const COLORS = [
            '#000',
            'var(--accent-cyan)',
            'var(--accent-purple)',
            'var(--accent-yellow)',
            '#ff79c6',
            '#ffb86c',
            'var(--accent-red)',
            'var(--accent-green)'
        ];

        let currentPiece = {
            matrix: [],
            x: 0,
            y: 0,
            type: 0
        };

        const createPiece = () => {
            const type = Math.floor(Math.random() * 7) + 1;
            const matrix = SHAPES[type];
            return {
                matrix,
                x: Math.floor((COLS - matrix[0].length) / 2),
                y: 0,
                type
            };
        };

        const drawMatrix = (matrix, offset, type) => {
            matrix.forEach((row, y) => {
                row.forEach((value, x) => {
                    if (value !== 0) {
                        ctx.fillStyle = COLORS[type || value];
                        ctx.fillRect((x + offset.x) * BLOCK_SIZE, (y + offset.y) * BLOCK_SIZE, BLOCK_SIZE - 1, BLOCK_SIZE - 1);
                    }
                });
            });
        };

        const collide = (b, p) => {
            const m = p.matrix;
            for (let y = 0; y < m.length; ++y) {
                for (let x = 0; x < m[y].length; ++x) {
                    if (m[y][x] !== 0 &&
                       (b[y + p.y] &&
                        b[y + p.y][x + p.x]) !== 0) {
                        return true;
                    }
                }
            }
            return false;
        };

        const merge = (b, p) => {
            p.matrix.forEach((row, y) => {
                row.forEach((value, x) => {
                    if (value !== 0) {
                        b[y + p.y][x + p.x] = p.type;
                    }
                });
            });
        };

        const rotate = (matrix) => {
            const r = matrix[0].map((_, i) => matrix.map(row => row[i]).reverse());
            return r;
        };

        const playerRotate = () => {
            const pos = currentPiece.x;
            let offset = 1;
            currentPiece.matrix = rotate(currentPiece.matrix);
            while (collide(board, currentPiece)) {
                currentPiece.x += offset;
                offset = -(offset + (offset > 0 ? 1 : -1));
                if (offset > currentPiece.matrix[0].length) {
                    currentPiece.matrix = rotate(rotate(rotate(currentPiece.matrix)));
                    currentPiece.x = pos;
                    return;
                }
            }
        };

        const sweep = () => {
            let rowCount = 1;
            outer: for (let y = board.length - 1; y > 0; --y) {
                for (let x = 0; x < board[y].length; ++x) {
                    if (board[y][x] === 0) {
                        continue outer;
                    }
                }
                const row = board.splice(y, 1)[0].fill(0);
                board.unshift(row);
                ++y;
                score += rowCount * 10;
                rowCount *= 2;
            }
        };

        const playerDrop = () => {
            currentPiece.y++;
            if (collide(board, currentPiece)) {
                currentPiece.y--;
                merge(board, currentPiece);
                sweep();
                currentPiece = createPiece();
                if (collide(board, currentPiece)) {
                    isGameOver = true;
                }
            }
        };

        const draw = () => {
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            drawMatrix(board, { x: 0, y: 0 });
            drawMatrix(currentPiece.matrix, { x: currentPiece.x, y: currentPiece.y }, currentPiece.type);

            ctx.fillStyle = '#fff';
            ctx.font = '12px monospace';
            ctx.fillText(`Score: ${score}`, 10, 20);
        };

        const gameLoop = () => {
            if (isGameOver) {
                overlayTitle.textContent = "GAME OVER";
                overlaySubtitle.textContent = `Score: ${score}`;
                startBtn.textContent = "Restart";
                overlay.style.display = 'flex';
                clearInterval(gameInterval);
                return;
            }
            playerDrop();
            draw();
        };

        const keyHandler = (e) => {
            if (isGameOver) return;
            if (e.key === 'ArrowLeft' || e.key === 'a') {
                currentPiece.x--;
                if (collide(board, currentPiece)) currentPiece.x++;
                draw();
                e.preventDefault();
            } else if (e.key === 'ArrowRight' || e.key === 'd') {
                currentPiece.x++;
                if (collide(board, currentPiece)) currentPiece.x--;
                draw();
                e.preventDefault();
            } else if (e.key === 'ArrowDown' || e.key === 's') {
                playerDrop();
                draw();
                e.preventDefault();
            } else if (e.key === 'ArrowUp' || e.key === 'w') {
                playerRotate();
                draw();
                e.preventDefault();
            }
        };

        window.addEventListener('keydown', keyHandler);
        
        const prevQuit = this.stopCurrentGame.bind(this);
        this.stopCurrentGame = () => {
            clearInterval(gameInterval);
            window.removeEventListener('keydown', keyHandler);
            prevQuit();
        };

        startBtn.onclick = () => {
            overlay.style.display = 'none';
            board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
            score = 0;
            isGameOver = false;
            currentPiece = createPiece();
            draw();
            if (gameInterval) clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, 600);
        };
    },

    // ----------------------------------------------------
    // PONG
    // ----------------------------------------------------
    startPong() {
        this.initGameContainer('Pong', 500, 300);
        const canvas = document.getElementById('game-canvas');
        const ctx = canvas.getContext('2d');
        const overlay = document.getElementById('game-overlay');
        const overlayTitle = document.getElementById('overlay-title');
        const overlaySubtitle = document.getElementById('overlay-subtitle');
        const startBtn = document.getElementById('start-game-btn');

        const paddleWidth = 10;
        const paddleHeight = 60;
        let p1 = { x: 10, y: canvas.height / 2 - paddleHeight / 2, score: 0 };
        let p2 = { x: canvas.width - 20, y: canvas.height / 2 - paddleHeight / 2, score: 0 };
        let ball = { x: canvas.width / 2, y: canvas.height / 2, vx: 3, vy: 2, radius: 6 };

        let p1Move = 0; // -1 Up, 1 Down
        let gameLoopId = null;
        let isGameOver = false;

        const initPong = () => {
            p1.score = 0;
            p2.score = 0;
            isGameOver = false;
            resetBall();
        };

        const resetBall = () => {
            ball.x = canvas.width / 2;
            ball.y = canvas.height / 2;
            ball.vx = (Math.random() > 0.5 ? 3 : -3);
            ball.vy = (Math.random() > 0.5 ? 2 : -2);
        };

        const update = () => {
            if (isGameOver) return;

            // Player 1 Move
            p1.y += p1Move * 5;
            if (p1.y < 0) p1.y = 0;
            if (p1.y > canvas.height - paddleHeight) p1.y = canvas.height - paddleHeight;

            // Simple AI for Player 2
            const aiCenter = p2.y + paddleHeight / 2;
            if (aiCenter < ball.y - 10) {
                p2.y += 3.5;
            } else if (aiCenter > ball.y + 10) {
                p2.y -= 3.5;
            }
            if (p2.y < 0) p2.y = 0;
            if (p2.y > canvas.height - paddleHeight) p2.y = canvas.height - paddleHeight;

            // Ball Physics
            ball.x += ball.vx;
            ball.y += ball.vy;

            // Wall bounces
            if (ball.y - ball.radius < 0 || ball.y + ball.radius > canvas.height) {
                ball.vy = -ball.vy;
            }

            // Paddle 1 hit
            if (ball.x - ball.radius < p1.x + paddleWidth && ball.y > p1.y && ball.y < p1.y + paddleHeight) {
                ball.vx = -ball.vx;
                // Add spin
                ball.vy += (ball.y - (p1.y + paddleHeight / 2)) * 0.1;
                ball.x = p1.x + paddleWidth + ball.radius;
            }

            // Paddle 2 hit
            if (ball.x + ball.radius > p2.x && ball.y > p2.y && ball.y < p2.y + paddleHeight) {
                ball.vx = -ball.vx;
                ball.vy += (ball.y - (p2.y + paddleHeight / 2)) * 0.1;
                ball.x = p2.x - ball.radius;
            }

            // Scoring
            if (ball.x < 0) {
                p2.score++;
                if (p2.score >= 5) {
                    isGameOver = true;
                } else {
                    resetBall();
                }
            } else if (ball.x > canvas.width) {
                p1.score++;
                if (p1.score >= 5) {
                    isGameOver = true;
                } else {
                    resetBall();
                }
            }
        };

        const draw = () => {
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Net
            ctx.strokeStyle = 'rgba(255,255,255,0.1)';
            ctx.setLineDash([5, 15]);
            ctx.beginPath();
            ctx.moveTo(canvas.width / 2, 0);
            ctx.lineTo(canvas.width / 2, canvas.height);
            ctx.stroke();
            ctx.setLineDash([]);

            // Paddles
            ctx.fillStyle = 'var(--accent-cyan)';
            ctx.fillRect(p1.x, p1.y, paddleWidth, paddleHeight);

            ctx.fillStyle = 'var(--accent-red)';
            ctx.fillRect(p2.x, p2.y, paddleWidth, paddleHeight);

            // Ball
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
            ctx.fill();

            // Scores
            ctx.font = '24px monospace';
            ctx.fillText(p1.score, canvas.width / 4, 30);
            ctx.fillText(p2.score, 3 * canvas.width / 4, 30);
        };

        const gameLoop = () => {
            update();
            draw();
            if (isGameOver) {
                overlayTitle.textContent = p1.score >= 5 ? "YOU WIN!" : "AI WINS!";
                overlaySubtitle.textContent = `Score: ${p1.score} - ${p2.score}`;
                startBtn.textContent = "Play Again";
                overlay.style.display = 'flex';
                cancelAnimationFrame(gameLoopId);
            } else {
                gameLoopId = requestAnimationFrame(gameLoop);
            }
        };

        const keyHandler = (e) => {
            if (e.key === 'ArrowUp' || e.key === 'w') {
                p1Move = -1;
                e.preventDefault();
            } else if (e.key === 'ArrowDown' || e.key === 's') {
                p1Move = 1;
                e.preventDefault();
            }
        };

        const keyReleaseHandler = (e) => {
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'ArrowDown' || e.key === 's') {
                p1Move = 0;
            }
        };

        window.addEventListener('keydown', keyHandler);
        window.addEventListener('keyup', keyReleaseHandler);
        
        const prevQuit = this.stopCurrentGame.bind(this);
        this.stopCurrentGame = () => {
            cancelAnimationFrame(gameLoopId);
            window.removeEventListener('keydown', keyHandler);
            window.removeEventListener('keyup', keyReleaseHandler);
            prevQuit();
        };

        startBtn.onclick = () => {
            overlay.style.display = 'none';
            initPong();
            if (gameLoopId) cancelAnimationFrame(gameLoopId);
            gameLoopId = requestAnimationFrame(gameLoop);
        };
    }
};
window.GameSuite = GameSuite;
