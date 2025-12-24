/**
 * Glory of Wardology - Othello Game
 */

// Constants
const BLACK = 1;
const WHITE = 2;
const EMPTY = 0;
const BOARD_SIZE = 8;

// DOM Elements
const boardElement = document.getElementById('board');
const messageElement = document.getElementById('game-message');
const countBlackElement = document.getElementById('count-black');
const countWhiteElement = document.getElementById('count-white');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalMessage = document.getElementById('modal-message');
const restartBtn = document.getElementById('restart-btn');
const modalRestartBtn = document.getElementById('modal-restart-btn');

// Start Screen Elements
const startScreen = document.getElementById('start-screen');
const modePvpBtn = document.getElementById('mode-pvp');
const modeCpuBtn = document.getElementById('mode-cpu');
const cpuOptions = document.getElementById('cpu-options');
const difficultySlider = document.getElementById('difficulty-slider');
const difficultyValue = document.getElementById('difficulty-value');
const startGameBtn = document.getElementById('start-game-btn');

// State
let board = [];
let currentPlayer = BLACK;
let gameActive = false;
let blackCount = 2;
let whiteCount = 2;
let isCpuMode = false;
let cpuLevel = 1;
let playerColor = BLACK; // Player is always Black in this simplified version for now

// Weights for board positions (Corner is best, X-squares are bad)
const WEIGHTS = [
    [120, -20, 20, 5, 5, 20, -20, 120],
    [-20, -40, -5, -5, -5, -5, -40, -20],
    [20, -5, 15, 3, 3, 15, -5, 20],
    [5, -5, 3, 3, 3, 3, -5, 5],
    [5, -5, 3, 3, 3, 3, -5, 5],
    [20, -5, 15, 3, 3, 15, -5, 20],
    [-20, -40, -5, -5, -5, -5, -40, -20],
    [120, -20, 20, 5, 5, 20, -20, 120]
];

// --- Initialization & Menus ---

function init() {
    setupEventListeners();
    // Show start screen by default, handled by CSS/HTML structure
}

function setupEventListeners() {
    modePvpBtn.addEventListener('click', () => {
        isCpuMode = false;
        modePvpBtn.classList.add('selected');
        modeCpuBtn.classList.remove('selected');
        cpuOptions.style.display = 'none';
    });

    modeCpuBtn.addEventListener('click', () => {
        isCpuMode = true;
        modeCpuBtn.classList.add('selected');
        modePvpBtn.classList.remove('selected');
        cpuOptions.style.display = 'block';
    });

    difficultySlider.addEventListener('input', (e) => {
        difficultyValue.textContent = e.target.value;
    });

    startGameBtn.addEventListener('click', () => {
        cpuLevel = parseInt(difficultySlider.value);
        startScreen.classList.add('hidden');
        startGame();
    });

    restartBtn.addEventListener('click', showStartScreen);
    modalRestartBtn.addEventListener('click', showStartScreen);
}

function showStartScreen() {
    modal.classList.add('hidden');
    startScreen.classList.remove('hidden');
    gameActive = false;
}

function startGame() {
    // Reset state
    board = Array(BOARD_SIZE).fill().map(() => Array(BOARD_SIZE).fill(EMPTY));
    currentPlayer = BLACK;
    gameActive = true;

    // Initial setup
    board[3][3] = WHITE;
    board[4][4] = WHITE;
    board[3][4] = BLACK;
    board[4][3] = BLACK;

    renderBoard();
    updateUI();

    // Initial Move Check
    checkNextTurn();
}

// --- Core Game Logic ---

function getFlippableStones(boardState, row, col, player) {
    if (boardState[row][col] !== EMPTY) return [];

    const opponent = player === BLACK ? WHITE : BLACK;
    const directions = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1], [0, 1],
        [1, -1], [1, 0], [1, 1]
    ];

    let allFlippable = [];

    directions.forEach(([dx, dy]) => {
        let r = row + dx;
        let c = col + dy;
        let stonesToFlip = [];

        while (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && boardState[r][c] === opponent) {
            stonesToFlip.push({ r, c });
            r += dx;
            c += dy;
        }

        if (stonesToFlip.length > 0 && r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && boardState[r][c] === player) {
            allFlippable = allFlippable.concat(stonesToFlip);
        }
    });

    return allFlippable;
}

function getValidMoves(boardState, player) {
    const moves = [];
    for (let i = 0; i < BOARD_SIZE; i++) {
        for (let j = 0; j < BOARD_SIZE; j++) {
            if (getFlippableStones(boardState, i, j, player).length > 0) {
                moves.push({ r: i, c: j });
            }
        }
    }
    return moves;
}

// --- UI Functions ---

