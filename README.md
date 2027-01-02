# TrueDraft CAD

**Open-source (`AGPL-3.0`) browser-native 2D/3D Floor Plan CAD, AutoCAD `.DXF` Importer, Sketch-to-CAD Trace, Real-Time 3D Walkthrough, Watertight 3D-Print `.STL` Exporter, and True-to-Scale Architectural Blueprint PDF + AutoCAD DXF R12 + 3D OBJ Studio.**

**[Launch Live Studio ->](https://www.truedraftcad.com/studio)** · [14 Floor Plan Templates](https://www.truedraftcad.com/templates) · [Free Blueprint Maker](https://www.truedraftcad.com/free-blueprint-maker) · [Sketch / PDF to CAD](https://www.truedraftcad.com/sketch-to-cad) · [Image to .DXF](https://www.truedraftcad.com/image-to-dxf-floor-plan) · [Floor Plan to 3D .OBJ](https://www.truedraftcad.com/floor-plan-to-obj) · [Floor Plan to Vector .SVG](https://www.truedraftcad.com/floor-plan-to-svg) · [DXF to 3D-Print .STL](https://www.truedraftcad.com/dxf-to-stl-floor-plan) · [PDF Floor Plan to .STL](https://www.truedraftcad.com/pdf-floor-plan-to-stl) · [DXF to Layered .SVG](https://www.truedraftcad.com/dxf-to-svg-floor-plan) · [AutoCAD .DXF Editor](https://www.truedraftcad.com/free-dxf-floor-plan-editor) · [Floor Plan to 3D-Print .STL](https://www.truedraftcad.com/floor-plan-to-stl) · [2-Story House Plan Maker](https://www.truedraftcad.com/two-story-house-plan-maker) · [Material Takeoff Calculator](https://www.truedraftcad.com/material-takeoff-calculator)

![TrueDraft CAD — Split 2D Floor Plan CAD and Stacked Multi-Story 3D WebGL Cutaway](docs/screenshots/split-2d-3d-2story.png)

| Multi-Story `Ghost Below` Alignment & Live Takeoff | True-to-Scale Vector Blueprint Sheet (`1/4"=1'`) |
| :---: | :---: |
| ![Level 2 Upper Floor with Ghost Below Alignment and Live Material Takeoff](docs/screenshots/level2-ghost-takeoff.png) | ![True-to-Scale Architectural Blueprint Sheet A1.0 on Tabloid 11x17](docs/screenshots/blueprint-sheet-a1.png) |

## Key Engineering Highlights

- **Parametric 2D CAD Drafting & Room Editing Engine (`src/lib/cad/geometry.ts`, `roomMove.ts`, `dimensionEdit.ts`, `constraints.ts`, `wallTypes.ts`, `selectionOps.ts`, `stairs.ts`, `src/lib/studio/Canvas2D.svelte`):** Wall chaining with live orthogonal/endpoint/grid snapping, exact keyboard dimension entry (`14'6"` + Enter), click-to-edit inline dimensions on walls & custom dimensions, drag rooms as a unit (neighbour stretch, corner snap, wall merge, `Alt`-drag unsnap), horizontal/vertical & length-lock wall constraints with fixed origin pin, reusable Wall Types (bulk-edit all walls of a type across floors), AutoCAD-style window/crossing drag-select + group move + copy/paste/duplicate (`Ctrl/Cmd+C`, `Ctrl/Cmd+V`, `Ctrl/Cmd+D`) + smart room deletion, T-junction attachment, mitered corner joins, 76 scale-accurate US architectural & Electrical/MEP symbols including v1.6.0 stepped L-turn, U-turn, and 12-tread spiral staircases across 2D, SVG, 3D, PDF, DXF, OBJ, and STL, **14 starter floor plan templates** (2-Story Modern House, 60×40 Barndominium, 2-Car Garage Conversion ADU, 960 sq ft 2BR ADU, Backyard ADU Tiny Studio, 3BR Ranch, 2BR Craftsman Cottage, Side-by-Side 2-Unit Duplex, Finished Basement Suite, Detached 2-Car Garage & Workshop, L-Shaped Kitchen, Bathroom, Office Suite, Studio Loft), and 2-point image/PDF underlay calibration.
- **Multi-Story CAD & Onion-Skin Ghost Alignment (`src/lib/cad/levels.ts`):** Multi-level building support (up to 6 stories + Basement below grade) with exterior-wall copying, 2D dashed reference ghosting of the floor below (walls & stair alignment), stacked 3D multi-story cutaways with structural inter-story slabs, and combined whole-building area & material totals.
- **AutoCAD `.DXF` Floor Plan Importer (`src/lib/cad/dxfImport.ts`):** Pure TypeScript client-side ASCII DXF (R12–R2018) parser supporting up to 1,200 walls with automatic `$INSUNITS` / span unit inference, live per-layer AIA filtering, parallel double-line wall shell collapse, endpoint snapping, collinear wall merging, and `TEXT` / `MTEXT` room label extraction.
- **Planar Half-Edge Room Solver (`src/lib/cad/geometry.ts`):** Splits walls at T-junctions and intersections, extracts bounded minimal interior cycles automatically, computes exact shoelace sq ft / m² & perimeters, and calculates live construction material takeoffs (4×8 drywall sheets, 2-coat paint gallons, baseboard LF, flooring +10% waste, Door & Window schedules).
- **Real-Time Stacked 3D Cutaway & Walkthrough (`src/lib/studio/Viewport3D.svelte`):** Three.js WebGL renderer with true door/window wall cutouts, stacked multi-story building view with inter-story floor slabs (`All Floors` / `Current Floor` scope), procedural floor finishes, 3D furniture & fixtures, doll-house cutaway mode, and eye-level WASD walkthrough.
- **Deterministic Architectural Compilers (`src/lib/exporters/`):**
  - `pdf.ts` — Pure vector `jsPDF` compiler with true physical architectural scale (`1/4"=1'`, `3/16"=1'`, `1/8"=1'`, `1:50`, `1:100`) on Letter, Tabloid 11×17, and Arch D 24×36 sheets, multi-sheet multi-story blueprint packets (`A1.1`, `A1.2`, … + Sheet A2.0 Combined Door/Window Schedules & Material Takeoff), and custom title block metadata.
  - `dxf.ts` — AutoCAD DXF R12 (`AC1009`) writer with standard AIA layers (`A-WALL`, `A-WALL-INTR`, `A-DOOR`, `A-GLAZ`, `A-ELEC`, `A-PLMB`, `A-FURN`, `A-AREA`, `A-ANNO-DIMS`).
  - `stl.ts` — Watertight binary `.STL` architectural scale-model exporter (`1:50`, `1:100`, `1:150`, `1:200`) with automatic 1.2 mm minimum FDM wall thickness enforcement, optional baseplate (`1.6 mm`), cutaway height, and **Split-by-Floor** multi-story print plates with outward-normal verification.
  - `obj.ts` — Watertight triangulated Wavefront 3D `.OBJ` mesh exporter with real wall openings, ear-clipped floor slabs, and multi-story stacked level groups (`Level_1_*`, `Level_2_*`).
  - `svg.ts` & `csv.ts` — Clean vector architectural SVG sheets and Excel-ready single-floor or combined multi-story takeoff CSVs.
- **AI Sketch-to-CAD Trace (`src/lib/server/trace.ts`):** Vision-assisted floor plan wall extraction paired with deterministic CAD orthogonalization and endpoint clustering (supports photos, hand-drawn sketches, and multi-page PDF uploads).

## Free 10-Plan Open-Source Architectural Starter Pack (40 Files)

Download 10 ready-to-edit floor plans in **AutoCAD `.DXF` + 3D `.OBJ` + Watertight 1:100 `.STL` + `.truedraft.json`** (AGPL-3.0) from our releases or maker catalogs:

- **All-in-One 10-Plan Pack (40 CAD/3D files):** [GitHub Releases](https://github.com/truedraftcad/truedraft-cad/releases) · [SourceForge Files](https://sourceforge.net/projects/truedraft-cad/files/) · [itch.io](https://truedraftcad.itch.io/truedraft-cad)
- **3D-Printable & CAD Model Libraries (90 live free CAD & 3D-printable models/kits across 9 marketplaces — `10/10` on every platform):** [Thingiverse (`10/10`)](https://www.thingiverse.com/truedraftcad/designs) · [Printables (`10/10`)](https://www.printables.com/@TrueDraftCAD_5781704) · [Thangs (`10/10`)](https://thangs.com/designer/truedraftcad) · [Cults3D (`10/10`)](https://cults3d.com/en/users/TrueDraftCAD) · [Sketchfab (`10/10` CC-BY 3D)](https://sketchfab.com/truedraftcad) · [GrabCAD (`10/10`)](https://grabcad.com/truedraft.cad-1) · [MyMiniFactory (`10/10`)](https://www.myminifactory.com/users/TrueDraftCAD) · [CADblocksfree (`10/10` `.DXF`)](https://www.cadblocksfree.com/en/marketplace/seller/profile/shop/truedraftcad) · [Pinshape (`10/10`)](https://pinshape.com/users/9135924-truedraftcad)
- **Video Walkthroughs, Maker & Engineering Guides (37 public YouTube demos & Shorts on [`@truedraftcad`](https://www.youtube.com/@truedraftcad)):** [Sketch/PDF to .DXF & 3D](https://youtu.be/N8re7-DuOVw) · [Floor Plan to 3D-Print .STL & .DXF](https://youtu.be/OVR4Bs4YrZY) · [60×40 Barndominium & ADU in 3D](https://youtu.be/XpJcYWnkOZw) · [Browser Studio Overview](https://youtu.be/UL8NWvUv5Fg) · [Instructables 3D-Print Tutorial](https://www.instructables.com/Turn-Any-2D-Floor-Plan-Into-a-3D-Printable-House-S/) · [Hackster.io Project Guide](https://www.hackster.io/truedraftcad/turn-any-2d-floor-plan-into-a-3d-printable-scale-model-kit-d87d9d) · [Hackaday.io](https://hackaday.io/project/207667-truedraft-cad-open-source-browser-floor-plan-cad-3d-print-stl-generator) · [OSArch](https://community.osarch.org/discussion/3910/truedraft-cad-agpl-3-0-browser-2d-3d-floor-plan-cad-dxf-r12-ac1009-scale-pdf-manifold-stl) · [Three.js Discourse](https://discourse.threejs.org/t/truedraft-cad-agpl-3-0-browser-2d-to-3d-floor-plan-cad-multi-story-cutaway-watertight-stl-export-three-js-0-187-svelte-5/98893)
- **Software Directories & Engineering Articles (142 verified official profiles · 65 canonical web pages including DXF-to-STL, PDF-to-STL, DXF-to-SVG, QCAD, FreeCAD, Revit, Home Designer, DraftSight, and LibreCAD pages · 111 live engineering articles across Dev.to, Hashnode, Medium, and OSSDrop):** [TryLaunch](https://trylaunch.ai/launch/truedraft-cad) · [SourceForge Software](https://sourceforge.net/software/product/TrueDraft-CAD/) · [Slashdot Software](https://slashdot.org/software/p/TrueDraft-CAD/) · [OpenSourceProjects](https://opensourceprojects.cc/products/truedraft-cad) · [LaunchFree](https://launchfree.io/listings/truedraft-cad.html) · [Trustpilot](https://www.trustpilot.com/review/truedraftcad.com) · [GoodFirms](https://www.goodfirms.co/software/truedraft-cad) · [Crozdesk](https://crozdesk.com/software/truedraft-cad) · [StackShare](https://stackshare.io/truedraft-cad) · [F6S](https://www.f6s.com/truedraft-cad) · [LibHunt](https://www.libhunt.com/r/truedraft-cad) · [DevHunt](https://devhunt.org/tool/truedraft-cad) · [SaaSearch](https://saasearch.io/product/truedraftcad) · [SaaSHub](https://www.saashub.com/truedraft-cad-alternatives) · [OpenHub](https://openhub.net/p/truedraft-cad) · [Dev.to](https://dev.to/truedraftcad) · [Hashnode](https://truedraftcad.hashnode.dev) · [Medium](https://medium.com/@truedraftcad)

## Local Development

```bash
pnpm install
pnpm run db:migrate
pnpm test
pnpm run check
pnpm run dev
```

## Hosted Studio & One-Time Licenses

Try the full 2D/3D multi-story CAD studio free in your browser with zero signup at **[www.truedraftcad.com/studio](https://www.truedraftcad.com/studio)** (including client-side AutoCAD `.DXF` import, stacked 3D cutaway & WASD walkthrough, watermarked proof PDF & `.truedraft.json` downloads, live material takeoff, and **2 free AI sketch traces per 24 hours**), or self-host anytime from this repository.

If you prefer zero local setup, managed AI sketch tracing, cloud project sync, and instant unwatermarked production exports (supporting open-source development), hosted licenses are **one-time with zero subscriptions** and a **14-day easy refund guarantee**:

- **Single Project Pack (`$9` one-time):** Clean Scaled PDF, AutoCAD `.DXF`, 3D `.OBJ`, Watertight 3D-Print `.STL`, 4K PNG, SVG & CSV + 5 AI traces
- **Pro Lifetime (`$29` one-time):** Unlimited projects forever, Multi-Story PDF packets, Stacked 3D `.OBJ` & Split-by-Floor `.STL` + 25 AI traces + commercial use
- **Studio & Contractor (`$79` one-time):** 5 seats, 500 AI traces, custom firm branding

**[Compare Hosted Licenses →](https://www.truedraftcad.com/pricing)**

## License

GNU Affero General Public License v3.0 (`AGPL-3.0`). See [`LICENSE`](LICENSE).



