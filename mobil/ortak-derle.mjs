import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { build } from 'esbuild';

const yol = (y) => fileURLToPath(new URL(y, import.meta.url));

/** Ortak kuralları sunucunun kullanacağı tek dosyaya derler. */
export async function derle() {
  const { outputFiles } = await build({
    absWorkingDir: yol('.'), entryPoints: ['src/sunucu/ortak.ts'], bundle: true, write: false, format: 'esm', platform: 'node', target: 'node20', charset: 'utf8', legalComments: 'none',
    banner: { js: '// mobil/src içinden derlenmiştir; elle değiştirmeyiniz. Güncellemek için: cd mobil && npm run ortak' },
  });
  return outputFiles[0].text;
}
if (process.argv[1] === yol('ortak-derle.mjs')) void derle().then((kod) => writeFile(yol('../api/ortak.js'), kod));
