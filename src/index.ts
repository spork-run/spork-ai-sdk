import { tool } from 'ai';
import { z } from 'zod';
import { SporkClient, type SporkClientOptions } from '@spork-run/sdk';

export interface SporkToolConfig {
  /** Spork API key. Defaults to `process.env.SPORK_API_KEY` when omitted. */
  apiKey?: string;
  /** Override API origin (defaults to `https://api.spork.run`). */
  baseUrl?: string;
  /** Per-request timeout in milliseconds (defaults to `60_000`). */
  timeoutMs?: number;
  /** Maximum automatic retries for retryable errors (defaults to `2`). */
  maxRetries?: number;
  /** Attach an automatic Idempotency-Key header for safe retries (defaults to `true`). */
  autoIdempotencyKey?: boolean;
  /** Custom `fetch` implementation for tests or edge proxies. */
  fetch?: typeof fetch;
  /** Reuse an existing `SporkClient` instance instead of creating a new one. */
  client?: SporkClient;
}

function getClient(config?: SporkToolConfig): SporkClient {
  if (config?.client) return config.client;
  const opts: SporkClientOptions = {
    apiKey: config?.apiKey,
    baseUrl: config?.baseUrl,
    timeoutMs: config?.timeoutMs,
    maxRetries: config?.maxRetries,
    autoIdempotencyKey: config?.autoIdempotencyKey ?? true,
    fetchImpl: config?.fetch,
  };
  return new SporkClient(opts);
}

/**
 * Capture a desktop, tablet, or mobile screenshot of any public webpage or HTML snippet
 * in headless Chromium via `POST /v1/screenshot` (1 credit = $0.005).
 */
export function screenshot(config?: SporkToolConfig) {
  const client = getClient(config);
  return tool({
    description:
      'Capture a PNG, WebP, or JPEG screenshot of a public webpage URL or raw HTML snippet in headless Chromium. Returns a signed URL, image dimensions, and credits used.',
    inputSchema: z.object({
      url: z.string().url().optional().describe('Public https:// URL to capture.'),
      html: z.string().optional().describe('Raw HTML/CSS document to render and capture (alternative to url).'),
      viewport_preset: z
        .enum(['desktop', 'tablet', 'mobile'])
        .optional()
        .describe('Preset viewport size: desktop (1440x900), tablet (768x1024), or mobile (390x844).'),
      width: z.number().int().min(320).max(2560).optional().describe('Custom viewport width in pixels.'),
      height: z.number().int().min(240).max(2560).optional().describe('Custom viewport height in pixels.'),
      full_page: z.boolean().optional().describe('Capture the entire scrollable page instead of only the viewport.'),
      type: z.enum(['png', 'webp', 'jpeg']).optional().describe('Output image format (default png).'),
      quality: z.number().int().min(1).max(100).optional().describe('Compression quality for webp/jpeg (1-100).'),
      block_banners: z.boolean().optional().describe('Hide cookie consent banners and overlays before capture.'),
      block_ads: z.boolean().optional().describe('Block third-party ad and tracker requests.'),
      wait_for_selector: z.string().optional().describe('CSS selector to wait for before taking the screenshot.'),
      delay_ms: z.number().int().min(0).max(10000).optional().describe('Extra wait time in milliseconds after load.'),
    }),
    execute: async (input, { abortSignal }) => {
      if (!input.url && !input.html) {
        throw new Error('Provide either url or html to capture a screenshot.');
      }
      return client.screenshot(input, { signal: abortSignal });
    },
  });
}

/**
 * Convert any public webpage (including JS-rendered SPAs) or PDF/DOCX/XLSX/CSV URL
 * into clean LLM-ready Markdown via `POST /v1/markdown` (1 credit = $0.005).
 */
