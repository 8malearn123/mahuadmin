'use server';

import { refresh } from 'next/cache';
import { audit } from '@/lib/auth/audit';
import { requireCaller } from '@/lib/auth/dal';
import { canOpenView, ROLES } from '@/lib/roles';
import { normalizeSections, SECTION_KEYS, type SiteSection } from '@/lib/site/sections';
import { refreshSite, saveSiteSections, storeConnected } from '@/lib/site/store';

export type SaveSiteResult =
  | { ok: true; savedAt: number; savedBy: string; sections: SiteSection[]; siteRefreshed: boolean }
  | { ok: false; error: string };

/** Saves the home-page sections and asks the public site to show them right away. */
export async function saveSiteSectionsAction(input: unknown): Promise<SaveSiteResult> {
  const { db, user } = await requireCaller();
  if (!canOpenView(ROLES[user.role], 'site')) return { ok: false, error: 'ليست لديك صلاحية تعديل أقسام الموقع.' };
  if (!storeConnected()) return { ok: false, error: 'التخزين غير مربوط بعد، فما تنحفظ التعديلات.' };

  const raw = Array.isArray(input) ? input : [];
  if (raw.length !== SECTION_KEYS.length) return { ok: false, error: 'القائمة ناقصة. حدّث الصفحة وحاول مرة ثانية.' };
  const sections = normalizeSections(raw);

  let savedAt: number;
  try {
    savedAt = await saveSiteSections(sections, user.name);
  } catch {
    return { ok: false, error: 'تعذّر الحفظ الآن. حاول مرة ثانية بعد لحظات.' };
  }

  const shown = sections.filter((s) => s.visible).length;
  audit(db, user.name, `عدّل أقسام الموقع (${shown} ظاهرة من ${sections.length})`, savedAt);
  const siteRefreshed = await refreshSite();
  refresh();
  return { ok: true, savedAt, savedBy: user.name, sections, siteRefreshed };
}
