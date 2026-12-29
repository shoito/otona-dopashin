// 動かす図を、画面に取りつける。つまみや選択の状態は、アプリを開いている間だけ持つ
import { $, $$ } from '../ui.js';
import { labOf } from './labs.js';

const held = new Map();
/** @param {Element} el @param {string} id 単元 */
export function mountLab(el, id) {
  const L = labOf(id); if (!held.has(id)) held.set(id, L.init());
  const s = held.get(id);
  el.classList.add('kk');
  el.innerHTML = `${L.goals ? '<div data-aims></div>' : ''}<div class="k-lab k-stack">${L.sliders ? `<div data-big aria-live="polite"></div><div>${L.sliders(s)}</div>` : ''}<div data-out class="k-stack"></div></div>`;
  const out = $('[data-out]', el);
  const paint = (to) => {
    out.innerHTML = L.draw(s);
    if (L.sliders && out.firstElementChild?.classList.contains('k-big')) $('[data-big]', el).replaceChildren(out.firstElementChild);
    if (L.goals) { $('[data-aims]', el).innerHTML = L.aims(s); $$('[data-hint]', el).forEach((b) => b.addEventListener('click', () => { s._h = +b.dataset.hint; paint(); })); }
    $$('[data-set]', out).forEach((b) => b.addEventListener('click', () => {
      const top = id === 'link' && b.dataset.set === 'next', next = L.set(s, b.dataset.set); paint(next === undefined ? b.dataset.set : next);
      if (top) out.scrollIntoView({ block: 'start' });
    }));
    // 描き直すと押したボタンが入れかわるので、キーボードの位置を戻す
    if (to) $$('[data-set]', out).find((b) => b.dataset.set === to && !b.disabled)?.focus({ preventScroll: true });
  };
  $$('[data-k]', el).forEach((e) => e.addEventListener('input', () => { s[e.dataset.k] = +e.value; s._t = 1; $(`#v-${e.dataset.k}`, el).textContent = L.text[e.dataset.k](e.value); paint(); }));
  $$('[data-sw]', el).forEach((e) => e.addEventListener('click', () => { const k = e.dataset.sw; s[k] = s[k] ? 0 : 1; s._t = 1; e.setAttribute('aria-pressed', !!s[k]); paint(); }));
  paint();
}
