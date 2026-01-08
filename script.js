const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ตัวแปรสถานะเกม
let score = 0;
let level = 1;
let highScore = localStorage.getItem("breakoutHighScore") || 0;
document.getElementById("highScore").innerText = highScore;

let isGameActive = false;
let isMuted = false;
let ballRadius = 8;
let x, y, dx, dy, paddleX;
const paddleHeight = 12;
const paddleWidth = 90;

// ระบบควบคุม Keyboard
let rightPressed = false;
let leftPressed = false;

// --- 1. ระบบเสียง (Web Audio API) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(freq, type = 'sine', duration = 0.1) {
    if (isMuted) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

function toggleMute() {
    isMuted = !isMuted;
    document.getElementById("muteBtn").innerText = isMuted ? "🔇" : "🔊";
}

// --- 2. การควบคุม (Mouse + Keyboard) ---
document.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const relativeX = e.clientX - rect.left;
    if (relativeX > 0 && relativeX < canvas.width) {
        paddleX = relativeX - paddleWidth / 2;
    }
}, false);

document.addEventListener("keydown", (e) => {
    if (e.key === "Right" || e.key === "ArrowRight" || e.key === "d" || e.key === "D") rightPressed = true;
    if (e.key === "Left" || e.key === "ArrowLeft" || e.key === "a" || e.key === "A") leftPressed = true;
}, false);

document.addEventListener("keyup", (e) => {
    if (e.key === "Right" || e.key === "ArrowRight" || e.key === "d" || e.key === "D") rightPressed = false;
    if (e.key === "Left" || e.key === "ArrowLeft" || e.key === "a" || e.key === "A") leftPressed = false;
}, false);

// --- 3. ระบบอิฐและด่าน ---
const brickColumnCount = 5;
const brickWidth = 75;
const brickHeight = 20;
const brickPadding = 10;
const brickOffsetTop = 40;
const brickOffsetLeft = 30;
let bricks = [];

function initLevel() {
    x = canvas.width / 2;
    y = canvas.height - 35;
    dx = 2.5 + (level * 0.5); // ความเร็วเพิ่มขึ้นตามด่าน
    dy = -(2.5 + (level * 0.5));
    paddleX = (canvas.width - paddleWidth) / 2;
    document.getElementById("level").innerText = level; // อัปเดตเลขด่านบนจอ
    
    let brickRowCount = 2 + level; // จำนวนแถวเพิ่มขึ้นตามด่าน
    bricks = [];
    for (let c = 0; c < brickColumnCount; c++) {
        bricks[c] = [];
        for (let r = 0; r < brickRowCount; r++) {
            bricks[c][r] = { x: 0, y: 0, status: 1 };
        }
    }
}

function startGame() {
    document.getElementById("startModal").classList.remove("active");
    isGameActive = true;
    initLevel();
    playSound(523.25, 'sine', 0.3);
    draw();
}

function collisionDetection() {
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < bricks[c].length; r++) {
            let b = bricks[c][r];
            if (b.status === 1) {
                if (x > b.x && x < b.x + brickWidth && y > b.y && y < b.y + brickHeight) {
                    dy = -dy;
                    b.status = 0;
                    score++;
                    document.getElementById("score").innerText = score;
                    playSound(400 + (score * 10), 'square');

                    if (checkWin()) {
                        level++;
                        playSound(880, 'sine', 0.5);
                        initLevel(); // เลข level จะถูกอัปเดตในฟังก์ชันนี้
                    }
                }
            }
        }
    }
}

function checkWin() {
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < bricks[c].length; r++) {
            if (bricks[c][r].status === 1) return false;
        }
    }
    return true;
}

// --- 4. การวาดกราฟิก ---
function drawBall() {
    ctx.beginPath();
    ctx.arc(x, y, ballRadius, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#38bdf8";
    ctx.fill();
    ctx.closePath();
    ctx.shadowBlur = 0;
}

function drawPaddle() {
    ctx.beginPath();
    ctx.roundRect(paddleX, canvas.height - paddleHeight, paddleWidth, paddleHeight, 6);
    ctx.fillStyle = "#38bdf8";
    ctx.fill();
    ctx.closePath();
}

function drawBricks() {
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < bricks[c].length; r++) {
            if (bricks[c][r].status === 1) {
                let brickX = (c * (brickWidth + brickPadding)) + brickOffsetLeft;
                let brickY = (r * (brickHeight + brickPadding)) + brickOffsetTop;
                bricks[c][r].x = brickX;
                bricks[c][r].y = brickY;
                ctx.beginPath();
                ctx.roundRect(brickX, brickY, brickWidth, brickHeight, 5);
                ctx.fillStyle = `hsl(${200 + (r * 25)}, 70%, 50%)`;
                ctx.fill();
                ctx.closePath();
            }
        }
    }
}

// --- 5. Game Loop ---
function draw() {
    if (!isGameActive) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    drawBricks(); drawBall(); drawPaddle();
    collisionDetection();

    // ขยับไม้ด้วย Keyboard
    if (rightPressed && paddleX < canvas.width - paddleWidth) paddleX += 7;
    else if (leftPressed && paddleX > 0) paddleX -= 7;

    // เด้งกำแพง
    if (x + dx > canvas.width - ballRadius || x + dx < ballRadius) {
        dx = -dx; playSound(300);
    }
    if (y + dy < ballRadius) {
        dy = -dy; playSound(300);
    } else if (y + dy > canvas.height - ballRadius) {
        if (x > paddleX && x < paddleX + paddleWidth) {
            let impactPos = (x - (paddleX + paddleWidth/2)) / (paddleWidth/2);
            dx = impactPos * 4;
            dy = -dy;
            playSound(500);
        } else {
            gameOver();
            return;
        }
    }
    x += dx; y += dy;
    requestAnimationFrame(draw);
}

function gameOver() {
    isGameActive = false;
    playSound(150, 'sawtooth', 0.6);
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("breakoutHighScore", highScore);
    }
    document.getElementById("finalScore").innerText = score;
    document.getElementById("bestScore").innerText = highScore;
    document.getElementById("modal").style.display = "flex";
}

function restartGame() {
    document.location.reload();
}