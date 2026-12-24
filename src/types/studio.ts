export type DesignEngine = 'gemini-svg' | 'blender-3d' | 'stamps' | 'badges-3d';

export type ReferenceMode = 'match-style' | 'inspiration';

export type AspectRatioKey = 'A4' | '3:2' | '1:1' | '4:5' | '16:9';

export type StockStandard = 'Freepik' | 'Adobe' | 'Shutter';

export type CanvasBackdrop = 'dot' | 'checker' | 'white' | 'gray' | 'black';

export type StudioView = 'studio' | 'history' | 'pipeline';

export type InspectorTab = 'edit' | 'export' | 'seo';

export type StageStatus = 'idle' | 'running' | 'done' | 'warning' | 'error' | 'skipped';

export interface PipelineStageState {
  id: 'prep' | 'prompt' | 'generate' | 'audit' | 'qa' | 'package';
  number: string;
  label: string;
  status: StageStatus;
  detail: string;
  error?: string;
  durationMs?: number;
}

export interface AuditIssue {
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  fixHint: string;
}

export interface VectorAuditReport {
  epsSafe: boolean;
  trademarkFree: boolean;
  status: 'pass' | 'warn' | 'fail';
  width: number;
  height: number;
  megapixels: number;
  nodeCount: number;
  pathCount: number;
  textCount: number;
  layerCount: number;
  hasFilters: boolean;
  hasEmbeddedRaster: boolean;
  issues: AuditIssue[];
}

export interface SeoMetadata {
  title: string;
  description: string;
  category: string;
  keywords: string[];
}

export interface DesignLayer {
  id: string;
  label: string;
  visible: boolean;
  elementCount: number;
}

export interface AssetVersion {
  id: string;
  label: string;
  svg: string;
  createdAt: number;
}

export interface DesignAsset {
  id: string;
  name: string;
  prompt: string;
  engine: DesignEngine;
  layoutRule: string;
  aspectRatio: AspectRatioKey;
  stockStandard: StockStandard;
  width: number;
  height: number;
  svg: string;
  previousSvg?: string;
  blenderScript?: string;
  palette: string[];
  audit: VectorAuditReport;
  qaFixed: boolean;
  qaSummary?: string;
  qaIssues?: string[];
  seo: SeoMetadata;
  createdAt: number;
  isSeed?: boolean;
  variations?: AssetVersion[];
}

export interface ReferenceAttachment {
  name: string;
  mimeType: string;
  dataUrl: string;
  base64: string;
  palette: string[];
}

export const ASPECT_RATIO_SPECS: Record<
  AspectRatioKey,
  { width: number; height: number; viewBoxWidth: number; viewBoxHeight: number; label: string }
> = {
  A4: { width: 2480, height: 3508, viewBoxWidth: 1240, viewBoxHeight: 1754, label: 'A4' },
  '3:2': { width: 3600, height: 2400, viewBoxWidth: 1500, viewBoxHeight: 1000, label: '3:2' },
  '1:1': { width: 3600, height: 3600, viewBoxWidth: 1200, viewBoxHeight: 1200, label: '1:1' },
  '4:5': { width: 2880, height: 3600, viewBoxWidth: 1200, viewBoxHeight: 1500, label: '4:5' },
  '16:9': { width: 3840, height: 2160, viewBoxWidth: 1600, viewBoxHeight: 900, label: '16:9' },
};

export const ENGINE_OPTIONS: Array<{
  id: DesignEngine;
  label: string;
  shortDesc: string;
}> = [
  { id: 'gemini-svg', label: 'Gemini AI', shortDesc: 'Pure EPS-ready SVG code' },
  { id: 'blender-3d', label: '3D (Blender)', shortDesc: 'bpy script + vector preview' },
  { id: 'stamps', label: 'Stamps', shortDesc: 'Vector ink emblems & seals' },
  { id: 'badges-3d', label: '3D Badges', shortDesc: 'Layered bevel crests & labels' },
];

