// 游戏常量定义
const COLS = 10; // 游戏板列数
const ROWS = 20; // 游戏板行数
const BLOCK_SIZE = 23; // 方块大小（像素）

// 游戏状态
let board = []; // 游戏板数据
let currentPiece = null; // 当前方块
let nextPiece = null; // 下一个方块
let gameInterval = null; // 游戏定时器
let score = 0; // 分数
let level = 1; // 等级
let lines = 0; // 消除行数
let highScore = 0; // 最高分
let isPlaying = false; // 游戏是否进行中
let isPaused = false; // 游戏是否暂停
let soundEnabled = true; // 音效开关
let countdownInterval = null; // 倒计时定时器

// 音效对象
const sounds = {
    move: null,
    rotate: null,
    drop: null,
    clear: null,
    gameOver: null,
    levelUp: null
};

// 方块定义 (每种形状的矩阵表示)
const SHAPES = {
    I: [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ],
    J: [
        [1, 0, 0],
        [1, 1, 1],
        [0, 0, 0]
    ],
    L: [
        [0, 0, 1],
        [1, 1, 1],
        [0, 0, 0]
    ],
    O: [
        [1, 1],
        [1, 1]
    ],
    S: [
        [0, 1, 1],
        [1, 1, 0],
        [0, 0, 0]
    ],
    T: [
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0]
    ],
    Z: [
        [1, 1, 0],
        [0, 1, 1],
        [0, 0, 0]
    ]
};

// 方块颜色映射
const COLORS = {
    I: 'I',
    J: 'J',
    L: 'L',
    O: 'O',
    S: 'S',
    T: 'T',
    Z: 'Z'
};

// HTML元素引用
const boardElement = document.getElementById('board');
const nextPieceElement = document.getElementById('nextPiece');
const scoreElement = document.getElementById('score');
const levelElement = document.getElementById('level');
const linesElement = document.getElementById('lines');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const gameOverElement = document.getElementById('gameOver');
const finalScoreElement = document.getElementById('finalScore');
const playAgainBtn = document.getElementById('playAgainBtn');

// 添加暂停遮罩层
function createPauseOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'pauseOverlay';
    overlay.className = 'game-over-overlay';
    overlay.innerHTML = `
        <div class="game-over-content">
            <h2>游戏暂停</h2>
            <p>按 P 键或点击继续按钮</p>
            <button id="resumeBtn">继续游戏</button>
        </div>
    `;
    document.body.appendChild(overlay);
    
    // 隐藏初始显示
    overlay.style.display = 'none';
    
    // 添加继续按钮事件
    document.getElementById('resumeBtn').addEventListener('click', pauseGame);
    
    return overlay;
}

let pauseOverlay = null;

// 初始化游戏板
function initBoard() {
    board = [];
    for (let row = 0; row < ROWS; row++) {
        board[row] = [];
        for (let col = 0; col < COLS; col++) {
            board[row][col] = 0;
        }
    }
    
    // 渲染空游戏板
    renderBoard();
    
    // 重置下一个方块预览区
    renderNextPiece();
}

// 渲染游戏板
function renderBoard() {
    boardElement.innerHTML = '';
    
    // 创建游戏板单元格
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            
            // 设置单元格颜色
            if (board[row][col]) {
                cell.classList.add(board[row][col]);
            } else {
                cell.classList.add('empty');
            }
            
            boardElement.appendChild(cell);
        }
    }
    
    // 渲染当前方块
    if (currentPiece) {
        for (let row = 0; row < currentPiece.shape.length; row++) {
            for (let col = 0; col < currentPiece.shape[row].length; col++) {
                if (currentPiece.shape[row][col]) {
                    const boardRow = currentPiece.row + row;
                    const boardCol = currentPiece.col + col;
                    
                    // 确保方块在游戏板范围内
                    if (boardRow >= 0 && boardRow < ROWS && boardCol >= 0 && boardCol < COLS) {
                        const cellIndex = boardRow * COLS + boardCol;
                        const cell = boardElement.children[cellIndex];
                        cell.className = 'cell';
                        cell.classList.add(currentPiece.color);
                    }
                }
            }
        }
    }
}

