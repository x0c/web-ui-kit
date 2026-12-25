import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as ui from '../dist/index.js'
import * as dt from '../dist/data-table.js'
import * as cp from '../dist/command-palette.js'
import * as otp from '../dist/otp.js'
import * as cli from '../dist/client.js'

describe('@x0c/ui subpath exports & tokens parity', () => {
  it('exposes all subpath entry points cleanly', () => {
    assert.equal(typeof dt.DataTable, 'function')
    assert.equal(typeof dt.DataTableColumnHeader, 'function')
    assert.equal(typeof cp.CommandPalette, 'function')
    assert.equal(typeof otp.InputOTP, 'function')
    assert.equal(typeof cli.createAdminClient, 'function')
    assert.equal(typeof cli.AdminApiError, 'function')
  })

  it('keeps dark theme custom properties identical in @media and [data-theme="dark"]', () => {
    const tokensCss = readFileSync(new URL('../dist/tokens.css', import.meta.url), 'utf8')
    const mediaMatch = tokensCss.match(
      /@media \(prefers-color-scheme: dark\)\s*\{\s*:root:not\(\[data-theme="light"\]\)\s*\{([\s\S]*?)\}\s*\}/,
    )
    const attrMatch = tokensCss.match(/:root\[data-theme="dark"\]\s*\{([\s\S]*?)\}/)
    assert.ok(mediaMatch && attrMatch, 'Expected both dark theme token blocks')
    const norm = (block) => block.split('\n').map((l) => l.trim()).filter(Boolean).sort().join('\n')
    assert.equal(norm(mediaMatch[1]), norm(attrMatch[1]))
  })

  it('ships fundamental browser UX CSS baselines in dist/theme.css', () => {
    const themeCss = readFileSync(new URL('../dist/theme.css', import.meta.url), 'utf8')
    assert.match(themeCss, /scrollbar-gutter:\s*stable;/)
    assert.match(themeCss, /html\s+body\[data-scroll-locked\]/)
    assert.match(themeCss, /scroll-padding-top:/)
    assert.match(themeCss, /font-synthesis-weight:\s*none;/)
    assert.match(themeCss, /overflow-wrap:\s*break-word;/)
    assert.match(themeCss, /touch-action:\s*manipulation;/)
    assert.match(themeCss, /-webkit-tap-highlight-color:\s*transparent;/)
    assert.match(themeCss, /overscroll-behavior-x:\s*none;/)
    assert.match(themeCss, /button:not\(:disabled\)/)
    assert.match(themeCss, /input:-webkit-autofill/)
    assert.match(themeCss, /::-webkit-search-cancel-button/)
    assert.match(themeCss, /@media \(prefers-reduced-motion: reduce\)/)
  })
})

