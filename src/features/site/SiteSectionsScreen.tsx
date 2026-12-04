'use client';

import { useState, useTransition, type ReactNode } from 'react';
import { longDate, clockTime } from '@/lib/format';
import {
  MAX_TEXT,
  SECTION_INFO,
  defaultSection,
  sameSections,
  type Bilingual,
  type SectionKey,
  type SiteSection,
} from '@/lib/site/sections';
import type { StoredSiteSections } from '@/lib/site/store';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Notice } from '@/ui/Notice';
import { Segmented } from '@/ui/Segmented';
import { Spacer } from '@/ui/Spacer';
import { TextField } from '@/ui/TextField';
import { Toggle } from '@/ui/Toggle';
import { cx } from '@/ui/cx';
import { saveSiteSectionsAction } from './actions';
import styles from './site.module.css';

type Lang = 'عربي' | 'English';
const LANGS: readonly Lang[] = ['عربي', 'English'];

type Status = { tone: 'ok' | 'warn' | 'bad'; text: string } | null;

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * «أقسام الموقع»: the list on the public site's home page. Each section can be shown or hidden,
 * renamed (Arabic and English) and moved up or down; the preview shows the list as visitors will
 * see it. Nothing reaches the site until «حفظ ونشر».
 */
export function SiteSectionsScreen({ initial, loadFailed }: { initial: StoredSiteSections; loadFailed: boolean }) {
  const [saved, setSaved] = useState(initial.sections);
  const [draft, setDraft] = useState(initial.sections);
  const [meta, setMeta] = useState({ savedAt: initial.savedAt, savedBy: initial.savedBy });
  const [open, setOpen] = useState<SectionKey | null>(null);
  const [lang, setLang] = useState<Lang>('عربي');
  const [status, setStatus] = useState<Status>(null);
  const [pending, startTransition] = useTransition();

  const dirty = !sameSections(draft, saved);
  const canSave = initial.connected && !loadFailed;
  const shown = draft.filter((s) => s.visible).length;

  function update(key: SectionKey, change: (s: SiteSection) => SiteSection) {
    setDraft((list) => list.map((s) => (s.key === key ? change(s) : s)));
    setStatus(null);
  }

  function reorder(index: number, delta: number) {
    setDraft((list) => move(list, index, index + delta));
    setStatus(null);
  }

  function save() {
    if (!dirty || pending || !canSave) return;
    startTransition(async () => {
      const result = await saveSiteSectionsAction(draft);
      if (!result.ok) {
        setStatus({ tone: 'bad', text: result.error });
        return;
      }
      setSaved(result.sections);
      setDraft(result.sections);
      setMeta({ savedAt: result.savedAt, savedBy: result.savedBy });
      setStatus(
        result.siteRefreshed
          ? { tone: 'ok', text: 'حُفظت التعديلات وظهرت على الموقع.' }
          : { tone: 'warn', text: 'حُفظت التعديلات. الموقع ما ردّ الحين، فبتظهر خلال 5 دقائق.' },
      );
    });
  }

  return (
    <div className={styles.screen}>
      {!initial.connected && (
        <Notice tone="warn">
          التخزين غير مربوط بعد بالموقع واللوحة. تقدر تجرّب التعديلات وتشوف المعاينة، لكن الحفظ يشتغل بعد ربط مساحة
          التخزين. الموقع الحين يعرض الأقسام الافتراضية: كلها ظاهرة ما عدا الوظائف والامتياز التجاري.
        </Notice>
      )}
      {loadFailed && <Notice tone="bad">تعذّر قراءة الأقسام المحفوظة الآن، فالحفظ موقوف حتى لا تُستبدل. حدّث الصفحة بعد لحظات.</Notice>}

      <div className={styles.layout}>
        <Card pad="none" className={styles.editor}>
          <div className={styles.head}>
            <div className={styles.headText}>
              <h2 className={styles.title}>القائمة في الصفحة الرئيسية</h2>
              <span className={styles.sub}>
                القسم المخفي يختفي من القائمة والهيدر والفوتر، وصفحته تحوّل الزائر للرئيسية.
              </span>
            </div>
            <Spacer />
            <span className={styles.count}>
              {shown} ظاهر من {draft.length}
            </span>
          </div>

          <ol className={styles.list}>
            {draft.map((section, index) => {
              const info = SECTION_INFO[section.key];
              const editing = open === section.key;
              const base = defaultSection(section.key);
              return (
                <li key={section.key} className={cx(styles.row, !section.visible && styles.off, editing && styles.editing)}>
                  <div className={styles.rowMain}>
                    <div className={styles.order}>
                      <button
                        type="button"
                        className={styles.arrow}
                        aria-label={`انقل «${section.label.ar}» لأعلى`}
                        disabled={index === 0}
                        onClick={() => reorder(index, -1)}
                      >
                        <Chevron up />
                      </button>
                      <span className={styles.position}>{index + 1}</span>
                      <button
                        type="button"
                        className={styles.arrow}
                        aria-label={`انقل «${section.label.ar}» لأسفل`}
                        disabled={index === draft.length - 1}
                        onClick={() => reorder(index, 1)}
                      >
                        <Chevron />
                      </button>
                    </div>

                    <div className={styles.names}>
                      <span className={styles.nameAr}>
                        {section.label.ar}
                        {section.key === 'order' && <span className={styles.featured}>بارز</span>}
                        {!section.visible && <span className={styles.hiddenTag}>مخفي</span>}
                      </span>
                      <span className={styles.nameEn} dir="ltr">
                        {section.label.en}
                      </span>
                      <span className={styles.about}>
                        {info.about}
                        {info.path !== '—' && (
                          <>
                            {' · '}
                            <span dir="ltr" className={styles.path}>
                              {info.path}
                            </span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className={styles.controls}>
                      <Toggle
                        on={section.visible}
                        label={section.visible ? 'ظاهر' : 'مخفي'}
                        name={`إظهار «${section.label.ar}» في الموقع`}
                        onToggle={() => update(section.key, (s) => ({ ...s, visible: !s.visible }))}
                      />
                      <button
                        type="button"
                        className={styles.editButton}
                        aria-expanded={editing}
                        onClick={() => setOpen(editing ? null : section.key)}
                      >
                        {editing ? 'إغلاق' : 'تعديل'}
                      </button>
                    </div>
                  </div>

                  {editing && (
                    <div className={styles.fields}>
                      <NameFields
                        label="الاسم"
                        value={section.label}
                        base={base.label}
                        onChange={(label) => update(section.key, (s) => ({ ...s, label }))}
                      />
                      {section.note && base.note && (
                        <NameFields
                          label="السطر الصغير"
                          value={section.note}
                          base={base.note}
                          onChange={(note) => update(section.key, (s) => ({ ...s, note }))}
                        />
                      )}
                      {(section.label.ar !== base.label.ar ||
                        section.label.en !== base.label.en ||
                        (section.note && base.note && (section.note.ar !== base.note.ar || section.note.en !== base.note.en))) && (
                        <button
                          type="button"
                          className={styles.resetName}
                          onClick={() => update(section.key, (s) => ({ ...base, visible: s.visible }))}
                        >
                          رجّع الأسماء الأصلية
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          <div className={styles.foot}>
            <span className={styles.saveState}>
              {dirty ? (
                <span className={styles.unsaved}>فيه تعديلات ما انحفظت</span>
              ) : meta.savedAt ? (
                <>
                  آخر حفظ {longDate(meta.savedAt)} · {clockTime(meta.savedAt)}
                  {meta.savedBy ? ` · ${meta.savedBy}` : ''}
                </>
              ) : (
                'القائمة الافتراضية، ما انحفظ عليها شي بعد'
              )}
            </span>
            <Spacer />
            {dirty && (
              <Button
                variant="ghost"
                onClick={() => {
                  setDraft(saved);
                  setStatus(null);
                }}
              >
                تراجع
              </Button>
            )}
            <Button variant="primary" pad={20} inactive={!dirty || pending || !canSave} onClick={save}>
              {pending ? 'جاري الحفظ…' : 'حفظ ونشر'}
            </Button>
          </div>
          {status && (
            <div className={styles.status}>
              <Notice tone={status.tone}>{status.text}</Notice>
            </div>
          )}
        </Card>

        <Card pad="none" className={styles.previewCard}>
          <div className={styles.previewHead}>
            <h2 className={styles.title}>معاينة</h2>
            <Spacer />
            <Segmented label="لغة المعاينة" options={LANGS} value={lang} onChange={setLang} surface="inset" />
          </div>
          <Preview sections={draft} en={lang === 'English'} />
          <span className={styles.previewNote}>كذا تطلع القائمة للزائر بعد الحفظ.</span>
        </Card>
      </div>
    </div>
  );
}

function NameFields({
  label,
  value,
  base,
  onChange,
}: {
  label: string;
  value: Bilingual;
  base: Bilingual;
  onChange: (value: Bilingual) => void;
}) {
  return (
    <div className={styles.fieldPair}>
      <TextField
        label={`${label} بالعربي`}
        value={value.ar}
        maxLength={MAX_TEXT}
        placeholder={base.ar}
        onCard
        onChange={(e) => onChange({ ...value, ar: e.target.value })}
        onBlur={(e) => onChange({ ...value, ar: e.target.value.trim() || base.ar })}
      />
      <TextField
        label={`${label} بالإنجليزي`}
        value={value.en}
        maxLength={MAX_TEXT}
        placeholder={base.en}
        ltr
        dir="ltr"
        onCard
        onChange={(e) => onChange({ ...value, en: e.target.value })}
        onBlur={(e) => onChange({ ...value, en: e.target.value.trim() || base.en })}
      />
    </div>
  );
}

/** The site's list (mahu: src/features/lobby/Hub.tsx), drawn small: pills on the dark lobby. */
function Preview({ sections, en }: { sections: SiteSection[]; en: boolean }) {
  const visible = sections.filter((s) => s.visible);
  return (
    <div className={styles.phone} dir={en ? 'ltr' : 'rtl'} lang={en ? 'en' : 'ar'}>
      <ul className={styles.pills}>
        {visible.map((s) =>
          s.key === 'order' ? (
            <li key={s.key} className={cx(styles.pill, styles.pillFeatured)}>
              <span className={styles.pillIcon}>{ICONS.order}</span>
              <span className={styles.pillText}>
                <strong>{en ? s.label.en : s.label.ar}</strong>
                {s.note && <small>{en ? s.note.en : s.note.ar}</small>}
              </span>
              <span className={styles.pillArrow}>{en ? '→' : '←'}</span>
            </li>
          ) : (
            <li key={s.key} className={styles.pill}>
              <span className={cx(styles.pillIcon, styles.pillIconBrand)}>{ICONS[s.key]}</span>
              <span className={styles.pillText}>{en ? s.label.en : s.label.ar}</span>
              <span className={styles.pillArrow}>{s.key === 'directions' ? '⌄' : en ? '→' : '←'}</span>
            </li>
          ),
        )}
        {visible.length === 0 && <li className={styles.emptyPreview}>{en ? 'No sections shown' : 'ما فيه أقسام ظاهرة'}</li>}
      </ul>
      <div className={cx(styles.pill, styles.pillHome)}>
        <span className={styles.pillArrow}>⌃</span>
        {en ? 'Home' : 'الصفحة الرئيسية'}
      </div>
    </div>
  );
}

function Chevron({ up = false }: { up?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style={up ? { transform: 'rotate(180deg)' } : undefined}>
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function icon(d: string): ReactNode {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Rough stand-ins for the site's icons, enough to tell the rows apart. */
const ICONS: Record<SectionKey, ReactNode> = {
  order: icon('M6 8h12l-1 12H7L6 8zM9 8a3 3 0 0 1 6 0'),
  menu: icon('M7 4h10l-1 3H8L7 4zM8 7l1 13h6l1-13M9 11h6'),
  branches: icon('M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10zM12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'),
  directions: icon('M5 16v-4l2-5h10l2 5v4H5zM5 12h14M7 16v2M17 16v2M8 14h.01M16 14h.01'),
  points: icon('M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-1.5-3-5-3-5-1s3 1 5 1c2 0 5 0 5-1s-3.5-2-5 1'),
  journey: icon('M3 17c2 0 2-1.5 4-1.5S9 17 11 17s2-1.5 4-1.5 2 1.5 4 1.5M8 13a4 4 0 0 1 8 0M12 5v2M6 7l1.5 1.5M18 7l-1.5 1.5'),
  jobs: icon('M4 8h16v11H4zM9 8V6h6v2M4 13h16'),
  franchise: icon('M4 10l1-5h14l1 5M5 10v10h14V10M4 10h16M10 20v-5h4v5'),
};
