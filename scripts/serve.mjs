// 手元で見るための簡単なサーバー。使い方：npm run dev（ファイルを直すと、つぎの読みこみで組み立て直す）
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './content.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const PORT = +process.env.PORT || 8000, build = () => execFileSync(process.execPath, [join(ROOT, 'scripts/build.mjs')], { stdio: 'inherit' });
if (!process.argv.includes('--no-build')) build();
createServer(async (q, s) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (path === '/' && !process.argv.includes('--no-build')) try { build(); } catch { /* 誤りは画面に出ている */ }
  let f = join(ROOT, 'dist', normalize(path)); if ((await stat(f).catch(() => null))?.isDirectory()) f = join(f, 'index.html');
  try { const b = await readFile(f); s.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b); } catch { s.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('見つかりません'); }
}).listen(PORT, () => console.log(`http://localhost:${PORT}/`));
