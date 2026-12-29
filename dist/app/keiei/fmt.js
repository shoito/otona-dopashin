// 数字の書き方と、いくつかの図で使う棒
const num = (n, d = 0) => { const r = Math.round(n * 10 ** d) / 10 ** d; return (r < 0 ? '−' : '') + Math.abs(r).toLocaleString('ja-JP'); };
export const man = (n) => num(n) + '万円';
/** 小数1けたまでの万円 */
export const man1 = (n) => num(n, 1) + '万円';
export const plus = (n) => (Math.round(n) > 0 ? '＋' : '') + (Math.round(n) ? man(n) : '±0円');
export const yen = (n) => num(n) + '円';
export const pct = (n, d = 0) => num(n * 100, d) + '%';
export const cnt = (n, d = 0) => num(n, d);
/** 月ごとの縦の棒。0より下はだいだいの側に出る。v：[月の名前, 額か null（まだ来ていない月）]、lo〜hi は目もりの端（動かしても目もりが変わらないように、固定で渡す） */
export function cols(v, lo, hi, label) {
  const W = 340, H = 190, b = 24, t = 16, y = (n) => t + (hi - Math.max(lo, Math.min(hi, n))) / (hi - lo) * (H - t - b), w = W / v.length;
  return `<svg class="k-g" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}：${v.filter((a) => a[1] != null).map(([n, x]) => `${n} ${man(x)}`).join('、')}"><rect x="0" y="${y(0)}" width="${W}" height="${H - b - y(0)}" fill="var(--money-debt)" opacity=".5"/>${v.map(([n, x], i) => { if (x == null) return `<text x="${(i + .5) * w}" y="${H - 6}" text-anchor="middle">${n}</text>`; const a = y(Math.max(0, x)), z = y(Math.min(0, x)); return `<rect x="${i * w + w * .16}" y="${a}" width="${w * .68}" height="${Math.max(1.5, z - a)}" fill="var(--money-${x < 0 ? 'out' : 'main'})"/><text x="${(i + .5) * w}" y="${x < 0 ? Math.min(z + 14, H - b - 2) : a - 5}" text-anchor="middle" style="fill:var(--color-text);font-weight:700">${Math.round(x)}</text><text x="${(i + .5) * w}" y="${H - 6}" text-anchor="middle">${n}</text>`; }).join('')}<path d="M0 ${y(0)}H${W}" stroke="var(--color-text)" stroke-width="1.5"/></svg>`;
}
