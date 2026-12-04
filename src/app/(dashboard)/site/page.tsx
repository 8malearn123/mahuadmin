import type { Metadata } from 'next';
import { SiteSectionsScreen } from '@/features/site/SiteSectionsScreen';
import { requireView } from '@/lib/auth/dal';
import { loadSiteSections, storeConnected, type StoredSiteSections } from '@/lib/site/store';
import { DEFAULT_SECTIONS } from '@/lib/site/sections';
import { VIEWS } from '@/lib/views';

export const metadata: Metadata = { title: VIEWS.site.title };

export default async function SitePage() {
  await requireView('site');
  let stored: StoredSiteSections;
  let loadFailed = false;
  try {
    stored = await loadSiteSections();
  } catch {
    // Storage is connected but didn't answer: show the defaults, and keep saving off so a stale list
    // can't overwrite what is live.
    stored = { sections: DEFAULT_SECTIONS, connected: storeConnected(), savedAt: null, savedBy: null };
    loadFailed = true;
  }
  return <SiteSectionsScreen initial={stored} loadFailed={loadFailed} />;
}