export function urlToMarkdown(config?: SporkToolConfig) {
  const client = getClient(config);
  return tool({
    description:
      'Convert any public webpage, JavaScript-rendered docs site, or public PDF/DOCX/XLSX/CSV URL into clean, token-efficient Markdown for LLMs and RAG.',
    inputSchema: z.object({
      url: z.string().url().describe('Public https:// webpage or document URL to convert to Markdown.'),
      only_main_content: z
        .boolean()
        .optional()
        .describe('Strip navigation bars, footers, and cookie banners to keep only main article content.'),
      source: z
        .enum(['auto', 'page', 'document'])
        .optional()
        .describe('Force HTML browser rendering ("page"), direct document extraction ("document"), or "auto".'),
      wait_for_selector: z.string().optional().describe('CSS selector to wait for on JS-rendered pages.'),
      block_ads: z.boolean().optional().describe('Block ad and tracker scripts during browser rendering.'),
    }),
    execute: async (input, { abortSignal }) => {
      return client.urlToMarkdown(input, { signal: abortSignal });
    },
  });
}

/**
 * Extract structured JSON matching a JSON Schema from any public URL
 * via `POST /v1/extract` (1 credit = $0.005).
 */
export function extractJson(config?: SporkToolConfig) {
  const client = getClient(config);
  return tool({
    description:
      'Render a public webpage and extract structured JSON matching the provided JSON Schema.',
    inputSchema: z.object({
      url: z.string().url().describe('Public https:// URL to extract structured data from.'),
      schema: z
        .record(z.string(), z.unknown())
        .describe('JSON Schema object describing the exact output structure to extract.'),
      instructions: z
        .string()
        .optional()
        .describe('Optional extraction guidance or disambiguation rules.'),
      wait_for_selector: z.string().optional().describe('CSS selector to wait for before extraction.'),
      block_ads: z.boolean().optional().describe('Block third-party ad requests during render.'),
    }),
    execute: async (input, { abortSignal }) => {
      return client.urlToJson(input, { signal: abortSignal });
    },
  });
}

/**
 * Render HTML/CSS or a public URL to a print-ready A4/Letter PDF in headless Chromium
 * via `POST /v1/pdf` (1 credit = $0.005).
 */
export function htmlToPdf(config?: SporkToolConfig) {
  const client = getClient(config);
  return tool({
    description:
      'Render raw HTML/CSS or a public webpage URL into a print-ready PDF using headless Chromium. Supports A4/Letter formats, margins, landscape orientation, and background graphics.',
    inputSchema: z.object({
      html: z.string().optional().describe('Raw HTML + CSS document to render to PDF.'),
      url: z.string().url().optional().describe('Public https:// webpage URL to print to PDF (alternative to html).'),
      format: z
        .enum(['a4', 'letter', 'legal', 'a5', 'tabloid'])
        .optional()
        .describe('Paper size format (default a4).'),
      landscape: z.boolean().optional().describe('Render pages in landscape orientation.'),
      print_background: z.boolean().optional().describe('Include CSS background colors and images (recommended true).'),
      block_banners: z.boolean().optional().describe('Hide cookie consent overlays when printing a live URL.'),
      margin: z
        .object({
          top: z.string().optional(),
          right: z.string().optional(),
          bottom: z.string().optional(),
          left: z.string().optional(),
        })
        .optional()
        .describe('Page margins with CSS units (e.g., "16mm" or "0.5in").'),
    }),
    execute: async (input, { abortSignal }) => {
      if (!input.html && !input.url) {
        throw new Error('Provide either html or url to render a PDF.');
      }
      return client.htmlToPdf(input, { signal: abortSignal });
    },
  });
}

/**
 * Remove image backgrounds to transparent PNG/WebP or composite onto a solid color or background image
 * via `POST /v1/bg-remove` (1 credit = $0.005).
 */
export function removeBackground(config?: SporkToolConfig) {
  const client = getClient(config);
  return tool({
    description:
      'Remove the background from an image URL to produce a clean transparent PNG/WebP cutout, or composite onto a solid hex color or replacement background image.',
    inputSchema: z.object({
      image_url: z.string().url().describe('Public https:// URL of the source image.'),
      format: z.enum(['png', 'webp', 'jpeg']).optional().describe('Output format (default png for transparency).'),
      bg_color: z.string().optional().describe('Optional hex fill color behind the cutout (e.g. "#ffffff").'),
      bg_image_url: z.string().url().optional().describe('Optional public background image URL to composite behind the subject.'),
      crop: z.boolean().optional().describe('Trim empty transparent margins around the subject.'),
      width: z.number().int().min(1).max(4096).optional().describe('Optional output width in pixels.'),
      height: z.number().int().min(1).max(4096).optional().describe('Optional output height in pixels.'),
      quality: z.number().int().min(1).max(100).optional().describe('Output compression quality (1-100).'),
    }),
    execute: async (input, { abortSignal }) => {
      return client.removeBackground(input, { signal: abortSignal });
    },
  });
}

