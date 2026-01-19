// Fruit definitions and management
class FruitDefinition {
    constructor() {
        // 6 stages as per spec
        this.stages = [
            { name: '梅', color: '#ffb6c1', radius: 20 },      // Stage 0
            { name: '柿', color: '#ff8c42', radius: 28 },      // Stage 1
            { name: '桃', color: '#ffb3ba', radius: 36 },      // Stage 2
            { name: 'ぶどう', color: '#9370db', radius: 44 },  // Stage 3
            { name: 'デコポン', color: '#ffa500', radius: 52 },// Stage 4
            { name: 'みかん', color: '#ff8c00', radius: 60 }   // Stage 5 (final)
        ];
    }

    getStage(index) {
        return this.stages[index];
    }

    getMaxStage() {
        return this.stages.length - 1;
    }

    isMaxStage(index) {
        return index === this.stages.length - 1;
    }

    getRandomSpawnStage() {
        // For β version, spawn stages 0-3 (not the last two stages)
        return Math.floor(Math.random() * 4);
    }
}

// Fruit entity class
class Fruit {
    constructor(stage, x, y, freshness, body = null) {
        this.stage = stage;
        this.freshness = freshness;
        this.body = body;
        this.spawnTime = Date.now();
        this.lastDecayUpdate = Date.now();

        // For visual effects
        this.glowIntensity = 0;
        this.sparkles = [];
    }

    // Update freshness decay
    updateDecay(dt, decayRate) {
        if (this.freshness > 0) {
            this.freshness = Math.max(0, this.freshness - decayRate * dt);
        }
    }

    // Get freshness ratio (0-1)
    getFreshnessRatio() {
        const maxFresh = configManager.config.fresh.fresh_max;
        return Math.max(0, Math.min(1, this.freshness / maxFresh));
    }

    // Update visual effects based on freshness
    updateVisuals() {
        const ratio = this.getFreshnessRatio();
        this.glowIntensity = ratio;

        // Update sparkles
        if (ratio > 0.6 && Math.random() < 0.1) {
            this.sparkles.push({
                x: (Math.random() - 0.5) * 10,
                y: (Math.random() - 0.5) * 10,
                life: 1.0
            });
        }

        // Decay sparkles
        this.sparkles = this.sparkles.filter(s => {
            s.life -= 0.05;
            s.y -= 1;
            return s.life > 0;
        });
    }

    // Draw the fruit
    draw(ctx, definition) {
        if (!this.body) return;

        const stage = definition.getStage(this.stage);
        const pos = this.body.position;
        const radius = stage.radius;

        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(this.body.angle);

        // Draw glow effect based on freshness
        const ratio = this.getFreshnessRatio();
        if (ratio > 0.3) {
            const gradient = ctx.createRadialGradient(0, 0, radius * 0.5, 0, 0, radius * 1.3);
            gradient.addColorStop(0, stage.color + 'ff');
            gradient.addColorStop(0.7, stage.color + '80');
            gradient.addColorStop(1, stage.color + '00');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(0, 0, radius * 1.3, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw main fruit body
        const mainColor = this.adjustColorForFreshness(stage.color, ratio);
        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();

        // Draw border
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw sparkles for high freshness
        if (ratio > 0.5) {
            ctx.fillStyle = 'rgba(255, 255, 200, 0.8)';
            this.sparkles.forEach(sparkle => {
                ctx.beginPath();
                ctx.arc(sparkle.x, sparkle.y, 2 * sparkle.life, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        // Draw text (stage name)
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.font = `bold ${radius * 0.6}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stage.name, 0, 0);

        // Draw rot indicator for very low freshness
        if (ratio < 0.2) {
            ctx.fillStyle = 'rgba(100,50,0,0.3)';
            ctx.beginPath();
            ctx.arc(radius * 0.5, -radius * 0.5, radius * 0.3, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    // Adjust color brightness based on freshness
    adjustColorForFreshness(hexColor, ratio) {
        // Parse hex color
        const r = parseInt(hexColor.slice(1, 3), 16);
        const g = parseInt(hexColor.slice(3, 5), 16);
        const b = parseInt(hexColor.slice(5, 7), 16);

        // Darken for low freshness
        const factor = 0.4 + ratio * 0.6; // 0.4 to 1.0
        const newR = Math.floor(r * factor);
        const newG = Math.floor(g * factor);
        const newB = Math.floor(b * factor);

        return `rgb(${newR}, ${newG}, ${newB})`;
    }

    // Draw preview (for next fruit display)
    drawPreview(ctx, definition, size) {
        const stage = definition.getStage(this.stage);
        const scale = size / (stage.radius * 2);

        ctx.save();
        ctx.translate(size / 2, size / 2);
        ctx.scale(scale, scale);

        // Draw with full freshness visuals
        const ratio = this.getFreshnessRatio();

        // Glow
        if (ratio > 0.5) {
            const gradient = ctx.createRadialGradient(0, 0, stage.radius * 0.5, 0, 0, stage.radius * 1.2);
            gradient.addColorStop(0, stage.color + 'ff');
            gradient.addColorStop(0.7, stage.color + '60');
            gradient.addColorStop(1, stage.color + '00');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(0, 0, stage.radius * 1.2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Main body
        const mainColor = this.adjustColorForFreshness(stage.color, ratio);
        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.arc(0, 0, stage.radius, 0, Math.PI * 2);
        ctx.fill();

        // Border
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Text
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.font = `bold ${stage.radius * 0.6}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stage.name, 0, 0);

        ctx.restore();
    }
}

// Global fruit definition instance
const fruitDefinition = new FruitDefinition();
