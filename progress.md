Original prompt: Build and iterate a playable web game in this workspace, validating changes with a Playwright loop. make a ballon shooter game

## Progress Log
- Initialized fresh workspace as a web project (`npm init -y`).
- Installed `playwright` locally so the required skill client can run.
- Added first playable build:
  - `/Users/mles/Documents/New project/index.html`
  - `/Users/mles/Documents/New project/game.js`
- Implemented:
  - Start/menu overlay with controls and start button.
  - Balloon shooter gameplay (movement, shooting, balloons spawning, scoring, lives, timer, win/lose, restart).
  - Single-canvas rendering and HUD.
  - `window.render_game_to_text` JSON output with coordinate system note and active entities.
  - `window.advanceTime(ms)` deterministic stepping hook.
  - Fullscreen toggle on `f`.

## TODO / Next Iteration
- Add a dedicated victory-path test (survive timer without losing all lives) if needed.

## Test Runs
- Baseline loop:
  - Command: `node tools/web_game_playwright_client.mjs --url http://127.0.0.1:5173 --actions-file /Users/mles/.codex/skills/develop-web-game/references/action_payloads.json --click-selector '#start-btn' --iterations 3 --pause-ms 250`
  - Artifacts: `output/web-game/shot-{0..2}.png`, `output/web-game/state-{0..2}.json`
  - Result: Rendering and state output are stable; no console error artifacts produced.
- Combat/score chain:
  - Actions: `output/actions-combat.json`
  - Artifacts: `output/web-game-combat/shot-{0..1}.png`, `output/web-game-combat/state-{0..1}.json`
  - Result: Score increased from `0` to `20`, confirming shoot -> hit -> balloon removal -> score update.
- Idle loss chain:
  - Actions: `output/actions-idle-long.json`
  - Artifacts: `output/web-game-idle/shot-0.png`, `output/web-game-idle/state-0.json`
  - Result: `mode` transitioned to `lost`, `lives` reached `0`, game-over overlay visible.
- Restart chain:
  - Actions: `output/actions-restart.json`
  - Artifacts: `output/web-game-restart/shot-0.png`, `output/web-game-restart/state-0.json`
  - Result: `lost -> Enter -> playing` works; lives reset to `5`, score reset to `0`.

## Environment Notes
- The skill client at `/Users/mles/.codex/skills/develop-web-game/scripts/web_game_playwright_client.js` is ESM and resolves modules relative to skill path. In this workspace, a local executable copy is used:
  - `tools/web_game_playwright_client.mjs`
- Browser runs required elevated execution in this environment.
