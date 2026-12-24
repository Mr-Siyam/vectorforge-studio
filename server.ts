import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  ASPECT_RATIO_SPECS,
  AspectRatioKey,
  DesignEngine,
  STOCK_STANDARD_RULES,
  StockStandard,
} from './src/types/studio';
import { sanitizeAndNormalizeSvg } from './src/utils/svgSanitizer';
import { runMicrostockAudit } from './src/utils/microstockAudit';
import { extractSvgColors } from './src/utils/svgColors';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-helium';
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const VALID_ENGINES = new Set<DesignEngine>(['gemini-svg', 'blender-3d', 'stamps', 'badges-3d']);
const VALID_STANDARDS = new Set<StockStandard>(['Freepik', 'Adobe', 'Shutter']);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new HttpError(
      503,
      'MISSING_API_KEY',
      'Gemini API key is not configured. Open Settings > Secrets to set GEMINI_API_KEY.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

class HttpError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function classifyGeminiError(err: unknown): HttpError {
  if (err instanceof HttpError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();

  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid') || lower.includes('api key')) {
    return new HttpError(
      403,
      'API_KEY_INVALID',
      'Gemini API key was rejected or invalid. Please check GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return new HttpError(
      429,
      'RATE_LIMITED',
      'Rate limit or quota reached for the Gemini API. Wait a moment and retry this stage, or check quota in Settings > Secrets.'
    );
  }
  if (lower.includes('timeout') || lower.includes('etimedout') || lower.includes('econnreset')) {
    return new HttpError(
      504,
      'UPSTREAM_TIMEOUT',
      'The AI generation stage timed out. Retry this stage to continue.'
    );
  }
  return new HttpError(502, 'UPSTREAM_ERROR', msg.slice(0, 260) || 'Unexpected error communicating with Gemini API.');
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const transient = msg.includes('429') || msg.includes('503') || msg.includes('500') || msg.includes('timeout') || msg.includes('econnreset');
      if (!transient || attempt === maxAttempts) break;
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
  throw classifyGeminiError(lastErr);
}

function validateBase64Image(input: unknown): { mime_type: string; data: string } | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;
  const mime = typeof obj.mimeType === 'string' ? obj.mimeType : '';
  const data = typeof obj.base64 === 'string' ? obj.base64 : '';
  if (!ALLOWED_MIME_TYPES.has(mime) || !data) return null;
  // Cap raw base64 payload ~6MB
  if (data.length > 8_000_000) {
    throw new HttpError(413, 'IMAGE_TOO_LARGE', 'Reference image exceeds the 6 MB limit.');
  }
  return { mime_type: mime, data };
}

function buildEngineGuidelines(engine: DesignEngine): string {
  switch (engine) {
    case 'stamps':
      return `Design engine: STAMPS. Build crisp vintage ink rubber stamp / emblem vector graphics using double concentric rings, dashed borders, star dividers, banner ribbons, clean bold uppercase typography, and subtle vector stipple/distress dot marks (pure circles/paths only, NO raster images, NO <filter>).`;
    case 'badges-3d':
      return `Design engine: 3D BADGES. Build luxury layered metallic/beveled crest badges using multi-stop SVG <linearGradient> and <radialGradient> highlights, crisp inner bevel rings, scalloped rims, laurel wreath vector paths, and balanced legible commercial copy. Avoid <filter> drop shadows—simulate elevation with layered dark/light vector rim shapes.`;
    case 'blender-3d':
      return `Design engine: 3D BLENDER HYBRID. Return JSON with BOTH:
1. "svg": a crisp isometric/3D-shaded pure vector SVG preview representing the exact planned 3D scene using layered gradients and clean perspective shapes.
2. "blenderScript": a complete, runnable headless Blender Python (bpy) script that clears default scene, creates the described geometry with bevels, assigns PBR Principled BSDF materials, sets up three-point studio lighting, positions camera, enables transparent background film_transparent=True, and renders a 3840x2160 PNG to "//render_output.png".`;
    default:
      return `Design engine: PURE VECTOR SVG. Build museum-grade, clean commercial microstock vector artwork composed of crisp geometric primitives, smooth cubic bezier paths, linear/radial gradients, balanced negative space, and legible typography. Avoid <filter>, <feDropShadow>, <feGaussianBlur>, and <foreignObject> so the artwork exports cleanly to EPS 10.`;
  }
}

