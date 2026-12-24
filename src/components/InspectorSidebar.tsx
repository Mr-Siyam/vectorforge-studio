import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  Layers,
  Loader2,
  Palette,
  RefreshCw,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react';
import {
  DesignAsset,
  InspectorTab,
  STOCK_STANDARD_RULES,
} from '../types/studio';
import { extractSvgLayers } from '../utils/svgColors';
import { formatKb } from '../utils/svgToEps';

interface InspectorSidebarProps {
  asset: DesignAsset;
  activeTab: InspectorTab;
  epsBytes: number;
  svgBytes: number;
  isBusyEdit: boolean;
  isBusyQa: boolean;
  isBusySeo: boolean;
  isExporting: string | null;
  actionFeedback: { type: 'success' | 'error'; message: string } | null;
  onTabChange: (tab: InspectorTab) => void;
  onAiEdit: (instruction: string) => void;
  onRunVisionQa: () => void;
  onApplyColors: (colorMap: Record<string, string>) => void;
  onToggleLayer: (layerId: string, visible: boolean) => void;
  onStripFilters: () => void;
  onExportFormat: (format: 'svg' | 'eps' | 'jpg' | 'png' | 'psd' | 'py' | 'csv') => void;
  onGenerateSeo: () => void;
  onUpdateSeo: (next: DesignAsset['seo']) => void;
}

