# THE FUTURE

A modular browser-based 3D aerial combat prototype built with Three.js and Vite.

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm run preview
```

## Controls
- **WASD / Arrow keys:** steer
- **Space:** fire cannon
- **Shift:** afterburner
- **C:** switch camera
- **Esc:** pause

## Project structure
- `src/core` — game lifecycle, renderer and input
- `src/systems/aircraft.js` — player airframe
- `src/systems/environment.js` — procedural canyon
- `src/systems/weather.js` — atmospheric weather
- `src/systems/combat.js` — cannon, hostile drones and carrier encounter

This is the first playable foundation. Future milestones add destructible boss weak points, rescue/refuelling, mission progression, expanded aircraft, richer effects and accessibility/performance presets.
