// шарик
class Ball {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 10;
        this.speedX = 5;
        this.speedY = -5;
        this.baseSpeed = 5;
    }
    
    move() {
        this.x += this.speedX;
        this.y += this.speedY;
    }
    
    bounceLeft() {
        this.speedX = -this.speedX;
    }
    
    bounceRight() {
        this.speedX = -this.speedX;
    }
    
    bounceTop() {
        this.speedY = -this.speedY;
    }
    
    bouncePaddle(paddleX, paddleWidth) {
        this.speedY = -Math.abs(this.speedY);
        const hitPos = (this.x - (paddleX + paddleWidth / 2)) / (paddleWidth / 2);
        this.speedX = hitPos * 7;
    }
    
    reset(x, y) {
        this.x = x;
        this.y = y;
        this.speedX = this.baseSpeed;
        this.speedY = -this.baseSpeed;
    }
    
    speedUp() {
        this.speedX = this.speedX > 0 ? this.baseSpeed + 1 : -(this.baseSpeed + 1);
        this.speedY = -(this.baseSpeed + 1);
    }
}

// платформа
class Paddle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 140;
        this.height = 16;
        this.speed = 9;
        this.move = 0;
    }
    
    moveLeft() {
        this.move = -1;
    }
    
    moveRight() {
        this.move = 1;
    }
    
    stop() {
        this.move = 0;
    }
    
    update(canvasWidth) {
        this.x += this.move * this.speed;
        this.x = Math.max(0, Math.min(this.x, canvasWidth - this.width));
    }
    
    reset(x) {
        this.x = x;
        this.move = 0;
    }
    
    narrow() {
        this.width = 125;
    }
}

// блоки
class Brick {
    constructor(x, y, width, height, color) {
        this.x = x;
        this.y = y;
        this.w = width;
        this.h = height;
        this.color = color;
        this.active = true;
    }
    
    destroy() {
        this.active = false;
    }
}

// механика уровней
class LevelBuilder {
    static buildLevel(levelNum, canvasWidth) {
        const blocks = [];
        
        // 1 уровень: 4 ряда, 7 колонок
        // 2 уровень: 6 рядов, 9 колонок
        const rows = levelNum === 1 ? 4 : 6;
        const cols = levelNum === 1 ? 7 : 9;
        
        const blockWidth = 88;
        const blockHeight = 28;
        const padding = 14;
        
        // Центрирование
        const totalWidth = cols * (blockWidth + padding) - padding;
        const startX = (canvasWidth - totalWidth) / 2;
        const startY = 70;
        
        // Цвета для рядов
        const colors = ['#ff7979', '#f6e58d', '#7ed6df', '#badc58', '#e056fd', '#686de0'];
        
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const x = startX + col * (blockWidth + padding);
                const y = startY + row * (blockHeight + padding);
                
                blocks.push(new Brick(
                    x, y,
                    blockWidth,
                    blockHeight,
                    colors[row % colors.length]
                ));
            }
        }
        
        return blocks;
    }
}

class ArkanoidGame {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        // Канва
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        // Шар
        this.ball = new Ball(this.width / 2, this.height - 80);
        
        // Платформа
        this.paddle = new Paddle((this.width - 140) / 2, this.height - 55);
        
        // Очки
        this.score = 0;
        this.level = 1;
        this.gameOver = false;
        this.victory = false;
        
        this.blocks = LevelBuilder.buildLevel(1, this.width);
        