// 创建新方块
function createPiece() {
    // 随机选择方块类型
    const keys = Object.keys(SHAPES);
    const randomKey = keys[Math.floor(Math.random() * keys.length)];
    const shape = SHAPES[randomKey];
    const color = COLORS[randomKey];
    
    // 计算初始位置，使方块居中
    const col = Math.floor((COLS - shape[0].length) / 2);
    
    return {
        shape: shape,
        color: color,
        row: 0,
        col: col
    };
}

// 渲染下一个方块预览
function renderNextPiece() {
    nextPieceElement.innerHTML = '';
    
    // 创建预览区域的4x4网格
    for (let i = 0; i < 16; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell empty';
        nextPieceElement.appendChild(cell);
    }
    
    // 渲染下一个方块
    if (nextPiece) {
        // 计算居中位置
        const offsetRow = Math.floor((4 - nextPiece.shape.length) / 2);
        const offsetCol = Math.floor((4 - nextPiece.shape[0].length) / 2);
        
        for (let row = 0; row < nextPiece.shape.length; row++) {
            for (let col = 0; col < nextPiece.shape[row].length; col++) {
                if (nextPiece.shape[row][col]) {
                    const previewRow = offsetRow + row;
                    const previewCol = offsetCol + col;
                    const cellIndex = previewRow * 4 + previewCol;
                    
                    if (cellIndex >= 0 && cellIndex < 16) {
                        const cell = nextPieceElement.children[cellIndex];
                        cell.className = 'cell';
                        cell.classList.add(nextPiece.color);
                    }
                }
            }
        }
    }
}

// 检查方块移动是否有效
function isValidMove(piece, rowOffset = 0, colOffset = 0, newShape = null) {
    const shape = newShape || piece.shape;
    
    for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
            if (shape[row][col]) {
                const newRow = piece.row + row + rowOffset;
                const newCol = piece.col + col + colOffset;
                
                // 检查是否超出边界
                if (newRow >= ROWS || newCol < 0 || newCol >= COLS) {
                    return false;
                }
                
                // 检查是否与已固定的方块碰撞
                if (newRow >= 0 && board[newRow][newCol]) {
                    return false;
                }
            }
        }
    }
    
    return true;
}

// 旋转方块
function rotatePiece(piece) {
    if (!piece) return false;
    
    // 创建新的旋转形状矩阵
    const rows = piece.shape.length;
    const cols = piece.shape[0].length;
    const rotated = Array(cols).fill().map(() => Array(rows).fill(0));
    
    // 顺时针旋转90度
    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
            rotated[col][rows - 1 - row] = piece.shape[row][col];
        }
    }
    
    // 检查旋转后是否有效
    if (isValidMove(piece, 0, 0, rotated)) {
        piece.shape = rotated;
        renderBoard();
        
        // 播放旋转音效
        if (sounds.rotate) sounds.rotate();
        
        return true;
    }
    
    // 尝试墙踢（wall kick）：如果旋转后超出右侧边界，尝试向左移动
    if (isValidMove(piece, 0, -(rotated[0].length - piece.shape[0].length), rotated)) {
        piece.col -= (rotated[0].length - piece.shape[0].length);
        piece.shape = rotated;
        renderBoard();
        
        // 播放旋转音效
        if (sounds.rotate) sounds.rotate();
        
        return true;
    }
    
    // 尝试墙踢：如果旋转后超出左侧边界，尝试向右移动
    if (isValidMove(piece, 0, (piece.shape[0].length - rotated[0].length), rotated)) {
        piece.col += (piece.shape[0].length - rotated[0].length);
        piece.shape = rotated;
        renderBoard();
        
        // 播放旋转音效
        if (sounds.rotate) sounds.rotate();
        
        return true;
    }
    
    // 如果旋转无效，返回false
    return false;
}

