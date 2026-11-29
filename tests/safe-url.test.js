/*
 * Link and image URL safety tests for assets/js/noodled.js (audit N1, 2026-11-29).
 *
 * Run from the repo root:   node tests/safe-url.test.js
 * (NOODLED_JS=<path> runs the same cases against another copy of noodled.js, for
 * example the pre-fix file, to show the cases catch the bug.)
 *
 * Loads the REAL app code in headless Chromium via tests/harness.html (same
 * bootstrap as tests/roundtrip.test.js), renders each markdown body into the
 * editor with renderContent(), then:
 *   - checks every rendered <a>/<img> from note content: a blocked URL must render
 *     inert (href="#" + data-href, or <img> with no src), an allowed one must keep
 *     its URL and resolve to an allowed protocol;
 *   - clicks every link through the real note-body click handler with
 *     window.open stubbed, and checks no payload ran (the payload writes
 *     localStorage "pwned"), the page did not navigate, and window.open only got
 *     allowed URLs;
 *   - saves (currentBody()) and checks the markdown comes back unchanged, so a
 *     blocked URL is not lost on save (legit links and cases marked keep).
 * The last case clicks a same-origin .html link and checks it still opens in the
 * app window.
 *
 * Dependency: Playwright from C:\Users\simon\.claude\skills\gauntlet\node_modules
 * (override with NOODLED_PLAYWRIGHT_DIR). Falls back to system Chrome, then Edge.
 *
 * Exit code: 0 when every case passes, 1 otherwise (2 if the run could not start).
 */

const path = require('path');
const fs = require('fs');
const { createRequire } = require('module');

const PW_DIR = process.env.NOODLED_PLAYWRIGHT_DIR || 'C:\\Users\\simon\\.claude\\skills\\gauntlet\\node_modules';
function loadPlaywright() {
  const req = createRequire(path.join(PW_DIR, 'noop.js'));
  for (const name of ['playwright', 'playwright-core']) {
    try { return req(name); } catch (e) { /* try next */ }
  }
  console.error('Could not load Playwright from ' + PW_DIR + ' (set NOODLED_PLAYWRIGHT_DIR).');
  process.exit(2);
}

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'http://noodled.test';
const JS_FILE = process.env.NOODLED_JS || path.join(ROOT, 'assets', 'js', 'noodled.js');

// The payload marks the origin's localStorage; ")" cannot appear in a markdown
// link target, so the payload avoids calls with arguments in parentheses.
const PAY = 'localStorage.pwned=1//x.html';
const PAY_REL = 'localStorage.pwned=1';

