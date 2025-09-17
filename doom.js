
const canvas = document.getElementById('doomCanvas');
const ctx = canvas.getContext('2d');

const screenWidth = window.innerWidth;
const screenHeight = window.innerHeight;

canvas.width = screenWidth;
canvas.height = screenHeight;

const map = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,1,0,0,2,0,0,0,0,0,1,0,0,1],
    [1,0,1,0,0,0,0,0,0,0,0,0,0,1,0,1],
    [1,0,0,0,0,0,2,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1],
    [1,0,2,0,0,0,0,0,0,0,2,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

const player = {
    x: 8.0,
    y: 8.0,
    dirX: -1.0,
    dirY: 0.0,
    planeX: 0.0,
    planeY: 0.66,
    moveSpeed: 0.05,
    rotSpeed: 0.05
};

let isShooting = false;

class Sprite {
    constructor(x, y, texture) {
        this.x = x;
        this.y = y;
        this.texture = texture;
        this.state = 'IDLE';
        this.speed = 0.02;
        this.detectionRadius = 5.0;
    }

    draw(stripe, drawStartY, spriteHeight) {
        // simple humanoid shape
        const headHeight = spriteHeight / 4;
        const bodyHeight = spriteHeight - headHeight;

        // head
        ctx.fillStyle = '#FFC0CB'; // Pink
        ctx.fillRect(stripe, drawStartY, 1, headHeight);

        // body
        ctx.fillStyle = '#8B4513'; // SaddleBrown
        ctx.fillRect(stripe, drawStartY + headHeight, 1, bodyHeight);
    }

    update() {
        const dist = Math.sqrt((player.x - this.x) ** 2 + (player.y - this.y) ** 2);

        if (dist < this.detectionRadius) {
            this.state = 'CHASING';
        }

        if (this.state === 'CHASING') {
            const angle = Math.atan2(player.y - this.y, player.x - this.x);
            const moveX = Math.cos(angle) * this.speed;
            const moveY = Math.sin(angle) * this.speed;

            if (map[Math.floor(this.x + moveX)][Math.floor(this.y)] === 0) {
                this.x += moveX;
            }
            if (map[Math.floor(this.x)][Math.floor(this.y + moveY)] === 0) {
                this.y += moveY;
            }
        }
    }
}

const sprites = [
    new Sprite(3, 3, 2),
    new Sprite(4, 6, 2),
    new Sprite(8, 5, 2)
];

const spawnPoints = [
    { x: 3, y: 3 },
    { x: 4, y: 6 },
    { x: 8, y: 5 },
    { x: 2, y: 8 },
    { x: 10, y: 10 }
];

const projectiles = [];
const zBuffer = new Array(screenWidth);

function respawnEnemy() {
    if (sprites.length < 5) { // Limit the number of enemies
        const spawnPoint = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
        let isOccupied = false;
        for (let i = 0; i < sprites.length; i++) {
            if (sprites[i].x === spawnPoint.x && sprites[i].y === spawnPoint.y) {
                isOccupied = true;
                break;
            }
        }
        if (!isOccupied) {
            sprites.push(new Sprite(spawnPoint.x, spawnPoint.y, 2));
        }
    }
}

setInterval(respawnEnemy, 5000);

function gameLoop() {
    ctx.clearRect(0, 0, screenWidth, screenHeight);

    for (let x = 0; x < screenWidth; x++) {
        const cameraX = 2 * x / screenWidth - 1;
        const rayDirX = player.dirX + player.planeX * cameraX;
        const rayDirY = player.dirY + player.planeY * cameraX;

        let mapX = Math.floor(player.x);
        let mapY = Math.floor(player.y);

        let sideDistX;
        let sideDistY;

        const deltaDistX = Math.abs(1 / rayDirX);
        const deltaDistY = Math.abs(1 / rayDirY);
        let perpWallDist;

        let stepX;
        let stepY;

        let hit = 0;
        let side;

        if (rayDirX < 0) {
            stepX = -1;
            sideDistX = (player.x - mapX) * deltaDistX;
        } else {
            stepX = 1;
            sideDistX = (mapX + 1.0 - player.x) * deltaDistX;
        }

        if (rayDirY < 0) {
            stepY = -1;
            sideDistY = (player.y - mapY) * deltaDistY;
        } else {
            stepY = 1;
            sideDistY = (mapY + 1.0 - player.y) * deltaDistY;
        }

        while (hit === 0) {
            if (sideDistX < sideDistY) {
                sideDistX += deltaDistX;
                mapX += stepX;
                side = 0;
            } else {
                sideDistY += deltaDistY;
                mapY += stepY;
                side = 1;
            }
            if (map[mapX][mapY] > 0) hit = 1;
        }

        if (side === 0) {
            perpWallDist = (mapX - player.x + (1 - stepX) / 2) / rayDirX;
        } else {
            perpWallDist = (mapY - player.y + (1 - stepY) / 2) / rayDirY;
        }

        zBuffer[x] = perpWallDist;

        const lineHeight = Math.floor(screenHeight / perpWallDist);

        let drawStart = -lineHeight / 2 + screenHeight / 2;
        if (drawStart < 0) drawStart = 0;
        let drawEnd = lineHeight / 2 + screenHeight / 2;
        if (drawEnd >= screenHeight) drawEnd = screenHeight - 1;

        let color;
        switch(map[mapX][mapY]) {
            case 1: color = "#9400D3"; break; // DarkViolet
            case 2: color = "#FF0000"; break; // Red
            default: color = "#FFFF00"; break; // Yellow
        }

        if (side === 1) {
            const r = parseInt(color.substring(1, 3), 16);
            const g = parseInt(color.substring(3, 5), 16);
            const b = parseInt(color.substring(5, 7), 16);
            color = `rgb(${r/2}, ${g/2}, ${b/2})`;
        }

        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.moveTo(x, drawStart);
        ctx.lineTo(x, drawEnd);
        ctx.stroke();
    }

    // Sprite casting
    sprites.sort((a, b) => ((player.x - a.x) ** 2 + (player.y - a.y) ** 2) - ((player.x - b.x) ** 2 + (player.y - b.y) ** 2));

    for (let i = 0; i < sprites.length; i++) {
        sprites[i].update();
        const spriteX = sprites[i].x - player.x;
        const spriteY = sprites[i].y - player.y;

        const invDet = 1.0 / (player.planeX * player.dirY - player.dirX * player.planeY);

        const transformX = invDet * (player.dirY * spriteX - player.dirX * spriteY);
        const transformY = invDet * (-player.planeY * spriteX + player.planeX * spriteY);

        const spriteScreenX = Math.floor((screenWidth / 2) * (1 + transformX / transformY));

        const spriteHeight = Math.abs(Math.floor(screenHeight / (transformY)));
        let drawStartY = -spriteHeight / 2 + screenHeight / 2;
        if (drawStartY < 0) drawStartY = 0;
        let drawEndY = spriteHeight / 2 + screenHeight / 2;
        if (drawEndY >= screenHeight) drawEndY = screenHeight - 1;

        const spriteWidth = Math.abs(Math.floor(screenHeight / (transformY)));
        let drawStartX = -spriteWidth / 2 + spriteScreenX;
        if (drawStartX < 0) drawStartX = 0;
        let drawEndX = spriteWidth / 2 + spriteScreenX;
        if (drawEndX >= screenWidth) drawEndX = screenWidth - 1;

        for (let stripe = drawStartX; stripe < drawEndX; stripe++) {
            if (transformY > 0 && stripe > 0 && stripe < screenWidth && transformY < zBuffer[stripe]) {
                sprites[i].draw(stripe, drawStartY, spriteHeight);
            }
        }
    }

    // Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
        projectiles[i].x += projectiles[i].dirX * 0.1;
        projectiles[i].y += projectiles[i].dirY * 0.1;

        // Collision with walls
        if (map[Math.floor(projectiles[i].x)][Math.floor(projectiles[i].y)] > 0) {
            projectiles.splice(i, 1);
            continue;
        }

        // Collision with sprites
        for (let j = 0; j < sprites.length; j++) {
            if (Math.abs(projectiles[i].x - sprites[j].x) < 0.5 && Math.abs(projectiles[i].y - sprites[j].y) < 0.5) {
                sprites.splice(j, 1);
                projectiles.splice(i, 1);
                break;
            }
        }
    }

    // Draw projectiles on screen
    for (let i = 0; i < projectiles.length; i++) {
        const projX = projectiles[i].x - player.x;
        const projY = projectiles[i].y - player.y;

        const invDet = 1.0 / (player.planeX * player.dirY - player.dirX * player.planeY);

        const transformX = invDet * (player.dirY * projX - player.dirX * projY);
        const transformY = invDet * (-player.planeY * projX + player.planeX * projY);

        const projScreenX = Math.floor((screenWidth / 2) * (1 + transformX / transformY));
        const projHeight = Math.abs(Math.floor(screenHeight / (transformY)));

        ctx.fillStyle = 'white';
        ctx.fillRect(projScreenX - 2, screenHeight / 2 - 2, 4, 4);
    }

    // Player movement
    if (keys.ArrowUp) {
        if (map[Math.floor(player.x + player.dirX * player.moveSpeed)][Math.floor(player.y)] === 0) player.x += player.dirX * player.moveSpeed;
        if (map[Math.floor(player.x)][Math.floor(player.y + player.dirY * player.moveSpeed)] === 0) player.y += player.dirY * player.moveSpeed;
    }
    if (keys.ArrowDown) {
        if (map[Math.floor(player.x - player.dirX * player.moveSpeed)][Math.floor(player.y)] === 0) player.x -= player.dirX * player.moveSpeed;
        if (map[Math.floor(player.x)][Math.floor(player.y - player.dirY * player.moveSpeed)] === 0) player.y -= player.dirY * player.moveSpeed;
    }
    if (keys.ArrowRight) {
        const oldDirX = player.dirX;
        player.dirX = player.dirX * Math.cos(-player.rotSpeed) - player.dirY * Math.sin(-player.rotSpeed);
        player.dirY = oldDirX * Math.sin(-player.rotSpeed) + player.dirY * Math.cos(-player.rotSpeed);
        const oldPlaneX = player.planeX;
        player.planeX = player.planeX * Math.cos(-player.rotSpeed) - player.planeY * Math.sin(-player.rotSpeed);
        player.planeY = oldPlaneX * Math.sin(-player.rotSpeed) + player.planeY * Math.cos(-player.rotSpeed);
    }
    if (keys.ArrowLeft) {
        const oldDirX = player.dirX;
        player.dirX = player.dirX * Math.cos(player.rotSpeed) - player.dirY * Math.sin(player.rotSpeed);
        player.dirY = oldDirX * Math.sin(player.rotSpeed) + player.dirY * Math.cos(player.rotSpeed);
        const oldPlaneX = player.planeX;
        player.planeX = player.planeX * Math.cos(player.rotSpeed) - player.planeY * Math.sin(player.rotSpeed);
        player.planeY = oldPlaneX * Math.sin(player.rotSpeed) + player.planeY * Math.cos(player.rotSpeed);
    }

    // Collision with sprites
    for (let i = 0; i < sprites.length; i++) {
        if (Math.abs(player.x - sprites[i].x) < 0.5 && Math.abs(player.y - sprites[i].y) < 0.5) {
            alert("Game Over");
            document.location.reload();
        }
    }

    // Draw gun
    ctx.fillStyle = 'gray';
    ctx.fillRect(screenWidth / 2 - 25, screenHeight - 100, 50, 100);

    if (isShooting) {
        ctx.fillStyle = 'yellow';
        ctx.fillRect(screenWidth / 2 - 5, screenHeight - 120, 10, 20);
    }

    requestAnimationFrame(gameLoop);
}

const keys = {};
window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === ' ') {
        projectiles.push({ x: player.x, y: player.y, dirX: player.dirX, dirY: player.dirY });
        isShooting = true;
        setTimeout(() => {
            isShooting = false;
        }, 100);
    }
});
window.addEventListener('keyup', (e) => { keys[e.key] = false; });

gameLoop();
