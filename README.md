# VectorForge Studio

**VectorForge Studio** is a full-stack microstock vector and 3D asset studio built with React 19, TypeScript, Tailwind CSS v4, Express, and the `@google/genai` SDK. Instead of tracing blurry raster images, it generates clean, editable, EPS-10-compatible **SVG XML** (and optional headless **Blender `bpy`** Python scripts) through a fault-tolerant **6-stage pipeline** with automated compliance auditing and multimodal Vision QA.

---

## Key Features

- **Reference Upload & Palette Extraction:** Upload, drag-and-drop, or paste PNG/JPG/WebP references. Dominant hex swatches are automatically extracted client-side via `<canvas>` quantization, with **Match Style** and **Inspiration Only** modes.
- **Multi-Engine Generation:**
  - **Gemini AI:** Pure, grouped, EPS-safe SVG vectors (`<g id="...">` semantic layers).
  - **Stamps:** Distressed vector ink emblems and double-ring seals using pure vector stipple marks.
  - **3D Badges:** Layered metallic and beveled crests with multi-stop SVG gradients.
  - **3D (Blender):** Generates both an instant isometric SVG preview and a runnable headless Blender Python (`bpy`) script configured for transparent PNG rendering.
- **6-Stage Fault-Tolerant Pipeline:** Live progress tracker with inline validation, exponential-backoff retries on transient errors, preserved Stage 04 fallbacks if Vision QA times out, and per-stage manual retry controls.
- **Interactive Canvas Workspace:** Sandboxed SVG preview (rendered via Blob URLs to isolate markup), dot-grid / checkerboard / white / gray / dark backdrops, zoom/fit controls, before/after QA comparison toggle, variation strip, and light/dark mode.
- **Zero-Credit Editing & Layer Controls:**
  - **Color Swapper (0 Credits):** Collision-safe simultaneous hex replacement across fills, strokes, and gradients—no API call required.
  - **SVG Layers:** Toggle top-level `<g id="...">` group visibility directly.
  - **AI Edit:** Patch existing SVG artwork with natural-language instructions while preserving viewBox and layer structure.
  - **One-Click Filter Stripping:** Remove EPS-unsafe SVG `<filter>` effects before export.
- **Microstock Export Bundle & SEO Metadata:**
  - **Pure Vector EPS 10** (`%!PS-Adobe-3.0 EPSF-3.0` pure TypeScript PostScript converter)
  - **Editable Source SVG**
  - **Companion High-Res JPG** (4MP+ target sizes: `A4`, `3:2`, `1:1`, `4:5`, `16:9`)
  - **Transparent PNG**
  - **Layered Photoshop PSD** (built client-side via `ag-psd` from top-level SVG groups)
  - **Blender Script (`.py`)** when generated via the 3D (Blender) engine
  - **SEO Metadata & CSV Export** formatted specifically for **Freepik**, **Adobe Stock**, and **Shutterstock**
- **Local History Library:** Searchable and agency-filterable history persisted in `localStorage` with duplicate, delete, and 3 pre-loaded pure-vector showcase assets.

---

## 6-Stage Pipeline Architecture

| Stage | Name | What It Does | Error Handling |
| :--- | :--- | :--- | :--- |
| **01** | **Brief & Reference Prep** | Validates prompt/image, enforces 6 MB cap, extracts dominant hex palette client-side. | Blocks empty briefs, unsupported MIME types, or oversized files inline. |
| **02** | **Blueprint & Stock Guardrails** | Builds aspect-ratio `viewBox`, layout rule, reference mode, and agency rules. | Normalizes and bounds all enum inputs on the server. |
| **03** | **Code Synthesis** | Calls server-side `/api/generate` via `@google/genai` Interactions API. | Automatic retry with exponential backoff on 429/5xx; clear Retry action on failure. |
| **04** | **Sanitization & Vector Audit** | Strips unsafe tags/attributes, normalizes `xmlns`/`viewBox`, flags filters, rasters, placeholder text, and trademark terms. | Rejects malformed or primitive-less SVG output before display. |
| **05** | **Multimodal Vision QA** | Renders SVG to PNG and sends both PNG + SVG source to `/api/qa-fix` to spot overlaps, clipping, or contrast issues. | Preserves the verified Stage 04 vector and marks a warning if QA fails or times out. |
| **06** | **Packaging & Export** | Indexes colors, parses layers, computes EPS 10 PostScript, and prepares multi-format exports & SEO CSV. | Timeout and layer-isolation fallbacks keep composite exports reliable. |

---

## Project Structure

```text
├── server.ts                          # Express server + Vite middleware + Gemini API routes
├── index.html                         # Entry HTML with Google Fonts & SEO meta tags
├── metadata.json                      # Application metadata & server-side capability flag
├── vite.config.ts                     # Vite + React + Tailwind v4 config
├── tsconfig.json                      # TypeScript config
└── src/
    ├── App.tsx                        # Studio shell, state orchestration, persistence & pipeline runner
    ├── index.css                      # Tailwind v4 setup, custom dark variant & canvas grid patterns
    ├── main.tsx                       # React entry point
    ├── types/
    │   └── studio.ts                  # Shared types, aspect ratios, engines, presets & agency rules
    ├── components/
    │   ├── GeneratorSidebar.tsx       # Reference, brief, presets, engine, layout & output controls
    │   ├── CanvasWorkspace.tsx        # Sandboxed SVG canvas, backdrops, zoom, pipeline bar & variations
    │   ├── InspectorSidebar.tsx       # Edit (AI Edit / Color Swapper / Layers), Export & SEO tabs
    │   ├── HistoryView.tsx            # Searchable & filterable saved asset library
    │   └── PipelineView.tsx           # Interactive 6-stage docs, agency table & Blender worker guide
    └── utils/
        ├── svgSanitizer.ts            # Pure SVG extractor, sanitizer, normalizer & filter stripper
        ├── svgColors.ts               # Hex palette extractor, collision-safe swapper & layer toggles
        ├── microstockAudit.ts         # EPS-10 safety, resolution, placeholder & trademark checker
        ├── svgToEps.ts                # Pure TypeScript SVG → EPS 10 PostScript converter
        ├── exportPipeline.ts          # Browser PNG/JPG/PSD (`ag-psd`), palette quantization & CSV export
        ├── seedLibrary.ts             # 3 built-in pure-vector showcase seed assets
        ├── svgSanitizer.test.ts       # Unit tests for sanitization & extraction
        ├── svgColors.test.ts          # Unit tests for color swapping & layers
        ├── microstockAudit.test.ts    # Unit tests for microstock audit rules
        └── svgToEps.test.ts           # Unit tests for EPS 10 PostScript conversion
