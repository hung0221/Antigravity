const canvas = document.getElementById('game-board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-piece');
const nextCtx = nextCanvas.getContext('2d');

const scoreElement = document.getElementById('score');
const levelElement = document.getElementById('level');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const restartBtn = document.getElementById('restart-btn');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreElement = document.getElementById('final-score');

const ROWS = 20;
const COLS = 10;
const BLOCK_SIZE = 30;

// 調整畫布大小與實際顯示比例
ctx.scale(1, 1);
nextCtx.scale(1, 1);

// Tetromino 顏色 (明亮彩色)
const COLORS = [
    null,
    '#00f0f0', // I (Cyan)
    '#0000f0', // J (Blue)
    '#f0a000', // L (Orange)
    '#f0f000', // O (Yellow)
    '#00f000', // S (Green)
    '#a000f0', // T (Purple)
    '#f00000'  // Z (Red)
];

// Tetromino 形狀定義 (以數字代表顏色索引)
const SHAPES = [
    [],
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
    [[2, 0, 0], [2, 2, 2], [0, 0, 0]], // J
    [[0, 0, 3], [3, 3, 3], [0, 0, 0]], // L
    [[4, 4], [4, 4]], // O
    [[0, 5, 5], [5, 5, 0], [0, 0, 0]], // S
    [[0, 6, 0], [6, 6, 6], [0, 0, 0]], // T
    [[7, 7, 0], [0, 7, 7], [0, 0, 0]]  // Z
];

let board = [];
let piece = null;
let nextPiece = null;
let score = 0;
let level = 1;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let isPaused = false;
let isGameOver = false;
let animationId = null;

// 初始化遊戲版面
function createBoard() {
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

// 建立新的方塊
function createPiece(type) {
    return {
        matrix: SHAPES[type],
        x: Math.floor(COLS / 2) - Math.floor(SHAPES[type][0].length / 2),
        y: 0,
        type: type
    };
}

// 隨機產生下一個方塊
function getRandomType() {
    return Math.floor(Math.random() * 7) + 1;
}

// 繪製方塊
function drawBlock(ctx, x, y, colorIndex) {
    const color = COLORS[colorIndex];
    ctx.fillStyle = color;
    ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    
    // 添加亮邊與暗邊產生立體感
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, 4);
    ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, 4, BLOCK_SIZE);
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE + BLOCK_SIZE - 4, BLOCK_SIZE, 4);
    ctx.fillRect(x * BLOCK_SIZE + BLOCK_SIZE - 4, y * BLOCK_SIZE, 4, BLOCK_SIZE);
    
    ctx.strokeStyle = 'rgba(0,0,0,0.1)';
    ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
}

// 繪製矩陣 (版面或目前方塊)
function drawMatrix(matrix, offset, context = ctx) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                drawBlock(context, x + offset.x, y + offset.y, value);
            }
        });
    });
}

// 繪製背景網格
function drawGrid() {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= COLS; i++) {
        ctx.beginPath();
        ctx.moveTo(i * BLOCK_SIZE, 0);
        ctx.lineTo(i * BLOCK_SIZE, canvas.height);
        ctx.stroke();
    }
    for (let i = 0; i <= ROWS; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * BLOCK_SIZE);
        ctx.lineTo(canvas.width, i * BLOCK_SIZE);
        ctx.stroke();
    }
}

// 繪製下一個方塊的預覽
function drawNextPiece() {
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    if (!nextPiece) return;

    // 計算置中偏移量
    const matrix = nextPiece.matrix;
    const width = matrix[0].length * BLOCK_SIZE;
    const height = matrix.length * BLOCK_SIZE;
    
    // 對於特定方塊稍微調整視覺置中
    let offsetX = (nextCanvas.width - width) / 2 / BLOCK_SIZE;
    let offsetY = (nextCanvas.height - height) / 2 / BLOCK_SIZE;

    drawMatrix(matrix, { x: offsetX, y: offsetY }, nextCtx);
}

// 繪製主畫面
function draw() {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    drawGrid();
    drawMatrix(board, { x: 0, y: 0 });
    
    if (piece) {
        drawMatrix(piece.matrix, { x: piece.x, y: piece.y });
    }
}

// 碰撞偵測
function collide(board, piece) {
    const m = piece.matrix;
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 &&
               (board[y + piece.y] && board[y + piece.y][x + piece.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

// 將方塊合併到版面
function merge(board, piece) {
    piece.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                board[y + piece.y][x + piece.x] = value;
            }
        });
    });
}

// 旋轉矩陣
function rotate(matrix, dir) {
    // 轉置
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) {
            [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
        }
    }
    // 鏡像
    if (dir > 0) {
        matrix.forEach(row => row.reverse());
    } else {
        matrix.reverse();
    }
}

