# OfficeRush

**Clock out. Roll out.** A browser-based 3D downhill office-chair racing prototype.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Controls

- **A / D** or **← / →** — steer
- **Space / W / ↑** — push for extra acceleration
- **Shift / S / ↓** — brake
- Touch controls are available on phones and tablets.

## Current prototype

- Three.js real-time 3D scene, shadows, fog and chase camera
- Procedurally modelled office chair and rider
- Downhill city/office course, guardrails, lamps, road markings and obstacles
- Speed, distance and progress HUD
- Desktop keyboard and mobile touch input
- Restartable 500-metre run

## Asset notes

The first playable milestone uses original procedural meshes so the repository is self-contained and has no unverified third-party model licensing. The chair and environment are designed as replaceable scene assets; licensed GLB models can be added in a later asset pass with their creator credits and license details recorded here.

## Stack

- Vite
- Three.js