// [name, markdown, expectation]
//   'blocked'  every link/image from the body must render inert
//   'allowed'  every link/image must keep its URL; opts.open = expected window.open URL
//   opts.keep  a blocked case whose markdown must also survive a save unchanged
//   'inert'    no executable URL either way (rendered as a harmless relative URL)
const CASES = [
  ['javascript:', `[Open](javascript:${PAY})`, 'blocked', { keep: true }],
  ['mixed case JaVaScRiPt:', `[Open](JaVaScRiPt:${PAY})`, 'blocked'],
  ['tab inside the scheme', `[Open](java\tscript:${PAY})`, 'blocked', { keep: true }],
  ['CR inside the scheme', `[Open](java\rscript:${PAY})`, 'blocked'],
  ['newline inside the scheme (line split, no link)', `[Open](java\nscript:${PAY})`, 'blocked'],
  ['leading \\x01 control char', `[Open](\x01javascript:${PAY})`, 'blocked'],
  ['leading \\x1f control char', `[Open](\x1fjavascript:${PAY})`, 'blocked'],
  ['leading space', `[Open]( javascript:${PAY})`, 'blocked'],
  ['NUL inside the scheme', `[Open](java\x00script:${PAY})`, 'blocked'],
  ['DEL inside the scheme', `[Open](java\x7fscript:${PAY})`, 'blocked'],
  ['vbscript:', '[Open](vbscript:msgbox//x.html)', 'blocked'],
  ['data:text/html', '[Open](data:text/html,<script>localStorage.pwned=1</script>)', 'blocked'],
  ['data:text/html base64', '[Open](data:text/html;base64,PHNjcmlwdD5sb2NhbFN0b3JhZ2UucHduZWQ9MTwvc2NyaXB0Pg==)', 'blocked'],
  ['file:', '[Open](file:///C:/Windows/win.ini)', 'blocked'],
  ['image javascript:', `![x](javascript:${PAY})`, 'blocked'],
  ['image tab javascript:', `![x](java\tscript:${PAY})`, 'blocked'],
  ['image data:image/svg+xml', '![x](data:image/svg+xml,<svg onload=alert(1)>)', 'blocked'],
  ['image data:text/html', '![x](data:text/html,<b>x</b>)', 'blocked'],
  // Entity forms: the renderer escapes &, so the browser never decodes them; the
  // link resolves to a harmless relative URL.
  // (No .html suffix: a same-origin relative .html link navigates the app window
  // by design, which would take the harness away.)
  ['entity &#106;avascript:', `[Open](&#106;avascript:${PAY_REL})`, 'inert'],
  ['entity java&Tab;script:', `[Open](java&Tab;script:${PAY_REL})`, 'inert'],
  ['entity javascript&colon;', `[Open](javascript&colon;${PAY_REL})`, 'inert'],
  ['entity &#x6A;avascript:', `[Open](&#x6A;avascript:${PAY_REL})`, 'inert'],
  ['NBSP before the scheme', `[Open](\u00a0javascript:${PAY_REL})`, 'inert'],
  // Legitimate links and images keep working.
  ['https link', '[site](https://example.com/a?b=1&c=2)', 'allowed', { open: 'https://example.com/a?b=1&c=2' }],
  ['http link', '[site](http://example.com/)', 'allowed', { open: 'http://example.com/' }],
  ['cross-origin .html opens in a new tab', '[page](https://example.com/report.html)', 'allowed', { open: 'https://example.com/report.html' }],
  ['mailto link', '[mail](mailto:someone@example.com)', 'allowed', { open: 'mailto:someone@example.com' }],
  ['tel link', '[call](tel:+14165551234)', 'allowed', { open: 'tel:+14165551234' }],
  ['relative link', '[doc](docs/plan.pdf)', 'allowed', { open: ORIGIN + '/docs/plan.pdf' }],
  ['attachment proxy link', '[file](/wp-json/noodled/v1/file/12?_wpnonce=abc)', 'allowed', { open: ORIGIN + '/wp-json/noodled/v1/file/12?_wpnonce=abc' }],
  ['protocol-relative link', '[cdn](//cdn.example.com/x.pdf)', 'allowed', { open: 'http://cdn.example.com/x.pdf' }],
  ['https image', '![chart](https://example.com/chart.png)', 'allowed'],
  ['attachment proxy image', '![photo](/wp-json/noodled/v1/file/5?thumb=1)', 'allowed'],
  ['data:image/png image', '![dot](data:image/png;base64,iVBORw0KGgo=)', 'allowed'],
  ['wiki link still works', 'See [[Note Title]].', 'allowed'],
  ['bare URL autolink', 'Visit https://example.com/page now.', 'allowed', { open: 'https://example.com/page' }],
  // A non-allowed scheme from an import is rendered inert but kept on save.
  ['evernote link kept on save', '[Old note](evernote:///view/1/s1/abc/abc/)', 'blocked', { keep: true }],
];

const OTHER_NOTES = [
  { id: 901, title: 'Note Title', body: 'Embedded body.', notebook: 'General', preview: 'Embedded body.', modified: '' },
];

