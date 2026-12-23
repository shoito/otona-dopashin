// dist/ に1ファイルHTMLを書き出す。dist/<course>/<subject>.html と dist/index.html
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, courses, buildSubject, buildPortal } from './lib.mjs';

const out = join(ROOT, 'dist');
for (const c of courses()) {
  mkdirSync(join(out, c.id), { recursive: true });
  for (const s of c.subjects) {
    writeFileSync(join(out, c.id, `${s}.html`), buildSubject(c.id, s));
    console.log(`dist/${c.id}/${s}.html`);
  }
}
writeFileSync(join(out, 'index.html'), buildPortal());
for (const f of ['apple-touch-icon.png', 'icon-512.png', 'favicon-32.png', 'manifest.webmanifest', 'sw.js']) copyFileSync(join(ROOT, 'site', f), join(out, f));
console.log('dist/index.html');