// 将当前方块固定到游戏板上
function fixPieceToBoard() {
    for (let row = 0; row < currentPiece.shape.length; row++) {
        for (let col = 0; col < currentPiece.shape[row].length; col++) {
            if (currentPiece.shape[row][col]) {
                const boardRow = currentPiece.row + row;
                const boardCol = currentPiece.col + col;
                
                if (boardRow >= 0) {
                    board[boardRow][boardCol] = currentPiece.color;
                }
            }
        }
    }
    
    // 检查并消除完整的行
    checkLines();
    
    // 生成下一个方块
    spawnNextPiece();
    
    // 更新游戏状态显示
    updateGameStatus();
    
    // 检查游戏是否结束
    if (!isValidMove(currentPiece)) {
        gameOver();
    }
}

// 显示行消除动画
function showLineClearAnimation(rowsToClear) {
    if (!rowsToClear.length) return;
    
    // 添加消除动画类
    rowsToClear.forEach(row => {
        for (let col = 0; col < COLS; col++) {
            const cellIndex = row * COLS + col;
            const cell = boardElement.children[cellIndex];
            if (cell) {
                cell.classList.add('clear-line');
            }
        }
    });
    
    // 延迟后重新渲染游戏板
    setTimeout(() => {
        renderBoard();
    }, 300);
}

// 检查并消除完整的行
function checkLines() {
    let linesCleared = 0;
    const rowsToClear = [];
    
    // 从底部向上检查每一行
    for (let row = ROWS - 1; row >= 0; row--) {
        let isComplete = true;
        
        for (let col = 0; col < COLS; col++) {
            if (!board[row][col]) {
                isComplete = false;
                break;
            }
        }
        
        if (isComplete) {
            rowsToClear.push(row);
        }
    }
    
    // 如果有完整的行需要消除
    if (rowsToClear.length > 0) {
        // 显示消除动画
        showLineClearAnimation(rowsToClear);
        
        // 播放消除音效
        if (sounds.clear) sounds.clear();
        
        // 延迟实际消除行，等待动画完成
        setTimeout(() => {
            // 实际消除行
            rowsToClear.forEach(row => {
                for (let r = row; r > 0; r--) {
                    for (let c = 0; c < COLS; c++) {
                        board[r][c] = board[r - 1][c];
                    }
                }
                
                // 顶部行清空
                for (let c = 0; c < COLS; c++) {
                    board[0][c] = 0;
                }
            });
            
            // 更新分数和行数
            linesCleared = rowsToClear.length;
            
            // 根据消除行数计算分数
            const linePoints = [0, 100, 300, 500, 800]; // 0, 1, 2, 3, 4行的分数
            score += linePoints[linesCleared] * level;
            lines += linesCleared;
            
            // 根据行数更新等级
            const newLevel = Math.floor(lines / 10) + 1;
            if (newLevel > level) {
                level = newLevel;
                // 调整游戏速度
                if (gameInterval) {
                    clearInterval(gameInterval);
                    gameInterval = setInterval(gameLoop, getDropInterval());
                }
                
                // 播放升级音效
                if (sounds.levelUp) sounds.levelUp();
            }
            
            // 更新游戏状态显示
            updateGameStatus();
            
            // 重新渲染游戏板
            renderBoard();
        }, 300);
    }
}

// 生成下一个方块
function spawnNextPiece() {
    currentPiece = nextPiece || createPiece();
    nextPiece = createPiece();
    renderNextPiece();
    renderBoard();
}

// 获取方块下落间隔时间（根据等级调整速度）
function getDropInterval() {
    return Math.max(100, 1000 - (level - 1) * 100);
}

// 从本地存储加载最高分
function loadHighScore() {
    const saved = localStorage.getItem('tetrisHighScore');
    if (saved) {
        highScore = parseInt(saved);
    }
    return highScore;
}

// 保存最高分到本地存储
function saveHighScore() {
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('tetrisHighScore', highScore.toString());
    }
}

