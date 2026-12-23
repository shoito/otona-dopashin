// 説明書（docs/）の図を、アプリと同じ計算で描く。使い方：node scripts/figures.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './content.mjs';
globalThis.window = { addEventListener() {} };
const { curve } = await import('../src/app/about.js');

// GitHub の画面では tokens.css が使えないので、色をここで入れる（ライトとダーク）
const STYLE = `<style>svg{background:#fff;font-family:-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif}text{fill:#636369;font-size:11px}path{fill:none}.grid{stroke:#e2e2e7}.no{stroke:#8e8e96;stroke-width:2;stroke-dasharray:5 4}.yes{stroke:#2b50d8;stroke-width:2.5;stroke-linejoin:round}.dot{fill:#fff;stroke:#2b50d8;stroke-width:2.5}.t-yes{fill:#1d1d1f;font-weight:600}
@media (prefers-color-scheme:dark){svg{background:#1c1c1e}text{fill:#98989f}.grid{stroke:#38383a}.no{stroke:#6e6e73}.yes{stroke:#8da4ff}.dot{fill:#1c1c1e;stroke:#8da4ff}.t-yes{fill:#f5f5f7}}</style>`;
mkdirSync(join(ROOT, 'docs/img'), { recursive: true });
writeFileSync(join(ROOT, 'docs/img/forgetting.svg'), curve().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="560" ').replace('>', '>' + STYLE) + '\n');
console.log('docs/img/forgetting.svg を作りました');
