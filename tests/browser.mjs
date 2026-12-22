import { chromium } from 'playwright'
import { preview } from 'astro'
import { AxeBuilder } from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const server = await preview({ server: { host: '127.0.0.1', port: 4343 }, logLevel: 'error' })
const url = 'http://127.0.0.1:' + server.port + (process.env.BASE_PATH || '/')
const errors = []
let browser
try {
  await mkdir('output/playwright', { recursive: true })
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  const context = await browser.newContext({ viewport: { width: 1360, height: 915 } })
  const page = await context.newPage()
  page.setDefaultTimeout(6500)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.status() + ': ' + res.url())
  })
  const goto = async (path) => {
    await page.goto(url + path)
    await page.waitForLoadState('load')
  }
  const snap = (name) => page.screenshot({ path: 'output/playwright/' + name + '.png' })
  const audit = async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    for (const v of violations) {
      console.log(
        page.url(),
        v.id,
        v.nodes.slice(0, 2).map((n) => [n.target, n.failureSummary]),
      )
      errors.push(page.url() + ': ' + v.id)
    }
  }
  await goto('')
  await snap('home')
  await audit()
  assert.equal(await page.locator('.shelf .domain').count(), 5)
  await page.getByText('完整目录').click()
  await page.locator('.directory').waitFor()
  await snap('map')
  await audit()
  await page.getByText('长任务与故障恢复').click()
  await page.waitForURL('**/learn/applications/#H2')
  await audit()
  await page.keyboard.press('Control+k')
  const box = page.getByRole('searchbox')
  await box.fill('键值缓存')
  await page.locator('#hits a[href$="/learn/systems/#S1"]').waitFor()
  await box.fill('CLIP')
  await page.locator('#hits a[href$="/resources/#more-V1"]').waitFor()
  await box.fill('切换浏览器')
  await page.locator('#hits a[href$="/guide/records/"]').waitFor()
  await snap('search')
  await audit()
  await box.fill('zznotinindex9982')
  await page.getByText(/未找到相关/).waitFor()
  await box.fill('Agent')
  await page.locator('.result-filter').getByText('学习路线').click()
  await page.locator('#hits a').first().waitFor()
  assert.equal(await page.locator('#hits a:not([href*="/paths/"])').count(), 0)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/paths\/[^/]+\//)
  await goto('learn/reinforcement/#L4')
  await page.waitForURL('**/learn/systems/#L4')
  await goto('learn/architecture/#M5')
  await page.waitForURL('**/learn/training/#M5')
  await goto('paths/rl/')
  await page.waitForURL('**/paths/alignment/?focus=rl')
  assert.equal(await page.locator('.timeline a[href$="#P2"]:visible').count(), 0)
  await page.getByRole('button', { name: '偏好对齐' }).click()
  assert.equal(await page.locator('.timeline a[href$="#P2"]:visible').count(), 1)
  await goto('paths/infrastructure/?focus=runtime')
  await page.locator('.dependencies summary').click()
  assert.equal(await page.locator('main a[href$="#Y2"]:visible').count(), 0)
  await goto('paths/harness/')
  await page.waitForURL('**/paths/applications/?focus=harness')
  assert.equal(await page.locator('[data-option=harness]').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('.timeline input:visible').count(), 3)
  await snap('route')
  await page.locator('.dependencies summary').click()
  await snap('diagram')
  assert.ok((await page.locator('.branch a').count()) > 2)
  await audit()
  await page.selectOption('#weekly', '5')
  assert.equal(await page.textContent('#weeks'), '12')
  await page.locator('.timeline li:nth-child(2) input:visible').check()
  await page.getByRole('button', { name: '检索与 RAG' }).click()
  assert.equal(await page.textContent('#hours'), '56')
  assert.equal(await page.locator('.timeline li:nth-child(2) input:visible').isChecked(), false)
  await page.getByRole('button', { name: '工具与长任务' }).click()
  assert.equal(await page.locator('.timeline li:nth-child(2) input:visible').isChecked(), true)
  await page.locator('.timeline li:nth-child(2) input:visible').uncheck()
  await page.click('[data-bookmark]')
  await page.locator('[data-stage]').first().check()
  await page.reload()
  assert.equal(await page.locator('[data-bookmark]').getAttribute('aria-pressed'), 'true')
  await goto('library/')
  await page.getByText(/1 \/ 3/).waitFor()
  const downloading = page.waitForEvent('download')
  await page.click('#export')
  const backup = await (await downloading).path()
  page.once('dialog', (dialog) => dialog.accept())
  await page.click('#clear')
  await page.locator('#saved a').waitFor({ state: 'detached' })
  await page.setInputFiles('#file', {
    name: 'invalid-version.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 99, saved: ['path.harness'], passed: [] })),
  })
  await page.getByText(/无法导入/).waitFor()
  assert.equal(await page.locator('#saved a').count(), 0)
  await page.setInputFiles('#file', backup)
  await page.locator('#saved a').waitFor()
  await page.setInputFiles('#file', {
    name: 'legacy.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({ version: 1, saved: ['path.rl', 'learn.inference'], passed: ['path.rl:l1-v1'] }),
    ),
  })
  await page.getByText(/旧版记录/).waitFor()
  await page.locator('#saved a[href$="/learn/systems/#S1"]').waitFor()
  await page.locator('#saved a[href$="/paths/alignment/?focus=rl"]').click()
  assert.equal(await page.locator('[data-stage]:checked').count(), 0)
  await page.click('[data-theme-switch]')
  await goto('guide/start/')
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
  await snap('night')
  await audit()
  await goto('')
  await snap('night-home')
  await audit()
  await page.click('[data-theme-switch]')
  for (const width of [320, 390, 768, 1000, 1440]) {
    await page.setViewportSize({ width, height: 840 })
    for (const path of [
      '',
      'paths/',
      'learn/',
      'paths/applications/?focus=harness',
      'paths/infrastructure/?focus=runtime',
      'learn/architecture/',
      'guide/start/',
      'resources/',
    ]) {
      await goto(path)
      if (await page.evaluate(() => document.body.scrollWidth > innerWidth + 1))
        errors.push('overflow ' + width + ' ' + path)
      if (width === 390 && path === '') {
        await snap('mobile')
        await audit()
      }
      if (width === 390 && path === 'learn/architecture/') {
        await snap('mobile-doc')
        await page.click('.sl-menu-button')
        await page.locator('.mobile-sections').getByText('学习记录').waitFor()
        await page.keyboard.press('Escape')
      }
    }
  }
  const staticPage = await browser.newPage({ javaScriptEnabled: false })
  await staticPage.goto(url + 'paths/applications/')
  assert.equal(await staticPage.locator('.timeline li').count(), 3)
  await staticPage.locator('.timeline a').first().click()
  assert.ok(staticPage.url().includes('learn/applications/#A1'))
  assert.deepEqual(errors, [])
  console.log('Browser flows and accessibility checks passed:', url)
} finally {
  await browser?.close()
  await server.stop()
}
