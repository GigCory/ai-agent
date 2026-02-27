// 获取DOM元素
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');

// 游戏配置
const gridSize = 20;
const tileCount = canvas.width / gridSize;

// 游戏状态
let snake = [];
let food = {};
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let gameLoop = null;
let gameSpeed = 10;
let isGameRunning = false;
let isPaused = false;

// 初始化最高分显示
highScoreElement.textContent = highScore;

// 初始化蛇
function initSnake() {
    snake = [
        { x: 5, y: 10 },
        { x: 4, y: 10 },
        { x: 3, y: 10 }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
}

// 生成食物
function generateFood() {
    let newFood;
    do {
        newFood = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
    } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    food = newFood;
}

// 绘制游戏
function draw() {
    // 清空画布
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制网格
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= tileCount; i++) {
        ctx.beginPath();
        ctx.moveTo(i * gridSize, 0);
        ctx.lineTo(i * gridSize, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * gridSize);
        ctx.lineTo(canvas.width, i * gridSize);
        ctx.stroke();
    }

    // 绘制食物
    ctx.fillStyle = '#ff6b6b';
    ctx.shadowColor = '#ff6b6b';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(
        food.x * gridSize + gridSize / 2,
        food.y * gridSize + gridSize / 2,
        gridSize / 2 - 2,
        0,
        Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;

    // 绘制蛇
    snake.forEach((segment, index) => {
        // 蛇头颜色不同
        if (index === 0) {
            ctx.fillStyle = '#00ff88';
            ctx.shadowColor = '#00ff88';
            ctx.shadowBlur = 10;
        } else {
            ctx.fillStyle = '#00cc6a';
            ctx.shadowBlur = 0;
        }

        // 绘制圆角矩形
        const x = segment.x * gridSize;
        const y = segment.y * gridSize;
        const radius = 5;

        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, gridSize - 2, gridSize - 2, radius);
        ctx.fill();
    });

    ctx.shadowBlur = 0;

    // 绘制蛇的眼睛
    const head = snake[0];
    ctx.fillStyle = '#0a0a0a';
    const eyeSize = 3;
    const eyeOffset = 5;

    if (direction.x === 1) {
        // 向右
        ctx.beginPath();
        ctx.arc(head.x * gridSize + gridSize - eyeOffset, head.y * gridSize + eyeOffset, eyeSize, 0, Math.PI * 2);
        ctx.arc(head.x * gridSize + gridSize - eyeOffset, head.y * gridSize + gridSize - eyeOffset, eyeSize, 0, Math.PI * 2);
        ctx.fill();
    } else if (direction.x === -1) {
        // 向左
        ctx.beginPath();
        ctx.arc(head.x * gridSize + eyeOffset, head.y * gridSize + eyeOffset, eyeSize, 0, Math.PI * 2);
        ctx.arc(head.x * gridSize + eyeOffset, head.y * gridSize + gridSize - eyeOffset, eyeSize, 0, Math.PI * 2);
        ctx.fill();
    } else if (direction.y === -1) {
        // 向上
        ctx.beginPath();
        ctx.arc(head.x * gridSize + eyeOffset, head.y * gridSize + eyeOffset, eyeSize, 0, Math.PI * 2);
        ctx.arc(head.x * gridSize + gridSize - eyeOffset, head.y * gridSize + eyeOffset, eyeSize, 0, Math.PI * 2);
        ctx.fill();
    } else {
        // 向下
        ctx.beginPath();
        ctx.arc(head.x * gridSize + eyeOffset, head.y * gridSize + gridSize - eyeOffset, eyeSize, 0, Math.PI * 2);
        ctx.arc(head.x * gridSize + gridSize - eyeOffset, head.y * gridSize + gridSize - eyeOffset, eyeSize, 0, Math.PI * 2);
        ctx.fill();
    }
}

