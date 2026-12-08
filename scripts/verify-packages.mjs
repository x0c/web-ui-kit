import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const [tokens, ui] = process.argv.slice(2).map((arg) => resolve(arg))
if (!tokens || !ui) throw new Error('Pass the packed tokens and UI tarball paths')
const root = new URL('../', import.meta.url)
const version = (name) => JSON.parse(readFileSync(new URL(`node_modules/${name}/package.json`, root))).version
const consumer = mkdtempSync(join(tmpdir(), 'web-ui-kit-consumer-'))

function run(file, args) {
  const result = spawnSync(file, args, { cwd: consumer, stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`${file} failed (${result.status ?? result.signal})`)
}

try {
  writeFileSync(join(consumer, 'package.json'), JSON.stringify({
    private: true,
    type: 'module',
    dependencies: {
      '@x0c/tokens': `file:${tokens}`,
      '@x0c/ui': `file:${ui}`,
      react: version('react'),
      'react-dom': version('react-dom'),
      'lucide-react': version('lucide-react'),
      tailwindcss: version('tailwindcss'),
    },
  }))
  run('npm', ['install', '--no-audit', '--no-fund'])
  writeFileSync(join(consumer, 'verify.mjs'), `
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Button, Notice } from '@x0c/ui'

for (const [tone, role] of [['error', 'alert'], ['success', 'status'], ['warning', 'status'], ['info', 'status']]) {
  const markup = renderToStaticMarkup(createElement(Notice, { tone }, tone))
  assert.ok(markup.includes(\`role="\${role}"\`), \`Unexpected Notice role for \${tone}: \${markup}\`)
}
assert.match(renderToStaticMarkup(createElement(Button, {}, 'Continue')), /<button[^>]*>Continue<\\/button>/)
const css = (specifier) => readFileSync(new URL(import.meta.resolve(specifier)), 'utf8')
const tokensCss = css('@x0c/tokens/tokens.css')
assert.match(tokensCss, /--background:/)
const themeCss = css('@x0c/tokens/theme.css')
assert.match(themeCss, /--color-background:/)
assert.match(themeCss, /scrollbar-gutter:\\s*stable;/)
assert.match(themeCss, /html\\s+body\\[data-scroll-locked\\]/)
assert.match(css('@x0c/ui/styles.css'), /theme\\.css/)
assert.ok(css('@x0c/ui/fonts.css').length > 0)

// Verify dark theme custom properties stay identical between @media and [data-theme="dark"]
const mediaDarkMatch = tokensCss.match(/@media \\(prefers-color-scheme: dark\\)\\s*\\{\\s*:root:not\\(\\[data-theme="light"\\]\\)\\s*\\{([\\s\\S]*?)\\}\\s*\\}/)
const attrDarkMatch = tokensCss.match(/:root\\[data-theme="dark"\\]\\s*\\{([\\s\\S]*?)\\}/)
assert.ok(mediaDarkMatch && attrDarkMatch, 'Expected both dark theme token blocks in tokens.css')
const normalizeBlock = (block) => block.split('\\n').map((line) => line.trim()).filter(Boolean).sort().join('\\n')
assert.equal(normalizeBlock(mediaDarkMatch[1]), normalizeBlock(attrDarkMatch[1]), 'Dark theme token blocks diverged in tokens.css')

// Verify subpath exports resolve cleanly
const dt = await import('@x0c/ui/data-table')
const cp = await import('@x0c/ui/command-palette')
const otp = await import('@x0c/ui/otp')
const cli = await import('@x0c/ui/client')
assert.equal(typeof dt.DataTable, 'function')
assert.equal(typeof cp.CommandPalette, 'function')
assert.equal(typeof otp.InputOTP, 'function')
assert.equal(typeof cli.createAdminClient, 'function')
console.log('Installed tarballs: React rendering, Notice roles, dark token parity, subpath exports and CSS exports verified.')
`)
  run(process.execPath, ['verify.mjs'])
} finally {
  rmSync(consumer, { recursive: true, force: true })
}