/**
 * Resize, crop, rotate, compress, convert (PNG/JPEG/WebP/AVIF), watermark, or 2x AI upscale an image
 * via `POST /v1/image` (1 credit = $0.005).
 */
export function transformImage(config?: SporkToolConfig) {
  const client = getClient(config);
  return tool({
    description:
      'Convert, resize, compress, rotate, watermark, or 2x AI-upscale an image URL in a single call. Outputs PNG, JPEG, WebP, or AVIF.',
    inputSchema: z.object({
      image_url: z.string().url().describe('Public https:// URL of the image to transform.'),
      format: z.enum(['png', 'jpeg', 'webp', 'avif']).optional().describe('Target image format.'),
      width: z.number().int().min(1).max(4096).optional().describe('Target width in pixels.'),
      height: z.number().int().min(1).max(4096).optional().describe('Target height in pixels.'),
      fit: z
        .enum(['scale-down', 'contain', 'cover', 'crop', 'pad', 'scale-up'])
        .optional()
        .describe('Resize fit mode (default scale-down).'),
      quality: z.number().int().min(1).max(100).optional().describe('Compression quality (1-100).'),
      rotate: z.number().int().optional().describe('Clockwise rotation in degrees (90, 180, 270).'),
      upscale: z.boolean().optional().describe('Run 2x AI super-resolution upscaling.'),
      watermark_url: z.string().url().optional().describe('Optional watermark image URL to overlay.'),
    }),
    execute: async (input, { abortSignal }) => {
      return client.imageTransform(input, { signal: abortSignal });
    },
  });
}

/**
 * Transcribe or translate audio (MP3, WAV, M4A, OGG, WebM, FLAC) with Whisper v3 Turbo
 * into plain text, SRT, WebVTT, or timestamped JSON via `POST /v1/transcribe` (1 credit/min).
 */
export function transcribeAudio(config?: SporkToolConfig) {
  const client = getClient(config);
  return tool({
    description:
      'Transcribe or translate a public audio file URL (MP3, WAV, M4A, OGG, WebM, FLAC) using Whisper v3 Turbo into plain text, SRT subtitles, WebVTT, or segment/word-timestamped JSON.',
    inputSchema: z.object({
      audio_url: z.string().url().describe('Public https:// URL of the audio recording to transcribe.'),
      response_format: z
        .enum(['json', 'text', 'srt', 'vtt'])
        .optional()
        .describe('Output format: json, text, srt, or vtt.'),
      task: z
        .enum(['transcribe', 'translate'])
        .optional()
        .describe('Transcribe in original language ("transcribe") or translate to English ("translate").'),
      language: z.string().optional().describe('Optional ISO-639-1 language hint (e.g. "en", "es", "fr").'),
      timestamps: z
        .enum(['none', 'segment', 'word'])
        .optional()
        .describe('Timestamp granularity when response_format is json.'),
      prompt: z.string().max(1000).optional().describe('Optional vocabulary or spelling prompt for Whisper.'),
    }),
    execute: async (input, { abortSignal }) => {
      return client.transcribe(input, { signal: abortSignal });
    },
  });
}

/**
 * Generate or edit images with FLUX.2 (`klein-4b`, `klein-9b`, `dev`) and optional reference images
 * via `POST /v1/image-generate` (from 2 credits).
 */
export function generateImage(config?: SporkToolConfig) {
  const client = getClient(config);
  return tool({
    description:
      'Generate or edit high-resolution images from a text prompt using FLUX.2 (klein-4b, klein-9b, or dev), optionally guided by up to 4 reference image URLs.',
    inputSchema: z.object({
      prompt: z.string().min(1).describe('Detailed visual description of the image to generate or edit.'),
      model: z
        .enum(['klein-4b', 'klein-9b', 'dev'])
        .optional()
        .describe('FLUX.2 model tier: klein-4b (fast, 2 credits), klein-9b (balanced), or dev (highest fidelity).'),
      aspect_ratio: z
        .enum(['1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3', '4:5', '5:4', '21:9'])
        .optional()
        .describe('Output aspect ratio (default 1:1).'),
      resolution: z.enum(['standard', 'hd']).optional().describe('Output resolution preset (standard or hd).'),
      transparent_background: z.boolean().optional().describe('Generate with a transparent background (PNG).'),
      reference_image_urls: z
        .array(z.string().url())
        .max(4)
        .optional()
        .describe('Up to 4 reference image URLs for image-to-image editing or style guidance.'),
      seed: z.number().int().optional().describe('Optional deterministic RNG seed.'),
    }),
    execute: async (input, { abortSignal }) => {
      return client.generateImage(input, { signal: abortSignal });
    },
  });
}

