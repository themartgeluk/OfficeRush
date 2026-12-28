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

## Sketchfab asset garage

The title screen includes interactive Sketchfab previews for the office chair and a low-poly race track. Both previews are embedded from Sketchfab and include creator/license links in the UI.

- **Office Chair** — Tytan, [Sketchfab](https://sketchfab.com/3d-models/office-chair-87a8de3461bf44848f3629fa8a8dcd68), CC BY.
- **Low poly race track** — Quarks Studios, [Sketchfab](https://sketchfab.com/3d-models/low-poly-race-track-b40628339fde4b2fbe41711edc7c7a93), CC BY.

The playable course, obstacles and physics chair are Three.js procedural geometry; no third-party model sources are used for those meshes. The Sketchfab garage provides the requested source-model previews without pretending an embedded viewer is a downloadable in-world GLB.

## Stack

- Vite
- Three.js