const app = express();
app.use(express.json({ limit: '10mb' }));

// Security headers for API responses
app.use('/api', (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.get('/api/health', (_req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  res.json({
    ok: true,
    aiConfigured: Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY'),
  });
});

app.post('/api/generate', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const engine: DesignEngine = VALID_ENGINES.has(body.engine as DesignEngine)
      ? (body.engine as DesignEngine)
      : 'gemini-svg';
    const aspectRatio: AspectRatioKey =
      body.aspectRatio && typeof body.aspectRatio === 'string' && body.aspectRatio in ASPECT_RATIO_SPECS
        ? (body.aspectRatio as AspectRatioKey)
        : '16:9';
    const stockStandard: StockStandard = VALID_STANDARDS.has(body.stockStandard as StockStandard)
      ? (body.stockStandard as StockStandard)
      : 'Freepik';
    const layoutRule = typeof body.layoutRule === 'string' ? body.layoutRule.slice(0, 120) : 'auto';
    const referenceMode = body.referenceMode === 'inspiration' ? 'inspiration' : 'match-style';
    const referenceImage = validateBase64Image(body.referenceImage);
    const referencePalette = Array.isArray(body.referencePalette)
      ? body.referencePalette.filter((c): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)).slice(0, 8)
      : [];

    if (!prompt && !referenceImage) {
      throw new HttpError(400, 'EMPTY_BRIEF', 'Enter a creative brief or attach a reference image before generating.');
    }
    if (prompt.length > 3000) {
      throw new HttpError(400, 'PROMPT_TOO_LONG', 'Creative brief must be under 3,000 characters.');
    }

    const spec = ASPECT_RATIO_SPECS[aspectRatio];
    const stockRule = STOCK_STANDARD_RULES[stockStandard];
    const ai = getGeminiClient();

    const systemInstruction = `You are a senior microstock vector illustrator and SVG engineer.
Produce strictly valid, self-contained, EPS-10-compatible vector artwork targeting ${stockStandard} standards (${stockRule.summary}).
CRITICAL RULES:
- Use exact viewBox="0 0 ${spec.viewBoxWidth} ${spec.viewBoxHeight}" and xmlns="http://www.w3.org/2000/svg".
- Organize artwork into clean named semantic <g id="..."> layers (e.g., id="background", id="artwork", id="icons", id="typography").
- NEVER use <script>, <foreignObject>, <image>, external URLs, <filter>, <feDropShadow>, or <feGaussianBlur>.
- NEVER use copyrighted brand names, logos, or placeholder text ("Lorem ipsum", "SHORT HEADER", "Your text here"). Write realistic generic commercial copy when text is needed.
- Ensure generous margins, zero overlapping text, and strong contrast so text is crisp at full resolution.
- Use uppercase #RRGGBB hex colors directly in fill, stroke, and stop-color attributes so programmatic color swapping works seamlessly.
${buildEngineGuidelines(engine)}`;

    const userText = [
      `Create a high-craft commercial microstock design.`,
      `Canvas aspect ratio: ${aspectRatio} (viewBox 0 0 ${spec.viewBoxWidth} ${spec.viewBoxHeight}, export target ${spec.width}x${spec.height}px).`,
      `Layout rule: ${layoutRule}.`,
      `Stock agency standard: ${stockStandard}.`,
      referencePalette.length > 0 ? `Preferred extracted palette: ${referencePalette.join(', ')}.` : '',
      referenceImage
        ? referenceMode === 'match-style'
          ? 'Reference mode: MATCH STYLE. Closely mirror the visual structure, stroke weights, rhythm, and color harmony of the attached reference, while generating fresh, original, trademark-free content and crisp editable vector typography.'
          : 'Reference mode: INSPIRATION ONLY. Draw subtle mood and palette inspiration from the attached reference, but invent a fresh original layout and composition.'
        : '',
      prompt ? `Creative brief: ${prompt}` : 'Creative brief: Recreate an original, polished microstock vector composition inspired by the reference image.',
    ]
      .filter(Boolean)
      .join('\n');

    const contentBlocks: Array<{ type: 'image'; mime_type: string; data: string } | { type: 'text'; text: string }> = [];
    if (referenceImage) {
      contentBlocks.push({
        type: 'image',
        mime_type: referenceImage.mime_type,
        data: referenceImage.data,
      });
    }
    contentBlocks.push({ type: 'text', text: userText });

    const isBlender = engine === 'blender-3d';

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL,
        system_instruction: systemInstruction,
        input: contentBlocks,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: isBlender
            ? {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  svg: { type: 'string' },
                  blenderScript: { type: 'string' },
                  notes: { type: 'string' },
                },
                required: ['title', 'svg', 'blenderScript'],
              }
            : {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  svg: { type: 'string' },
                  notes: { type: 'string' },
                },
                required: ['title', 'svg'],
              },
        },
      })
    );

    const rawText = interaction.output_text?.trim() || '';
    if (!rawText) {
      throw new HttpError(502, 'EMPTY_MODEL_OUTPUT', 'Model returned an empty response. Retry generation.');
    }

    let parsed: { title?: string; svg?: string; blenderScript?: string; notes?: string };
    try {
      parsed = JSON.parse(rawText);
    } catch {
      // Fallback: if model returned plain SVG text outside JSON
      parsed = { title: 'Generated Vector Design', svg: rawText };
    }

    const sanitized = sanitizeAndNormalizeSvg(parsed.svg || rawText, spec.viewBoxWidth, spec.viewBoxHeight);
    if (!sanitized.valid) {
      throw new HttpError(
        502,
        'INVALID_SVG_OUTPUT',
        `Generated SVG failed structural validation: ${sanitized.warnings.join(' ')}`
      );
    }

    const audit = runMicrostockAudit(sanitized.svg, spec.width, spec.height, stockStandard);
    const palette = extractSvgColors(sanitized.svg, 12);

    res.json({
      title: (parsed.title || prompt.slice(0, 48) || 'Generated Vector Design').trim(),
      svg: sanitized.svg,
      blenderScript: typeof parsed.blenderScript === 'string' ? parsed.blenderScript : undefined,
      notes: typeof parsed.notes === 'string' ? parsed.notes : undefined,
      sanitizeWarnings: sanitized.warnings,
      audit,
      palette,
      width: spec.width,
      height: spec.height,
    });
  } catch (err) {
    const httpErr = classifyGeminiError(err);
    res.status(httpErr.status).json({ error: httpErr.message, code: httpErr.code });
  }
});

