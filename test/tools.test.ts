import { describe, expect, it, vi } from 'vitest';
import {
  estimateCost,
  extractJson,
  generateImage,
  htmlToPdf,
  removeBackground,
  screenshot,
  sporkTools,
  transcribeAudio,
  transformImage,
  urlToMarkdown,
} from '../src/index.js';

function mockFetch(payload: Record<string, unknown>) {
  return vi.fn<typeof fetch>().mockResolvedValue(
    new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

describe('@spork-run/ai-sdk', () => {
  it('executes urlToMarkdown with Bearer auth, Idempotency-Key, and JSON payload', async () => {
    const fetchMock = mockFetch({
      job_id: 'job_md_1',
      status: 'succeeded',
      idempotent_replay: false,
      markdown: '# Example Domain',
      url: 'https://cdn.spork.run/out.md',
      expires_at: '2026-12-30T00:00:00Z',
      credits_used: 1,
      balance_remaining: 499,
      latency_ms: 420,
    });

    const mdTool = urlToMarkdown({ apiKey: 'sk_test_123', fetch: fetchMock });
    expect(mdTool.description).toContain('Markdown');

    const res = await mdTool.execute!(
      { url: 'https://example.com', only_main_content: true },
      { toolCallId: 'call_1', messages: [], context: {} as never },
    );

    expect(res).toMatchObject({ job_id: 'job_md_1', markdown: '# Example Domain' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://api.spork.run/v1/markdown');
    expect(init?.method).toBe('POST');
    const headers = new Headers(init?.headers);
    expect(headers.get('authorization')).toBe('Bearer sk_test_123');
    expect(headers.get('idempotency-key')).toBeTruthy();
    expect(JSON.parse(String(init?.body))).toEqual({
      url: 'https://example.com',
      only_main_content: true,
    });
  });

  it('rejects screenshot and htmlToPdf calls missing both url and html', async () => {
    const fetchMock = mockFetch({});
    const shotTool = screenshot({ apiKey: 'sk_test_123', fetch: fetchMock });
    const pdfTool = htmlToPdf({ apiKey: 'sk_test_123', fetch: fetchMock });

    await expect(
      shotTool.execute!({}, { toolCallId: 'call_2', messages: [], context: {} as never }),
    ).rejects.toThrow(/url or html/i);
    await expect(
      pdfTool.execute!({}, { toolCallId: 'call_3', messages: [], context: {} as never }),
    ).rejects.toThrow(/html or url/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('routes every tool factory to the expected Spork REST endpoint', async () => {
    const cases = [
      {
        name: 'screenshot',
        t: (f: typeof fetch) => screenshot({ apiKey: 'sk_t', fetch: f }),
        input: { url: 'https://spork.run', viewport_preset: 'desktop' as const },
        path: '/v1/screenshot',
      },
      {
        name: 'extractJson',
        t: (f: typeof fetch) => extractJson({ apiKey: 'sk_t', fetch: f }),
        input: { url: 'https://spork.run', schema: { type: 'object' } },
        path: '/v1/extract',
      },
      {
        name: 'htmlToPdf',
        t: (f: typeof fetch) => htmlToPdf({ apiKey: 'sk_t', fetch: f }),
        input: { html: '<h1>Hello</h1>', format: 'a4' as const },
        path: '/v1/pdf',
      },
      {
        name: 'removeBackground',
        t: (f: typeof fetch) => removeBackground({ apiKey: 'sk_t', fetch: f }),
        input: { image_url: 'https://example.com/item.jpg' },
        path: '/v1/bg-remove',
      },
      {
        name: 'transformImage',
        t: (f: typeof fetch) => transformImage({ apiKey: 'sk_t', fetch: f }),
        input: { image_url: 'https://example.com/item.jpg', format: 'webp' as const, width: 800 },
        path: '/v1/image',
      },
      {
        name: 'transcribeAudio',
        t: (f: typeof fetch) => transcribeAudio({ apiKey: 'sk_t', fetch: f }),
        input: { audio_url: 'https://example.com/clip.mp3', response_format: 'srt' as const },
        path: '/v1/transcribe',
      },
      {
        name: 'generateImage',
        t: (f: typeof fetch) => generateImage({ apiKey: 'sk_t', fetch: f }),
        input: { prompt: 'A minimal ceramic coffee cup', model: 'klein-4b' as const },
        path: '/v1/image-generate',
      },
      {
        name: 'estimateCost',
        t: (f: typeof fetch) => estimateCost({ apiKey: 'sk_t', fetch: f }),
        input: { items: [{ tool: 'screenshot' as const, quantity: 10 }] },
        path: '/v1/estimate',
      },
    ];

    for (const c of cases) {
      const fetchMock = mockFetch({ status: 'succeeded', job_id: `job_${c.name}` });
      const instance = c.t(fetchMock);
      await instance.execute!(c.input as never, { toolCallId: `id_${c.name}`, messages: [], context: {} as never });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(String(fetchMock.mock.calls[0]![0])).toBe(`https://api.spork.run${c.path}`);
    }
  });

  it('supports sporkTools() default set, include, exclude, and includeEstimateCost', () => {
    const defaultSet = sporkTools({ apiKey: 'sk_t' });
    expect(Object.keys(defaultSet).sort()).toEqual([
      'extractJson',
      'generateImage',
      'htmlToPdf',
      'removeBackground',
      'screenshot',
      'transcribeAudio',
      'transformImage',
      'urlToMarkdown',
    ]);

    const subset = sporkTools({
      apiKey: 'sk_t',
      include: ['urlToMarkdown', 'screenshot', 'estimateCost'],
    });
    expect(Object.keys(subset).sort()).toEqual(['estimateCost', 'screenshot', 'urlToMarkdown']);

    const excluded = sporkTools({
      apiKey: 'sk_t',
      exclude: ['generateImage', 'transcribeAudio'],
    });
    expect(Object.keys(excluded)).not.toContain('generateImage');
    expect(Object.keys(excluded)).not.toContain('transcribeAudio');
    expect(Object.keys(excluded)).toHaveLength(6);
  });
});