        this.bindEvents();
    }
    
    // Управление
    bindEvents() {
        document.addEventListener('keydown', (e) => {
            if (this.gameOver || this.victory) return;
            
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                this.paddle.moveLeft();
            }
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                this.paddle.moveRight();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault();
                this.paddle.stop();
            }
        });
    }
    
    // Анимации
    update() {
        if (this.gameOver || this.victory) return;
        
        // платформа
        this.paddle.update(this.width);
        
        // Шар
        this.ball.move();
        
        // Отскок
        if (this.ball.x - this.ball.radius < 0) {
            this.ball.x = this.ball.radius;
            this.ball.bounceLeft();
        }
        if (this.ball.x + this.ball.radius > this.width) {
            this.ball.x = this.width - this.ball.radius;
            this.ball.bounceRight();
        }
        if (this.ball.y - this.ball.radius < 0) {
            this.ball.y = this.ball.radius;
            this.ball.bounceTop();
        }
        
        // Если пропасть
        if (this.ball.y + this.ball.radius > this.height) {
            this.gameOver = true;
            return;
        }
        
        // Отскок от платформы
        if (this.ball.y + this.ball.radius > this.paddle.y &&
            this.ball.y - this.ball.radius < this.paddle.y + this.paddle.height &&
            this.ball.x + this.ball.radius > this.paddle.x &&
            this.ball.x - this.ball.radius < this.paddle.x + this.paddle.width) {
            
            this.ball.y = this.paddle.y - this.ball.radius;
            this.ball.bouncePaddle(this.paddle.x, this.paddle.width);
        }
        
        // Разрушение блоков
        for (let i = 0; i < this.blocks.length; i++) {
            const brick = this.blocks[i];
            if (!brick.active) continue;
            
            if (this.ball.x + this.ball.radius > brick.x &&
                this.ball.x - this.ball.radius < brick.x + brick.w &&
                this.ball.y + this.ball.radius > brick.y &&
                this.ball.y - this.ball.radius < brick.y + brick.h) {
                
                const left = this.ball.x + this.ball.radius - brick.x;
                const right = brick.x + brick.w - (this.ball.x - this.ball.radius);
                const top = this.ball.y + this.ball.radius - brick.y;
                const bottom = brick.y + brick.h - (this.ball.y - this.ball.radius);
                
                const minX = Math.min(left, right);
                const minY = Math.min(top, bottom);
                
                if (minX < minY) {
                    this.ball.bounceLeft();
                } else {
                    this.ball.bounceTop();
                }
                
                brick.destroy();
                this.score += 10;
                break;
            }
        }
        
        // Конец игры
        const aliveBlocks = this.blocks.filter(b => b.active).length;
        
        if (aliveBlocks === 0) {
            if (this.level === 1) {
                this.level = 2;
                this.paddle.narrow(); // Платформа становится уже
                this.blocks = LevelBuilder.buildLevel(2, this.width);
                
                // Респаун
                this.ball.reset(this.width / 2, this.height - 80);
                this.ball.speedUp();
                this.paddle.reset((this.width - this.paddle.width) / 2);
            } else {
                this.victory = true;
            }
        }
    }
    
    draw() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        this.ctx.fillStyle = '#0b1420';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Звезды
        for (let i = 0; i < 80; i++) {
            this.ctx.fillStyle = `rgba(255, 255, 200, ${Math.random() * 0.6 + 0.2})`;
            this.ctx.beginPath();
            this.ctx.arc((i * 29) % this.width, (i * 13) % this.height, 1.2, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        // БЛОКИ
        this.blocks.forEach(brick => {
            if (!brick.active) return;
            
            const grad = this.ctx.createLinearGradient(brick.x, brick.y, brick.x + brick.w, brick.y + brick.h);
            grad.addColorStop(0, brick.color);
            grad.addColorStop(1, this.shadeColor(brick.color, -40));
            
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = 'rgba(0,0,0,0.6)';
            this.ctx.fillStyle = grad;
            this.ctx.fillRect(brick.x, brick.y, brick.w, brick.h);
            
            this.ctx.shadowBlur = 4;
            this.ctx.strokeStyle = 'rgba(255,255,255,0.2)';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(brick.x, brick.y, brick.w, brick.h);
        });
        
        this.ctx.shadowBlur = 0;
        
        // ПЛАТФОРМА
        this.ctx.shadowBlur = 18;
        this.ctx.shadowColor = '#00d2d3';
        const paddleGrad = this.ctx.createLinearGradient(
            this.paddle.x, this.paddle.y,
            this.paddle.x, this.paddle.y + this.paddle.height
        );
        paddleGrad.addColorStop(0, '#00d2d3');
        paddleGrad.addColorStop(1, '#01a3a4');
        this.ctx.fillStyle = paddleGrad;
        this.ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.width, this.paddle.height);
        
        // ШАР
        this.ctx.shadowBlur = 22;
        this.ctx.shadowColor = '#ffb142';
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        const ballGrad = this.ctx.createRadialGradient(
            this.ball.x - 3, this.ball.y - 3, 3,
            this.ball.x, this.ball.y, this.ball.radius + 4
        );
        ballGrad.addColorStop(0, '#ffdd59');
        ballGrad.addColorStop(1, '#ffa502');
        this.ctx.fillStyle = ballGrad;
        this.ctx.fill();
        
        this.ctx.shadowBlur = 0;
        
        // ПРОПАСТЬ
        this.ctx.fillStyle = 'rgba(0,0,0,0.85)';
        this.ctx.fillRect(0, this.height - 8, this.width, 8);
        
        this.ctx.font = '12px "Segoe UI", Arial';
        this.ctx.fillStyle = '#b2bec3';
        this.ctx.fillText('❄️ ПРОПАСТЬ', this.width - 130, this.height - 18);
        
        // ИНТЕРФЕЙС
        this.ctx.font = 'bold 24px "Segoe UI", Arial';
        this.ctx.fillStyle = '#ffffff';
        this.ctx.shadowBlur = 8;
        this.ctx.shadowColor = '#2d98da';
        this.ctx.fillText(`⚡ ${this.score}`, 25, 50);
        this.ctx.fillText(`🌙 УРОВЕНЬ ${this.level}`, this.width - 220, 50);
        this.ctx.shadowBlur = 0;
        
        // GAME OVER
        if (this.gameOver) {
            this.ctx.font = 'bold 50px "Segoe UI", Arial';
            this.ctx.fillStyle = '#ff5252';
            this.ctx.shadowBlur = 20;
            this.ctx.shadowColor = '#b33939';
            this.ctx.fillText('GAME OVER', this.width / 2 - 210, this.height / 2);
            this.ctx.shadowBlur = 0;
            
            this.ctx.font = '18px "Segoe UI", Arial';
            this.ctx.fillStyle = '#dfe6e9';
            this.ctx.fillText('Обнови страницу (F5)', this.width / 2 - 125, this.height / 2 + 70);
        }
        
        // VICTORY
        if (this.victory) {
            this.ctx.font = 'bold 50px "Segoe UI", Arial';
            this.ctx.fillStyle = '#f6e58d';
            this.ctx.shadowBlur = 20;
            this.ctx.shadowColor = '#ffa801';
            this.ctx.fillText('VICTORY!', this.width / 2 - 180, this.height / 2);
            this.ctx.shadowBlur = 0;
            
            this.ctx.font = '20px "Segoe UI", Arial';
            this.ctx.fillStyle = '#ffffff';
            this.ctx.fillText('Ты прошёл игру!', this.width / 2 - 110, this.height / 2 + 70);
        }
    }
    
    // парсим
    shadeColor(color, percent) {
        const r = parseInt(color.substring(1,3), 16);
        const g = parseInt(color.substring(3,5), 16);
        const b = parseInt(color.substring(5,7), 16);
        const newR = Math.max(0, Math.min(255, r + percent));
        const newG = Math.max(0, Math.min(255, g + percent));
        const newB = Math.max(0, Math.min(255, b + percent));
        return `rgb(${newR}, ${newG}, ${newB})`;
    }
    
    start() {
        const gameLoop = () => {
            this.update();
            this.draw();
            requestAnimationFrame(gameLoop);
        };
        gameLoop();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const game = new ArkanoidGame('gameCanvas');
    game.start();
});