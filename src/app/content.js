// 教材の読みこみ。目次（catalog）は最初に、本文はテーマごとに必要になったときに読む
import { plain } from './ui.js';

export let catalog = null;
/** @type {import('./plan.js').Book} */
export const book = { themes: {}, has: id => unitOf.has(id), long: id => long.has(id) };
const long = new Set(), unitOf = new Map(), loaded = new Map(), waiting = new Map();

const get = async path => { const r = await fetch(path); if (!r.ok) throw new Error(`${path} ${r.status}`); return r.json(); };

export async function loadCatalog() {
  catalog = await get('data/catalog.json');
  for (const [t, T] of Object.entries(catalog.themes)) {
    T.id = t; T.units = [];
    for (const ch of T.ch) ch.units = ch.units.map(([u, name, cards]) => {
      const U = { id: `${t}/${u}`, key: u, name, theme: t, ch: ch.id, cards: cards.map(c => `${t}/${c}`) };
      for (const c of U.cards) unitOf.set(c, U);
      T.units.push(U); return U;
    });
    for (const c of T.long) long.add(`${t}/${c}`);
    T.cards = T.units.flatMap(U => U.cards); book.themes[t] = { units: T.units };
  }
}
export const themes = () => catalog.courses.flatMap(c => c.themes);
export const theme = id => catalog.themes[id];
export const unitOfCard = id => unitOf.get(id);
export const unit = id => theme(id.split('/')[0])?.units.find(u => u.id === id);
export const cardExists = id => unitOf.has(id);

/** テーマの本文を読む */
export function loadTheme(id) {
  if (loaded.has(id)) return Promise.resolve(loaded.get(id));
  if (!waiting.has(id)) waiting.set(id, get(`data/${id}.json`).then(d => {
    d.cards = new Map(); for (const [u, U] of Object.entries(d.units)) for (const k of U.k) d.cards.set(`${id}/${k.id}`, { ...k, unit: `${id}/${u}`, theme: id });
    loaded.set(id, d); return d;
  }).finally(() => waiting.delete(id)));
  return waiting.get(id);
}
/** 読みこみずみのテーマの本文 */
export const data = id => loaded.get(id);
export const card = id => loaded.get(id.split('/')[0])?.cards.get(id);
export const lesson = id => { const [t, u] = id.split('/'); return loaded.get(t)?.units[u]; };

/** 図 */
export const figure = (theme, f) => f && data(theme).figs[f[0]] ? `<figure class="fig">${data(theme).figs[f[0]]}${f[1] ? `<figcaption>${f[1].replace(/&/g, '&amp;').replace(/</g, '&lt;')}</figcaption>` : ''}</figure>` : '';

// ---------- 文章の中の用語 ----------
const patterns = new Map();
/** 文章に出てくる用語を、押すと説明が出るようにする（1つの用語は最初の1回だけ）。button 要素は途中で行が変わらないので使わない @param {Set<number>} seen */
export function withTerms(theme, text, seen = new Set()) {
  const T = data(theme).terms; if (!T.length) return text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  if (!patterns.has(theme)) {
    const re = T.map(([t], i) => [t, i]).filter(([t]) => t.length > 1).sort((a, b) => b[0].length - a[0].length);
    const body = re.map(([t]) => { const s = [...t].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\u200b?'); return /^[A-Za-z0-9]/.test(t) ? `(?<![A-Za-z0-9])${s}(?![A-Za-z0-9])` : s; }).join('|');
    patterns.set(theme, [new RegExp(body, 'g'), new Map(T.map(([t], i) => [t, i]))]);
  }
  const [re, idx] = patterns.get(theme), e = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); let out = '', at = 0;
  for (const m of text.matchAll(re)) {
    const i = idx.get(plain(m[0])); if (i === undefined || seen.has(i)) continue;
    seen.add(i); out += e(text.slice(at, m.index)) + `<span class="term" role="button" tabindex="0" data-term="${theme}:${i}">${e(m[0])}</span>`; at = m.index + m[0].length;
  }
  return out + e(text.slice(at));
}