function renderBoard() {
    boardElement.innerHTML = '';
    const validMoves = gameActive ? getValidMoves(board, currentPlayer) : [];

    // If CPU's turn, don't show valid moves to user (cleaner look)
    const showHints = !isCpuMode || (isCpuMode && currentPlayer === playerColor);

    for (let i = 0; i < BOARD_SIZE; i++) {
        for (let j = 0; j < BOARD_SIZE; j++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.row = i;
            cell.dataset.col = j;

            const isValid = validMoves.some(m => m.r === i && m.c === j);

            // Interaction: Only allow click if valid move AND (PvP OR (PvCPU & Player Turn))
            const isClickable = isValid && (!isCpuMode || currentPlayer === playerColor);

            if (isValid && showHints) {
                cell.classList.add('valid-move');
            }

            if (isClickable) {
                cell.onclick = () => executeMove(i, j);
            }

            if (board[i][j] !== EMPTY) {
                const stone = document.createElement('div');
                stone.classList.add('stone');
                stone.classList.add(board[i][j] === BLACK ? 'black' : 'white');
                cell.appendChild(stone);
            }

            boardElement.appendChild(cell);
        }
    }
    updateCounts();
}

function executeMove(row, col) {
    if (!gameActive) return;

    const stonesToFlip = getFlippableStones(board, row, col, currentPlayer);
    if (stonesToFlip.length === 0) return;

    // Apply move
    board[row][col] = currentPlayer;
    stonesToFlip.forEach(pos => {
        board[pos.r][pos.c] = currentPlayer;
    });

    // Switch turn
    currentPlayer = currentPlayer === BLACK ? WHITE : BLACK;

    renderBoard();
    updateUI();

    // Small delay to let UI update before checking next state or CPU move
    setTimeout(() => {
        checkNextTurn();
    }, 100);
}

function checkNextTurn() {
    if (!gameActive) return;

    const moves = getValidMoves(board, currentPlayer);

    if (moves.length === 0) {
        // Current player has no moves
        const opponent = currentPlayer === BLACK ? WHITE : BLACK;
        const opponentMoves = getValidMoves(board, opponent);

        if (opponentMoves.length === 0) {
            endGame();
            return;
        } else {
            // Pass
            const playerName = currentPlayer === BLACK ? '黒' : '白';
            alert(`${playerName} は置ける場所がありません。パスします。`);
            currentPlayer = opponent;
            updateUI();

            // If passed to CPU (in PvCPU mode)
            if (isCpuMode && currentPlayer !== playerColor) {
                setTimeout(cpuTurn, 800);
            } else {
                renderBoard(); // Re-render for player
            }
        }
    } else {
        // If CPU turn
        if (isCpuMode && currentPlayer !== playerColor) {
            setTimeout(cpuTurn, 800);
        }
    }
}

function updateCounts() {
    blackCount = 0;
    whiteCount = 0;
    for (let i = 0; i < BOARD_SIZE; i++) {
        for (let j = 0; j < BOARD_SIZE; j++) {
            if (board[i][j] === BLACK) blackCount++;
            if (board[i][j] === WHITE) whiteCount++;
        }
    }
    countBlackElement.textContent = blackCount;
    countWhiteElement.textContent = whiteCount;
}

function updateUI() {
    const playerText = currentPlayer === BLACK ? "あなたの番です (黒)" : "相手の番です (白)";
    // If CPU mode, adjust text
    if (isCpuMode) {
        if (currentPlayer === playerColor) {
            messageElement.textContent = "あなたの番です (黒)";
        } else {
            messageElement.textContent = "CPUが考え中...";
        }
    } else {
        messageElement.textContent = currentPlayer === BLACK ? "黒の番です" : "白の番です";
    }

    if (currentPlayer === BLACK) {
        document.getElementById('score-black').style.opacity = 1;
        document.getElementById('score-white').style.opacity = 0.5;
    } else {
        document.getElementById('score-black').style.opacity = 0.5;
        document.getElementById('score-white').style.opacity = 1;
    }
}

function endGame() {
    gameActive = false;
    let title = "";
    let msg = "";

    if (blackCount > whiteCount) {
        title = "黒の勝利！";
    } else if (whiteCount > blackCount) {
        title = "白の勝利！";
    } else {
        title = "引き分け";
    }
    msg = `${blackCount} 対 ${whiteCount}`;

    modalTitle.textContent = title;
    modalMessage.textContent = msg;
    modal.classList.remove('hidden');
}

// --- CPU Logic ---

