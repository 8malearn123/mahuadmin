/**
 * The sections on the public site's home page (mahu.qimmakud.com), as edited on «أقسام الموقع».
 *
 * The site keeps its own copy of these keys and defaults in src/lib/sections.ts of the mahu repo;
 * keep the two in step. A hidden section disappears from the site everywhere: its row on the home
 * page, its header and footer links, and its page, which sends visitors home.
 */
export const SECTION_KEYS = ['order', 'menu', 'branches', 'directions', 'points', 'journey', 'jobs', 'franchise'] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

export type Bilingual = { ar: string; en: string };

export interface SiteSection {
  key: SectionKey;
  visible: boolean;
  label: Bilingual;
  /** The small line under the label; only the featured row (order ahead) has one. */
  note?: Bilingual;
}

/** What each row is, for the people editing it. */
export const SECTION_INFO: Record<SectionKey, { path: string; about: string }> = {
  order: { path: '/order', about: 'الزر البارز أعلى القائمة، ويفتح الطلب المسبق' },
  menu: { path: '/menu', about: 'صفحة المنيو كاملة' },
  branches: { path: '/branches', about: 'الشبابيك الأربعة وأقربها للزائر' },
  directions: { path: '—', about: 'قائمة منسدلة بروابط الخرائط لكل شباك' },
  points: { path: '/points', about: 'بطاقة النقاط وطريقة الجمع' },
  journey: { path: '/journey', about: 'ماهو كلها في صفحة وحدة' },
  jobs: { path: '/jobs', about: 'الوظائف ونموذج التقديم' },
  franchise: { path: '/franchise', about: 'الامتياز التجاري ونموذج الاستفسار' },
};

/** The site's own wording (mahu: src/i18n/dictionaries/lobby.ts). */
const DEFAULT_LABELS: Record<SectionKey, Bilingual> = {
  order: { ar: 'اطلب مسبقاً', en: 'Order ahead' },
  menu: { ar: 'المنيو', en: 'Menu' },
  branches: { ar: 'الفروع', en: 'Branches' },
  directions: { ar: 'خذني للشباك', en: 'Take me to a window' },
  points: { ar: 'نقاط ماهو', en: 'Mahu points' },
  journey: { ar: 'رحلة ماهو كاملة', en: 'The whole Mahu journey' },
  jobs: { ar: 'وظائف', en: 'Jobs' },
  franchise: { ar: 'الامتياز التجاري', en: 'Franchise' },
};

const DEFAULT_NOTE: Bilingual = { ar: '6 دقائق وطلبك جاهز', en: "Your order's ready in 6 minutes" };

/** Off until they are switched on here. */
const HIDDEN_BY_DEFAULT: ReadonlySet<SectionKey> = new Set<SectionKey>(['jobs', 'franchise']);

export function defaultSection(key: SectionKey): SiteSection {
  return {
    key,
    visible: !HIDDEN_BY_DEFAULT.has(key),
    label: { ...DEFAULT_LABELS[key] },
    ...(key === 'order' ? { note: { ...DEFAULT_NOTE } } : {}),
  };
}

export const DEFAULT_SECTIONS: SiteSection[] = SECTION_KEYS.map(defaultSection);

export const MAX_TEXT = 60;

function text(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, MAX_TEXT);
  return trimmed || fallback;
}

function bilingual(value: unknown, fallback: Bilingual): Bilingual {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return { ar: text(v.ar, fallback.ar), en: text(v.en, fallback.en) };
}

function isKey(value: unknown): value is SectionKey {
  return typeof value === 'string' && (SECTION_KEYS as readonly string[]).includes(value);
}

/**
 * A complete, ordered list from whatever was stored or sent: unknown keys and duplicates are
 * dropped, empty names fall back to the defaults, missing sections are appended. Same rules as the site.
 */
export function normalizeSections(raw: unknown): SiteSection[] {
  const list = Array.isArray(raw) ? raw : [];
  const seen = new Set<SectionKey>();
  const out: SiteSection[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Record<string, unknown>;
    if (!isKey(entry.key) || seen.has(entry.key)) continue;
    const base = defaultSection(entry.key);
    seen.add(entry.key);
    out.push({
      key: entry.key,
      visible: typeof entry.visible === 'boolean' ? entry.visible : base.visible,
      label: bilingual(entry.label, base.label),
      ...(base.note ? { note: bilingual(entry.note, base.note) } : {}),
    });
  }
  for (const key of SECTION_KEYS) if (!seen.has(key)) out.push(defaultSection(key));
  return out;
}

export function sameSections(a: SiteSection[], b: SiteSection[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
