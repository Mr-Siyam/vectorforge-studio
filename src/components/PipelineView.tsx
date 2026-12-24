import React from 'react';
import { CheckCircle2, ShieldAlert, Terminal } from 'lucide-react';
import { STOCK_STANDARD_RULES, StockStandard } from '../types/studio';

const STAGES = [
  {
    num: '01',
    title: 'Brief & Reference Prep',
    what: 'Validates non-empty brief or uploaded PNG/JPG/WebP image, verifies 6 MB payload ceiling, and extracts dominant HEX palette client-side via canvas quantization.',
    errorHandling: 'Inline form alerts block empty briefs, unsupported MIME types, or oversized files before any server call is made.',
  },
  {
    num: '02',
    title: 'Blueprint & Stock Guardrails',
    what: 'Assembles the aspect ratio viewBox, layout rule, Match Style vs Inspiration Only directive, and Freepik/Adobe/Shutter compliance constraints.',
    errorHandling: 'Invalid enum inputs are normalized safely on the server with explicit schema bounds.',
  },
  {
    num: '03',
    title: 'Gemini Code Synthesis',
    what: 'Calls server-side @google/genai Interactions API to output structured EPS-safe SVG XML (and runnable Blender bpy Python script when 3D mode is active).',
    errorHandling: 'Automatic exponential backoff retry on transient 429/5xx errors; preserves previous working design and surfaces clear Retry controls on API/key errors.',
  },
  {
    num: '04',
    title: 'Sanitization & Static Vector Audit',
    what: 'Strips unsafe tags, event handlers, and external hrefs; normalizes xmlns/viewBox; flags EPS filters, embedded rasters, placeholder text, and trademark terms.',
    errorHandling: 'Rejects empty or primitive-less outputs before rendering; offers one-click filter stripping for pure EPS 10 compliance.',
  },
  {
    num: '05',
    title: 'Multimodal Vision QA Auto-Fix',
    what: 'Renders the sanitized SVG to a PNG image and sends both PNG + SVG source back to Gemini Vision to inspect clipping, overlaps, contrast, and spacing.',
    errorHandling: 'If QA fails or times out, keeps the verified Stage 04 vector intact and marks the stage as warning with a manual re-run button.',
  },
  {
    num: '06',
    title: 'Packaging & Export',
    what: 'Extracts unique HEX colors for 0-credit swapping, parses top-level <g id> groups for layered PSD export, converts primitives to EPS 10 PostScript, and formats SEO CSV.',
    errorHandling: 'Canvas decode timeouts and layer isolation fallbacks ensure full composite PNG/JPG/PSD exports stay resilient.',
  },
];

interface PipelineViewProps {
  onOpenStudio: () => void;
}

export const PipelineView: React.FC<PipelineViewProps> = ({ onOpenStudio }) => {
  return (
    <section className="max-w-5xl mx-auto px-6 py-8 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-slate-100">
            6-Stage Production Pipeline
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
            Architecture, error-recovery policy, agency rules, and optional headless Blender worker setup.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenStudio}
          className="px-4 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          Return to Studio
        </button>
      </div>

      {/* Stage Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {STAGES.map((stage) => (
          <div
            key={stage.num}
            className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-5 space-y-2.5"
          >
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-orange-700 dark:text-orange-400">
                {stage.num}
              </span>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-slate-100">
                {stage.title}
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-300">
              {stage.what}
            </p>
            <div className="pt-2 border-t border-stone-100 dark:border-slate-800 flex items-start gap-2 text-[11px] text-stone-500 dark:text-slate-400">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>{stage.errorHandling}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Agency Rules Table */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900 dark:text-slate-100">
          Microstock Acceptance Rules
        </h2>
        <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161B22]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 dark:border-slate-800 text-stone-500 dark:text-slate-400">
              <tr>
                <th className="py-3 px-4 font-medium">Agency</th>
                <th className="py-3 px-4 font-medium">Min Companion JPG</th>
                <th className="py-3 px-4 font-medium">Max Keywords</th>
                <th className="py-3 px-4 font-medium">EPS 10 Safe</th>
                <th className="py-3 px-4 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
              {(['Freepik', 'Adobe', 'Shutter'] as StockStandard[]).map((std) => {
                const rule = STOCK_STANDARD_RULES[std];
                return (
                  <tr key={std}>
                    <td className="py-3 px-4 font-semibold text-stone-900 dark:text-slate-100">{std}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-stone-700 dark:text-slate-300">{rule.minMegapixels} MP+</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-stone-700 dark:text-slate-300">{rule.maxKeywords}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Required</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-stone-500 dark:text-slate-400">{rule.summary}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Headless Blender Worker Reference */}
      <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-5 space-y-3">
        <div className="flex items-center gap-2 text-stone-900 dark:text-slate-100">
          <Terminal className="w-4 h-4 text-stone-500" />
          <h2 className="text-sm font-semibold">Optional 3D (Blender) Headless Worker</h2>
        </div>
        <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
          Selecting the <strong>3D (Blender)</strong> engine generates both an immediate vector preview and a runnable Python <code className="font-mono">bpy</code> script. To render full photorealistic transparent PNGs on your own machine or isolated Docker worker:
        </p>
        <pre className="rounded-lg bg-stone-950 text-stone-100 p-4 text-[11px] font-mono overflow-x-auto leading-relaxed">
{`# Run generated script inside an isolated headless Blender container (no network)
docker run --rm --network=none -v "$PWD:/work" nytimes/blender:latest \\
  blender --background --python /work/scene.py`}
        </pre>
      </div>
    </section>
  );
};