app.post('/api/qa-fix', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const svg = typeof body.svg === 'string' ? body.svg : '';
    const renderedPngBase64 = typeof body.renderedPngBase64 === 'string' ? body.renderedPngBase64 : '';
    const aspectRatio: AspectRatioKey =
      body.aspectRatio && typeof body.aspectRatio === 'string' && body.aspectRatio in ASPECT_RATIO_SPECS
        ? (body.aspectRatio as AspectRatioKey)
        : '16:9';
    const stockStandard: StockStandard = VALID_STANDARDS.has(body.stockStandard as StockStandard)
      ? (body.stockStandard as StockStandard)
      : 'Freepik';
    const prompt = typeof body.prompt === 'string' ? body.prompt.slice(0, 1200) : '';

    if (!svg || svg.length > 250_000) {
      throw new HttpError(400, 'INVALID_SVG', 'Valid SVG markup is required for Vision QA.');
    }

    const spec = ASPECT_RATIO_SPECS[aspectRatio];
    const ai = getGeminiClient();

    const contentBlocks: Array<{ type: 'image'; mime_type: string; data: string } | { type: 'text'; text: string }> = [];
    if (renderedPngBase64 && renderedPngBase64.length < 8_000_000) {
      contentBlocks.push({
        type: 'image',
        mime_type: 'image/png',
        data: renderedPngBase64,
      });
    }

    contentBlocks.push({
      type: 'text',
      text: `Inspect this rendered microstock vector graphic and its SVG source code for quality defects:
- Overlapping or clipped text / labels crossing borders
- Misaligned icons, broken symmetry, or awkward empty gaps
- Placeholder text ("Lorem ipsum", "SHORT HEADER") or trademarked brand terms
- EPS-10 hazards (<filter>, <feDropShadow>, <foreignObject>, embedded rasters)
- Low contrast or unreadable typography

Target aspect ratio: ${aspectRatio} (viewBox 0 0 ${spec.viewBoxWidth} ${spec.viewBoxHeight}).
Stock agency: ${stockStandard}.
Original brief: ${prompt || 'Commercial microstock vector'}

If defects are found, fix them cleanly in "fixedSvg" keeping the same style and named <g id="..."> layers. If no defects are needed, set "passed": true and omit/empty "fixedSvg".

SVG Source:
${svg}`,
    });

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL,
        system_instruction:
          'You are a strict microstock art director performing automated Vision QA on vector SVG exports. Return clean JSON matching the schema.',
        input: contentBlocks,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              passed: { type: 'boolean' },
              summary: { type: 'string' },
              issues: { type: 'array', items: { type: 'string' } },
              fixedSvg: { type: 'string' },
            },
            required: ['passed', 'summary', 'issues'],
          },
        },
      })
    );

    const rawText = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(rawText) as {
      passed?: boolean;
      summary?: string;
      issues?: string[];
      fixedSvg?: string;
    };

    let finalSvg = svg;
    let appliedFix = false;
    if (parsed.fixedSvg && parsed.fixedSvg.includes('<svg')) {
      const sanitized = sanitizeAndNormalizeSvg(parsed.fixedSvg, spec.viewBoxWidth, spec.viewBoxHeight);
      if (sanitized.valid) {
        finalSvg = sanitized.svg;
        appliedFix = finalSvg.trim() !== svg.trim();
      }
    }

    const audit = runMicrostockAudit(finalSvg, spec.width, spec.height, stockStandard);
    const palette = extractSvgColors(finalSvg, 12);

    res.json({
      passed: Boolean(parsed.passed),
      appliedFix,
      summary: parsed.summary || (appliedFix ? 'Auto-fixed layout defects during Vision QA.' : 'Design passed visual QA.'),
      issues: Array.isArray(parsed.issues) ? parsed.issues.slice(0, 8) : [],
      svg: finalSvg,
      audit,
      palette,
    });
  } catch (err) {
    const httpErr = classifyGeminiError(err);
    res.status(httpErr.status).json({ error: httpErr.message, code: httpErr.code });
  }
});