export const LAYOUT_RULES = [
  { id: 'auto', label: 'None — follow prompt & reference' },
  { id: 'icon-grid-20', label: 'Icon Grid (5 × 4 symmetrical set)' },
  { id: 'infographic-4step', label: '4-Step Horizontal Infographic' },
  { id: 'radial-diagram', label: 'Radial Process Diagram' },
  { id: 'seamless-tiles', label: 'Modular Seamless Tile Grid' },
  { id: 'poster-vertical', label: 'Editorial Poster / Sale Banner' },
  { id: 'badge-sheet', label: 'Emblem & Seal Collection (2 × 2)' },
];

export const PROMPT_PRESETS: Array<{ label: string; engine: DesignEngine; aspectRatio: AspectRatioKey; layoutRule: string; prompt: string }> = [
  {
    label: '20 Flat Icons',
    engine: 'gemini-svg',
    aspectRatio: '16:9',
    layoutRule: 'icon-grid-20',
    prompt: 'Clean flat vector business and fintech icon set arranged in a 5x4 grid, uniform 4px rounded stroke caps, balanced spacing, deep slate navy #0F172A and teal #0D9488 accent fills on crisp white canvas.',
  },
  {
    label: 'Luxury 3D Badges',
    engine: 'badges-3d',
    aspectRatio: '1:1',
    layoutRule: 'badge-sheet',
    prompt: 'Four metallic gold and obsidian circular quality seal badges arranged in a 2x2 grid with scalloped rims, layered vector gradients, crisp laurel accents, and legible generic typography reading PREMIUM QUALITY and VERIFIED ORIGINAL.',
  },
  {
    label: 'Grunge Stamps',
    engine: 'stamps',
    aspectRatio: '3:2',
    layoutRule: 'badge-sheet',
    prompt: 'Collection of four distressed rubber stamp vector emblems in crimson #991B1B and dark navy #1E293B with double outer rings, star dividers, subtle vector stipple wear marks, and clear labels: APPROVED, CERTIFIED, ORIGINAL, ARCHIVE.',
  },
  {
    label: 'Sale Banner',
    engine: 'gemini-svg',
    aspectRatio: '4:5',
    layoutRule: 'poster-vertical',
    prompt: 'Editorial seasonal promotion poster with deep burgundy gradient backdrop, crisp centered geometric heart medallion frame with clean botanical rose vector illustrations, balanced serif display headline, and a clean call-to-action pill reading SHOP NOW.',
  },
  {
    label: 'Minimal Logos',
    engine: 'gemini-svg',
    aspectRatio: '3:2',
    layoutRule: 'badge-sheet',
    prompt: 'Four modern minimalist geometric brand mark concepts on a neutral off-white grid using pure vector arcs, overlapping rings, and balanced negative space in charcoal #18181B and copper #C2410C.',
  },
  {
    label: 'Eco Set',
    engine: 'gemini-svg',
    aspectRatio: '1:1',
    layoutRule: 'seamless-tiles',
    prompt: 'Abstract botanical and sustainability geometric tile pattern in emerald #10B981, deep teal #0F766E, lime #BEF264, and midnight #16324F using crisp circles, capsules, wave lines, and dot matrix modules.',
  },
];

export const STOCK_STANDARD_RULES: Record<
  StockStandard,
  { minMegapixels: number; maxKeywords: number; requiresEps10: boolean; summary: string }
> = {
  Freepik: {
    minMegapixels: 4,
    maxKeywords: 50,
    requiresEps10: true,
    summary: 'EPS 10 safe, 4MP+ JPG preview, up to 50 descriptive tags, no embedded bitmaps.',
  },
  Adobe: {
    minMegapixels: 4,
    maxKeywords: 49,
    requiresEps10: true,
    summary: 'Clean grouped layers, 4MP+ JPEG companion, max 49 ranked keywords, trademark-free.',
  },
  Shutter: {
    minMegapixels: 4,
    maxKeywords: 50,
    requiresEps10: true,
    summary: 'EPS 8/10 vector compliance, 4MP+ preview, no placeholder copy, strict IP safety.',
  },
};
