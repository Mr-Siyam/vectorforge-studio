import React, { useEffect, useMemo, useState } from 'react';
import {
  ASPECT_RATIO_SPECS,
  AspectRatioKey,
  CanvasBackdrop,
  DesignAsset,
  DesignEngine,
  InspectorTab,
  PipelineStageState,
  PROMPT_PRESETS,
  ReferenceAttachment,
  ReferenceMode,
  StockStandard,
  StudioView,
} from './types/studio';
import { createSeedAssets } from './utils/seedLibrary';
import { extractSvgColors, replaceSvgColors, toggleSvgLayerVisibility } from './utils/svgColors';
import { runMicrostockAudit } from './utils/microstockAudit';
import { stripSvgFilters } from './utils/svgSanitizer';
import { convertSvgToEps10, estimateByteSize } from './utils/svgToEps';
import {
  buildLayeredPsdBlob,
  buildSeoCsv,
  downloadBlob,
  extractPaletteFromImageDataUrl,
  renderSvgToCanvas,
  renderSvgToJpgBlob,
  renderSvgToPngBlob,
  slugifyFilename,
} from './utils/exportPipeline';
import { GeneratorSidebar } from './components/GeneratorSidebar';
import { CanvasWorkspace } from './components/CanvasWorkspace';
import { InspectorSidebar } from './components/InspectorSidebar';
import { HistoryView } from './components/HistoryView';
import { PipelineView } from './components/PipelineView';

const STORAGE_KEY = 'vectorforge_assets_v1';
const THEME_KEY = 'vectorforge_theme_v1';

function createInitialStages(): PipelineStageState[] {
  return [
    { id: 'prep', number: '01', label: 'Prep', status: 'idle', detail: 'Brief & palette' },
    { id: 'prompt', number: '02', label: 'Blueprint', status: 'idle', detail: 'Stock guardrails' },
    { id: 'generate', number: '03', label: 'Generate', status: 'idle', detail: 'Gemini synthesis' },
    { id: 'audit', number: '04', label: 'Audit', status: 'idle', detail: 'EPS & IP check' },
    { id: 'qa', number: '05', label: 'Vision QA', status: 'idle', detail: 'Auto-fix inspect' },
    { id: 'package', number: '06', label: 'Package', status: 'idle', detail: 'Exports & colors' },
  ];
}

