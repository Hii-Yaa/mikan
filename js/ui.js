// UI Manager - handles all UI interactions
class UIManager {
    constructor(game) {
        this.game = game;
        this.adjustmentPanelVisible = false;
        this.setupEventListeners();
    }

    setupEventListeners() {
        // F1: Toggle adjustment panel
        document.addEventListener('keydown', (e) => {
            if (e.key === 'F1') {
                e.preventDefault();
                this.toggleAdjustmentPanel();
            } else if (e.key === 'F5') {
                e.preventDefault();
                this.saveConfig();
            } else if (e.key === 'F9') {
                e.preventDefault();
                this.resetConfig();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                this.game.togglePause();
            }
        });

        // Adjustment panel buttons
        document.getElementById('close-panel-btn').addEventListener('click', () => {
            this.toggleAdjustmentPanel();
        });

        document.getElementById('apply-params-btn').addEventListener('click', () => {
            this.applyParameters();
        });

        document.getElementById('save-config-btn').addEventListener('click', () => {
            this.saveConfig();
        });

        document.getElementById('reset-config-btn').addEventListener('click', () => {
            this.resetConfig();
        });

        // Control buttons
        document.getElementById('ship-out-btn').addEventListener('click', () => {
            this.game.shipOut();
        });

        document.getElementById('restart-btn').addEventListener('click', () => {
            this.game.restart();
        });

        document.getElementById('result-restart-btn').addEventListener('click', () => {
            this.hideResultScreen();
            this.game.restart();
        });
    }

    toggleAdjustmentPanel() {
        this.adjustmentPanelVisible = !this.adjustmentPanelVisible;
        const panel = document.getElementById('adjustment-panel');
        panel.style.display = this.adjustmentPanelVisible ? 'block' : 'none';

        if (this.adjustmentPanelVisible) {
            this.loadParametersToPanel();
        }
    }

    loadParametersToPanel() {
        const config = configManager.getConfig();

        // Fresh parameters
        document.getElementById('param-fresh-max').value = config.fresh.fresh_max;
        document.getElementById('param-spawn-dist').value = config.fresh.spawn_distribution;
        document.getElementById('param-spawn-min').value = config.fresh.spawn_min;
        document.getElementById('param-spawn-max').value = config.fresh.spawn_max;
        document.getElementById('param-decay-base').value = config.fresh.decay_base;
        document.getElementById('param-decay-stage-mult').value = config.fresh.decay_stage_mult;
        document.getElementById('param-merge-bonus').value = config.fresh.merge_bonus;
        document.getElementById('param-fresh-cap').value = config.fresh.fresh_cap;

        // Rot parameters
        document.getElementById('param-rotten-threshold').value = config.rot.rotten_threshold;
        document.getElementById('param-rot-rate').value = config.rot.rot_rate;

        // Score parameters
        document.getElementById('param-fresh-to-score').value = config.score.fresh_to_score;
        document.getElementById('param-count-bonus').value = config.score.count_bonus;

        // Gameover parameters
        document.getElementById('param-line-y').value = config.gameover.line_y;
        document.getElementById('param-grace-ms').value = config.gameover.grace_ms;
    }

    applyParameters() {
        const newConfig = {
            fresh: {
                fresh_max: parseFloat(document.getElementById('param-fresh-max').value),
                spawn_distribution: document.getElementById('param-spawn-dist').value,
                spawn_min: parseFloat(document.getElementById('param-spawn-min').value),
                spawn_max: parseFloat(document.getElementById('param-spawn-max').value),
                decay_base: parseFloat(document.getElementById('param-decay-base').value),
                decay_stage_mult: parseFloat(document.getElementById('param-decay-stage-mult').value),
                merge_bonus: parseFloat(document.getElementById('param-merge-bonus').value),
                fresh_cap: parseFloat(document.getElementById('param-fresh-cap').value)
            },
            rot: {
                rotten_threshold: parseFloat(document.getElementById('param-rotten-threshold').value),
                rot_rate: parseFloat(document.getElementById('param-rot-rate').value)
            },
            score: {
                fresh_to_score: parseFloat(document.getElementById('param-fresh-to-score').value),
                count_bonus: parseFloat(document.getElementById('param-count-bonus').value)
            },
            gameover: {
                line_y: parseFloat(document.getElementById('param-line-y').value),
                grace_ms: parseFloat(document.getElementById('param-grace-ms').value)
            }
        };

        configManager.updateConfig(newConfig);
        this.game.updateGameOverLine();
        alert('パラメータを適用しました！');
    }

    saveConfig() {
        if (configManager.saveConfig()) {
            alert('設定をlocalStorageに保存しました！\n（F5キーでも保存できます）');
        } else {
            alert('保存に失敗しました');
        }
    }

    resetConfig() {
        if (confirm('デフォルト設定に戻しますか？')) {
            configManager.resetToDefaults();
            this.loadParametersToPanel();
            this.game.updateGameOverLine();
            alert('デフォルト設定に戻しました！');
        }
    }

    updateHUD(score, deliveredCount, freshSum, rottenCount) {
        document.getElementById('score-display').textContent = Math.floor(score);
        document.getElementById('delivered-display').textContent = deliveredCount;
        document.getElementById('fresh-sum-display').textContent = freshSum.toFixed(1);
        document.getElementById('rotten-display').textContent = rottenCount;
    }

    updateNextFruitPreview(fruit) {
        const canvas = document.getElementById('preview-canvas');
        const ctx = canvas.getContext('2d');

        // Clear
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (fruit) {
            // Draw fruit preview
            fruit.drawPreview(ctx, fruitDefinition, 100);

            // Update freshness value
            document.getElementById('next-fresh-value').textContent =
                `フレッシュ: ${fruit.freshness.toFixed(1)}`;
        } else {
            document.getElementById('next-fresh-value').textContent = 'フレッシュ: --';
        }
    }

    showResultScreen(endReason, stats) {
        const screen = document.getElementById('result-screen');
        screen.style.display = 'flex';

        // End reason
        const reasonText = endReason === 'JAMMED' ? '詰まった！' : '出荷完了！';
        const reasonColor = endReason === 'JAMMED' ? '#ff4444' : '#44ff44';
        const reasonEl = document.getElementById('end-reason');
        reasonEl.textContent = reasonText;
        reasonEl.style.color = reasonColor;

        // Stats
        document.getElementById('result-score').textContent = Math.floor(stats.score);
        document.getElementById('result-delivered').textContent = stats.deliveredCount;
        document.getElementById('result-fresh-sum').textContent = stats.freshSum.toFixed(1);
        document.getElementById('result-effective-fresh').textContent = stats.effectiveFresh.toFixed(1);
        document.getElementById('result-rotten').textContent = stats.rottenCount;

        // Config used
        const config = configManager.getConfig();
        document.getElementById('result-rot-rate').textContent = config.rot.rot_rate;
        document.getElementById('result-rotten-threshold').textContent = config.rot.rotten_threshold;
        document.getElementById('result-fresh-to-score').textContent = config.score.fresh_to_score;
    }

    hideResultScreen() {
        document.getElementById('result-screen').style.display = 'none';
    }

    showRestartButton() {
        document.getElementById('restart-btn').style.display = 'inline-block';
    }

    hideRestartButton() {
        document.getElementById('restart-btn').style.display = 'none';
    }
}