// 更新游戏状态显示
function updateGameStatus() {
    // 添加安全检查，确保元素存在
    if (scoreElement) scoreElement.textContent = score;
    if (levelElement) levelElement.textContent = level;
    if (linesElement) linesElement.textContent = lines;
    // 移除对不存在的highScoreElement的引用
}

// 游戏主循环
function gameLoop() {
    if (!isPaused && isPlaying) {
        moveDown();
    }
}

// 执行游戏开始倒计时
function runCountdown(callback) {
    let count = 3;
    
    // 显示倒计时
    if (countdownOverlay) {
        countdownOverlay.style.display = 'flex';
    }
    
    // 更新倒计时数字
    const countdownNumber = document.getElementById('countdownNumber');
    countdownNumber.textContent = count;
    
    // 播放倒计时音效
    if (sounds.move) sounds.move();
    
    // 设置倒计时定时器
    countdownInterval = setInterval(() => {
        count--;
        countdownNumber.textContent = count;
        
        // 播放倒计时音效
        if (sounds.move) sounds.move();
        
        if (count <= 0) {
            // 清除定时器
            clearInterval(countdownInterval);
            countdownInterval = null;
            
            // 隐藏倒计时
            if (countdownOverlay) {
                countdownOverlay.style.display = 'none';
            }
            
            // 执行回调
            if (callback) callback();
        }
    }, 1000);
}

// 开始游戏
function startGame() {
    if (isPlaying) return;
    
    // 初始化游戏状态
    score = 0;
    level = 1;
    lines = 0;
    isPlaying = true;
    isPaused = false;
    
    // 初始化游戏板
    initBoard();
    
    // 更新游戏状态显示
    updateGameStatus();
    
    // 更新按钮状态
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    resetBtn.disabled = false;
    
    // 隐藏游戏结束画面和暂停画面
    gameOverElement.style.display = 'none';
    if (pauseOverlay) {
        pauseOverlay.style.display = 'none';
    }
    
    // 确保游戏板可见
    boardElement.style.opacity = '1';
    
    // 执行倒计时
    runCountdown(() => {
        // 生成第一个方块
        spawnNextPiece();
        
        // 启动游戏循环
        gameInterval = setInterval(gameLoop, getDropInterval());
    });
}

// 暂停游戏
function pauseGame() {
    if (!isPlaying) return;
    
    isPaused = !isPaused;
    pauseBtn.textContent = isPaused ? '继续游戏' : '暂停游戏';
    
    // 显示/隐藏暂停遮罩
    if (pauseOverlay) {
        pauseOverlay.style.display = isPaused ? 'flex' : 'none';
    }
    
    // 添加暂停视觉效果
    if (isPaused) {
        boardElement.style.opacity = '0.5';
    } else {
        boardElement.style.opacity = '1';
    }
}

// 重置游戏
function resetGame() {
    // 清除游戏循环和倒计时
    if (gameInterval) {
        clearInterval(gameInterval);
        gameInterval = null;
    }
    
    if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
    }
    
    // 重置游戏状态
    isPlaying = false;
    isPaused = false;
    
    // 初始化游戏板
    initBoard();
    
    // 重置游戏状态显示
    score = 0;
    level = 1;
    lines = 0;
    updateGameStatus();
    
    // 更新按钮状态
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    pauseBtn.textContent = '暂停游戏';
    resetBtn.disabled = false;
    
    // 隐藏游戏结束画面、暂停画面和倒计时
    gameOverElement.style.display = 'none';
    if (pauseOverlay) {
        pauseOverlay.style.display = 'none';
    }
    if (countdownOverlay) {
        countdownOverlay.style.display = 'none';
    }
    
    // 确保游戏板可见
    boardElement.style.opacity = '1';
}

