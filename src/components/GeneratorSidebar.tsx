import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  ImagePlus,
  Loader2,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import {
  ASPECT_RATIO_SPECS,
  AspectRatioKey,
  DesignEngine,
  ENGINE_OPTIONS,
  LAYOUT_RULES,
  PROMPT_PRESETS,
  ReferenceAttachment,
  ReferenceMode,
  StockStandard,
  STOCK_STANDARD_RULES,
} from '../types/studio';

interface GeneratorSidebarProps {
  reference: ReferenceAttachment | null;
  referenceMode: ReferenceMode;
  prompt: string;
  engine: DesignEngine;
  layoutRule: string;
  aspectRatio: AspectRatioKey;
  stockStandard: StockStandard;
  isRunning: boolean;
  validationError: string | null;
  onReferenceFile: (file: File) => void;
  onReferencePaste: () => void;
  onReferenceClear: () => void;
  onReferenceModeChange: (mode: ReferenceMode) => void;
  onPromptChange: (value: string) => void;
  onPresetSelect: (preset: (typeof PROMPT_PRESETS)[number]) => void;
  onEngineChange: (engine: DesignEngine) => void;
  onLayoutRuleChange: (rule: string) => void;
  onAspectRatioChange: (ratio: AspectRatioKey) => void;
  onStockStandardChange: (std: StockStandard) => void;
  onGenerate: () => void;
}

