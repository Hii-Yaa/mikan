# 納品！和歌山産みかん (β版)

**Delivery! Wakayama Mikan** - A fruit merging game with freshness and rot mechanics

## Overview

This is the β version of a physics-based fruit merging game where you combine fruits to create mikan (tangerines) and deliver them for points. The core mechanic revolves around managing fruit freshness - fresh fruits score high, but rotten mikan decrease your overall score!

## How to Play

### Starting the Game

1. Open `index.html` in a modern web browser
2. The game will start automatically

### Controls

- **Mouse Movement**: Position where the fruit will drop
- **Left Click**: Drop the fruit
- **Arrow Keys**: Fine-tune drop position
- **ESC**: Pause/Resume
- **F1**: Toggle adjustment panel
- **F5**: Save current settings
- **F9**: Reset to default settings

### Objective

1. **Merge fruits** by dropping them so same types touch
2. **Create mikan** (final stage) to deliver them
3. **Watch freshness** - it's shown BEFORE you drop (in the preview)
4. **Maximize score** by delivering fresh mikan
5. **Avoid rotten mikan** - they reduce your total freshness by a percentage!

### Game End Conditions

- **JAMMED**: Fruit stays above the red line for too long
- **SHIP OUT**: Click "出荷して終了" button to end voluntarily

## Game Mechanics

### Fruit Stages (6 stages)

1. 梅 (Ume) - Plum
2. 柿 (Kaki) - Persimmon
3. 桃 (Momo) - Peach
4. ぶどう (Budou) - Grapes
5. デコポン (Dekopon) - Dekopon citrus
6. みかん (Mikan) - Tangerine (final stage - gets delivered)

### Freshness System

- Each fruit has a **freshness value** (0-100)
- You can see the freshness VALUE before dropping (in preview)
- After dropping, freshness is shown only through **visual effects** (sparkles, glow)
- Freshness **decays over time** (higher stages decay faster)
- Merging fruits **combines and adds bonus** to freshness (復活 - recovery route!)

### Rot Mechanics

- When mikan is delivered with freshness ≤ `rotten_threshold`, it's considered **rotten**
- Each rotten mikan reduces your total freshness by `rot_rate` (default 8% per rotten mikan)
- Formula: `effective_fresh = fresh_sum × (1 - rot_rate)^rotten_count`

### Scoring

```
score = effective_fresh × fresh_to_score + delivered_count × count_bonus
```

- **effective_fresh**: Fresh sum after rot damage
- **delivered_count**: Total mikan delivered (including rotten)
- Default: `fresh_to_score = 1.0`, `count_bonus = 40`

## β Version Features

### Adjustment Panel (F1)

The β version includes a comprehensive parameter adjustment panel for game balance testing:

#### Freshness Parameters
- `fresh_max`: Maximum freshness value (default: 100)
- `spawn_distribution`: Random distribution type (uniform/triangular)
- `spawn_min/max`: Freshness range for new fruits
- `decay_base`: Base decay rate per second
- `decay_stage_mult`: Decay multiplier per stage
- `merge_bonus`: Freshness bonus when merging
- `fresh_cap`: Maximum freshness limit

#### Rot Parameters
- `rotten_threshold`: Freshness below this = rotten (default: 20)
- `rot_rate`: Damage per rotten mikan (default: 0.08 = 8%)

#### Score Parameters
- `fresh_to_score`: Freshness to score multiplier
- `count_bonus`: Bonus points per mikan delivered

#### Game Over Parameters
- `line_y`: Game over line position (0-1, default: 0.85)
- `grace_ms`: Time above line before game over (default: 2000ms)

### Configuration Persistence

- Settings are saved to browser's localStorage (F5)
- Persists between sessions
- Can reset to defaults anytime (F9)

## Testing Focus (β Version)

The β version is designed to test and balance:

1. ✅ **Merge Detection**: Same stage fruits merge on contact
2. ✅ **Freshness Visibility**: Value shown before drop, effects after
3. ✅ **Decay Stability**: Consistent decay regardless of frame rate
4. ✅ **Merge Recovery**: Combining fruits can restore freshness
5. ✅ **Mikan Delivery**: Automatic removal and scoring
6. ✅ **Rot Impact**: Visible score reduction from rotten mikan
7. ✅ **Parameter Effects**: Changing rot_rate clearly affects final score
8. ✅ **Ship Out**: Can end game voluntarily anytime
9. ✅ **Config Persistence**: Settings save and load correctly

## Technical Stack

- **HTML5 Canvas**: Rendering
- **Matter.js**: Physics engine
- **Vanilla JavaScript**: Game logic
- **CSS3**: UI styling
- **JSON**: Configuration management

## File Structure

```
mikan/
├── index.html              # Main game page
├── css/
│   └── game.css           # Styles
├── js/
│   ├── config.js          # Configuration manager
│   ├── fruit.js           # Fruit entities and definitions
│   ├── physics.js         # Physics engine wrapper
│   ├── ui.js              # UI management
│   └── game.js            # Main game loop
└── config/
    └── game_config.json   # Default configuration
```

## Future Enhancements (Post-β)

- Ehime event (special mechanics)
- Additional visual effects
- Sound effects and music
- Mobile touch controls
- Leaderboard system

## License

Game design and implementation for β testing.

---

**Game Version**: β (Balance Prototype)
**Last Updated**: 2026-01-19
