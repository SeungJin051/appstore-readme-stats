import { build } from 'esbuild'
import { mkdirSync } from 'node:fs'

mkdirSync('dist', { recursive: true })

await build({
  entryPoints: ['src/action/index.ts'],
  outfile: 'dist/index.js',
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  minify: true,
  sourcemap: false,
  banner: {
    js: '// Bundled GitHub Action entrypoint for SeungJin051/appstore-readme-stats',
  },
})

console.log('Built dist/index.js')