export const GeneratorSidebar: React.FC<GeneratorSidebarProps> = ({
  reference,
  referenceMode,
  prompt,
  engine,
  layoutRule,
  aspectRatio,
  stockStandard,
  isRunning,
  validationError,
  onReferenceFile,
  onReferencePaste,
  onReferenceClear,
  onReferenceModeChange,
  onPromptChange,
  onPresetSelect,
  onEngineChange,
  onLayoutRuleChange,
  onAspectRatioChange,
  onStockStandardChange,
  onGenerate,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [openSections, setOpenSections] = useState({
    ref: true,
    brief: true,
    engine: true,
    canvas: true,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onReferenceFile(file);
    }
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isRunning) {
      e.preventDefault();
      onGenerate();
    }
  };

  const spec = ASPECT_RATIO_SPECS[aspectRatio];

  return (
    <aside
      aria-label="Design Generator Controls"
      className="flex flex-col w-full lg:w-[310px] xl:w-[324px] shrink-0 bg-white dark:bg-[#161B22] border-r border-stone-200 dark:border-slate-800 lg:h-[calc(100vh-57px)] overflow-hidden"
    >
      <div className="flex-1 overflow-y-auto studio-scroll divide-y divide-stone-200 dark:divide-slate-800">
        {/* 1. Reference */}
        <section className="p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <button
              type="button"
              onClick={() => toggleSection('ref')}
              aria-expanded={openSections.ref}
              className="flex items-center gap-2 text-left text-sm font-semibold text-stone-900 dark:text-slate-100 whitespace-nowrap"
            >
              <span className="font-mono text-xs text-stone-400 dark:text-slate-500">01</span>
              <span>Reference</span>
              <span className="text-xs font-normal text-stone-400 dark:text-slate-500">Optional</span>
            </button>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onReferencePaste}
                className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 dark:text-slate-300 hover:text-orange-700 dark:hover:text-orange-400 transition-colors whitespace-nowrap"
                title="Paste image from clipboard"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Paste</span>
              </button>
              {reference && (
                <button
                  type="button"
                  onClick={onReferenceClear}
                  className="text-xs font-medium text-red-600 dark:text-red-400 hover:text-red-700 whitespace-nowrap"
                  aria-label="Clear reference image"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => toggleSection('ref')}
                aria-label={openSections.ref ? 'Collapse reference section' : 'Expand reference section'}
                className="text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 p-0.5"
              >
                {openSections.ref ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {openSections.ref && (
            <div className="space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                aria-label="Upload reference image"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onReferenceFile(file);
                  e.target.value = '';
                }}
              />

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className="rounded-lg border border-dashed border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-900/60 p-2.5 text-center"
              >
                {reference ? (
                  <div className="space-y-2">
                    <div className="relative rounded-md overflow-hidden bg-white dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
                      <img
                        src={reference.dataUrl}
                        alt={`Reference: ${reference.name}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-20 object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
                      <span className="truncate">{reference.name}</span>
                      <button
                        type="button"
                        onClick={onReferenceClear}
                        className="text-stone-400 hover:text-red-600 p-0.5 shrink-0"
                        aria-label="Remove uploaded reference"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {reference.palette.length > 0 && (
                      <div className="flex items-center justify-center gap-1.5" aria-label="Extracted reference palette">
                        {reference.palette.map((hex) => (
                          <div
                            key={hex}
                            title={hex}
                            className="w-6 h-5 rounded border border-stone-300/70 dark:border-slate-700"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-2 flex flex-col items-center justify-center gap-1 text-stone-500 dark:text-slate-400 hover:text-stone-800 dark:hover:text-slate-200 transition-colors"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span className="text-xs font-medium">Upload or drop PNG, JPG, WebP</span>
                    <span className="text-[11px] text-stone-400 dark:text-slate-500">Auto-extracts color swatches</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-stone-100 dark:bg-slate-900" role="group" aria-label="Reference matching mode">
                <button
                  type="button"
                  onClick={() => onReferenceModeChange('match-style')}
                  aria-pressed={referenceMode === 'match-style'}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    referenceMode === 'match-style'
                      ? 'bg-stone-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
                  }`}
                >
                  Match Style
                </button>
                <button
                  type="button"
                  onClick={() => onReferenceModeChange('inspiration')}
                  aria-pressed={referenceMode === 'inspiration'}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    referenceMode === 'inspiration'
                      ? 'bg-stone-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
                  }`}
                >
                  Inspiration Only
                </button>
              </div>
            </div>
          )}
        </section>

        {/* 2. Creative Brief */}
        <section className="p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <button
              type="button"
              onClick={() => toggleSection('brief')}
              aria-expanded={openSections.brief}
              className="flex items-center gap-2 text-left text-sm font-semibold text-stone-900 dark:text-slate-100 whitespace-nowrap"
            >
              <span className="font-mono text-xs text-stone-400 dark:text-slate-500">02</span>
              <span>Creative Brief</span>
            </button>
            <button
              type="button"
              onClick={() => toggleSection('brief')}
              aria-label={openSections.brief ? 'Collapse creative brief' : 'Expand creative brief'}
              className="text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 p-0.5"
            >
              {openSections.brief ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {openSections.brief && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Prompt presets">
                {PROMPT_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onPresetSelect(preset)}
                    className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900 text-stone-700 dark:text-slate-300 hover:border-orange-600/60 hover:text-orange-700 dark:hover:text-orange-400 transition-colors whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div>
                <label htmlFor="creative-brief-input" className="sr-only">
                  Creative brief description
                </label>
                <textarea
                  id="creative-brief-input"
                  rows={3}
                  value={prompt}
                  onChange={(e) => onPromptChange(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder="Describe the vector design — e.g. Modern minimalist fintech icon set, 4-step radial infographic, vintage coffee stamp collection..."
                  className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs leading-relaxed text-stone-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-600/30 focus:border-orange-600 resize-y"
                />
                <div className="mt-1 flex items-center justify-between text-[11px] text-stone-400 dark:text-slate-500">
                  <span className="font-mono tabular-nums">{prompt.length} characters</span>
                  <span>Ctrl + Enter</span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 3. Engine & Layout */}
        <section className="p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <button
              type="button"
              onClick={() => toggleSection('engine')}
              aria-expanded={openSections.engine}
              className="flex items-center gap-2 text-left text-sm font-semibold text-stone-900 dark:text-slate-100 whitespace-nowrap"
            >
              <span className="font-mono text-xs text-stone-400 dark:text-slate-500">03</span>
              <span>Engine &amp; Layout</span>
            </button>
            <button
              type="button"
              onClick={() => toggleSection('engine')}
              aria-label={openSections.engine ? 'Collapse engine and layout' : 'Expand engine and layout'}
              className="text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 p-0.5"
            >
              {openSections.engine ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {openSections.engine && (
            <div className="space-y-2.5">
              <div>
                <span className="block text-xs font-medium text-stone-600 dark:text-slate-400 mb-1">
                  Design engine
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-stone-100 dark:bg-slate-900" role="group" aria-label="Design engine">
                  {ENGINE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onEngineChange(opt.id)}
                      aria-pressed={engine === opt.id}
                      title={opt.shortDesc}
                      className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        engine === opt.id
                          ? 'bg-stone-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="layout-rule-select" className="block text-xs font-medium text-stone-600 dark:text-slate-400 mb-1">
                  Asset layout rule
                </label>
                <select
                  id="layout-rule-select"
                  value={layoutRule}
                  onChange={(e) => onLayoutRuleChange(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-stone-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-600/30 focus:border-orange-600"
                >
                  {LAYOUT_RULES.map((rule) => (
                    <option key={rule.id} value={rule.id}>
                      {rule.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </section>

        {/* 4. Canvas & Output */}
        <section className="p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <button
              type="button"
              onClick={() => toggleSection('canvas')}
              aria-expanded={openSections.canvas}
              className="flex items-center gap-2 text-left text-sm font-semibold text-stone-900 dark:text-slate-100 whitespace-nowrap"
            >
              <span className="font-mono text-xs text-stone-400 dark:text-slate-500">04</span>
              <span>Canvas &amp; Output</span>
            </button>
            <button
              type="button"
              onClick={() => toggleSection('canvas')}
              aria-label={openSections.canvas ? 'Collapse canvas and output' : 'Expand canvas and output'}
              className="text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 p-0.5"
            >
              {openSections.canvas ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {openSections.canvas && (
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-stone-600 dark:text-slate-400">Aspect ratio</span>
                  <span className="text-[11px] font-mono tabular-nums text-stone-400 dark:text-slate-500">
                    {spec.width}×{spec.height}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-stone-100 dark:bg-slate-900" role="group" aria-label="Aspect ratio">
                  {(Object.keys(ASPECT_RATIO_SPECS) as AspectRatioKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onAspectRatioChange(key)}
                      aria-pressed={aspectRatio === key}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap font-mono ${
                        aspectRatio === key
                          ? 'bg-stone-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {key}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-stone-600 dark:text-slate-400 mb-1.5">
                  Stock standard
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-stone-100 dark:bg-slate-900" role="group" aria-label="Stock standard">
                  {(['Freepik', 'Adobe', 'Shutter'] as StockStandard[]).map((std) => (
                    <button
                      key={std}
                      type="button"
                      onClick={() => onStockStandardChange(std)}
                      aria-pressed={stockStandard === std}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        stockStandard === std
                          ? 'bg-stone-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {std}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] leading-snug text-stone-500 dark:text-slate-400">
                  {STOCK_STANDARD_RULES[stockStandard].summary}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Sticky Action Footer */}
      <div className="p-4 border-t border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161B22] space-y-2.5">
        {validationError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{validationError}</span>
          </div>
        )}

        <button
          type="button"
          onClick={onGenerate}
          disabled={isRunning}
          className="w-full py-2.5 px-4 rounded-lg bg-orange-700 hover:bg-orange-800 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2"
        >
          {isRunning ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Running Pipeline...</span>
            </>
          ) : (
            <span>Generate Design</span>
          )}
        </button>

        <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-slate-400">
          <span>6-stage QA workflow</span>
          <span className="font-mono">Ctrl + Enter</span>
        </div>
      </div>
    </aside>
  );
};