// 游戏结束
function gameOver() {
    // 清除游戏循环
    if (gameInterval) {
        clearInterval(gameInterval);
        gameInterval = null;
    }
    
    isPlaying = false;
    
    // 保存最高分
    saveHighScore();
    
    // 更新按钮状态
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    
    // 播放游戏结束音效
    if (sounds.gameOver) sounds.gameOver();
    
    // 显示游戏结束画面，包含最高分信息
    finalScoreElement.textContent = score;
    gameOverElement.style.display = 'flex';
    
    // 添加最高分显示（如果当前分数不是最高分）
    if (score < highScore) {
        let highScoreElement = document.getElementById('highScore');
        if (!highScoreElement) {
            highScoreElement = document.createElement('p');
            highScoreElement.id = 'highScore';
            highScoreElement.style.marginBottom = '20px';
            highScoreElement.style.color = '#f39c12';
            const finalScoreElement = document.querySelector('.game-over-content p');
            finalScoreElement.parentNode.insertBefore(highScoreElement, finalScoreElement.nextSibling);
        }
        highScoreElement.textContent = `最高分: ${highScore}`;
    }
}

// 方块移动函数
function moveLeft() {
    if (!isPlaying || isPaused || !currentPiece) return;
    
    if (isValidMove(currentPiece, 0, -1)) {
        currentPiece.col--;
        renderBoard();
        
        // 播放移动音效
        if (sounds.move) sounds.move();
    }
}

function moveRight() {
    if (!isPlaying || isPaused || !currentPiece) return;
    
    if (isValidMove(currentPiece, 0, 1)) {
        currentPiece.col++;
        renderBoard();
        
        // 播放移动音效
        if (sounds.move) sounds.move();
    }
}

function moveDown() {
    if (!isPlaying || !currentPiece) return;
    
    if (isValidMove(currentPiece, 1, 0)) {
        currentPiece.row++;
        renderBoard();
    } else {
        // 方块无法继续下落，固定到游戏板上
        
        // 播放下落音效
        if (sounds.drop) sounds.drop();
        
        fixPieceToBoard();
    }
}

function hardDrop() {
    if (!isPlaying || isPaused || !currentPiece) return;
    
    // 尽可能地向下移动方块
    let dropDistance = 0;
    while (isValidMove(currentPiece, dropDistance + 1, 0)) {
        dropDistance++;
    }
    
    // 移动方块到底部
    currentPiece.row += dropDistance;
    
    // 播放下落音效
    if (sounds.drop) sounds.drop();
    
    // 立即固定方块（不增加分数奖励）
    fixPieceToBoard();
}

// 键盘控制
function setupKeyboardControls() {
    document.addEventListener('keydown', (e) => {
        // 防止按键滚动页面
        if ([37, 38, 39, 40, 32].includes(e.keyCode)) {
            e.preventDefault();
        }
        
        switch (e.keyCode) {
            case 37: // 左箭头
                moveLeft();
                break;
            case 38: // 上箭头
                rotatePiece(currentPiece);
                break;
            case 39: // 右箭头
                moveRight();
                break;
            case 40: // 下箭头
                moveDown();
                break;
            case 32: // 空格键
                hardDrop();
                break;
            case 80: // P键 - 暂停
                if (isPlaying) {
                    pauseGame();
                }
                break;
            case 82: // R键 - 重置
                resetGame();
                break;
        }
    });
}

// 设置按钮事件监听器
function setupButtonListeners() {
    startBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', pauseGame);
    resetBtn.addEventListener('click', resetGame);
    playAgainBtn.addEventListener('click', startGame);
}

// 初始化音效
function initSounds() {
    // 创建音频上下文
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioContext();
    
    // 创建音效函数
    function createSound(frequency, duration, type = 'square') {
        return () => {
            if (!soundEnabled) return;
            
            try {
                // 创建振荡器
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();
                
                // 连接节点
                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);
                
                // 设置音效参数
                oscillator.type = type;
                oscillator.frequency.value = frequency;
                
                // 设置音量曲线（淡入淡出）
                gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
                gainNode.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.01);
                gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + duration);
                
                // 播放音效
                oscillator.start(audioCtx.currentTime);
                oscillator.stop(audioCtx.currentTime + duration);
            } catch (e) {
                console.log('音效播放失败:', e);
            }
        };
    }
    
    // 初始化各种音效
    sounds.move = createSound(300, 0.05);
    sounds.rotate = createSound(400, 0.1);
    sounds.drop = createSound(600, 0.15);
    sounds.clear = createSound(800, 0.3, 'sine');
    sounds.gameOver = createSound(200, 0.8, 'triangle');
    sounds.levelUp = createSound(1000, 0.5, 'sine');
}