function loadSavedAssets(): DesignAsset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedAssets();
    const parsed = JSON.parse(raw) as DesignAsset[];
    if (!Array.isArray(parsed) || parsed.length === 0) return createSeedAssets();
    return parsed;
  } catch {
    return createSeedAssets();
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [view, setView] = useState<StudioView>('studio');
  const [assets, setAssets] = useState<DesignAsset[]>(() => loadSavedAssets());
  const [activeAssetId, setActiveAssetId] = useState<string>(() => {
    const initial = loadSavedAssets();
    return initial[0]?.id ?? 'seed-radial-process';
  });

  // Generator controls
  const [reference, setReference] = useState<ReferenceAttachment | null>(null);
  const [referenceMode, setReferenceMode] = useState<ReferenceMode>('match-style');
  const [prompt, setPrompt] = useState('');
  const [engine, setEngine] = useState<DesignEngine>('gemini-svg');
  const [layoutRule, setLayoutRule] = useState('auto');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioKey>('16:9');
  const [stockStandard, setStockStandard] = useState<StockStandard>('Freepik');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Canvas & inspector state
  const [backdrop, setBackdrop] = useState<CanvasBackdrop>('dot');
  const [zoom, setZoom] = useState(100);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('edit');
  const [isRunning, setIsRunning] = useState(false);
  const [stages, setStages] = useState<PipelineStageState[]>(() => createInitialStages());
  const [showPipelineBar, setShowPipelineBar] = useState(false);

  const [isBusyEdit, setIsBusyEdit] = useState(false);
  const [isBusyQa, setIsBusyQa] = useState(false);
  const [isBusySeo, setIsBusySeo] = useState(false);
  const [isExporting, setIsExporting] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const activeAsset = useMemo(
    () => assets.find((a) => a.id === activeAssetId) ?? assets[0],
    [assets, activeAssetId]
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  // Persist assets to localStorage (safely catching quota limits)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(assets.slice(0, 20)));
    } catch {
      // Ignore quota exceeded
    }
  }, [assets]);

  // Global keyboard shortcut: Ctrl/Cmd+Enter inside studio triggers feedback or generation
  const epsText = useMemo(() => {
    if (!activeAsset) return '';
    return convertSvgToEps10(activeAsset.svg, activeAsset.name);
  }, [activeAsset?.svg, activeAsset?.name]);

  const epsBytes = useMemo(() => estimateByteSize(epsText), [epsText]);
  const svgBytes = useMemo(() => (activeAsset ? estimateByteSize(activeAsset.svg) : 0), [activeAsset?.svg]);

  const updateStage = (id: PipelineStageState['id'], patch: Partial<PipelineStageState>) => {
    setStages((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const updateActiveAsset = (updater: (prev: DesignAsset) => DesignAsset) => {
    setAssets((prev) => prev.map((item) => (item.id === activeAsset.id ? updater(item) : item)));
  };

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setActionFeedback({ type, message });
    setTimeout(() => {
      setActionFeedback((curr) => (curr?.message === message ? null : curr));
    }, 5500);
  };

  const handleReferenceFile = async (file: File) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setValidationError('Please upload a PNG, JPG, or WebP reference image.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setValidationError('Reference image must be 6 MB or smaller.');
      return;
    }
    setValidationError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      const palette = await extractPaletteFromImageDataUrl(dataUrl, 4);
      setReference({
        name: file.name,
        mimeType: file.type,
        dataUrl,
        base64,
        palette,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleReferencePaste = async () => {
    try {
      if (!navigator.clipboard || !navigator.clipboard.read) {
        setValidationError('Clipboard image read is unavailable in this browser. Drop or upload an image file instead.');
        return;
      }
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imgType = item.types.find((t) => ['image/png', 'image/jpeg', 'image/webp'].includes(t));
        if (imgType) {
          const blob = await item.getType(imgType);
          const file = new File([blob], 'pasted-reference.png', { type: imgType });
          await handleReferenceFile(file);
          return;
        }
      }
      setValidationError('No image found on the clipboard. Copy an image first or click to upload.');
    } catch {
      setValidationError('Clipboard permission denied. Please click the upload box to attach a reference image.');
    }
  };

  const handlePresetSelect = (preset: (typeof PROMPT_PRESETS)[number]) => {
    setPrompt(preset.prompt);
    setEngine(preset.engine);
    setAspectRatio(preset.aspectRatio);
    setLayoutRule(preset.layoutRule);
    setValidationError(null);
  };

  const renderPngBase64ForVision = async (svg: string, width: number, height: number): Promise<string> => {
    const scale = Math.min(1, 1024 / Math.max(width, height));
    const canvas = await renderSvgToCanvas(svg, width, height, {
      backgroundColor: '#FFFFFF',
      qualityScale: scale,
    });
    const dataUrl = canvas.toDataURL('image/png');
    return dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
  };

  const runFullPipeline = async (startAt?: PipelineStageState['id']) => {
    if (!prompt.trim() && !reference) {
      setValidationError('Enter a creative brief or attach a reference image to run the pipeline.');
      return;
    }

    setValidationError(null);
    setActionFeedback(null);
    setView('studio');
    setShowPipelineBar(true);
    setIsRunning(true);

    if (!startAt) {
      setStages(createInitialStages());
    }

    const spec = ASPECT_RATIO_SPECS[aspectRatio];

    try {
      // Stage 01: Prep
      updateStage('prep', { status: 'running', detail: 'Validating brief...', error: undefined });
      await new Promise((r) => setTimeout(r, 120));
      updateStage('prep', {
        status: 'done',
        detail: reference ? `Ref + ${reference.palette.length} colors` : 'Brief validated',
      });

      // Stage 02: Blueprint
      updateStage('prompt', { status: 'running', detail: `Applying ${stockStandard} rules...`, error: undefined });
      await new Promise((r) => setTimeout(r, 120));
      updateStage('prompt', {
        status: 'done',
        detail: `${spec.width}×${spec.height} · ${engine}`,
      });

      // Stage 03: Generate
      updateStage('generate', { status: 'running', detail: 'Calling Gemini engine...', error: undefined });
      const genRes = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          engine,
          layoutRule,
          aspectRatio,
          stockStandard,
          referenceMode,
          referencePalette: reference?.palette ?? [],
          referenceImage: reference
            ? { mimeType: reference.mimeType, base64: reference.base64 }
            : null,
        }),
      });

      const genData = (await genRes.json()) as {
        error?: string;
        title?: string;
        svg?: string;
        blenderScript?: string;
        audit?: DesignAsset['audit'];
        palette?: string[];
        width?: number;
        height?: number;
        sanitizeWarnings?: string[];
      };

      if (!genRes.ok || !genData.svg) {
        updateStage('generate', {
          status: 'error',
          detail: 'Generation failed',
          error: genData.error || 'Server failed to generate vector output.',
        });
        setIsRunning(false);
        return;
      }

      updateStage('generate', {
        status: 'done',
        detail: genData.blenderScript ? 'SVG + bpy ready' : 'SVG synthesized',
      });

      // Stage 04: Sanitize & Static Audit
      updateStage('audit', { status: 'running', detail: 'Running EPS/IP audit...', error: undefined });
      const initialSvg = genData.svg;
      const initialAudit = genData.audit ?? runMicrostockAudit(initialSvg, spec.width, spec.height, stockStandard);
      updateStage('audit', {
        status: initialAudit.status === 'fail' ? 'warning' : 'done',
        detail: `${initialAudit.pathCount} shapes · ${initialAudit.epsSafe ? 'EPS safe' : 'Needs fix'}`,
      });

      // Create asset immediately so user sees the Stage 04 result right away
      const newAssetId = `vf-${Date.now()}`;
      const draftAsset: DesignAsset = {
        id: newAssetId,
        name: genData.title || 'Generated Vector Design',
        prompt: prompt.trim() || 'Generated from reference image',
        engine,
        layoutRule,
        aspectRatio,
        stockStandard,
        width: spec.width,
        height: spec.height,
        svg: initialSvg,
        blenderScript: genData.blenderScript,
        palette: genData.palette ?? extractSvgColors(initialSvg, 12),
        audit: initialAudit,
        qaFixed: false,
        seo: {
          title: genData.title || 'Commercial Vector Graphic',
          description: prompt.trim().slice(0, 180) || 'Editable pure vector microstock asset.',
          category: engine === 'stamps' ? 'Badges' : 'Graphic Resources',
          keywords: ['vector', 'microstock', stockStandard.toLowerCase(), 'editable', 'eps 10'],
        },
        createdAt: Date.now(),
        variations: [{ id: 'v1', label: '01', svg: initialSvg, createdAt: Date.now() }],
      };

      setAssets((prev) => [draftAsset, ...prev]);
      setActiveAssetId(newAssetId);

      // Stage 05: Vision QA Auto-Fix (graceful fallback keeps Stage 04 asset on QA timeout/error)
      updateStage('qa', { status: 'running', detail: 'Inspecting rendered PNG...', error: undefined });
      let finalSvg = initialSvg;
      let qaFixed = false;
      let qaSummary = '';
      let qaIssues: string[] = [];

      try {
        const renderedPngBase64 = await renderPngBase64ForVision(initialSvg, spec.width, spec.height);
        const qaRes = await fetch('/api/qa-fix', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            svg: initialSvg,
            renderedPngBase64,
            aspectRatio,
            stockStandard,
            prompt: prompt.trim(),
          }),
        });
        const qaData = (await qaRes.json()) as {
          error?: string;
          passed?: boolean;
          appliedFix?: boolean;
          summary?: string;
          issues?: string[];
          svg?: string;
          audit?: DesignAsset['audit'];
          palette?: string[];
        };

        if (qaRes.ok && qaData.svg) {
          finalSvg = qaData.svg;
          qaFixed = Boolean(qaData.appliedFix || qaData.passed);
          qaSummary = qaData.summary || 'Visual QA completed.';
          qaIssues = qaData.issues || [];
          updateStage('qa', {
            status: 'done',
            detail: qaData.appliedFix ? 'Auto-fixed defects' : 'Visual check passed',
          });
        } else {
          updateStage('qa', {
            status: 'warning',
            detail: 'Kept Stage 04 vector',
            error: qaData.error || 'Vision QA could not finish.',
          });
        }
      } catch (qaErr) {
        updateStage('qa', {
          status: 'warning',
          detail: 'Skipped after error',
          error: qaErr instanceof Error ? qaErr.message : 'Vision QA skipped.',
        });
      }

      // Stage 06: Package
      updateStage('package', { status: 'running', detail: 'Finalizing export bundle...' });
      const finalAudit = runMicrostockAudit(finalSvg, spec.width, spec.height, stockStandard);
      const finalPalette = extractSvgColors(finalSvg, 12);

      setAssets((prev) =>
        prev.map((item) =>
          item.id === newAssetId
            ? {
                ...item,
                previousSvg: finalSvg !== initialSvg ? initialSvg : undefined,
                svg: finalSvg,
                audit: finalAudit,
                palette: finalPalette,
                qaFixed,
                qaSummary,
                qaIssues,
                variations:
                  finalSvg !== initialSvg
                    ? [
                        { id: 'v1', label: '01', svg: initialSvg, createdAt: item.createdAt },
                        { id: 'v2', label: 'QA', svg: finalSvg, createdAt: Date.now() },
                      ]
                    : item.variations,
              }
            : item
        )
      );

      updateStage('package', { status: 'done', detail: 'EPS/JPG/PNG/PSD ready' });
      showFeedback('success', qaSummary || 'Design generated and audited.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error during pipeline run.';
      updateStage('generate', { status: 'error', detail: 'Pipeline interrupted', error: msg });
    } finally {
      setIsRunning(false);
    }
  };

  const handleAiEdit = async (instruction: string) => {
    if (!activeAsset || !instruction.trim()) return;
    setIsBusyEdit(true);
    setActionFeedback(null);
    try {
      const res = await fetch('/api/edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          svg: activeAsset.svg,
          instruction,
          aspectRatio: activeAsset.aspectRatio,
          stockStandard: activeAsset.stockStandard,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        svg?: string;
        summary?: string;
        audit?: DesignAsset['audit'];
        palette?: string[];
      };
      if (!res.ok || !data.svg) {
        showFeedback('error', data.error || 'AI edit failed. Original design kept.');
        return;
      }

      const newVarNum = String((activeAsset.variations?.length ?? 1) + 1).padStart(2, '0');
      updateActiveAsset((prev) => ({
        ...prev,
        previousSvg: prev.svg,
        svg: data.svg!,
        audit: data.audit ?? runMicrostockAudit(data.svg!, prev.width, prev.height, prev.stockStandard),
        palette: data.palette ?? extractSvgColors(data.svg!, 12),
        variations: [
          ...(prev.variations ?? [{ id: 'v1', label: '01', svg: prev.svg, createdAt: prev.createdAt }]),
          { id: `v-${Date.now()}`, label: newVarNum, svg: data.svg!, createdAt: Date.now() },
        ].slice(-6),
      }));
      showFeedback('success', data.summary || 'AI edit applied.');
    } catch (err) {
      showFeedback('error', err instanceof Error ? err.message : 'Could not reach server for AI edit.');
    } finally {
      setIsBusyEdit(false);
    }
  };

  const handleRunVisionQa = async () => {
    if (!activeAsset) return;
    setIsBusyQa(true);
    setActionFeedback(null);
    try {
      const renderedPngBase64 = await renderPngBase64ForVision(activeAsset.svg, activeAsset.width, activeAsset.height);
      const res = await fetch('/api/qa-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          svg: activeAsset.svg,
          renderedPngBase64,
          aspectRatio: activeAsset.aspectRatio,
          stockStandard: activeAsset.stockStandard,
          prompt: activeAsset.prompt,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        appliedFix?: boolean;
        summary?: string;
        issues?: string[];
        svg?: string;
        audit?: DesignAsset['audit'];
        palette?: string[];
      };
      if (!res.ok || !data.svg) {
        showFeedback('error', data.error || 'Vision QA could not complete.');
        return;
      }

      updateActiveAsset((prev) => ({
        ...prev,
        previousSvg: data.appliedFix ? prev.svg : prev.previousSvg,
        svg: data.svg!,
        audit: data.audit ?? runMicrostockAudit(data.svg!, prev.width, prev.height, prev.stockStandard),
        palette: data.palette ?? extractSvgColors(data.svg!, 12),
        qaFixed: true,
        qaSummary: data.summary,
        qaIssues: data.issues,
      }));
      showFeedback('success', data.summary || 'Vision QA check passed.');
    } catch (err) {
      showFeedback('error', err instanceof Error ? err.message : 'Vision QA request failed.');
    } finally {
      setIsBusyQa(false);
    }
  };

  const handleApplyColors = (colorMap: Record<string, string>) => {
    if (!activeAsset) return;
    const swapped = replaceSvgColors(activeAsset.svg, colorMap);
    if (swapped === activeAsset.svg) return;
    updateActiveAsset((prev) => ({
      ...prev,
      previousSvg: prev.svg,
      svg: swapped,
      palette: extractSvgColors(swapped, 12),
      audit: runMicrostockAudit(swapped, prev.width, prev.height, prev.stockStandard),
    }));
    showFeedback('success', 'Color palette updated (0 credits).');
  };

  const handleToggleLayer = (layerId: string, visible: boolean) => {
    if (!activeAsset) return;
    const nextSvg = toggleSvgLayerVisibility(activeAsset.svg, layerId, visible);
    updateActiveAsset((prev) => ({
      ...prev,
      svg: nextSvg,
    }));
  };

  const handleStripFilters = () => {
    if (!activeAsset) return;
    const stripped = stripSvgFilters(activeAsset.svg);
    updateActiveAsset((prev) => ({
      ...prev,
      previousSvg: prev.svg,
      svg: stripped,
      audit: runMicrostockAudit(stripped, prev.width, prev.height, prev.stockStandard),
    }));
    showFeedback('success', 'Stripped SVG filters for clean EPS 10 export.');
  };

  const handleGenerateSeo = async () => {
    if (!activeAsset) return;
    setIsBusySeo(true);
    setActionFeedback(null);
    try {
      const renderedPngBase64 = await renderPngBase64ForVision(activeAsset.svg, activeAsset.width, activeAsset.height);
      const res = await fetch('/api/seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: activeAsset.name,
          prompt: activeAsset.prompt,
          stockStandard: activeAsset.stockStandard,
          renderedPngBase64,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        title?: string;
        description?: string;
        category?: string;
        keywords?: string[];
      };
      if (!res.ok || !data.title) {
        showFeedback('error', data.error || 'Could not generate SEO metadata.');
        return;
      }
      updateActiveAsset((prev) => ({
        ...prev,
        seo: {
          title: data.title!,
          description: data.description || prev.seo.description,
          category: data.category || prev.seo.category,
          keywords: data.keywords && data.keywords.length > 0 ? data.keywords : prev.seo.keywords,
        },
      }));
      showFeedback('success', `SEO metadata generated for ${activeAsset.stockStandard}.`);
    } catch (err) {
      showFeedback('error', err instanceof Error ? err.message : 'SEO generation failed.');
    } finally {
      setIsBusySeo(false);
    }
  };

  const handleExportFormat = async (format: 'svg' | 'eps' | 'jpg' | 'png' | 'psd' | 'py' | 'csv') => {
    if (!activeAsset) return;
    setIsExporting(format);
    setActionFeedback(null);
    const base = slugifyFilename(activeAsset.name);
    try {
      if (format === 'svg') {
        downloadBlob(new Blob([activeAsset.svg], { type: 'image/svg+xml;charset=utf-8' }), `${base}.svg`);
      } else if (format === 'eps') {
        const eps = convertSvgToEps10(activeAsset.svg, activeAsset.name);
        downloadBlob(new Blob([eps], { type: 'application/postscript;charset=utf-8' }), `${base}.eps`);
      } else if (format === 'jpg') {
        const blob = await renderSvgToJpgBlob(activeAsset.svg, activeAsset.width, activeAsset.height, 0.94);
        downloadBlob(blob, `${base}.jpg`);
      } else if (format === 'png') {
        const blob = await renderSvgToPngBlob(activeAsset.svg, activeAsset.width, activeAsset.height);
        downloadBlob(blob, `${base}.png`);
      } else if (format === 'psd') {
        const blob = await buildLayeredPsdBlob(activeAsset.svg, activeAsset.width, activeAsset.height);
        downloadBlob(blob, `${base}.psd`);
      } else if (format === 'py' && activeAsset.blenderScript) {
        downloadBlob(new Blob([activeAsset.blenderScript], { type: 'text/x-python;charset=utf-8' }), `${base}.py`);
      } else if (format === 'csv') {
        const csv = buildSeoCsv(base, activeAsset.seo, activeAsset.stockStandard);
        downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${base}-${activeAsset.stockStandard.toLowerCase()}.csv`);
      }
      showFeedback('success', `Exported ${base}.${format}`);
    } catch (err) {
      showFeedback('error', err instanceof Error ? err.message : `Export to ${format.toUpperCase()} failed.`);
    } finally {
      setIsExporting(null);
    }
  };

  const handleDuplicateAsset = (assetId: string) => {
    const src = assets.find((a) => a.id === assetId);
    if (!src) return;
    const copy: DesignAsset = {
      ...src,
      id: `vf-copy-${Date.now()}`,
      name: `${src.name} (Copy)`,
      createdAt: Date.now(),
      isSeed: false,
    };
    setAssets((prev) => [copy, ...prev]);
    setActiveAssetId(copy.id);
    setView('studio');
  };

  const handleDeleteAsset = (assetId: string) => {
    setAssets((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((a) => a.id !== assetId);
      if (activeAssetId === assetId) setActiveAssetId(next[0].id);
      return next;
    });
  };

  const handleStartNew = () => {
    setPrompt('');
    setReference(null);
    setValidationError(null);
    setShowPipelineBar(false);
    setView('studio');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] dark:bg-[#0E1116] text-stone-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="h-[57px] shrink-0 flex items-center justify-between gap-2 sm:gap-8 px-3 sm:px-5 bg-white dark:bg-[#161B22] border-b border-stone-200 dark:border-slate-800 sticky top-0 z-30">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#studio"
          onClick={(e) => {
            e.preventDefault();
            setView('studio');
          }}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-stone-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          VectorForge
        </a>

        {/* Zone 2: Clean single-line text nav links */}
        <nav aria-label="Primary navigation" className="flex items-center gap-3 sm:gap-6">
          <button
            type="button"
            onClick={() => setView('studio')}
            className={`text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
              view === 'studio'
                ? 'border-orange-700 text-stone-900 dark:text-slate-100'
                : 'border-transparent text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
            }`}
          >
            Studio
          </button>
          <button
            type="button"
            onClick={() => setView('history')}
            className={`text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
              view === 'history'
                ? 'border-orange-700 text-stone-900 dark:text-slate-100'
                : 'border-transparent text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
            }`}
          >
            History ({assets.length})
          </button>
          <button
            type="button"
            onClick={() => setView('pipeline')}
            className={`text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
              view === 'pipeline'
                ? 'border-orange-700 text-stone-900 dark:text-slate-100'
                : 'border-transparent text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
            }`}
          >
            Pipeline
          </button>
        </nav>

        {/* Zone 3: Single primary header action */}
        <div className="hidden sm:block shrink-0">
          <button
            type="button"
            onClick={handleStartNew}
            className="px-4 py-2 rounded-lg bg-stone-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-stone-800 dark:hover:bg-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            New Design
          </button>
        </div>
      </header>

      {/* Main Content */}
      {view === 'studio' && activeAsset && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          <GeneratorSidebar
            reference={reference}
            referenceMode={referenceMode}
            prompt={prompt}
            engine={engine}
            layoutRule={layoutRule}
            aspectRatio={aspectRatio}
            stockStandard={stockStandard}
            isRunning={isRunning}
            validationError={validationError}
            onReferenceFile={handleReferenceFile}
            onReferencePaste={handleReferencePaste}
            onReferenceClear={() => setReference(null)}
            onReferenceModeChange={setReferenceMode}
            onPromptChange={(val) => {
              setPrompt(val);
              if (validationError) setValidationError(null);
            }}
            onPresetSelect={handlePresetSelect}
            onEngineChange={setEngine}
            onLayoutRuleChange={setLayoutRule}
            onAspectRatioChange={setAspectRatio}
            onStockStandardChange={setStockStandard}
            onGenerate={() => runFullPipeline()}
          />

          <CanvasWorkspace
            asset={activeAsset}
            epsBytes={epsBytes}
            backdrop={backdrop}
            zoom={zoom}
            darkMode={darkMode}
            stages={stages}
            showPipelineBar={showPipelineBar}
            isRunning={isRunning}
            onBackdropChange={setBackdrop}
            onZoomChange={setZoom}
            onToggleTheme={() => setDarkMode((d) => !d)}
            onRetryStage={(stageId) => runFullPipeline(stageId)}
            onDismissPipelineBar={() => setShowPipelineBar(false)}
            onSelectVariation={(svg) =>
              updateActiveAsset((prev) => ({
                ...prev,
                svg,
                palette: extractSvgColors(svg, 12),
                audit: runMicrostockAudit(svg, prev.width, prev.height, prev.stockStandard),
              }))
            }
          />

          <InspectorSidebar
            asset={activeAsset}
            activeTab={inspectorTab}
            epsBytes={epsBytes}
            svgBytes={svgBytes}
            isBusyEdit={isBusyEdit}
            isBusyQa={isBusyQa}
            isBusySeo={isBusySeo}
            isExporting={isExporting}
            actionFeedback={actionFeedback}
            onTabChange={setInspectorTab}
            onAiEdit={handleAiEdit}
            onRunVisionQa={handleRunVisionQa}
            onApplyColors={handleApplyColors}
            onToggleLayer={handleToggleLayer}
            onStripFilters={handleStripFilters}
            onExportFormat={handleExportFormat}
            onGenerateSeo={handleGenerateSeo}
            onUpdateSeo={(nextSeo) =>
              updateActiveAsset((prev) => ({ ...prev, seo: nextSeo }))
            }
          />
        </div>
      )}

      {view === 'history' && (
        <div className="flex-1 overflow-y-auto">
          <HistoryView
            assets={assets}
            activeAssetId={activeAsset?.id ?? ''}
            onSelectAsset={(id) => {
              setActiveAssetId(id);
              setView('studio');
            }}
            onDuplicateAsset={handleDuplicateAsset}
            onDeleteAsset={handleDeleteAsset}
            onStartNew={handleStartNew}
          />
        </div>
      )}

      {view === 'pipeline' && (
        <div className="flex-1 overflow-y-auto">
          <PipelineView onOpenStudio={() => setView('studio')} />
        </div>
      )}
    </div>
  );
}
