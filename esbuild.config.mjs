import * as esbuild from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'fs'

const isWatch = process.argv.includes('--watch')

function buildUIHtml(js) {
  const css = readFileSync('src/ui/ui.css', 'utf8')
  let html = readFileSync('src/ui/ui.html', 'utf8')
  html = html.replace('</head>', `<style>\n${css}\n</style>\n</head>`)
  html = html.replace('</body>', `<script>\n${js}\n</script>\n</body>`)
  mkdirSync('dist', { recursive: true })
  writeFileSync('dist/ui.html', html)
}

const uiPlugin = {
  name: 'ui-html-assembler',
  setup(build) {
    build.onEnd(result => {
      if (result.outputFiles?.[0]) buildUIHtml(result.outputFiles[0].text)
    })
  },
}

if (isWatch) {
  const codeCtx = await esbuild.context({
    entryPoints: ['src/code.ts'],
    bundle: true,
    outfile: 'dist/code.js',
    format: 'iife',
    target: 'es2016', // Figma sandbox V8 predates ?? and ?. (ES2020)
  })
  const uiCtx = await esbuild.context({
    entryPoints: ['src/ui/ui.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2020',
    plugins: [uiPlugin],
  })
  await Promise.all([codeCtx.watch(), uiCtx.watch()])
  console.log('Watching...')
} else {
  mkdirSync('dist', { recursive: true })

  await esbuild.build({
    entryPoints: ['src/code.ts'],
    bundle: true,
    outfile: 'dist/code.js',
    format: 'iife',
    target: 'es2016', // Figma sandbox V8 predates ?? and ?. (ES2020)
  })

  const uiResult = await esbuild.build({
    entryPoints: ['src/ui/ui.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2020',
  })
  buildUIHtml(uiResult.outputFiles[0].text)

  console.log('Build → dist/code.js + dist/ui.html')
}
