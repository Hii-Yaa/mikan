// Physics engine wrapper using Matter.js
class PhysicsEngine {
    constructor(width, height) {
        this.width = width;
        this.height = height;

        // Create engine
        this.engine = Matter.Engine.create();
        this.world = this.engine.world;
        this.engine.gravity.y = 1;

        // Create walls
        this.createWalls();

        // Track fruits
        this.fruits = [];
        this.nextFruit = null;
        this.currentFruit = null;
        this.canDrop = true;

        // Merge tracking
        this.mergeQueue = [];
        this.processingMerge = false;

        // Collision detection
        this.setupCollisionDetection();
    }

    createWalls() {
        const wallThickness = 50;
        const options = {
            isStatic: true,
            friction: 0.3,
            restitution: 0.2
        };

        // Bottom
        this.bottomWall = Matter.Bodies.rectangle(
            this.width / 2,
            this.height + wallThickness / 2,
            this.width,
            wallThickness,
            options
        );

        // Left
        this.leftWall = Matter.Bodies.rectangle(
            -wallThickness / 2,
            this.height / 2,
            wallThickness,
            this.height * 2,
            options
        );

        // Right
        this.rightWall = Matter.Bodies.rectangle(
            this.width + wallThickness / 2,
            this.height / 2,
            wallThickness,
            this.height * 2,
            options
        );

        Matter.World.add(this.world, [this.bottomWall, this.leftWall, this.rightWall]);
    }

    setupCollisionDetection() {
        Matter.Events.on(this.engine, 'collisionStart', (event) => {
            const pairs = event.pairs;

            for (let pair of pairs) {
                const bodyA = pair.bodyA;
                const bodyB = pair.bodyB;

                // Check if both bodies are fruits
                const fruitA = this.fruits.find(f => f.body === bodyA);
                const fruitB = this.fruits.find(f => f.body === bodyB);

                if (fruitA && fruitB && fruitA.stage === fruitB.stage) {
                    // Same stage collision - queue merge
                    if (!this.isMergeQueued(fruitA, fruitB)) {
                        this.queueMerge(fruitA, fruitB);
                    }
                }
            }
        });
    }

    isMergeQueued(fruit1, fruit2) {
        return this.mergeQueue.some(merge =>
            (merge.fruit1 === fruit1 && merge.fruit2 === fruit2) ||
            (merge.fruit1 === fruit2 && merge.fruit2 === fruit1)
        );
    }

    queueMerge(fruit1, fruit2) {
        this.mergeQueue.push({ fruit1, fruit2 });
    }

    update(deltaTime) {
        // Update physics
        Matter.Engine.update(this.engine, deltaTime);

        // Update fruit decay and visuals
        const decayDt = deltaTime / 1000; // Convert to seconds
        this.fruits.forEach(fruit => {
            const decayRate = configManager.getDecayRate(fruit.stage);
            fruit.updateDecay(decayDt, decayRate);
            fruit.updateVisuals();
        });
    }

    processMerges(game) {
        if (this.mergeQueue.length === 0) return;

        const merge = this.mergeQueue.shift();
        const { fruit1, fruit2 } = merge;

        // Check if both fruits still exist
        if (!this.fruits.includes(fruit1) || !this.fruits.includes(fruit2)) {
            return;
        }

        // Check if max stage (mikan)
        if (fruitDefinition.isMaxStage(fruit1.stage)) {
            // Both are mikan - deliver both
            this.deliverMikan(fruit1, game);
            this.deliverMikan(fruit2, game);
            return;
        }

        // Merge into next stage
        const pos1 = fruit1.body.position;
        const pos2 = fruit2.body.position;
        const newX = (pos1.x + pos2.x) / 2;
        const newY = (pos1.y + pos2.y) / 2;

        // Calculate merged freshness
        const newFreshness = configManager.getMergedFreshness(fruit1.freshness, fruit2.freshness);

        // Remove old fruits
        this.removeFruit(fruit1);
        this.removeFruit(fruit2);

        // Create new fruit at next stage
        const newStage = fruit1.stage + 1;

        // Check if new stage is mikan (final stage)
        if (fruitDefinition.isMaxStage(newStage)) {
            // Create mikan and immediately deliver it
            const mikan = new Fruit(newStage, newX, newY, newFreshness);
            const stageData = fruitDefinition.getStage(newStage);
            const body = Matter.Bodies.circle(newX, newY, stageData.radius, {
                restitution: 0.3,
                friction: 0.5,
                density: 0.001
            });
            mikan.body = body;
            Matter.World.add(this.world, body);
            this.fruits.push(mikan);

            // Deliver it immediately
            setTimeout(() => {
                if (this.fruits.includes(mikan)) {
                    this.deliverMikan(mikan, game);
                }
            }, 500); // Small delay for visual effect
        } else {
            // Regular merge
            const newFruit = this.createFruit(newStage, newX, newY, newFreshness);
            this.fruits.push(newFruit);
        }
    }

    deliverMikan(mikan, game) {
        if (!this.fruits.includes(mikan)) return;

        // Record delivery
        game.onMikanDelivered(mikan.freshness);

        // Remove from world
        this.removeFruit(mikan);

        // Visual effect (could add animation here)
        console.log(`Mikan delivered! Freshness: ${mikan.freshness.toFixed(1)}`);
    }

    createFruit(stage, x, y, freshness) {
        const stageData = fruitDefinition.getStage(stage);
        const body = Matter.Bodies.circle(x, y, stageData.radius, {
            restitution: 0.3,
            friction: 0.5,
            density: 0.001
        });

        const fruit = new Fruit(stage, x, y, freshness, body);
        Matter.World.add(this.world, body);

        return fruit;
    }

    removeFruit(fruit) {
        const index = this.fruits.indexOf(fruit);
        if (index > -1) {
            this.fruits.splice(index, 1);
            Matter.World.remove(this.world, fruit.body);
        }
    }

    spawnNextFruit() {
        const stage = fruitDefinition.getRandomSpawnStage();
        const freshness = configManager.generateSpawnFreshness();
        this.nextFruit = new Fruit(stage, 0, 0, freshness);
        return this.nextFruit;
    }

    dropFruit(x) {
        if (!this.canDrop || !this.nextFruit) return null;

        const y = 50; // Drop from top
        const fruit = this.createFruit(this.nextFruit.stage, x, y, this.nextFruit.freshness);
        this.fruits.push(fruit);

        this.currentFruit = fruit;
        this.nextFruit = null;
        this.canDrop = false;

        // Allow next drop after a delay
        setTimeout(() => {
            this.canDrop = true;
        }, 1000);

        return fruit;
    }

    checkGameOverLine(lineY) {
        // Check if any fruit is above the line
        for (let fruit of this.fruits) {
            if (fruit.body.position.y < lineY) {
                return true;
            }
        }
        return false;
    }

    draw(ctx) {
        // Draw fruits
        this.fruits.forEach(fruit => {
            fruit.draw(ctx, fruitDefinition);
        });
    }

    clear() {
        // Remove all fruits
        this.fruits.forEach(fruit => {
            Matter.World.remove(this.world, fruit.body);
        });
        this.fruits = [];
        this.mergeQueue = [];
        this.nextFruit = null;
        this.currentFruit = null;
    }
}