export const InspectorSidebar: React.FC<InspectorSidebarProps> = ({
  asset,
  activeTab,
  epsBytes,
  svgBytes,
  isBusyEdit,
  isBusyQa,
  isBusySeo,
  isExporting,
  actionFeedback,
  onTabChange,
  onAiEdit,
  onRunVisionQa,
  onApplyColors,
  onToggleLayer,
  onStripFilters,
  onExportFormat,
  onGenerateSeo,
  onUpdateSeo,
}) => {
  const [editPrompt, setEditPrompt] = useState('');
  const [colorDrafts, setColorDrafts] = useState<Record<string, string>>({});
  const [newKeyword, setNewKeyword] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const initial: Record<string, string> = {};
    for (const hex of asset.palette) {
      initial[hex] = hex;
    }
    setColorDrafts(initial);
  }, [asset.id, asset.palette]);

  const layers = useMemo(() => extractSvgLayers(asset.svg), [asset.svg]);
  const maxKeywords = STOCK_STANDARD_RULES[asset.stockStandard].maxKeywords;
  const estJpgBytes = Math.round(asset.width * asset.height * 0.14);
  const estPngBytes = Math.round(asset.width * asset.height * 0.11);
  const estPsdBytes = Math.round(Math.min(asset.width, 1600) * Math.min(asset.height, 1600) * 1.45 * Math.max(1, layers.length));

  const hasColorChanges = Object.entries(colorDrafts).some(([from, to]) => from.toUpperCase() !== to.toUpperCase());

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const handleAddKeyword = () => {
    const cleaned = newKeyword.trim().toLowerCase();
    if (!cleaned || asset.seo.keywords.includes(cleaned) || asset.seo.keywords.length >= maxKeywords) return;
    onUpdateSeo({ ...asset.seo, keywords: [...asset.seo.keywords, cleaned] });
    setNewKeyword('');
  };

  return (
    <aside
      aria-label="Design Inspector"
      className="flex flex-col w-full lg:w-[300px] xl:w-[320px] shrink-0 bg-white dark:bg-[#161B22] border-l border-stone-200 dark:border-slate-800 lg:h-[calc(100vh-57px)] overflow-hidden"
    >
      {/* Inspector Segmented Tabs */}
      <div className="p-3 border-b border-stone-200 dark:border-slate-800">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-stone-100 dark:bg-slate-900" role="tablist" aria-label="Inspector sections">
          {([
            { id: 'edit', label: 'Edit' },
            { id: 'export', label: 'Export' },
            { id: 'seo', label: 'SEO' },
          ] as Array<{ id: InspectorTab; label: string }>).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-stone-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {actionFeedback && (
          <div
            role="status"
            className={`mt-2.5 px-2.5 py-2 rounded-md border text-xs flex items-start gap-2 ${
              actionFeedback.type === 'error'
                ? 'border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                : 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
            }`}
          >
            {actionFeedback.type === 'error' ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            )}
            <span>{actionFeedback.message}</span>
          </div>
        )}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto studio-scroll">
        {activeTab === 'edit' && (
          <div className="divide-y divide-stone-200 dark:divide-slate-800">
            {/* AI Edit */}
            <section className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-stone-900 dark:text-slate-100">AI Edit</h3>
                <span className="text-[11px] text-stone-400 dark:text-slate-500">Selected design</span>
              </div>
              <textarea
                rows={3}
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && editPrompt.trim() && !isBusyEdit) {
                    e.preventDefault();
                    onAiEdit(editPrompt.trim());
                    setEditPrompt('');
                  }
                }}
                placeholder='e.g. Change heading to "WORKFLOW", switch blues to deep teal'
                aria-label="AI edit instruction"
                className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-stone-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-600/30 focus:border-orange-600 resize-y"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isBusyEdit || !editPrompt.trim()}
                  onClick={() => {
                    onAiEdit(editPrompt.trim());
                    setEditPrompt('');
                  }}
                  className="py-2 px-3 rounded-lg bg-orange-700 hover:bg-orange-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                >
                  {isBusyEdit ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>Apply Edit</span>}
                </button>
                <button
                  type="button"
                  disabled={isBusyQa}
                  onClick={onRunVisionQa}
                  className="py-2 px-3 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900 hover:bg-stone-100 dark:hover:bg-slate-800 text-stone-700 dark:text-slate-200 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {isBusyQa ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  <span>Vision QA</span>
                </button>
              </div>
              {asset.qaSummary && (
                <p className="text-[11px] leading-snug text-stone-500 dark:text-slate-400">
                  Last QA: {asset.qaSummary}
                </p>
              )}
            </section>

            {/* Color Swapper (0 Credits) */}
            <section className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-stone-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-stone-400" />
                  <span>Color Swapper</span>
                </h3>
                <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">0 Credits</span>
              </div>

              {asset.palette.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-slate-400">No hex color attributes found.</p>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {asset.palette.map((origHex) => {
                      const draftHex = colorDrafts[origHex] ?? origHex;
                      return (
                        <label
                          key={origHex}
                          className="flex items-center gap-2 rounded-md border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900 px-2 py-1.5 cursor-pointer hover:border-stone-300 dark:hover:border-slate-600"
                        >
                          <input
                            type="color"
                            value={/^#[0-9a-fA-F]{6}$/.test(draftHex) ? draftHex : origHex}
                            onChange={(e) =>
                              setColorDrafts((prev) => ({
                                ...prev,
                                [origHex]: e.target.value.toUpperCase(),
                              }))
                            }
                            aria-label={`Replace color ${origHex}`}
                            className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer shrink-0 p-0"
                          />
                          <input
                            type="text"
                            value={draftHex}
                            onChange={(e) =>
                              setColorDrafts((prev) => ({
                                ...prev,
                                [origHex]: e.target.value.toUpperCase(),
                              }))
                            }
                            aria-label={`Hex code for ${origHex}`}
                            className="w-full bg-transparent text-[11px] font-mono tabular-nums text-stone-800 dark:text-slate-200 focus:outline-none"
                          />
                        </label>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!hasColorChanges}
                      onClick={() => onApplyColors(colorDrafts)}
                      className="flex-1 py-2 px-3 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-stone-50 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-medium text-stone-800 dark:text-slate-100 transition-colors"
                    >
                      Apply Colors
                    </button>
                    {hasColorChanges && (
                      <button
                        type="button"
                        onClick={() => {
                          const reset: Record<string, string> = {};
                          for (const h of asset.palette) reset[h] = h;
                          setColorDrafts(reset);
                        }}
                        className="py-2 px-2.5 rounded-lg border border-stone-200 dark:border-slate-700 text-xs text-stone-500 hover:text-stone-900 dark:hover:text-slate-100"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </>
              )}
            </section>

            {/* Layer Visibility */}
            <section className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-stone-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-stone-400" />
                  <span>SVG Layers</span>
                </h3>
                <span className="text-[11px] font-mono tabular-nums text-stone-400">{layers.length} groups</span>
              </div>

              {layers.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  No named <code className="font-mono">&lt;g id&gt;</code> groups in this SVG.
                </p>
              ) : (
                <ul className="space-y-1">
                  {layers.map((layer) => (
                    <li
                      key={layer.id}
                      className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs border border-stone-200/80 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-900/60"
                    >
                      <span className={`truncate ${layer.visible ? 'text-stone-800 dark:text-slate-200' : 'text-stone-400 line-through'}`}>
                        {layer.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleLayer(layer.id, !layer.visible)}
                        aria-label={layer.visible ? `Hide layer ${layer.label}` : `Show layer ${layer.label}`}
                        className="p-1 text-stone-500 hover:text-stone-900 dark:hover:text-slate-100"
                      >
                        {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Blender Script Panel (only if asset generated via Blender engine) */}
            {asset.blenderScript && (
              <section className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-stone-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-stone-400" />
                    <span>Blender Python (bpy)</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => onExportFormat('py')}
                    className="text-xs font-medium text-orange-700 dark:text-orange-400 hover:underline"
                  >
                    Download .py
                  </button>
                </div>
                <pre className="rounded-lg border border-stone-200 dark:border-slate-800 bg-stone-950 text-stone-100 p-2.5 text-[10px] leading-relaxed font-mono max-h-40 overflow-auto">
                  {asset.blenderScript}
                </pre>
                <p className="text-[11px] text-stone-500 dark:text-slate-400">
                  Run headless: <code className="font-mono">blender --background --python scene.py</code>
                </p>
              </section>
            )}
          </div>
        )}

        {activeTab === 'export' && (
          <div className="divide-y divide-stone-200 dark:divide-slate-800">
            <section className="p-4 space-y-2.5">
              <h3 className="text-xs font-semibold text-stone-900 dark:text-slate-100">
                Download Formats
              </h3>

              <div className="space-y-2">
                {([
                  { id: 'eps', label: 'Pure Vector EPS 10', sub: `PostScript · ${formatKb(epsBytes)}` },
                  { id: 'svg', label: 'Source Vector SVG', sub: `Editable XML · ${formatKb(svgBytes)}` },
                  { id: 'jpg', label: 'Companion High-Res JPG', sub: `${asset.width}×${asset.height} · ~${formatKb(estJpgBytes)}` },
                  { id: 'png', label: 'Transparent PNG', sub: `${asset.width}×${asset.height} · ~${formatKb(estPngBytes)}` },
                  { id: 'psd', label: 'Layered PSD', sub: `${Math.max(1, layers.length)} layer(s) · ~${formatKb(estPsdBytes)}` },
                ] as const).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isExporting !== null}
                    onClick={() => onExportFormat(item.id)}
                    className="w-full flex items-center justify-between gap-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900 hover:border-orange-600/60 hover:bg-orange-50/40 dark:hover:bg-orange-950/20 px-3 py-2.5 text-left transition-colors disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-stone-900 dark:text-slate-100">{item.label}</div>
                      <div className="text-[11px] font-mono tabular-nums text-stone-500 dark:text-slate-400">{item.sub}</div>
                    </div>
                    {isExporting === item.id ? (
                      <Loader2 className="w-4 h-4 text-orange-700 animate-spin shrink-0" />
                    ) : (
                      <Download className="w-4 h-4 text-stone-500 dark:text-slate-400 shrink-0" />
                    )}
                  </button>
                ))}

                {asset.blenderScript && (
                  <button
                    type="button"
                    disabled={isExporting !== null}
                    onClick={() => onExportFormat('py')}
                    className="w-full flex items-center justify-between gap-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900 hover:border-orange-600/60 px-3 py-2.5 text-left transition-colors"
                  >
                    <div>
                      <div className="text-xs font-semibold text-stone-900 dark:text-slate-100">Blender Render Script (.py)</div>
                      <div className="text-[11px] font-mono text-stone-500 dark:text-slate-400">Headless bpy worker</div>
                    </div>
                    <FileCode2 className="w-4 h-4 text-stone-500 shrink-0" />
                  </button>
                )}
              </div>
            </section>

            {/* Microstock Vector Audit */}
            <section className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-stone-900 dark:text-slate-100">
                  {asset.stockStandard} Audit Report
                </h3>
                <span
                  className={`text-[11px] font-medium ${
                    asset.audit.status === 'pass'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : asset.audit.status === 'warn'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {asset.audit.status === 'pass' ? 'Passed' : asset.audit.status === 'warn' ? 'Warnings' : 'Action needed'}
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] border-y border-stone-200 dark:border-slate-800 py-2.5">
                <div className="flex justify-between">
                  <dt className="text-stone-500 dark:text-slate-400">Shapes</dt>
                  <dd className="font-mono tabular-nums text-stone-800 dark:text-slate-200">{asset.audit.pathCount}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone-500 dark:text-slate-400">Text nodes</dt>
                  <dd className="font-mono tabular-nums text-stone-800 dark:text-slate-200">{asset.audit.textCount}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone-500 dark:text-slate-400">Layers</dt>
                  <dd className="font-mono tabular-nums text-stone-800 dark:text-slate-200">{asset.audit.layerCount}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone-500 dark:text-slate-400">Companion</dt>
                  <dd className="font-mono tabular-nums text-stone-800 dark:text-slate-200">{asset.audit.megapixels} MP</dd>
                </div>
              </dl>

              {asset.audit.hasFilters && (
                <button
                  type="button"
                  onClick={onStripFilters}
                  className="w-full py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium transition-colors"
                >
                  Strip SVG Filters for EPS 10
                </button>
              )}

              {asset.audit.issues.length === 0 ? (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  No compliance issues detected.
                </p>
              ) : (
                <ul className="space-y-2">
                  {asset.audit.issues.map((issue, i) => (
                    <li
                      key={`${issue.code}-${i}`}
                      className="text-[11px] rounded-md border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-900/70 p-2 space-y-0.5"
                    >
                      <div className="font-medium text-stone-800 dark:text-slate-200">{issue.message}</div>
                      <div className="text-stone-500 dark:text-slate-400">{issue.fixHint}</div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {activeTab === 'seo' && (
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-stone-900 dark:text-slate-100 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-stone-400" />
                <span>{asset.stockStandard} Metadata</span>
              </h3>
              <button
                type="button"
                disabled={isBusySeo}
                onClick={onGenerateSeo}
                className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 dark:text-orange-400 hover:underline disabled:opacity-50"
              >
                {isBusySeo ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                <span>Refresh AI SEO</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="seo-title" className="text-xs font-medium text-stone-600 dark:text-slate-400">Title</label>
                <button
                  type="button"
                  onClick={() => handleCopy(asset.seo.title, 'title')}
                  className="inline-flex items-center gap-1 text-[11px] text-stone-500 hover:text-stone-900 dark:hover:text-slate-100"
                >
                  {copiedKey === 'title' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'title' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <input
                id="seo-title"
                type="text"
                value={asset.seo.title}
                onChange={(e) => onUpdateSeo({ ...asset.seo, title: e.target.value })}
                className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-stone-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-600/30"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="seo-desc" className="text-xs font-medium text-stone-600 dark:text-slate-400">Description</label>
              <textarea
                id="seo-desc"
                rows={3}
                value={asset.seo.description}
                onChange={(e) => onUpdateSeo({ ...asset.seo, description: e.target.value })}
                className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-stone-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-600/30 resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="seo-cat" className="text-xs font-medium text-stone-600 dark:text-slate-400">Category</label>
              <input
                id="seo-cat"
                type="text"
                value={asset.seo.category}
                onChange={(e) => onUpdateSeo({ ...asset.seo, category: e.target.value })}
                className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-stone-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-600/30"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-600 dark:text-slate-400">
                  Keywords ({asset.seo.keywords.length}/{maxKeywords})
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(asset.seo.keywords.join(', '), 'keywords')}
                  className="inline-flex items-center gap-1 text-[11px] text-stone-500 hover:text-stone-900 dark:hover:text-slate-100"
                >
                  {copiedKey === 'keywords' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'keywords' ? 'Copied' : 'Copy all'}</span>
                </button>
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddKeyword();
                    }
                  }}
                  placeholder="Add keyword..."
                  aria-label="Add SEO keyword"
                  className="flex-1 rounded-md border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-stone-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-600/30"
                />
                <button
                  type="button"
                  onClick={handleAddKeyword}
                  className="px-3 py-1.5 rounded-md border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900 text-xs font-medium text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {asset.seo.keywords.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() =>
                      onUpdateSeo({
                        ...asset.seo,
                        keywords: asset.seo.keywords.filter((item) => item !== kw),
                      })
                    }
                    title={`Remove keyword ${kw}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-stone-100 dark:bg-slate-800 text-[11px] text-stone-700 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-700 dark:hover:text-red-300 transition-colors"
                  >
                    <span>{kw}</span>
                    <X className="w-2.5 h-2.5" />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onExportFormat('csv')}
              className="w-full py-2.5 px-4 rounded-lg bg-stone-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-stone-800 dark:hover:bg-white text-xs font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download {asset.stockStandard} CSV</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
