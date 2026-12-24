import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Maximize2,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  XCircle,
} from 'lucide-react';
import {
  CanvasBackdrop,
  DesignAsset,
  PipelineStageState,
} from '../types/studio';
import { formatKb } from '../utils/svgToEps';

interface CanvasWorkspaceProps {
  asset: DesignAsset;
  epsBytes: number;
  backdrop: CanvasBackdrop;
  zoom: number;
  darkMode: boolean;
  stages: PipelineStageState[];
  showPipelineBar: boolean;
  isRunning: boolean;
  onBackdropChange: (b: CanvasBackdrop) => void;
  onZoomChange: (z: number) => void;
  onToggleTheme: () => void;
  onRetryStage: (stageId: PipelineStageState['id']) => void;
  onDismissPipelineBar: () => void;
  onSelectVariation: (svg: string) => void;
}

function useSvgBlobUrl(svg: string): string {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!svg) {
      setUrl('');
      return;
    }
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const nextUrl = URL.createObjectURL(blob);
    setUrl(nextUrl);
    return () => {
      URL.revokeObjectURL(nextUrl);
    };
  }, [svg]);
  return url;
}

export const CanvasWorkspace: React.FC<CanvasWorkspaceProps> = ({
  asset,
  epsBytes,
  backdrop,
  zoom,
  darkMode,
  stages,
  showPipelineBar,
  isRunning,
  onBackdropChange,
  onZoomChange,
  onToggleTheme,
  onRetryStage,
  onDismissPipelineBar,
  onSelectVariation,
}) => {
  const [showBeforeQa, setShowBeforeQa] = useState(false);

  const displayedSvg = showBeforeQa && asset.previousSvg ? asset.previousSvg : asset.svg;
  const blobUrl = useSvgBlobUrl(displayedSvg);

  useEffect(() => {
    setShowBeforeQa(false);
  }, [asset.id]);

  const backdropClass =
    backdrop === 'checker'
      ? 'canvas-checker'
      : backdrop === 'white'
      ? 'bg-white'
      : backdrop === 'gray'
      ? 'bg-stone-200 dark:bg-slate-800'
      : backdrop === 'black'
      ? 'bg-stone-950'
      : 'canvas-dot-grid';

  const hasErrorStage = stages.some((s) => s.status === 'error');
  const failedStage = stages.find((s) => s.status === 'error');

  return (
    <main className="flex-1 min-w-0 flex flex-col bg-stone-100/70 dark:bg-[#0D1117] lg:h-[calc(100vh-57px)] overflow-hidden">
      {/* Top Validation Readout & Canvas Controls */}
      <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 px-3.5 py-2 border-b border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161B22]">
        {/* Unboxed clean validation metadata */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-stone-600 dark:text-slate-300 min-w-0">
          <span className="inline-flex items-center gap-1 font-medium whitespace-nowrap">
            {asset.audit.epsSafe ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            )}
            <span>{asset.audit.epsSafe ? 'EPS 10' : 'Review'}</span>
            <span className="font-mono tabular-nums text-stone-400 dark:text-slate-500">
              {formatKb(epsBytes)}
            </span>
          </span>

          <span className="text-stone-300 dark:text-slate-700" aria-hidden="true">·</span>

          <span className="font-mono tabular-nums whitespace-nowrap">
            {asset.width}×{asset.height}
          </span>

          <span className="text-stone-300 dark:text-slate-700" aria-hidden="true">·</span>

          <span className={`whitespace-nowrap ${asset.audit.trademarkFree ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {asset.audit.trademarkFree ? 'IP-Free' : 'Brand risk'}
          </span>

          {asset.qaFixed && (
            <>
              <span className="text-stone-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-medium whitespace-nowrap">QA</span>
            </>
          )}
        </div>

        {/* Canvas Toolbar */}
        <div className="flex items-center gap-1.5 shrink-0">
          {asset.previousSvg && (
            <button
              type="button"
              onClick={() => setShowBeforeQa((v) => !v)}
              className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap ${
                showBeforeQa
                  ? 'border-orange-600 text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30'
                  : 'border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800'
              }`}
            >
              {showBeforeQa ? 'Before' : 'Compare'}
            </button>
          )}

          {/* Backdrop Switcher */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-md border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900" role="group" aria-label="Canvas background">
            {([
              { id: 'dot', label: 'Grid', swatch: 'bg-[#f4f3ef] border-stone-300' },
              { id: 'checker', label: 'Transparent', swatch: 'canvas-checker border-stone-300' },
              { id: 'white', label: 'White', swatch: 'bg-white border-stone-300' },
              { id: 'gray', label: 'Gray', swatch: 'bg-stone-400 border-stone-500' },
              { id: 'black', label: 'Dark', swatch: 'bg-stone-950 border-stone-700' },
            ] as Array<{ id: CanvasBackdrop; label: string; swatch: string }>).map((bg) => (
              <button
                key={bg.id}
                type="button"
                onClick={() => onBackdropChange(bg.id)}
                title={`${bg.label} background`}
                aria-label={`${bg.label} canvas background`}
                aria-pressed={backdrop === bg.id}
                className={`p-1 rounded transition-colors ${
                  backdrop === bg.id ? 'bg-white dark:bg-slate-700 shadow-sm ring-1 ring-orange-600/60' : 'opacity-70 hover:opacity-100'
                }`}
              >
                <span className={`block w-3 h-3 rounded-[2px] border ${bg.swatch}`} />
              </button>
            ))}
          </div>

          {/* Zoom controls */}
          <div className="flex items-center gap-0.5 rounded-md border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900 px-0.5 py-0.5">
            <button
              type="button"
              onClick={() => onZoomChange(Math.max(40, zoom - 15))}
              aria-label="Zoom out"
              className="p-1 text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="text-[11px] font-mono tabular-nums w-10 text-center text-stone-700 dark:text-slate-200">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => onZoomChange(Math.min(200, zoom + 15))}
              aria-label="Zoom in"
              className="p-1 text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white"
            >
              <Plus className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onZoomChange(100)}
              aria-label="Reset zoom to fit"
              title="Fit canvas"
              className="p-1 text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
            >
              <Maximize2 className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            title={darkMode ? 'Light mode' : 'Dark mode'}
            className="p-1.5 rounded-md border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900 text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Live 6-Stage Pipeline Tracker (visible while running, on error, or after run) */}
      {showPipelineBar && (
        <div
          aria-live="polite"
          className="px-4 py-2.5 border-b border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-900/90"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-800 dark:text-slate-100">
              <span>Pipeline Progress</span>
              {hasErrorStage && failedStage && (
                <span className="font-normal text-red-600 dark:text-red-400">
                  — Stopped at Stage {failedStage.number} ({failedStage.label})
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {hasErrorStage && failedStage && !isRunning && (
                <button
                  type="button"
                  onClick={() => onRetryStage(failedStage.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-orange-700 text-white hover:bg-orange-800 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Retry Stage {failedStage.number}</span>
                </button>
              )}
              {!isRunning && (
                <button
                  type="button"
                  onClick={onDismissPipelineBar}
                  className="text-xs text-stone-500 dark:text-slate-400 hover:text-stone-800 dark:hover:text-slate-100"
                >
                  Dismiss
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {stages.map((stage) => (
              <div
                key={stage.id}
                className={`rounded-md border px-2.5 py-1.5 text-left ${
                  stage.status === 'error'
                    ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30'
                    : stage.status === 'running'
                    ? 'border-orange-400 dark:border-orange-600 bg-orange-50/70 dark:bg-orange-950/25'
                    : stage.status === 'done'
                    ? 'border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-950'
                    : stage.status === 'warning'
                    ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30'
                    : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-950/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-stone-800 dark:text-slate-200 truncate">
                    {stage.number}. {stage.label}
                  </span>
                  {stage.status === 'running' && (
                    <Loader2 className="w-3 h-3 text-orange-600 animate-spin shrink-0" />
                  )}
                  {stage.status === 'done' && (
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                  {stage.status === 'warning' && (
                    <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                  )}
                  {stage.status === 'error' && (
                    <XCircle className="w-3 h-3 text-red-600 dark:text-red-400 shrink-0" />
                  )}
                </div>
                <p className="mt-0.5 text-[10px] text-stone-500 dark:text-slate-400 truncate" title={stage.error || stage.detail}>
                  {stage.error || stage.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Center Canvas Stage */}
      <div
        className={`flex-1 relative overflow-auto flex items-center justify-center p-6 sm:p-10 ${backdropClass}`}
        data-testid="vector-canvas-stage"
      >
        <div
          className="relative transition-transform duration-150 ease-out rounded-md shadow-[0_12px_36px_rgba(15,23,42,0.12)] border border-stone-200/80 dark:border-slate-700/80 overflow-hidden bg-transparent max-w-full"
          style={{
            transform: `scale(${zoom / 100})`,
            transformOrigin: 'center center',
            width: asset.aspectRatio === '4:5' || asset.aspectRatio === 'A4' ? '440px' : asset.aspectRatio === '1:1' ? '520px' : '820px',
            maxWidth: '92%',
          }}
        >
          {blobUrl ? (
            <img
              src={blobUrl}
              alt={asset.name}
              referrerPolicy="no-referrer"
              className="block w-full h-auto select-none"
              data-testid="rendered-svg-preview"
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-64 bg-white dark:bg-slate-900 text-stone-500 dark:text-slate-400 text-sm">
              No vector markup loaded.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Asset Info & Variations Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 border-t border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161B22]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-slate-400 font-mono tabular-nums shrink-0">
            <span>{asset.aspectRatio}</span>
            <span aria-hidden="true">·</span>
            <span>{asset.stockStandard}</span>
          </div>
          <span className="text-sm font-medium text-stone-900 dark:text-slate-100 truncate">
            {asset.name}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-medium text-stone-400 dark:text-slate-500">Variations</span>
          <div className="flex items-center gap-1.5">
            {(asset.variations && asset.variations.length > 0
              ? asset.variations
              : [{ id: 'current', label: '01', svg: asset.svg, createdAt: asset.createdAt }]
            ).map((variation) => {
              const isSelected = variation.svg === asset.svg;
              const thumbUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(variation.svg)}`;
              return (
                <button
                  key={variation.id}
                  type="button"
                  onClick={() => onSelectVariation(variation.svg)}
                  aria-label={`Select variation ${variation.label}`}
                  aria-pressed={isSelected}
                  className={`relative w-14 h-9 rounded overflow-hidden border transition-all bg-white ${
                    isSelected
                      ? 'border-orange-700 ring-1 ring-orange-600/40'
                      : 'border-stone-200 dark:border-slate-700 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={thumbUrl}
                    alt={`Variation ${variation.label}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                  <span className="absolute bottom-0 right-0 px-1 text-[9px] font-mono rounded-tl bg-stone-900/85 text-white leading-tight">
                    {variation.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
};