// 處理方塊下落
function pieceDrop() {
    piece.y++;
    if (collide(board, piece)) {
        piece.y--;
        merge(board, piece);
        resetPiece();
        clearLines();
        if (collide(board, piece)) {
            gameOver();
        }
    }
    dropCounter = 0;
}

// 方塊左右移動
function pieceMove(dir) {
    piece.x += dir;
    if (collide(board, piece)) {
        piece.x -= dir;
    }
}

// 處理方塊旋轉，包含踢牆機制 (Wall Kick)
function pieceRotate(dir) {
    const pos = piece.x;
    let offset = 1;
    rotate(piece.matrix, dir);
    
    while (collide(board, piece)) {
        piece.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > piece.matrix[0].length) {
            // 無法旋轉，轉回來
            rotate(piece.matrix, -dir);
            piece.x = pos;
            return;
        }
    }
}

// 硬降落 (Hard Drop)
function pieceHardDrop() {
    while (!collide(board, piece)) {
        piece.y++;
    }
    piece.y--;
    merge(board, piece);
    resetPiece();
    clearLines();
    if (collide(board, piece)) {
        gameOver();
    }
    dropCounter = 0;
}

// 取得新的方塊並更新預覽
function resetPiece() {
    if (!nextPiece) {
        nextPiece = createPiece(getRandomType());
    }
    piece = nextPiece;
    piece.y = 0;
    nextPiece = createPiece(getRandomType());
    drawNextPiece();
}

// 消除已滿的行
function clearLines() {
    let rowCount = 0;
    outer: for (let y = board.length - 1; y >= 0; --y) {
        for (let x = 0; x < board[y].length; ++x) {
            if (board[y][x] === 0) {
                continue outer;
            }
        }
        
        // 移除滿的行，並在最上面補上空行
        const row = board.splice(y, 1)[0].fill(0);
        board.unshift(row);
        ++y; // 因為陣列被修改，再檢查一次同一個 y index
        rowCount++;
    }
    
    if (rowCount > 0) {
        updateScore(rowCount);
    }
}

// 更新分數與等級
function updateScore(linesCleared) {
    const lineScores = [0, 100, 300, 500, 800]; // 0, 1, 2, 3, 4 lines
    score += lineScores[linesCleared] * level;
    scoreElement.innerText = score;
    
    // 每 1000 分升一級
    const newLevel = Math.floor(score / 1000) + 1;
    if (newLevel > level) {
        level = newLevel;
        levelElement.innerText = level;
        // 增加下降速度 (最小 100ms)
        dropInterval = Math.max(100, 1000 - (level - 1) * 100);
    }
}

// 遊戲結束
function gameOver() {
    isGameOver = true;
    cancelAnimationFrame(animationId);
    finalScoreElement.innerText = score;
    gameOverScreen.classList.remove('hidden');
    pauseBtn.disabled = true;
}

// 遊戲迴圈
function update(time = 0) {
    if (isPaused || isGameOver) return;
    
    const deltaTime = time - lastTime;
    lastTime = time;
    
    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        pieceDrop();
    }
    
    draw();
    animationId = requestAnimationFrame(update);
}

// 開始新遊戲
function startGame() {
    createBoard();
    score = 0;
    level = 1;
    dropInterval = 1000;
    scoreElement.innerText = score;
    levelElement.innerText = level;
    isGameOver = false;
    isPaused = false;
    gameOverScreen.classList.add('hidden');
    startBtn.innerText = '重新開始';
    pauseBtn.disabled = false;
    pauseBtn.innerText = '暫停';
    
    nextPiece = null;
    resetPiece();
    
    if (animationId) cancelAnimationFrame(animationId);
    update();
}

// 暫停遊戲
function togglePause() {
    if (isGameOver || !piece) return; // 遊戲未開始或已結束
    
    isPaused = !isPaused;
    if (isPaused) {
        pauseBtn.innerText = '繼續';
        cancelAnimationFrame(animationId);
        // 畫面上顯示暫停文字
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#333';
        ctx.font = '30px Outfit';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
    } else {
        pauseBtn.innerText = '暫停';
        lastTime = performance.now(); // 避免恢復時方塊瞬間掉落
        update(lastTime);
    }
}

// 鍵盤事件監聽
document.addEventListener('keydown', event => {
    if (isGameOver || isPaused || !piece) return;
    
    // 阻止方向鍵捲動網頁
    if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(event.code) > -1) {
        event.preventDefault();
    }
    
    switch(event.code) {
        case 'ArrowLeft':
            pieceMove(-1);
            break;
        case 'ArrowRight':
            pieceMove(1);
            break;
        case 'ArrowDown':
            pieceDrop();
            break;
        case 'ArrowUp':
            pieceRotate(1);
            break;
        case 'Space':
            pieceHardDrop();
            break;
    }
    // 即時重繪，讓操作感覺更靈敏
    if(!isPaused && !isGameOver) {
        draw();
    }
});

// 按鈕事件監聽
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);

// 初始畫面繪製
createBoard();
draw();