// 创建音效开关按钮
function createSoundToggle() {
    const toggleContainer = document.createElement('div');
    toggleContainer.className = 'sound-toggle';
    toggleContainer.style.marginBottom = '10px';
    
    const toggle = document.createElement('button');
    toggle.id = 'soundToggle';
    toggle.textContent = '🔊';
    toggle.style.padding = '5px 10px';
    toggle.style.fontSize = '1.2rem';
    toggle.style.background = 'none';
    toggle.style.border = '1px solid #3498db';
    toggle.style.borderRadius = '5px';
    toggle.style.color = '#3498db';
    toggle.style.cursor = 'pointer';
    
    toggle.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        toggle.textContent = soundEnabled ? '🔊' : '🔇';
    });
    
    toggleContainer.appendChild(toggle);
    
    // 将按钮添加到游戏信息区域顶部
    const gameInfo = document.querySelector('.game-info');
    gameInfo.insertBefore(toggleContainer, gameInfo.firstChild);
}

// 创建移动设备触摸控制
function createTouchControls() {
    // 检查是否需要创建触摸控制
    if (window.innerWidth > 700) return;
    
    const mobileControls = document.createElement('div');
    mobileControls.className = 'mobile-controls';
    
    mobileControls.innerHTML = `
        <div class="control-row">
            <button id="touchRotate" class="control-btn">⟳</button>
        </div>
        <div class="control-row">
            <button id="touchLeft" class="control-btn">←</button>
            <button id="touchDown" class="control-btn">↓</button>
            <button id="touchRight" class="control-btn">→</button>
        </div>
        <div class="control-row">
            <button id="touchDrop" class="control-btn">⏬</button>
        </div>
    `;
    
    document.querySelector('.game-container').appendChild(mobileControls);
    
    // 添加触摸控制事件
    document.getElementById('touchLeft').addEventListener('click', moveLeft);
    document.getElementById('touchRight').addEventListener('click', moveRight);
    document.getElementById('touchDown').addEventListener('click', moveDown);
    document.getElementById('touchRotate').addEventListener('click', () => {
        rotatePiece(currentPiece);
    });
    document.getElementById('touchDrop').addEventListener('click', hardDrop);
}

// 创建倒计时显示
function createCountdown() {
    const overlay = document.createElement('div');
    overlay.id = 'countdownOverlay';
    overlay.className = 'game-over-overlay';
    overlay.innerHTML = `
        <div class="game-over-content">
            <h2 id="countdownNumber">3</h2>
        </div>
    `;
    
    // 设置倒计时样式
    const countdownNumber = overlay.querySelector('#countdownNumber');
    countdownNumber.style.fontSize = '5rem';
    countdownNumber.style.color = '#3498db';
    
    document.body.appendChild(overlay);
    overlay.style.display = 'none';
    
    return overlay;
}

// 初始化游戏
function initGame() {
    // 创建暂停遮罩
    pauseOverlay = createPauseOverlay();
    
    // 创建倒计时
    countdownOverlay = createCountdown();
    
    // 初始化音效
    initSounds();
    
    // 创建音效开关
    createSoundToggle();
    
    // 创建触摸控制
    createTouchControls();
    
    // 加载最高分
    loadHighScore();
    
    // 初始化游戏板
    initBoard();
    
    // 设置控制
    setupKeyboardControls();
    setupButtonListeners();
    
    // 更新按钮状态
    pauseBtn.disabled = true;
    resetBtn.disabled = false;
}

let countdownOverlay = null;

// 当页面加载完成后初始化游戏
window.addEventListener('load', initGame);