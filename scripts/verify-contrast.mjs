#!/usr/bin/env node
/**
 * Automated Light + Dark WCAG AA contrast & structural verification against the built Playground.
 * Uses Canvas 2D color normalization so CSS Color 4 formats (oklab, oklch, color-mix) are measured accurately.
 */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PLAYGROUND_DIR = path.join(ROOT, 'apps/playground')
const PORT = 4183
const URL = `http://127.0.0.1:${PORT}`

const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
  cwd: PLAYGROUND_DIR,
  stdio: ['ignore', 'pipe', 'pipe'],
})

async function waitForServer(timeoutMs = 10000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(URL)
      if (res.ok) return
    } catch {}
    await new Promise((r) => setTimeout(r, 150))
  }
  throw new Error('Preview server did not start in time')
}

async function auditElements(page, selector, label) {
  return page.locator(selector).evaluateAll(
    (els, groupLabel) => {
      const canvas = document.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      const ctx = canvas.getContext('2d', { willReadFrequently: true })

      function toRGBA(cssColor) {
        if (!cssColor || cssColor === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }
        ctx.clearRect(0, 0, 1, 1)
        ctx.fillStyle = cssColor
        ctx.fillRect(0, 0, 1, 1)
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
        return { r, g, b, a: a / 255 }
      }
      function blend(fg, bg) {
        const a = fg.a
        return {
          r: fg.r * a + bg.r * (1 - a),
          g: fg.g * a + bg.g * (1 - a),
          b: fg.b * a + bg.b * (1 - a),
          a: 1,
        }
      }
      function effectiveBg(el) {
        const chain = []
        let cur = el
        while (cur && cur.nodeType === 1) {
          const c = toRGBA(getComputedStyle(cur).backgroundColor)
          if (c.a > 0) chain.push(c)
          cur = cur.parentElement
        }
        let acc = { r: 255, g: 255, b: 255, a: 1 }
        for (let i = chain.length - 1; i >= 0; i--) {
          acc = blend(chain[i], acc)
        }
        return acc
      }
      function luminance({ r, g, b }) {
        const [rs, gs, bs] = [r, g, b].map((v) => {
          const s = v / 255
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
      }
      function contrast(c1, c2) {
        const l1 = luminance(c1)
        const l2 = luminance(c2)
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
      }

      return els.map((el) => {
        const cs = getComputedStyle(el)
        const bg = effectiveBg(el)
        const fg = blend(toRGBA(cs.color), bg)
        const ratio = Number(contrast(fg, bg).toFixed(2))
        return {
          group: groupLabel,
          text: (el.textContent || '').trim().slice(0, 32),
          color: `rgb(${Math.round(fg.r)}, ${Math.round(fg.g)}, ${Math.round(fg.b)})`,
          bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
          contrast: ratio,
          passAA: ratio >= 4.5,
        }
      })
    },
    label,
  )
}

const errors = []
const failures = []
let browser

try {
  await waitForServer()
  browser = await chromium.launch({ args: ['--disable-features=OverlayScrollbar'] })
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
  })
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))

  await page.goto(URL, { waitUntil: 'networkidle' })

  let totalChecked = 0
  const layoutFailures = []
  for (const mode of ['light', 'dark']) {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.getByRole('button', { name: `Theme ${mode}` }).click()
    await page.waitForTimeout(100)

    await page.getByRole('button', { name: 'Overview' }).click()
    await page.waitForTimeout(80)

    // Verify FilterBar stays on one aligned row on desktop (1280px)
    const desktopFilterBar = await page.evaluate(() => {
      const bar = document.querySelector('[data-slot="filter-bar"]')
      if (!bar) return null
      const input = bar.querySelector('[data-slot="input"]')
      const select = bar.querySelector('[data-slot="select-trigger"]')
      const seg = bar.querySelector('[data-slot="segmented-control"]')
      if (!input || !select || !seg) return { missing: true }
      const ir = input.getBoundingClientRect()
      const sr = select.getBoundingClientRect()
      const gr = seg.getBoundingClientRect()
      return {
        topDiff: Math.max(Math.abs(ir.top - sr.top), Math.abs(ir.top - gr.top)),
        heightDiff: Math.max(Math.abs(ir.height - sr.height), Math.abs(ir.height - gr.height)),
      }
    })
    if (desktopFilterBar) {
      totalChecked += 1
      if (desktopFilterBar.missing || desktopFilterBar.topDiff > 1.5 || desktopFilterBar.heightDiff > 1.5) {
        layoutFailures.push({ check: `filterbar-desktop-alignment:${mode}`, ...desktopFilterBar })
      }
    }

    // Verify EditorialSection header title + badge/action stay inline (no unintended wrap)
    const editorialChecks = await page.locator('[data-slot="editorial-section-header"]').evaluateAll((headers) =>
      headers.map((h) => {
        const title = h.querySelector('h2')
        const extra = h.querySelector('[data-slot="badge"], button')
        if (!title || !extra) return { ok: true }
        const tr = title.getBoundingClientRect()
        const er = extra.getBoundingClientRect()
        const dy = Math.abs((tr.top + tr.bottom) / 2 - (er.top + er.bottom) / 2)
        return {
          title: title.textContent?.trim(),
          extra: extra.textContent?.trim(),
          dy: Number(dy.toFixed(1)),
          ok: dy <= 4,
        }
      }),
    )
    for (const c of editorialChecks) {
      totalChecked += 1
      if (!c.ok) layoutFailures.push({ check: `editorial-inline:${mode}`, ...c })
    }

    await page.getByRole('button', { name: 'Revoke' }).click()
    await page.waitForTimeout(120)
    const dialogAudit = await auditElements(page, '[data-slot="alert-dialog-content"] button', `confirm-dialog:${mode}`)
    await page.getByRole('button', { name: 'Cancel' }).click()
    await page.waitForTimeout(100)

    await page.getByRole('button', { name: 'Auth & Forms' }).click()
    await page.waitForTimeout(100)
    const buttonAudit = await auditElements(page, '[data-testid="button-matrix"] button', `buttons:${mode}`)
    const badgeAudit = await auditElements(page, '[data-testid="badge-matrix"] > span', `badges:${mode}`)
    const noticeAudit = await auditElements(page, '[data-testid="notice-matrix"] > div', `notices:${mode}`)

    for (const [group, results] of Object.entries({ dialogAudit, buttonAudit, badgeAudit, noticeAudit })) {
      if (!results.length) throw new Error(`No elements checked in ${group} (${mode})`)
    }
    for (const item of [...dialogAudit, ...buttonAudit, ...badgeAudit, ...noticeAudit]) {
      totalChecked += 1
      if (!item.passAA) failures.push(item)
    }
  }

  // Mobile 390px & 375px header, zero horizontal overflow, touch targets, iOS 16px input & CommandPalette checks
  for (const mobileWidth of [390, 375]) {
  await page.setViewportSize({ width: mobileWidth, height: 844 })
  for (const mobileTab of ['Overview', 'Patterns & Data', 'Auth & Forms']) {
    await page.getByRole('button', { name: mobileTab }).click()
    await page.waitForTimeout(100)
    const mobileCheck = await page.evaluate(() => {
      const header = document.querySelector('header')
      return {
        headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }
    })
    totalChecked += 2
    if (mobileCheck.headerHeight === 0 || mobileCheck.headerHeight > 58) {
      layoutFailures.push({ check: `mobile-topbar-height:${mobileTab}`, ...mobileCheck })
    }
    if (mobileCheck.scrollWidth > mobileCheck.innerWidth) {
      layoutFailures.push({ check: `mobile-horizontal-overflow:${mobileTab}`, ...mobileCheck })
    }
    // Verify all visible inputs/textareas on mobile are >= 16px (prevents iOS Safari auto-zoom)
    const inputFontAudit = await page.evaluate(() => {
      const bad = []
      for (const el of document.querySelectorAll('input, textarea')) {
        const r = el.getBoundingClientRect()
        if (r.width === 0 || r.height === 0) continue
        const fs = parseFloat(getComputedStyle(el).fontSize)
        if (fs < 15.5) bad.push({ tag: el.tagName, placeholder: el.getAttribute('placeholder'), fs })
      }
      return bad
    })
    totalChecked += 1
    if (inputFontAudit.length > 0) {
      layoutFailures.push({ check: `mobile-input-font-16px:${mobileWidth}:${mobileTab}`, bad: inputFontAudit })
    }
    if (mobileTab === 'Overview') {
      // Verify mobile CommandPalette trigger is visible and opens palette near top of viewport (above soft keyboard)
      if (mobileWidth === 390) {
        const cmdBtn = page.getByRole('button', { name: 'Open command palette' })
        const cmdRect = await cmdBtn.boundingBox()
        totalChecked += 1
        if (!cmdRect || cmdRect.width < 32 || cmdRect.height < 32) {
          layoutFailures.push({ check: 'mobile-cmd-trigger-visible', cmdRect })
        } else {
          await cmdBtn.click()
          await page.waitForTimeout(100)
          const dlgBox = await page.locator('[data-slot="dialog-content"]').boundingBox()
          totalChecked += 1
          if (!dlgBox || dlgBox.y > 160) {
            layoutFailures.push({ check: 'mobile-cmd-palette-top-anchored', dlgBox })
          }
          await page.keyboard.press('Escape')
          await page.waitForTimeout(80)
        }
        // Verify DataTable pagination prev/next buttons are >= 36px on mobile
        const nextBtn = page.getByRole('button', { name: 'Next page' })
        const nextBox = await nextBtn.boundingBox()
        totalChecked += 1
        if (!nextBox || nextBox.height < 35 || nextBox.width < 35) {
          layoutFailures.push({ check: 'mobile-pagination-touch-target', nextBox })
        }
      }
      const mobileFilterBar = await page.evaluate(() => {
        const bar = document.querySelector('[data-slot="filter-bar"]')
        if (!bar) return null
        const br = bar.getBoundingClientRect()
        const cs = getComputedStyle(bar)
        const innerLeft = br.left + parseFloat(cs.paddingLeft)
        const innerRight = br.right - parseFloat(cs.paddingRight)
        const innerWidth = innerRight - innerLeft
        const input = bar.querySelector('[data-slot="input"]')
        const select = bar.querySelector('[data-slot="select-trigger"]')
        const seg = bar.querySelector('[data-slot="segmented-control"]')
        if (!input || !select || !seg) return { missing: true }
        const ir = input.getBoundingClientRect()
        const sr = select.getBoundingClientRect()
        const gr = seg.getBoundingClientRect()
        return {
          searchWidthDiff: Number(Math.abs(ir.width - innerWidth).toFixed(1)),
          row2TopDiff: Number(Math.abs(sr.top - gr.top).toFixed(1)),
          row2HeightDiff: Number(Math.abs(sr.height - gr.height).toFixed(1)),
          leftEdgeDiff: Number(Math.abs(sr.left - innerLeft).toFixed(1)),
          rightEdgeDiff: Number(Math.abs(gr.right - innerRight).toFixed(1)),
          searchAboveRow2: sr.top > ir.bottom - 1,
        }
      })
      if (mobileFilterBar) {
        totalChecked += 1
        if (
          mobileFilterBar.missing ||
          !mobileFilterBar.searchAboveRow2 ||
          mobileFilterBar.searchWidthDiff > 2 ||
          mobileFilterBar.row2TopDiff > 1.5 ||
          mobileFilterBar.row2HeightDiff > 1.5 ||
          mobileFilterBar.leftEdgeDiff > 2 ||
          mobileFilterBar.rightEdgeDiff > 2
        ) {
          layoutFailures.push({ check: 'filterbar-mobile-alignment', ...mobileFilterBar })
        }
      }
    }
  }
  }

  // Fundamental UX baseline checks: zero horizontal layout shift across scrollbar & Radix scroll-lock transitions
  await page.setViewportSize({ width: 1500, height: 700 })
  await page.getByRole('button', { name: 'Overview' }).click()
  await page.waitForTimeout(100)

  const measureGeometry = () =>
    page.evaluate(() => {
      const headerInner = document.querySelector('header > div')
      const main = document.querySelector('main')
      const overlay = document.querySelector('[data-slot="alert-dialog-overlay"], [data-slot="dialog-overlay"]')
      const csHtml = getComputedStyle(document.documentElement)
      const csBody = getComputedStyle(document.body)
      return {
        innerWidth: window.innerWidth,
        scrollable: document.documentElement.scrollHeight > window.innerHeight,
        scrollbarGutter: csHtml.scrollbarGutter,
        scrollPaddingTop: csHtml.scrollPaddingTop,
        overflowWrap: csBody.overflowWrap,
        headerLeft: headerInner ? Number(headerInner.getBoundingClientRect().left.toFixed(2)) : -1,
        headerWidth: headerInner ? Number(headerInner.getBoundingClientRect().width.toFixed(2)) : -1,
        mainLeft: main ? Number(main.getBoundingClientRect().left.toFixed(2)) : -1,
        overlayRight: overlay ? Number(overlay.getBoundingClientRect().right.toFixed(2)) : null,
      }
    })

  const tallBase = await measureGeometry()
  totalChecked += 3
  if (tallBase.scrollbarGutter !== 'stable') {
    layoutFailures.push({ check: 'css-scrollbar-gutter', got: tallBase.scrollbarGutter })
  }
  if (tallBase.scrollPaddingTop === 'auto' || tallBase.scrollPaddingTop === '0px') {
    layoutFailures.push({ check: 'css-scroll-padding-top', got: tallBase.scrollPaddingTop })
  }
  if (tallBase.overflowWrap !== 'break-word') {
    layoutFailures.push({ check: 'css-overflow-wrap', got: tallBase.overflowWrap })
  }

  // Open AlertDialog (triggers Radix react-remove-scroll) and confirm 0px horizontal shift
  await page.getByRole('button', { name: 'Revoke' }).click()
  await page.waitForTimeout(120)
  const tallWithAlert = await measureGeometry()
  totalChecked += 2
  if (Math.abs(tallWithAlert.headerLeft - tallBase.headerLeft) > 0.5 || Math.abs(tallWithAlert.headerWidth - tallBase.headerWidth) > 0.5) {
    layoutFailures.push({ check: 'scroll-lock-header-shift:alert-dialog', base: tallBase, open: tallWithAlert })
  }
  if (Math.abs(tallWithAlert.mainLeft - tallBase.mainLeft) > 0.5) {
    layoutFailures.push({ check: 'scroll-lock-main-shift:alert-dialog', base: tallBase, open: tallWithAlert })
  }
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.waitForTimeout(100)

  // Open DropdownMenu (triggers Radix scroll-lock) and confirm 0px horizontal shift
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.waitForTimeout(120)
  const tallWithMenu = await measureGeometry()
  totalChecked += 1
  if (Math.abs(tallWithMenu.headerLeft - tallBase.headerLeft) > 0.5 || Math.abs(tallWithMenu.headerWidth - tallBase.headerWidth) > 0.5) {
    layoutFailures.push({ check: 'scroll-lock-header-shift:dropdown', base: tallBase, open: tallWithMenu })
  }
  await page.keyboard.press('Escape')
  await page.waitForTimeout(100)

  // Resize vertically so page becomes non-scrollable (same width 1500) and confirm 0px horizontal shift
  await page.setViewportSize({ width: 1500, height: 2400 })
  await page.waitForTimeout(100)
  const shortBase = await measureGeometry()
  totalChecked += 2
  if (shortBase.scrollable) {
    layoutFailures.push({ check: 'non-scrollable-precondition', shortBase })
  }
  if (Math.abs(shortBase.headerLeft - tallBase.headerLeft) > 0.5 || Math.abs(shortBase.headerWidth - tallBase.headerWidth) > 0.5) {
    layoutFailures.push({ check: 'scrollbar-toggle-shift', tallBase, shortBase })
  }

  // Interaction & zero-layout-shift regression gates across core patterns
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.getByRole('button', { name: 'Overview' }).click()
  await page.waitForTimeout(100)

  // 1. AdminShell Cmd/Ctrl+K opens AND closes CommandPalette cleanly (no double-toggle bug)
  const modKey = process.platform === 'darwin' ? 'Meta' : 'Control'
  await page.keyboard.press(`${modKey}+k`)
  await page.waitForTimeout(150)
  const cmdOpened = await page.locator('[data-slot="dialog-content"]').isVisible()
  await page.keyboard.press(`${modKey}+k`)
  await page.waitForTimeout(150)
  const cmdClosed = !(await page.locator('[data-slot="dialog-content"]').isVisible())
  totalChecked += 2
  if (!cmdOpened || !cmdClosed) {
    layoutFailures.push({ check: 'cmd-k-toggle-open-close', cmdOpened, cmdClosed })
  }

  // 2. DataTableColumnHeader sort click produces 0px button/header width shift
  const idSortBtn = page.locator('thead th button', { hasText: 'ID' })
  const sortBefore = await idSortBtn.boundingBox()
  await idSortBtn.click()
  await page.waitForTimeout(60)
  const sortAsc = await idSortBtn.boundingBox()
  await idSortBtn.click()
  await page.waitForTimeout(60)
  const sortDesc = await idSortBtn.boundingBox()
  totalChecked += 2
  if (
    !sortBefore ||
    !sortAsc ||
    !sortDesc ||
    Math.abs(sortAsc.width - sortBefore.width) > 0.5 ||
    Math.abs(sortDesc.width - sortBefore.width) > 0.5
  ) {
    layoutFailures.push({ check: 'datatable-sort-header-zero-shift', sortBefore, sortAsc, sortDesc })
  }

  // 3. ConfirmAction produces 0px button shift on Confirm & Cancel during pending state
  await page.getByRole('button', { name: 'Revoke' }).click()
  await page.waitForTimeout(260)
  const confirmBtn = page.locator('[data-slot="alert-dialog-action"]')
  const cancelBtn = page.locator('[data-slot="alert-dialog-cancel"]')
  const confirmBefore = await confirmBtn.boundingBox()
  const cancelBefore = await cancelBtn.boundingBox()
  await confirmBtn.click()
  await page.waitForTimeout(40)
  const confirmPending = await confirmBtn.boundingBox()
  const cancelPending = await cancelBtn.boundingBox()
  totalChecked += 2
  if (
    !confirmBefore ||
    !cancelBefore ||
    !confirmPending ||
    !cancelPending ||
    Math.abs(confirmPending.width - confirmBefore.width) > 0.5 ||
    Math.abs(cancelPending.x - cancelBefore.x) > 0.5
  ) {
    layoutFailures.push({
      check: 'confirm-action-zero-shift',
      confirmBefore,
      confirmPending,
      cancelBefore,
      cancelPending,
    })
  }
  await page.waitForTimeout(320)

  // 4. ShellSkeleton matches AdminShell horizontal geometry (0px hydration jump)
  const shellMainBefore = await page.locator('main').boundingBox()
  const shellHeaderBefore = await page.locator('header > div').boundingBox()
  await page.getByRole('button', { name: 'Placeholders' }).click()
  await page.waitForTimeout(80)
  await page.getByRole('button', { name: 'Preview ShellSkeleton' }).click()
  await page.waitForTimeout(80)
  const skelMain = await page.locator('main').boundingBox()
  const skelHeader = await page.locator('header > div').boundingBox()
  await page.getByRole('button', { name: 'Exit Shell Preview' }).click()
  await page.waitForTimeout(80)
  totalChecked += 2
  if (
    !shellMainBefore ||
    !skelMain ||
    !shellHeaderBefore ||
    !skelHeader ||
    Math.abs(skelMain.x - shellMainBefore.x) > 0.5 ||
    Math.abs(skelMain.width - shellMainBefore.width) > 0.5 ||
    Math.abs(skelHeader.x - shellHeaderBefore.x) > 0.5 ||
    Math.abs(skelHeader.width - shellHeaderBefore.width) > 0.5
  ) {
    layoutFailures.push({
      check: 'shell-skeleton-geometry-parity',
      shellMainBefore,
      skelMain,
      shellHeaderBefore,
      skelHeader,
    })
  }

  // 5. LoadingButton (icon + text-only), CopyButton(showLabel), and bounded Badge/CatalogBadge/StatusDot checks
  await page.getByRole('button', { name: 'Auth & Forms' }).click()
  await page.waitForTimeout(100)
  const labIcon = page.getByTestId('lab-loading-icon')
  const labText = page.getByTestId('lab-loading-text')
  const iconIdleBox = await labIcon.boundingBox()
  const textIdleBox = await labText.boundingBox()
  await page.getByTestId('lab-toggle-pending').click()
  await page.waitForTimeout(60)
  const iconPendingBox = await labIcon.boundingBox()
  const textPendingBox = await labText.boundingBox()
  const iconSvgCount = await labIcon.locator('svg').count()
  totalChecked += 3
  if (
    !iconIdleBox ||
    !iconPendingBox ||
    Math.abs(iconPendingBox.width - iconIdleBox.width) > 0.5 ||
    Math.abs(iconPendingBox.x - iconIdleBox.x) > 0.5 ||
    iconSvgCount !== 1
  ) {
    layoutFailures.push({ check: 'loading-button-icon-zero-shift', iconIdleBox, iconPendingBox, iconSvgCount })
  }
  if (
    !textIdleBox ||
    !textPendingBox ||
    Math.abs(textPendingBox.width - textIdleBox.width) > 0.5 ||
    Math.abs(textPendingBox.x - textIdleBox.x) > 0.5
  ) {
    layoutFailures.push({ check: 'loading-button-text-zero-shift', textIdleBox, textPendingBox })
  }

  const copyBtn = page.getByTestId('zero-shift-lab').getByRole('button', { name: 'Copy' })
  const copyBefore = await copyBtn.boundingBox()
  await copyBtn.click()
  await page.waitForTimeout(80)
  const copyAfter = await page
    .getByTestId('zero-shift-lab')
    .locator('button[aria-label="Copied to clipboard"], button[aria-label="Copy"]')
    .first()
    .boundingBox()
  totalChecked += 1
  if (
    !copyBefore ||
    !copyAfter ||
    Math.abs(copyAfter.width - copyBefore.width) > 0.5 ||
    Math.abs(copyAfter.x - copyBefore.x) > 0.5
  ) {
    layoutFailures.push({ check: 'copy-button-label-zero-shift', copyBefore, copyAfter })
  }

  const boundedAudit = await page.getByTestId('bounded-badges').evaluate((box) => {
    const br = box.getBoundingClientRect()
    const cs = getComputedStyle(box)
    const innerMaxRight = br.right - parseFloat(cs.paddingRight) + 1
    return Array.from(box.children).map((el) => {
      const r = el.getBoundingClientRect()
      return {
        text: (el.textContent || '').trim().slice(0, 24),
        overflowRight: Number((r.right - innerMaxRight).toFixed(2)),
        overflowLeft: Number((br.left - r.left).toFixed(2)),
      }
    })
  })
  totalChecked += boundedAudit.length
  for (const b of boundedAudit) {
    if (b.overflowRight > 1 || b.overflowLeft > 1) {
      layoutFailures.push({ check: 'bounded-badge-no-overflow', ...b })
    }
  }

  console.log(JSON.stringify({ totalChecked, failures, layoutFailures, errors }, null, 2))
  if (errors.length > 0 || failures.length > 0 || layoutFailures.length > 0) {
    process.exitCode = 1
  }
} finally {
  await browser?.close()
  server.kill('SIGTERM')
}
