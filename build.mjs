// Builds dist/havesome-factories.js: one readable ES module, images included, with a single top-level name.
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url)),
  { version } = JSON.parse(readFileSync(at('package.json'), 'utf8'));
await build({
  entryPoints: [at('src/index.js')],
  outfile: at('dist/havesome-factories.js'),
  bundle: true,
  format: 'iife',
  globalName: 'HavesomeFactories',
  target: 'es2022',
  charset: 'utf8',
  legalComments: 'none',
  loader: { '.webp': 'dataurl' },
  define: { __VERSION__: JSON.stringify(version) },
  banner: {
    js: `// havesome-factories ${version}, MIT, https://github.com/Zacaria/havesome-factories\n// Built from src/: do not edit, change the version instead.`,
  },
  footer: { js: 'HavesomeFactories = HavesomeFactories.default;\nexport { HavesomeFactories };' },
});