function cpuTurn() {
    if (!gameActive) return;

    // determine depth/randomness based on level
    // Level 1: Random
    // Level 10: Minimax Depth 4

    const validMoves = getValidMoves(board, currentPlayer);
    if (validMoves.length === 0) return;

    let selectedMove;

    if (cpuLevel === 1) {
        // Pure Random
        const idx = Math.floor(Math.random() * validMoves.length);
        selectedMove = validMoves[idx];
    } else {
        // Minimax setup
        let depth = 1;
        if (cpuLevel >= 4) depth = 2;
        if (cpuLevel >= 7) depth = 3;
        if (cpuLevel >= 10) depth = 4; // Warning: Depth 4 might be slow in JS without optimization, but 8x8 is manageable

        // For levels 2, 3 we just use greedy evaluation (depth 0/1 essentially) or biased random
        if (cpuLevel <= 3) {
            // Simple greedy: sort by score and pick with some randomness
            validMoves.sort((a, b) => evaluateMove(board, b, currentPlayer) - evaluateMove(board, a, currentPlayer));
            // Level 2: Top 50% random, Level 3: Top 1 or 2
            const range = cpuLevel === 2 ? Math.ceil(validMoves.length / 2) : 1;
            const idx = Math.floor(Math.random() * range);
            selectedMove = validMoves[Math.min(idx, validMoves.length - 1)];
        } else {
            // Minimax
            selectedMove = getBestMove(board, currentPlayer, depth);
        }
    }

    executeMove(selectedMove.r, selectedMove.c);
}

// Helper to copy board
function cloneBoard(b) {
    return b.map(row => [...row]);
}

// Simple evaluation of board state
function evaluateBoard(boardState, player) {
    let score = 0;
    const opponent = player === BLACK ? WHITE : BLACK;

    for (let i = 0; i < BOARD_SIZE; i++) {
        for (let j = 0; j < BOARD_SIZE; j++) {
            if (boardState[i][j] === player) {
                score += WEIGHTS[i][j];
            } else if (boardState[i][j] === opponent) {
                score -= WEIGHTS[i][j];
            }
        }
    }
    return score;
}

// Heuristic for simple greedy
function evaluateMove(boardState, move, player) {
    return WEIGHTS[move.r][move.c];
}

// Minimax with Alpha-Beta
function getBestMove(initialBoard, player, depth) {
    let bestScore = -Infinity;
    let bestMove = null;
    const moves = getValidMoves(initialBoard, player);

    // Alpha-Beta
    let alpha = -Infinity;
    let beta = Infinity;

    for (const move of moves) {
        const newBoard = cloneBoard(initialBoard);
        // Apply move sim
        applyMoveSim(newBoard, move.r, move.c, player);

        const score = minimax(newBoard, depth - 1, false, player, alpha, beta);

        if (score > bestScore) {
            bestScore = score;
            bestMove = move;
        }
        alpha = Math.max(alpha, score);
    }
    return bestMove || moves[0]; // Fallback
}

function minimax(boardState, depth, isMaximizing, player, alpha, beta) {
    if (depth === 0) {
        return evaluateBoard(boardState, player);
    }

    // Determine current turn in sim
    const currentPlayerSim = isMaximizing ? player : (player === BLACK ? WHITE : BLACK);
    const moves = getValidMoves(boardState, currentPlayerSim);

    if (moves.length === 0) {
        // If pass?
        // Checking if opponent has moves
        const opponent = currentPlayerSim === BLACK ? WHITE : BLACK;
        const opMoves = getValidMoves(boardState, opponent);
        if (opMoves.length === 0) {
            // Game End
            return evaluateBoard(boardState, player); // Final score
        }
        // Pass - just continue without move but depth reduced? Or keep depth?
        // Simplify: skip turn
        return minimax(boardState, depth, !isMaximizing, player, alpha, beta);
    }

    if (isMaximizing) {
        let maxEval = -Infinity;
        for (const move of moves) {
            const newBoard = cloneBoard(boardState);
            applyMoveSim(newBoard, move.r, move.c, currentPlayerSim);
            const evaluation = minimax(newBoard, depth - 1, false, player, alpha, beta);
            maxEval = Math.max(maxEval, evaluation);
            alpha = Math.max(alpha, evaluation);
            if (beta <= alpha) break;
        }
        return maxEval;
    } else {
        let minEval = Infinity;
        for (const move of moves) {
            const newBoard = cloneBoard(boardState);
            applyMoveSim(newBoard, move.r, move.c, currentPlayerSim);
            const evaluation = minimax(newBoard, depth - 1, true, player, alpha, beta);
            minEval = Math.min(minEval, evaluation);
            beta = Math.min(beta, evaluation);
            if (beta <= alpha) break;
        }
        return minEval;
    }
}

// Apply move explicitly for simulation (no UI updates)
function applyMoveSim(boardState, r, c, player) {
    boardState[r][c] = player;
    const opponent = player === BLACK ? WHITE : BLACK;
    const directions = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1], [0, 1],
        [1, -1], [1, 0], [1, 1]
    ];

    directions.forEach(([dx, dy]) => {
        let row = r + dx;
        let col = c + dy;
        let stonesToFlip = [];
        while (row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE && boardState[row][col] === opponent) {
            stonesToFlip.push({ r: row, c: col });
            row += dx;
            col += dy;
        }
        if (stonesToFlip.length > 0 && row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE && boardState[row][col] === player) {
            stonesToFlip.forEach(pos => {
                boardState[pos.r][pos.c] = player;
            });
        }
    });
}

// Start
init();
