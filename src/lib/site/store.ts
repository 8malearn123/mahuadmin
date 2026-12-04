import 'server-only';
import { get, put } from '@vercel/blob';
import { PUBLIC_SITE_URL } from '@/lib/config';
import { DEFAULT_SECTIONS, normalizeSections, type SiteSection } from './sections';

/*
 * Where «أقسام الموقع» is kept: one private JSON file in the Vercel Blob store that this project and
 * the public site (mahu) are both connected to. Vercel adds BLOB_READ_WRITE_TOKEN to both when the
 * store is connected; nothing to copy by hand. The site reads the same file (mahu: src/lib/sections.server.ts).
 */
const PATH = 'site/sections.json';

/** Where the public site lives, for asking it to refresh after a save. */
const SITE_URL = process.env.MAHU_SITE_URL || (PUBLIC_SITE_URL.startsWith('http') ? PUBLIC_SITE_URL : 'https://mahu.qimmakud.com');

export interface StoredSiteSections {
  sections: SiteSection[];
  /** Whether a storage is connected at all; without one, changes can't be saved. */
  connected: boolean;
  savedAt: number | null;
  savedBy: string | null;
}

export function storeConnected(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export async function loadSiteSections(): Promise<StoredSiteSections> {
  const empty: StoredSiteSections = { sections: DEFAULT_SECTIONS, connected: storeConnected(), savedAt: null, savedBy: null };
  if (!empty.connected) return empty;
  const result = await get(PATH, { access: 'private', useCache: false });
  if (!result || result.statusCode !== 200) return empty;
  const data = (await new Response(result.stream).json()) as Record<string, unknown> | null;
  return {
    sections: normalizeSections(data?.sections),
    connected: true,
    savedAt: typeof data?.savedAt === 'number' ? data.savedAt : null,
    savedBy: typeof data?.savedBy === 'string' ? data.savedBy : null,
  };
}

export async function saveSiteSections(sections: SiteSection[], savedBy: string): Promise<number> {
  const savedAt = Date.now();
  await put(PATH, JSON.stringify({ version: 1, sections, savedAt, savedBy }), {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  });
  return savedAt;
}

/**
 * Asks the site to show the saved list now rather than at its next 5-minute refresh. The site
 * re-reads storage itself, so this carries nothing. Returns whether it answered.
 */
export async function refreshSite(): Promise<boolean> {
  try {
    const res = await fetch(new URL('/api/site-sections', SITE_URL), { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(8000) });
    return res.ok;
  } catch {
    return false;
  }
}
