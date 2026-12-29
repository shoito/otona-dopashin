// 記録の書き出しと読みこみ。文字列（コード）かファイルで、ほかの端末に渡す
import { repair } from './state.js';
import { fromLegacy } from './legacy.js';

const toB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pipe = async (u8, stream) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer());

/** 記録をコードにする（途中のセッションと、「自分の数字を読む」に入れた数字は入れない） */
export async function encode(state) {
  const u8 = new TextEncoder().encode(JSON.stringify({ ...state, cur: null, mine: {} }));
  return typeof CompressionStream === 'function' ? 'OTONA3:' + toB64(await pipe(u8, new CompressionStream('gzip'))) : 'OTONA3J:' + toB64(u8);
}
/**
 * コードかファイルの中身を読む。以前の版で書き出したものも読める
 * @returns {Promise<import('./state.js').State>} 読めないときは例外
 */
export async function decode(text, exists) {
  const t = String(text).trim(), code = t.replace(/\s+/g, '');
  const gz = async s => JSON.parse(new TextDecoder().decode(await pipe(fromB64(s), new DecompressionStream('gzip'))));
  const js = s => JSON.parse(new TextDecoder().decode(fromB64(s)));
  let o;
  if (code.startsWith('OTONA3:')) o = await gz(code.slice(7));
  else if (code.startsWith('OTONA3J:')) o = js(code.slice(8));
  else if (code.startsWith('OTONA2:')) o = await gz(code.slice(7));
  else if (code.startsWith('OTONA2J:')) o = js(code.slice(8));
  else o = JSON.parse(t);
  if (o && o.v === 3 && o.cards) return repair(o);
  if (o && o.v === 2 && o.data) { const s = fromLegacy(o.data, exists); if (s.from) return s; }
  throw new Error('読める記録がない');
}