async function launch(chromium) {
  const tries = [{}, { channel: 'chrome' }, { channel: 'msedge' }];
  let lastErr;
  for (const opt of tries) {
    try { return await chromium.launch({ headless: true, ...opt }); } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

async function main() {
  const { chromium } = loadPlaywright();
  const browser = await launch(chromium);
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await context.route('**/*', route => {
    const req = route.request();
    const url = req.url();
    if (url === ORIGIN + '/harness.html') return route.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(__dirname, 'harness.html')) });
    if (url === ORIGIN + '/noodled.js') return route.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(JS_FILE) });
    if (url === ORIGIN + '/page.html') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>page</title>same-origin page' });
    if (url.startsWith(ORIGIN + '/wp-json/') && req.resourceType() === 'fetch') return route.fulfill({ contentType: 'application/json', body: '[]' });
    return route.abort();
  });
  const page = await context.newPage();

  async function boot() {
    await page.goto(ORIGIN + '/harness.html');
    await page.waitForFunction(() => typeof renderMarkdown === 'function' && typeof renderContent === 'function' && typeof currentBody === 'function');
    await page.waitForFunction(() => document.getElementById('splash').classList.contains('hidden'), null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      window.__opened = [];
      window.open = (u) => { window.__opened.push(String(u)); return null; };
      localStorage.removeItem('pwned');
    });
  }
  await boot();

  let failed = 0, passed = 0;
  for (const [name, md, expect, opts = {}] of CASES) {
    const problems = [];
    let r;
    try {
      r = await page.evaluate(async ({ md, others }) => {
        showRawMarkdown = false;
        notes = others.map(n => ({ ...n }));
        activeNote = { id: 900, title: 'Link safety', body: md, notebook: 'General', modified: '', attachments: [], tags: [] };
        window.__opened = [];
        renderContent();
        await new Promise(res => setTimeout(res, 30));
        const nb = document.getElementById('noteBody');
        const links = [...nb.querySelectorAll('a')].filter(a => !a.closest('.transclude-head'));
        const imgs = [...nb.querySelectorAll('img')];
        const info = {
          links: links.map(a => ({ attr: a.getAttribute('href'), data: a.getAttribute('data-href'), wiki: a.classList.contains('wikilink'), protocol: (() => { try { return new URL(a.href).protocol; } catch (e) { return 'bad'; } })() })),
          imgs: imgs.map(i => ({ src: i.getAttribute('src'), data: i.getAttribute('data-src'), protocol: i.getAttribute('src') == null ? null : (() => { try { return new URL(i.src).protocol; } catch (e) { return 'bad'; } })() })),
          scriptish: nb.querySelectorAll('script, iframe[src^="javascript"], [onerror], [onload]').length,
        };
        const saved = currentBody();
        for (const a of links) if (!a.classList.contains('wikilink')) a.click();
        await new Promise(res => setTimeout(res, 150));
        info.opened = window.__opened.slice();
        info.saved = saved;
        info.href = location.href;
        info.pwned = localStorage.getItem('pwned');
        return info;
      }, { md, others: OTHER_NOTES });
      await page.waitForTimeout(100);
      const after = await page.evaluate(() => ({ href: location.href, pwned: localStorage.getItem('pwned') })).catch(() => ({ href: 'navigated', pwned: null }));
      if (after.href !== ORIGIN + '/harness.html') { problems.push('page navigated to ' + after.href); await boot(); }
      if (r.pwned || after.pwned) { problems.push('PAYLOAD RAN (localStorage.pwned set)'); await page.evaluate(() => localStorage.removeItem('pwned')); }
    } catch (e) { problems.push('threw: ' + e.message.split('\n')[0]); await boot(); }

    if (r) {
      const allowed = ['http:', 'https:', 'mailto:', 'tel:'];
      const nonWiki = r.links.filter(l => !l.wiki);
      if (r.scriptish) problems.push('script-bearing element rendered');
      for (const u of r.opened) {
        const p = (() => { try { return new URL(u).protocol; } catch (e) { return 'bad'; } })();
        if (!allowed.includes(p)) problems.push('window.open got ' + JSON.stringify(u));
      }
      if (expect === 'blocked') {
        for (const l of nonWiki) if (l.attr !== '#') problems.push('link not blocked: href=' + JSON.stringify(l.attr));
        for (const i of r.imgs) if (i.src != null) problems.push('image not blocked: src=' + JSON.stringify(i.src));
        if (r.opened.length) problems.push('blocked link opened: ' + JSON.stringify(r.opened));
      } else if (expect === 'inert') {
        for (const l of nonWiki) if (l.attr !== '#' && !['http:', 'https:'].includes(l.protocol)) problems.push('link resolves to ' + l.protocol);
      } else {
        if (!nonWiki.length && !r.imgs.length && !r.links.length) problems.push('nothing rendered');
        for (const l of nonWiki) if (l.attr === '#' || !allowed.includes(l.protocol)) problems.push('legit link broken: ' + JSON.stringify(l));
        for (const i of r.imgs) if (i.src == null || !['http:', 'https:', 'data:'].includes(i.protocol)) problems.push('legit image broken: ' + JSON.stringify(i));
        if (opts.open && JSON.stringify(r.opened) !== JSON.stringify([opts.open])) problems.push('expected window.open ' + opts.open + ', got ' + JSON.stringify(r.opened));
      }
      // Legit links, and blocked ones marked keep, must save back as typed (a blocked
      // URL is kept in data-href). Other blocked payloads may be normalised on save
      // (CR to LF, NUL dropped, target trimmed); they stay blocked either way.
      const formed = nonWiki.length || r.imgs.length;
      if (formed && (expect === 'allowed' || opts.keep) && r.saved !== null && r.saved.replace(/\s+$/, '') !== md.trim()) problems.push('save changed the markdown: ' + JSON.stringify(md) + ' -> ' + JSON.stringify(r.saved));
    }
    if (problems.length) { failed++; console.log('FAIL  ' + name); for (const p of problems) console.log('      ' + p); }
    else { passed++; console.log('PASS  ' + name); }
  }

  // Same-origin .html still opens in the app window (the one navigation kept).
  {
    const name = 'same-origin .html opens in the app window';
    await page.evaluate(() => {
      showRawMarkdown = false;
      activeNote = { id: 900, title: 'Nav', body: '[page](/page.html)', notebook: 'General', modified: '', attachments: [], tags: [] };
      renderContent();
    });
    await Promise.all([
      page.waitForURL(ORIGIN + '/page.html', { timeout: 5000 }).catch(() => {}),
      page.evaluate(() => document.querySelector('#noteBody a').click()),
    ]);
    if (page.url() === ORIGIN + '/page.html') { passed++; console.log('PASS  ' + name); }
    else { failed++; console.log('FAIL  ' + name + ' (url is ' + page.url() + ')'); }
  }

  await browser.close();
  console.log('');
  console.log(`${passed} passed, ${failed} failed (${CASES.length + 1} cases)`);
  process.exit(failed ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(2); });