/**
 * Estimate Spork credit cost for one or more planned tool calls before spending (0 credits).
 */
export function estimateCost(config?: SporkToolConfig) {
  const client = getClient(config);
  return tool({
    description:
      'Estimate exact Spork credit cost for one or more planned tool calls before executing them. Costs 0 credits.',
    inputSchema: z.object({
      items: z
        .array(
          z.object({
            tool: z.enum([
              'bg_remove',
              'image_transform',
              'html_to_pdf',
              'screenshot',
              'url_to_markdown',
              'url_to_json',
              'transcribe',
              'image_generate',
            ]),
            quantity: z.number().int().min(1).optional(),
            model: z.enum(['klein-4b', 'klein-9b', 'dev']).optional(),
            duration_seconds: z.number().positive().optional(),
            full_page: z.boolean().optional(),
          }),
        )
        .min(1)
        .describe('List of planned Spork tool calls to estimate.'),
    }),
    execute: async (input, { abortSignal }) => {
      return client.estimateCost(input, { signal: abortSignal });
    },
  });
}

export type SporkToolName =
  | 'screenshot'
  | 'urlToMarkdown'
  | 'extractJson'
  | 'htmlToPdf'
  | 'removeBackground'
  | 'transformImage'
  | 'transcribeAudio'
  | 'generateImage'
  | 'estimateCost';

export interface SporkToolsOptions extends SporkToolConfig {
  /** Only include these tool keys in the returned toolset. */
  include?: readonly SporkToolName[];
  /** Exclude specific tool keys from the returned toolset. */
  exclude?: readonly SporkToolName[];
  /** Include the zero-credit `estimateCost` helper tool (defaults to `false`). */
  includeEstimateCost?: boolean;
}

/**
 * Build a ready-to-pass Vercel AI SDK `tools` object containing Spork's web, document, image,
 * and audio tools sharing a single `SporkClient`.
 */
export function sporkTools(options?: SporkToolsOptions) {
  const sharedClient = getClient(options);
  const sharedCfg: SporkToolConfig = { client: sharedClient };

  const all = {
    screenshot: screenshot(sharedCfg),
    urlToMarkdown: urlToMarkdown(sharedCfg),
    extractJson: extractJson(sharedCfg),
    htmlToPdf: htmlToPdf(sharedCfg),
    removeBackground: removeBackground(sharedCfg),
    transformImage: transformImage(sharedCfg),
    transcribeAudio: transcribeAudio(sharedCfg),
    generateImage: generateImage(sharedCfg),
    ...(options?.includeEstimateCost ? { estimateCost: estimateCost(sharedCfg) } : {}),
  };

  if (!options?.include && !options?.exclude) {
    return all;
  }

  const includeSet = options.include ? new Set<SporkToolName>(options.include) : null;
  const excludeSet = options.exclude ? new Set<SporkToolName>(options.exclude) : null;

  const filtered: Record<string, unknown> = {};
  const fullPool: Record<SporkToolName, unknown> = {
    ...all,
    estimateCost: all.estimateCost ?? estimateCost(sharedCfg),
  };

  for (const key of Object.keys(fullPool) as SporkToolName[]) {
    if (includeSet && !includeSet.has(key)) continue;
    if (!includeSet && key === 'estimateCost' && !options.includeEstimateCost) continue;
    if (excludeSet && excludeSet.has(key)) continue;
    filtered[key] = fullPool[key];
  }

  return filtered as Partial<typeof all & { estimateCost: ReturnType<typeof estimateCost> }>;
}

export { SporkClient } from '@spork-run/sdk';
