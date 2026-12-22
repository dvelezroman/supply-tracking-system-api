import { Logger } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const logger = new Logger('LabelLogoUtil');

/** Bundled Marea Alta logo used when LABEL_LOGO_URL is missing or unreachable. */
export const DEFAULT_LABEL_LOGO_FALLBACK = join(__dirname, '..', '..', 'assets', 'marea-alta-logo.png');

/** Official kit — white wordmark for dark PDF headers (trace report). */
export const TRACE_REPORT_LOGO_HEADER = join(
  __dirname,
  '..',
  '..',
  'assets',
  'brand',
  'marea-alta-blanco-vertical.png',
);

/** Official kit — blue wordmark for light backgrounds / watermarks (trace report). */
export const TRACE_REPORT_LOGO_WATERMARK = join(
  __dirname,
  '..',
  '..',
  'assets',
  'brand',
  'marea-alta-azul-vertical.png',
);

export async function fetchTraceReportBrandLogos(): Promise<{
  header: Buffer | null;
  watermark: Buffer | null;
}> {
  const [header, watermark] = await Promise.all([
    fetchLabelLogo(TRACE_REPORT_LOGO_HEADER, false),
    fetchLabelLogo(TRACE_REPORT_LOGO_WATERMARK, false),
  ]);
  return { header, watermark };
}

/** Bundled BitFlow logo used when BITFLOW_LOGO_URL is missing or unreachable. */
export const DEFAULT_BITFLOW_LOGO_FALLBACK = join(__dirname, '..', '..', 'assets', 'bitflow-logo.png');

export async function fetchLabelLogo(
  url?: string,
  useDefaultFallback = true,
): Promise<Buffer | null> {
  const primary = await fetchLabelLogoPrimary(url);
  if (primary) return primary;
  if (!useDefaultFallback) return null;
  return loadLogoFromFile(DEFAULT_LABEL_LOGO_FALLBACK);
}

export async function fetchBitflowLogo(url?: string): Promise<Buffer | null> {
  const primary = await fetchLabelLogoPrimary(url);
  if (primary) return primary;
  return loadLogoFromFile(DEFAULT_BITFLOW_LOGO_FALLBACK);
}

async function fetchLabelLogoPrimary(url?: string): Promise<Buffer | null> {
  const u = url?.trim();
  if (!u) return null;
  if (!/^https?:\/\//i.test(u)) {
    return loadLogoFromFile(u);
  }
  try {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 10000);
    const res = await fetch(u, { signal: ac.signal, redirect: 'follow' });
    clearTimeout(timer);
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 32 || buf.length > 8_000_000) return null;
    const contentType = res.headers.get('content-type')?.toLowerCase() ?? '';
    return normalizeLogoBuffer(buf, u, contentType);
  } catch (e) {
    logger.warn(`LABEL_LOGO_URL fetch failed: ${(e as Error).message}`);
    return null;
  }
}

async function loadLogoFromFile(pathValue: string): Promise<Buffer | null> {
  try {
    const absolute = pathValue.startsWith('/') ? pathValue : resolve(process.cwd(), pathValue);
    const buf = await readFile(absolute);
    if (buf.length < 32 || buf.length > 8_000_000) return null;
    return normalizeLogoBuffer(buf, absolute, '');
  } catch (e) {
    logger.warn(`LABEL_LOGO_URL local file load failed: ${(e as Error).message}`);
    return null;
  }
}

async function normalizeLogoBuffer(
  original: Buffer,
  sourceUrl: string,
  contentType: string,
): Promise<Buffer | null> {
  const ext = sourceUrl.split('?')[0]?.split('.').pop()?.toLowerCase() ?? '';
  const startsAsSvg = original.subarray(0, 300).toString('utf8').toLowerCase().includes('<svg');
  const isSvg = contentType.includes('image/svg') || ext === 'svg' || startsAsSvg;
  if (!isSvg) return original;

  try {
    return await sharp(original, { density: 300 }).png().toBuffer();
  } catch (e) {
    logger.warn(`LABEL_LOGO_URL svg conversion failed: ${(e as Error).message}`);
    return null;
  }
}
