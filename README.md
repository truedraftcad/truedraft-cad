# TrueDraft CAD

**Open-source browser-native 2D/3D Floor Plan CAD, Sketch-to-CAD Trace, Real-Time 3D Walkthrough, and True-to-Scale Architectural Blueprint PDF + AutoCAD DXF R12 + 3D OBJ Studio.**

Live hosted studio: [https://www.truedraftcad.com](https://www.truedraftcad.com)

![TrueDraft CAD — Split 2D Floor Plan & Live 3D Architectural Cutaway Studio](static/studio-split-3d.webp)

## Key Engineering Highlights

- **Parametric 2D CAD Drafting Engine (`src/lib/cad/geometry.ts`, `src/lib/studio/Canvas2D.svelte`):** Wall chaining with live orthogonal/endpoint/grid snapping, exact keyboard dimension entry (`14'6"` + Enter), mitered corner joins, 60+ scale-accurate US architectural symbols, and 2-point image underlay calibration.
- **Planar Half-Edge Room Solver (`src/lib/cad/geometry.ts`):** Splits walls at T-junctions and intersections, extracts bounded minimal interior cycles automatically, computes exact shoelace sq ft / m² & perimeters, and calculates live construction material takeoffs (4×8 drywall sheets, 2-coat paint gallons, baseboard LF, flooring +10% waste, Door & Window schedules).
- **Real-Time 3D Cutaway & Walkthrough (`src/lib/studio/Viewport3D.svelte`):** Three.js WebGL renderer with true door/window wall cutouts, procedural floor finishes, 3D furniture meshes, doll-house cutaway mode, and eye-level WASD walkthrough.
- **Deterministic Architectural Compilers (`src/lib/exporters/`):**
  - `pdf.ts` — Pure vector `pdf-lib` compiler with true physical architectural scale (`1/4"=1'`, `3/16"=1'`, `1/8"=1'`, `1:50`, `1:100`) on Letter, Tabloid 11×17, and Arch D 24×36 sheets + Sheet A2.0 Schedules & Material Takeoff.
  - `dxf.ts` — AutoCAD DXF R12 (`AC1009`) writer with standard AIA layers (`A-WALL`, `A-WALL-INTR`, `A-DOOR`, `A-GLAZ`, `A-FURN`, `A-AREA`, `A-ANNO-DIMS`).
  - `obj.ts` — Watertight triangulated Wavefront 3D `.OBJ` mesh exporter with real wall openings and ear-clipped floor slabs.
  - `svg.ts` & `csv.ts` — Clean vector architectural SVG sheets and Excel-ready takeoff CSVs.
- **AI Sketch-to-CAD Trace (`src/lib/server/trace.ts`):** Vision-assisted floor plan wall extraction paired with deterministic CAD orthogonalization and endpoint clustering.

## Local Development

```bash
pnpm install
pnpm run db:migrate
pnpm test
pnpm run check
pnpm run dev
```

## License

GNU Affero General Public License v3.0 (`AGPL-3.0`). See `LICENSE`.