// 更新游戏状态
function update() {
    // 更新方向
    direction = { ...nextDirection };

    // 计算新的头部位置
    const newHead = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
    };

    // 检查碰撞墙壁
    if (newHead.x < 0 || newHead.x >= tileCount || newHead.y < 0 || newHead.y >= tileCount) {
        gameOver();
        return;
    }

    // 检查碰撞自身
    if (snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        gameOver();
        return;
    }

    // 添加新头部
    snake.unshift(newHead);

    // 检查是否吃到食物
    if (newHead.x === food.x && newHead.y === food.y) {
        score += 10;
        scoreElement.textContent = score;
        generateFood();

        // 加速
        if (gameSpeed > 50) {
            gameSpeed -= 2;
            clearInterval(gameLoop);
            gameLoop = setInterval(gameStep, gameSpeed);
        }
    } else {
        // 移除尾部
        snake.pop();
    }
}

// 游戏步骤
function gameStep() {
    if (!isPaused) {
        update();
        draw();
    }
}

// 开始游戏
function startGame() {
    // 重置游戏状态
    initSnake();
    generateFood();
    score = 0;
    scoreElement.textContent = score;
    gameSpeed = 100;
    isGameRunning = true;
    isPaused = false;

    // 更新按钮状态
    startBtn.textContent = '重新开始';
    pauseBtn.disabled = false;
    pauseBtn.textContent = '暂停';

    // 移除游戏结束界面
    const overlay = document.querySelector('.game-over');
    if (overlay) {
        overlay.remove();
    }

    // 开始游戏循环
    if (gameLoop) {
        clearInterval(gameLoop);
    }
    gameLoop = setInterval(gameStep, gameSpeed);
    draw();
}

// 暂停游戏
function togglePause() {
    if (!isGameRunning) return;

    isPaused = !isPaused;
    pauseBtn.textContent = isPaused ? '继续' : '暂停';
}

// 游戏结束
function gameOver() {
    isGameRunning = false;
    clearInterval(gameLoop);
    gameLoop = null;

    // 更新最高分
    if (score > highScore) {
        highScore = score;
        highScoreElement.textContent = highScore;
        localStorage.setItem('snakeHighScore', highScore);
    }

    // 更新按钮状态
    pauseBtn.disabled = true;

    // 显示游戏结束界面
    const overlay = document.createElement('div');
    overlay.className = 'game-over';
    overlay.innerHTML = `
        <div class="game-over-content">
            <h2>游戏结束!</h2>
            <p>得分: ${score}</p>
            <p>最高分: ${highScore}</p>
            <button onclick="startGame()">再玩一次</button>
        </div>
    `;
    document.body.appendChild(overlay);
}

// 键盘控制
document.addEventListener('keydown', (e) => {
    if (!isGameRunning || isPaused) {
        // 按空格开始游戏
        if (e.key === ' ' || e.key === 'Enter') {
            if (!isGameRunning) {
                startGame();
            } else {
                togglePause();
            }
        }
        return;
    }

    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            if (direction.y !== 1) {
                nextDirection = { x: 0, y: -1 };
            }
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            if (direction.y !== -1) {
                nextDirection = { x: 0, y: 1 };
            }
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            if (direction.x !== 1) {
                nextDirection = { x: -1, y: 0 };
            }
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            if (direction.x !== -1) {
                nextDirection = { x: 1, y: 0 };
            }
            break;
        case ' ':
            togglePause();
            break;
    }
});

// 移动端控制按钮
document.getElementById('upBtn')?.addEventListener('click', () => {
    if (isGameRunning && !isPaused && direction.y !== 1) {
        nextDirection = { x: 0, y: -1 };
    }
});

document.getElementById('downBtn')?.addEventListener('click', () => {
    if (isGameRunning && !isPaused && direction.y !== -1) {
        nextDirection = { x: 0, y: 1 };
    }
});

document.getElementById('leftBtn')?.addEventListener('click', () => {
    if (isGameRunning && !isPaused && direction.x !== 1) {
        nextDirection = { x: -1, y: 0 };
    }
});

document.getElementById('rightBtn')?.addEventListener('click', () => {
    if (isGameRunning && !isPaused && direction.x !== -1) {
        nextDirection = { x: 1, y: 0 };
    }
});

// 按钮事件
startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);

// 初始绘制
initSnake();
generateFood();
draw();
