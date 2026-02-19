const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

canvas.focus();

let player = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    r: 18,
    speed: 5,
    hp: 100,
    shield: false
};

let enemies = [];
let wave = 1;
let level = 1;
let isPaused = false;
let isStarted = false;
let waveTime = 10;
let currentTimer = waveTime;
let keys = {};

let extraEnemyMultiplier = 2;

// Klavye Kontrolleri
window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    keys[e.code] = true;

    if (e.code === 'Space' && !isStarted) {
        isStarted = true;
        isPaused = false;
        document.getElementById('start-screen').classList.add('hidden');
        spawnEnemies();
        requestAnimationFrame(gameLoop);
    }
});

window.addEventListener('keyup', (e) => keys[e.code] = false);

// ---------- GÜNCELLENMİŞ ENEMY SPAWN FONKSİYONU ----------
// Düşmanlar karakterden biraz daha büyük
function spawnEnemies() {
    enemies = [];
    const count = 5 + (wave * 4) + (wave * extraEnemyMultiplier);

    for (let i = 0; i < count; i++) {
        const side = Math.floor(Math.random() * 4);
        let x, y;

        if (side === 0) { x = Math.random() * canvas.width; y = -50; }
        else if (side === 1) { x = canvas.width + 50; y = Math.random() * canvas.height; }
        else if (side === 2) { x = Math.random() * canvas.width; y = canvas.height + 50; }
        else { x = -50; y = Math.random() * canvas.height; }

        enemies.push({
            x: x,
            y: y,
            r: player.r + 6,  // ✅ Karakterden biraz daha büyük
            speed: 1.5 + (wave * 0.3)
        });
    }
}

// Upgrade fonksiyonu
function applyUpgrade(type) {
    if (type === 'health') {
        let missingHp = 100 - player.hp;
        player.hp += (missingHp * 0.25);
        if (player.hp > 100) player.hp = 100;
    }
    
    if (type === 'speed') player.speed += 1.5;
    
    if (type === 'shield') {
        player.shield = true;
        setTimeout(() => { player.shield = false; }, 5000);
    }

    updateUI();
    document.getElementById('upgrade-menu').classList.add('hidden');

    wave++;
    level++;
    waveTime += 5;
    currentTimer = waveTime;

    document.getElementById('wave-text').innerText = `WAVE ${wave}`;
    document.getElementById('level-text').innerText = `LEVEL ${level}`;
    document.getElementById('timer-val').innerText = currentTimer;

    isPaused = false;
    spawnEnemies();
    requestAnimationFrame(gameLoop);
}

function updateUI() {
    const bar = document.getElementById('health-bar');
    bar.style.width = Math.max(0, player.hp) + "%";
    bar.innerText = Math.ceil(Math.max(0, player.hp)) + "%";
    
    if(player.hp < 30) bar.style.background = "#e74c3c";
    else if(player.hp < 60) bar.style.background = "#f1c40f";
    else bar.style.background = "#27ae60";
}

setInterval(() => {
    if (!isPaused && isStarted) {
        currentTimer--;
        document.getElementById('timer-val').innerText = currentTimer;

        if (currentTimer <= 0) {
            isPaused = true;
            document.getElementById('upgrade-menu').classList.remove('hidden');
        }
    }
}, 1000);

function update() {
    if (isPaused || !isStarted) return;

    if (keys['KeyW'] || keys['ArrowUp']) player.y -= player.speed;
    if (keys['KeyS'] || keys['ArrowDown']) player.y += player.speed;
    if (keys['KeyA'] || keys['ArrowLeft']) player.x -= player.speed;
    if (keys['KeyD'] || keys['ArrowRight']) player.x += player.speed;

    player.x = Math.max(player.r, Math.min(canvas.width - player.r, player.x));
    player.y = Math.max(player.r, Math.min(canvas.height - player.r, player.y));

    for (let i = 0; i < enemies.length; i++) {
        let enemy = enemies[i];
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        enemy.x += (dx / dist) * enemy.speed;
        enemy.y += (dy / dist) * enemy.speed;

        for (let j = i + 1; j < enemies.length; j++) {
            let other = enemies[j];
            const dx2 = other.x - enemy.x;
            const dy2 = other.y - enemy.y;
            const dist2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
            const minDist = enemy.r + other.r;

            if (dist2 < minDist) {
                const angle = Math.atan2(dy2, dx2);
                const overlap = minDist - dist2;
                const moveX = Math.cos(angle) * overlap / 2;
                const moveY = Math.sin(angle) * overlap / 2;
                enemy.x -= moveX;
                enemy.y -= moveY;
                other.x += moveX;
                other.y += moveY;
            }
        }

        // ---------- ÖLÜM KONTROLÜ -------------
        if (dist < player.r + enemy.r) {
            if (!player.shield) {
                player.hp -= 0.15;
                updateUI();
            }

            if (player.hp <= 0) {
                player.hp = 0;
                updateUI();
                isPaused = true;
                isStarted = false;
                document.getElementById("game-over").classList.remove("hidden");
                return;
            }
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
    ctx.fillStyle = player.shield ? '#3498db' : 'white';
    ctx.shadowBlur = player.shield ? 25 : 15;
    ctx.shadowColor = player.shield ? '#3498db' : 'white';
    ctx.fill();
    ctx.closePath();
    ctx.restore();

    enemies.forEach(enemy => {
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, enemy.r, 0, Math.PI * 2);
        ctx.fillStyle = '#ff4757';
        ctx.fill();
        ctx.closePath();
    });
}

function gameLoop() {
    if (isPaused || !isStarted) return;
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// ---------- YENİDEN BAŞLAT FONKSİYONU ----------
// Upgradeleri ve süreyi sıfırlayıp wave 1’den başlatır
function restartGame() {
    player.hp = 100;
    player.x = canvas.width / 2;
    player.y = canvas.height / 2;
    player.speed = 5;       // Upgrade ile alınan hız sıfırlanır
    player.shield = false;  // Kalkan sıfırlanır

    wave = 1;               
    level = 1;

    // Süreyi sıfırla
    waveTime = 10;          // Başlangıç süresi
    currentTimer = waveTime;

    // UI Güncelle
    document.getElementById("game-over").classList.add("hidden");
    document.getElementById('wave-text').innerText = `WAVE ${wave}`;
    document.getElementById('level-text').innerText = `LEVEL ${level}`;
    document.getElementById('timer-val').innerText = currentTimer;

    // Upgrade menüsünü gizle
    document.getElementById('upgrade-menu').classList.add('hidden');

    updateUI();
    spawnEnemies();

    isPaused = false;
    isStarted = true;
    requestAnimationFrame(gameLoop);
}