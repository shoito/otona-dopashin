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
copyFileSync(join(ROOT, 'site', 'apple-touch-icon.png'), join(out, 'apple-touch-icon.png'));
console.log('dist/index.html');