describe('createAdminClient', () => {
  it('sets application/json for JSON bodies and skips it for FormData/Blob/URLSearchParams', async () => {
    const calls = []
    const mockFetch = async (url, init) => {
      calls.push({ url, init })
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }
    const client = ui.createAdminClient({ baseUrl: '/admin/', fetch: mockFetch })

    await client.post('/items', { name: 'a' })
    assert.equal(calls[0].url, '/admin/items')
    assert.equal(new Headers(calls[0].init.headers).get('Content-Type'), 'application/json')

    const fd = new FormData()
    fd.set('file', 'hello')
    await client.request('/upload', { method: 'POST', body: fd })
    assert.equal(new Headers(calls[1].init.headers).get('Content-Type'), null)

    const usp = new URLSearchParams({ a: '1' })
    await client.request('/form', { method: 'POST', body: usp })
    assert.equal(new Headers(calls[2].init.headers).get('Content-Type'), null)

    const blob = new Blob(['abc'], { type: 'text/plain' })
    await client.request('/blob', { method: 'POST', body: blob })
    assert.equal(new Headers(calls[3].init.headers).get('Content-Type'), null)
  })

  it('forwards AbortSignal, handles 204, calls onUnauthorized on 401, and parses AdminApiError', async () => {
    const ac = new AbortController()
    let seenSignal
    let unauthorizedCount = 0

    const mockFetch = async (url, init) => {
      seenSignal = init.signal
      if (String(url).endsWith('/empty')) return new Response(null, { status: 204 })
      if (String(url).endsWith('/unauth')) {
        return new Response(JSON.stringify({ error: 'Session expired', code: 'SESSION_EXPIRED' }), { status: 401 })
      }
      return new Response(JSON.stringify({ message: 'Bad input' }), { status: 400 })
    }

    const client = ui.createAdminClient({
      fetch: mockFetch,
      onUnauthorized: () => { unauthorizedCount += 1 },
    })

    const emptyRes = await client.del('/empty', { signal: ac.signal })
    assert.equal(emptyRes, undefined)
    assert.equal(seenSignal, ac.signal)

    await assert.rejects(
      () => client.get('/unauth'),
      (err) => err instanceof ui.AdminApiError && err.status === 401 && err.message === 'Session expired' && err.code === 'SESSION_EXPIRED',
    )
    assert.equal(unauthorizedCount, 1)

    await assert.rejects(
      () => client.get('/bad'),
      (err) => err instanceof ui.AdminApiError && err.status === 400 && err.message === 'Bad input',
    )
  })
})