app.post('/api/edit', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const svg = typeof body.svg === 'string' ? body.svg : '';
    const instruction = typeof body.instruction === 'string' ? body.instruction.trim() : '';
    const aspectRatio: AspectRatioKey =
      body.aspectRatio && typeof body.aspectRatio === 'string' && body.aspectRatio in ASPECT_RATIO_SPECS
        ? (body.aspectRatio as AspectRatioKey)
        : '16:9';
    const stockStandard: StockStandard = VALID_STANDARDS.has(body.stockStandard as StockStandard)
      ? (body.stockStandard as StockStandard)
      : 'Freepik';

    if (!svg || !instruction) {
      throw new HttpError(400, 'INVALID_EDIT_REQUEST', 'Provide both an active SVG and an edit instruction.');
    }
    if (instruction.length > 1000) {
      throw new HttpError(400, 'INSTRUCTION_TOO_LONG', 'Edit instruction must be under 1,000 characters.');
    }

    const spec = ASPECT_RATIO_SPECS[aspectRatio];
    const ai = getGeminiClient();

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL,
        system_instruction:
          'You edit existing EPS-safe SVG artwork accurately while preserving its viewBox, named <g id="..."> layer groups, alignment, and crisp vector structure. Never introduce <script>, <filter>, <foreignObject>, or raster bitmaps.',
        input: `Apply this edit instruction precisely to the SVG below:
Instruction: ${instruction}

Preserve viewBox="0 0 ${spec.viewBoxWidth} ${spec.viewBoxHeight}" and xmlns="http://www.w3.org/2000/svg".

Current SVG:
${svg}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              svg: { type: 'string' },
            },
            required: ['summary', 'svg'],
          },
        },
      })
    );

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as { summary?: string; svg?: string };
    const sanitized = sanitizeAndNormalizeSvg(parsed.svg || '', spec.viewBoxWidth, spec.viewBoxHeight);
    if (!sanitized.valid) {
      throw new HttpError(502, 'INVALID_SVG_EDIT', 'AI edit returned malformed SVG markup. Original design was kept.');
    }

    const audit = runMicrostockAudit(sanitized.svg, spec.width, spec.height, stockStandard);
    const palette = extractSvgColors(sanitized.svg, 12);

    res.json({
      summary: parsed.summary || 'Applied AI edit successfully.',
      svg: sanitized.svg,
      audit,
      palette,
    });
  } catch (err) {
    const httpErr = classifyGeminiError(err);
    res.status(httpErr.status).json({ error: httpErr.message, code: httpErr.code });
  }
});

app.post('/api/seo', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.slice(0, 200) : '';
    const prompt = typeof body.prompt === 'string' ? body.prompt.slice(0, 1500) : '';
    const stockStandard: StockStandard = VALID_STANDARDS.has(body.stockStandard as StockStandard)
      ? (body.stockStandard as StockStandard)
      : 'Freepik';
    const renderedPngBase64 = typeof body.renderedPngBase64 === 'string' ? body.renderedPngBase64 : '';

    const rules = STOCK_STANDARD_RULES[stockStandard];
    const ai = getGeminiClient();

    const input: Array<{ type: 'image'; mime_type: string; data: string } | { type: 'text'; text: string }> = [];
    if (renderedPngBase64 && renderedPngBase64.length < 8_000_000) {
      input.push({ type: 'image', mime_type: 'image/png', data: renderedPngBase64 });
    }
    input.push({
      type: 'text',
      text: `Generate high-converting, trademark-free microstock SEO metadata for ${stockStandard}.
Title max length: 120 chars, natural English, no spam symbols.
Description: 1-2 crisp sentences.
Category: single broad microstock category (e.g., Infographics, Business, Abstract, Icons, Badges).
Keywords: ${Math.min(35, rules.maxKeywords)} ranked unique single/two-word search tags (no brands, no duplicates, max ${rules.maxKeywords}).

Design name: ${title}
Creative brief: ${prompt || 'Clean commercial vector graphic'}`,
    });

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL,
        system_instruction: 'You are a top-selling microstock contributor specializing in SEO keyword ranking for Freepik, Adobe Stock, and Shutterstock.',
        input,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              description: { type: 'string' },
              category: { type: 'string' },
              keywords: { type: 'array', items: { type: 'string' } },
            },
            required: ['title', 'description', 'category', 'keywords'],
          },
        },
      })
    );

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
      title?: string;
      description?: string;
      category?: string;
      keywords?: string[];
    };

    const uniqueKeywords = Array.from(
      new Set(
        (Array.isArray(parsed.keywords) ? parsed.keywords : [])
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean)
      )
    ).slice(0, rules.maxKeywords);

    res.json({
      title: (parsed.title || title || 'Commercial Vector Illustration').trim(),
      description: (parsed.description || '').trim(),
      category: (parsed.category || 'Graphic Resources').trim(),
      keywords: uniqueKeywords,
    });
  } catch (err) {
    const httpErr = classifyGeminiError(err);
    res.status(httpErr.status).json({ error: httpErr.message, code: httpErr.code });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VectorForge Studio server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
