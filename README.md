# `@spork-run/ai-sdk`

Typed [Vercel AI SDK](https://ai-sdk.dev) `tool()` definitions for [Spork](https://spork.run) — give AI agents headless Chromium screenshots, URL-to-Markdown conversion, structured JSON extraction, HTML-to-PDF rendering, background removal, image transforms, Whisper audio transcription, and FLUX.2 image generation from one prepaid credit wallet.

- **Works with AI SDK v5, v6, and v7** (`ai` peer dependency + Zod schemas)
- **Zero headless browser or GPU infra** in your Next.js / Vercel Functions bundle
- **Safe retries & automatic refunds:** `autoIdempotencyKey` enabled by default; `0` credits charged on failed calls
- **500 free credits** to start (no credit card required) at [spork.run/dashboard/keys](https://spork.run/dashboard/keys)

## Install

```bash
npm install @spork-run/ai-sdk ai zod
```

```bash
export SPORK_API_KEY="sk_live_..."
```

## Quickstart

```ts
import { generateText, isStepCount } from 'ai';
import { urlToMarkdown, screenshot } from '@spork-run/ai-sdk';

const { text } = await generateText({
  model: 'openai/gpt-5-mini',
  prompt: 'Read https://spork.run/pricing and summarize the credit packs in three bullet points.',
  tools: {
    urlToMarkdown: urlToMarkdown(),
    screenshot: screenshot(),
  },
  stopWhen: isStepCount(3),
});

console.log(text);
```

## Register all tools at once

```ts
import { generateText, isStepCount } from 'ai';
import { sporkTools } from '@spork-run/ai-sdk';

const { text } = await generateText({
  model: 'anthropic/claude-sonnet-4-5',
  prompt: 'Extract pricing tiers from https://example.com and render a clean A4 PDF summary.',
  tools: sporkTools({
    include: ['urlToMarkdown', 'extractJson', 'htmlToPdf', 'screenshot'],
  }),
  stopWhen: isStepCount(5),
});
```

## Included tools

| Tool | Endpoint | Description | Base cost |
| :--- | :--- | :--- | :--- |
| `screenshot()` | `POST /v1/screenshot` | Desktop, tablet, or mobile PNG/WebP/JPEG capture in Chromium | 1 credit ($0.005) |
| `urlToMarkdown()` | `POST /v1/markdown` | JS-rendered webpage or PDF/DOCX/XLSX/CSV URL to Markdown | 1 credit ($0.005) |
| `extractJson()` | `POST /v1/extract` | Extract typed JSON matching a JSON Schema from any URL | 1 credit ($0.005) |
| `htmlToPdf()` | `POST /v1/pdf` | Print HTML/CSS or a live URL to A4/Letter PDF | 1 credit ($0.005) |
| `removeBackground()` | `POST /v1/bg-remove` | Transparent cutouts or solid/image background composites | 1 credit ($0.005) |
| `transformImage()` | `POST /v1/image` | Resize, crop, compress, AVIF/WebP convert, watermark, 2x AI upscale | 1 credit ($0.005) |
| `transcribeAudio()` | `POST /v1/transcribe` | Whisper v3 Turbo transcription to text, SRT, WebVTT, or JSON | 1 credit / min |
| `generateImage()` | `POST /v1/image-generate` | FLUX.2 image generation and multi-reference editing | from 2 credits |
| `estimateCost()` | `POST /v1/estimate` | Estimate exact credit cost before running a batch | 0 credits |

## Documentation & MCP

- AI SDK integration guide: [spork.run/docs/ai-sdk](https://spork.run/docs/ai-sdk)
- Full API reference: [spork.run/docs/api](https://spork.run/docs/api)
- Hosted MCP server: `https://mcp.spork.run/mcp` (or `https://mcp.spork.run/try` with no API key)

## License

MIT — [Family Media LLC (Spork)](https://spork.run)