describe('CatalogBadge & utils', () => {
  it('sanitizes invalid server colors while preserving valid hex/var colors', () => {
    const catalog = [
      { code: 'ok', label: 'OK', color: '#16794c' },
      { code: 'token', label: 'Token', color: 'var(--success)' },
      { code: 'bad', label: 'Bad', color: 'not-a-color; width:1px' },
    ]
    const okHtml = renderToStaticMarkup(createElement(ui.CatalogBadge, { source: catalog, code: 'ok', variant: 'tinted' }))
    assert.match(okHtml, /color-mix\(in srgb, #16794c/)

    const tokHtml = renderToStaticMarkup(createElement(ui.CatalogBadge, { source: catalog, code: 'token', variant: 'tinted' }))
    assert.match(tokHtml, /color-mix\(in srgb, var\(--success\)/)

    const badHtml = renderToStaticMarkup(createElement(ui.CatalogBadge, { source: catalog, code: 'bad', variant: 'tinted' }))
    assert.doesNotMatch(badHtml, /color-mix/)
    assert.doesNotMatch(badHtml, /width:1px/)

    const unknownHtml = renderToStaticMarkup(createElement(ui.CatalogBadge, { source: catalog, code: 'raw_unknown' }))
    assert.match(unknownHtml, /raw_unknown/)
  })

  it('validates initials and buildOidcLoginHref', () => {
    assert.equal(ui.initials('alex'), 'A')
    assert.equal(ui.initials('陈明'), '陈')
    assert.equal(ui.initials(''), '?')

    assert.equal(
      ui.buildOidcLoginHref('/auth/login', '/tenants', '?tab=keys&error=1&logged_out=1&local=1'),
      '/auth/login?return_to=%2Ftenants%3Ftab%3Dkeys',
    )
    assert.equal(
      ui.buildOidcLoginHref('/auth/login', '/api/secret', ''),
      '/auth/login?return_to=%2F',
    )
  })
})

describe('New patterns & upgraded primitives SSR + structure', () => {
  it('renders Squircle and AppTile(squircle) with Apple continuous clipPath & non-scaling-stroke', () => {
    const html = renderToStaticMarkup(createElement(ui.Squircle, { className: 'size-10' }, 'App'))
    assert.match(html, /clipPathUnits="objectBoundingBox"/)
    assert.match(html, /border-radius:22\.5%/)
    assert.match(html, /vector-effect="non-scaling-stroke"/)
    assert.doesNotMatch(html, /display:\s*none/)

    const tileHtml = renderToStaticMarkup(createElement(ui.AppTile, { name: 'Forenote', squircle: true }))
    assert.match(tileHtml, /data-slot="squircle"/)
  })

  it('renders QuotaBar with semantic auto thresholds and native progress element', () => {
    const ok = renderToStaticMarkup(createElement(ui.QuotaBar, { value: 40, max: 100, label: 'CPU' }))
    assert.match(ok, /<progress[^>]*value="40"[^>]*max="100"/)
    assert.match(ok, /bg-primary/)

    const warn = renderToStaticMarkup(createElement(ui.QuotaBar, { value: 80, max: 100, label: 'Mem' }))
    assert.match(warn, /bg-warning/)

    const danger = renderToStaticMarkup(createElement(ui.QuotaBar, { value: 95, max: 100, label: 'Disk' }))
    assert.match(danger, /bg-destructive/)
  })

  it('renders Sparkline for empty, single-point, flat, and multi-point series', () => {
    assert.match(renderToStaticMarkup(createElement(ui.Sparkline, { data: [] })), /<line/)
    assert.match(renderToStaticMarkup(createElement(ui.Sparkline, { data: [5] })), /<path d="M/)
    assert.match(renderToStaticMarkup(createElement(ui.Sparkline, { data: [3, 3, 3] })), /<path d="M/)
    const multi = renderToStaticMarkup(createElement(ui.Sparkline, { data: [1, 5, 2, 8], tone: 'success', ariaLabel: 'Trend' }))
    assert.match(multi, /role="img"/)
    assert.match(multi, /text-success/)
    assert.match(multi, /linearGradient/)
  })

  it('renders DescriptionList, CodeBlock, SegmentedControl, ErrorState, ConnectionBanner, LogViewer, and SignInScreen', () => {
    const desc = renderToStaticMarkup(
      createElement(ui.DescriptionList, {
        items: [
          { label: 'ID', value: 'usr_1', mono: true, copyValue: 'usr_1' },
          { label: 'Empty', value: '' },
        ],
      }),
    )
    assert.match(desc, /usr_1/)
    assert.match(desc, /—/)

    const code = renderToStaticMarkup(
      createElement(ui.CodeBlock, { code: 'line1\nline2', language: 'sql', showLineNumbers: true, collapsible: true }),
    )
    assert.match(code, /line1/)
    assert.match(code, /Expand/)

    const seg = renderToStaticMarkup(
      createElement(ui.SegmentedControl, {
        value: '24h',
        onValueChange: () => {},
        options: [{ value: '1h', label: '1h' }, { value: '24h', label: '24h' }],
      }),
    )
    assert.match(seg, /<fieldset/)
    assert.match(seg, /aria-pressed="true"/)

    const err = renderToStaticMarkup(
      createElement(ui.ErrorState, { title: 'Load failed', details: '503 Service Unavailable', onRetry: () => {} }),
    )
    assert.match(err, /role="alert"/)
    assert.match(err, /Try again/)

    const offline = renderToStaticMarkup(createElement(ui.ConnectionBanner, { status: 'offline', pendingCount: 2 }))
    assert.match(offline, /role="alert"/)
    assert.match(offline, /2 pending/)

    const reconn = renderToStaticMarkup(createElement(ui.ConnectionBanner, { status: 'reconnecting' }))
    assert.match(reconn, /role="status"/)

    const logs = renderToStaticMarkup(
      createElement(ui.LogViewer, {
        entries: [{ id: '1', timestamp: '10:00:00', level: 'error', source: 'api', message: 'boom' }],
      }),
    )
    assert.match(logs, /boom/)

    const signIn = renderToStaticMarkup(createElement(ui.SignInScreen, { product: 'Console' }))
    assert.match(signIn, /Console/)
  })

  it('renders DataTable with cursorPagination, tableClassName, column meta classes, and enableRowSelection cleanly', () => {
    const html = renderToStaticMarkup(
      createElement(ui.DataTable, {
        tableClassName: 'table-fixed min-w-[800px]',
        columns: [{ accessorKey: 'name', header: 'Name', meta: { className: 'w-[140px]' } }],
        data: [{ name: 'alpha' }, { name: 'beta' }],
        enableRowSelection: true,
        cursorPagination: {
          hasPreviousPage: false,
          hasNextPage: true,
          onPrevious: () => {},
          onNext: () => {},
          pageLabel: 'Cursor #1',
        },
      }),
    )
    assert.match(html, /table-fixed/)
    assert.match(html, /w-\[140px\]/)
    assert.match(html, /alpha/)
    assert.match(html, /Cursor #1/)
    assert.match(html, /Select all rows/)
  })

  it('keeps LoadingButton zero-shift by replacing leading icon in place or overlaying spinner on text-only buttons', () => {
    const FakeIcon = ({ className }) => createElement('svg', { className, 'data-icon': 'wifi' })
    const idleWithIcon = renderToStaticMarkup(
      createElement(ui.LoadingButton, { pending: false }, createElement(FakeIcon, { className: 'size-3.5' }), 'Test'),
    )
    assert.match(idleWithIcon, /data-icon="wifi"/)
    assert.doesNotMatch(idleWithIcon, /animate-spin/)

    const pendingWithIcon = renderToStaticMarkup(
      createElement(ui.LoadingButton, { pending: true }, createElement(FakeIcon, { className: 'size-3.5' }), 'Test'),
    )
    assert.doesNotMatch(pendingWithIcon, /data-icon="wifi"/)
    assert.match(pendingWithIcon, /size-3\.5.*animate-spin|animate-spin.*size-3\.5/)
    assert.match(pendingWithIcon, /Test/)

    const pendingTextOnly = renderToStaticMarkup(
      createElement(ui.LoadingButton, { pending: true }, 'Save'),
    )
    assert.match(pendingTextOnly, /invisible/)
    assert.match(pendingTextOnly, /Save/)
    assert.match(pendingTextOnly, /animate-spin/)

    const dot = renderToStaticMarkup(createElement(ui.StatusDot, { tone: 'danger' }, 'Unreachable'))
    assert.match(dot, /min-w-0 truncate/)

    const copyBtn = renderToStaticMarkup(
      createElement(ui.CopyButton, { value: 'abc', label: 'Copy', copiedLabel: 'Copied', showLabel: true }),
    )
    assert.match(copyBtn, /inline-grid/)
    assert.match(copyBtn, /Copy/)
    assert.match(copyBtn, /Copied/)

    const catBadge = renderToStaticMarkup(
      createElement(ui.CatalogBadge, {
        source: [{ code: 'prod', label: 'Production Environment', color: '#16794c' }],
        code: 'prod',
        variant: 'tinted',
      }),
    )
    assert.match(catBadge, /max-w-full min-w-0/)
    assert.match(catBadge, /min-w-0 truncate/)
    assert.match(catBadge, /title="Production Environment"/)

    const skel = renderToStaticMarkup(createElement(ui.ShellSkeleton))
    assert.match(skel, /max-w-\[1360px\]/)
    assert.match(skel, /md:gap-10/)

    const tabs = renderToStaticMarkup(
      createElement(ui.Tabs, { value: 'a' }, createElement(ui.TabsList, null, createElement(ui.TabsTrigger, { value: 'a' }, 'A'))),
    )
    assert.doesNotMatch(tabs, /sm:justify-center/)
  })

  it('generates valid date range presets', () => {
    const datePresets = ui.createDefaultDatePresets(false)
    assert.equal(datePresets.length, 3)
    const r = datePresets[0].getRange()
    assert.match(r.from, /^\d{4}-\d{2}-\d{2}$/)
    assert.match(r.to, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(r.from <= r.to)

    const dtPresets = ui.createDefaultDatePresets(true)
    assert.equal(dtPresets.length, 4)
    const r2 = dtPresets[0].getRange()
    assert.match(r2.from, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })
})
