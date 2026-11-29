# TrueDraft CAD

**Open-source browser-native 2D/3D Floor Plan CAD, AutoCAD `.DXF` Importer, Sketch-to-CAD Trace, Real-Time 3D Walkthrough, and True-to-Scale Architectural Blueprint PDF + AutoCAD DXF R12 + 3D OBJ Studio.**

**[Launch Live Studio →](https://www.truedraftcad.com/studio)** · [Sketch / Photo / PDF to CAD](https://www.truedraftcad.com/sketch-to-cad) · [AutoCAD .DXF Export & Import](https://www.truedraftcad.com/floor-plan-to-dxf) · [ADU Floor Plan Maker](https://www.truedraftcad.com/adu-floor-plan-maker) · [2D Blueprint to 3D .OBJ](https://www.truedraftcad.com/blueprint-to-3d)

![TrueDraft CAD — Live 2D Floor Plan CAD and 3D WebGL Cutaway Studio](static/studio-split-3d.webp)

## Key Engineering Highlights

- **Parametric 2D CAD Drafting Engine (`src/lib/cad/geometry.ts`, `src/lib/studio/Canvas2D.svelte`):** Wall chaining with live orthogonal/endpoint/grid snapping, exact keyboard dimension entry (`14'6"` + Enter), mitered corner joins, 76 scale-accurate US architectural & Electrical/MEP symbols, 9 starter floor plan templates (including 2-Car Garage Conversion ADU and 960 sq ft Backyard ADU), and 2-point image underlay calibration.
- **AutoCAD `.DXF` Floor Plan Importer (`src/lib/cad/dxfImport.ts`):** Pure TypeScript client-side ASCII DXF (R12–R2018) parser with automatic `$INSUNITS` / span unit inference, AIA wall-layer filtering, parallel double-line wall shell collapse, endpoint snapping, collinear wall merging, and `TEXT` / `MTEXT` room label extraction.
- **Planar Half-Edge Room Solver (`src/lib/cad/geometry.ts`):** Splits walls at T-junctions and intersections, extracts bounded minimal interior cycles automatically, computes exact shoelace sq ft / m² & perimeters, and calculates live construction material takeoffs (4×8 drywall sheets, 2-coat paint gallons, baseboard LF, flooring +10% waste, Door & Window schedules).
- **Real-Time 3D Cutaway & Walkthrough (`src/lib/studio/Viewport3D.svelte`):** Three.js WebGL renderer with true door/window wall cutouts, procedural floor finishes, 3D furniture & MEP fixtures, doll-house cutaway mode, and eye-level WASD walkthrough.
- **Deterministic Architectural Compilers (`src/lib/exporters/`):**
  - `pdf.ts` — Pure vector `jsPDF` compiler with true physical architectural scale (`1/4"=1'`, `3/16"=1'`, `1/8"=1'`, `1:50`, `1:100`) on Letter, Tabloid 11×17, and Arch D 24×36 sheets + Sheet A2.0 Schedules & Material Takeoff.
  - `dxf.ts` — AutoCAD DXF R12 (`AC1009`) writer with standard AIA layers (`A-WALL`, `A-WALL-INTR`, `A-DOOR`, `A-GLAZ`, `A-ELEC`, `A-PLMB`, `A-FURN`, `A-AREA`, `A-ANNO-DIMS`).
  - `obj.ts` — Watertight triangulated Wavefront 3D `.OBJ` mesh exporter with real wall openings and ear-clipped floor slabs.
  - `svg.ts` & `csv.ts` — Clean vector architectural SVG sheets and Excel-ready takeoff CSVs.
- **AI Sketch-to-CAD Trace (`src/lib/server/trace.ts`):** Vision-assisted floor plan wall extraction paired with deterministic CAD orthogonalization and endpoint clustering (supports photos, screenshots, and multi-page PDF uploads).

## Local Development

```bash
pnpm install
pnpm run db:migrate
pnpm test
pnpm run check
pnpm run dev
```

## License

GNU Affero General Public License v3.0 (`AGPL-3.0`). See [`LICENSE`](LICENSE).


