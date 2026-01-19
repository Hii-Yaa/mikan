// Config Manager - handles loading and saving game configuration
class ConfigManager {
    constructor() {
        this.config = null;
        this.defaultConfig = {
            fresh: {
                fresh_max: 100,
                spawn_distribution: "triangular",
                spawn_min: 30,
                spawn_max: 100,
                decay_base: 2.2,
                decay_stage_mult: 1.15,
                merge_bonus: 6,
                fresh_cap: 160
            },
            rot: {
                rotten_threshold: 20,
                rot_rate: 0.08
            },
            score: {
                fresh_to_score: 1.0,
                count_bonus: 40
            },
            gameover: {
                line_y: 0.85,
                grace_ms: 2000
            }
        };
    }

    async loadConfig() {
        try {
            const response = await fetch('config/game_config.json');
            if (response.ok) {
                this.config = await response.json();
            } else {
                console.warn('Config file not found, using defaults');
                this.config = JSON.parse(JSON.stringify(this.defaultConfig));
            }
        } catch (error) {
            console.error('Error loading config:', error);
            this.config = JSON.parse(JSON.stringify(this.defaultConfig));
        }
        return this.config;
    }

    getConfig() {
        return this.config;
    }

    updateConfig(newConfig) {
        this.config = newConfig;
    }

    resetToDefaults() {
        this.config = JSON.parse(JSON.stringify(this.defaultConfig));
        return this.config;
    }

    // Save config (browser-based - saves to localStorage)
    saveConfig() {
        try {
            localStorage.setItem('mikan_game_config', JSON.stringify(this.config));
            console.log('Config saved to localStorage');
            return true;
        } catch (error) {
            console.error('Error saving config:', error);
            return false;
        }
    }

    // Load from localStorage if available
    loadFromLocalStorage() {
        try {
            const saved = localStorage.getItem('mikan_game_config');
            if (saved) {
                this.config = JSON.parse(saved);
                console.log('Config loaded from localStorage');
                return true;
            }
        } catch (error) {
            console.error('Error loading from localStorage:', error);
        }
        return false;
    }

    // Generate random spawn freshness based on distribution
    generateSpawnFreshness() {
        const cfg = this.config.fresh;
        const min = cfg.spawn_min;
        const max = cfg.spawn_max;

        switch (cfg.spawn_distribution) {
            case 'uniform':
                return min + Math.random() * (max - min);

            case 'triangular':
                // Triangular distribution (mode = max)
                const u = Math.random();
                const mode = max;
                if (u < (mode - min) / (max - min)) {
                    return min + Math.sqrt(u * (max - min) * (mode - min));
                } else {
                    return max - Math.sqrt((1 - u) * (max - min) * (max - mode));
                }

            default:
                return min + Math.random() * (max - min);
        }
    }

    // Calculate decay rate for a given stage
    getDecayRate(stageIndex) {
        const cfg = this.config.fresh;
        return cfg.decay_base * Math.pow(cfg.decay_stage_mult, stageIndex);
    }

    // Calculate freshness after merge
    getMergedFreshness(fresh1, fresh2) {
        const cfg = this.config.fresh;
        const merged = fresh1 + fresh2 + cfg.merge_bonus;
        return Math.max(0, Math.min(cfg.fresh_cap, merged));
    }

    // Check if mikan is rotten
    isRotten(freshness) {
        return freshness <= this.config.rot.rotten_threshold;
    }

    // Calculate effective freshness after rot damage
    calculateEffectiveFresh(freshSum, rottenCount) {
        const rotRate = this.config.rot.rot_rate;
        return freshSum * Math.pow(1 - rotRate, rottenCount);
    }

    // Calculate final score
    calculateScore(effectiveFresh, deliveredCount) {
        const cfg = this.config.score;
        return effectiveFresh * cfg.fresh_to_score + deliveredCount * cfg.count_bonus;
    }
}

// Global config manager instance
const configManager = new ConfigManager();
