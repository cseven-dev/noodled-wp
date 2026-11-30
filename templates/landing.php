<?php if ( ! defined( 'ABSPATH' ) ) exit; ?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title><?php echo esc_html__( 'Noodled — A Local-First Markdown Note-Taking App for WordPress', 'noodled' ); ?></title>
<meta name="description" content="<?php echo esc_attr__( 'Noodled is a fast, private, local-first markdown notes app that runs on your own WordPress. Wiki-links, GitHub sync, voice memos, offline PWA, family sharing, and 50+ power tools. Free and open.', 'noodled' ); ?>">
<meta name="keywords" content="<?php echo esc_attr__( 'note taking app, markdown notes, WordPress note plugin, local-first notes, wiki-links, Evernote alternative, self-hosted notes, private notes app, PKM, personal knowledge management, GitHub sync notes, offline notes, voice memo notes, markdown editor', 'noodled' ); ?>">
<meta name="author" content="c-Seven Development">
<meta name="robots" content="index, follow">
<link rel="canonical" href="https://noodled.ca/">

<!-- Open Graph / Facebook -->
<meta property="og:type" content="website">
<meta property="og:url" content="https://noodled.ca/">
<meta property="og:title" content="<?php echo esc_attr__( 'Noodled — A Local-First Markdown Note-Taking App for WordPress', 'noodled' ); ?>">
<meta property="og:description" content="<?php echo esc_attr__( 'A fast, private notes app where your half-baked thoughts get to connect, link up, and actually go somewhere. Plain markdown. Yours forever. Runs on your own WordPress.', 'noodled' ); ?>">
<meta property="og:image" content="https://noodled.ca/wp-content/plugins/noodled/assets/og-image.png">
<meta property="og:site_name" content="Noodled">
<meta property="og:locale" content="<?php echo esc_attr( get_locale() ); ?>">

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="<?php echo esc_attr__( 'Noodled — Local-First Markdown Notes for WordPress', 'noodled' ); ?>">
<meta name="twitter:description" content="<?php echo esc_attr__( 'A fast, private notes app with wiki-links, GitHub sync, voice memos, and 50+ power tools. Runs on your own WordPress. Free.', 'noodled' ); ?>">
<meta name="twitter:image" content="https://noodled.ca/wp-content/plugins/noodled/assets/og-image.png">

<!-- Structured Data -->
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Noodled",
  "applicationCategory": "ProductivityApplication",
  "operatingSystem": "WordPress",
  "description": <?php echo wp_json_encode( __( 'A local-first markdown note-taking app that runs as a WordPress plugin. Features wiki-links, GitHub sync, voice memos, offline PWA support, family sharing, and 50+ editor tools.', 'noodled' ) ); ?>,
  "url": "https://noodled.ca",
  "downloadUrl": "https://c7.ca/noodled/noodled.zip",
  "softwareRequirements": "WordPress 5.9+, PHP 8.0+, MySQL",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "CAD"
  },
  "author": {
    "@type": "Organization",
    "name": "c-Seven Development",
    "url": "https://cseven.ca"
  },
  "featureList": [
    <?php echo wp_json_encode( __( 'Markdown editing with live preview', 'noodled' ) ); ?>,
    <?php echo wp_json_encode( __( 'Wiki-links with backlink tracking', 'noodled' ) ); ?>,
    <?php echo wp_json_encode( __( 'Bidirectional GitHub sync', 'noodled' ) ); ?>,
    <?php echo wp_json_encode( __( 'Voice memo recording and Plaud import', 'noodled' ) ); ?>,
    <?php echo wp_json_encode( __( 'Offline PWA support', 'noodled' ) ); ?>,
    <?php echo wp_json_encode( __( 'PIN-based passwordless login', 'noodled' ) ); ?>,
    <?php echo wp_json_encode( __( 'Family sharing with per-notebook permissions', 'noodled' ) ); ?>,
    <?php echo wp_json_encode( __( 'Evernote import', 'noodled' ) ); ?>,
    <?php echo wp_json_encode( __( 'Focus timer, zen mode, reading mode', 'noodled' ) ); ?>,
    <?php echo wp_json_encode( __( 'Full-text search with highlighting', 'noodled' ) ); ?>,
    <?php echo wp_json_encode( __( 'Note templates and daily journal', 'noodled' ) ); ?>,
    <?php echo wp_json_encode( __( 'White-label branding', 'noodled' ) ); ?>

  ]
}
</script>

<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-HMPWDP2MTN"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-HMPWDP2MTN');
</script>

<link rel="icon" type="image/png" sizes="192x192" href="https://noodled.ca/wp-content/plugins/noodled/assets/icon-192.png">
<link rel="apple-touch-icon" href="https://noodled.ca/wp-content/plugins/noodled/assets/icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700;9..144,900&family=Inter:wght@400;500;600;700&family=Caveat:wght@500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<script>
/* Light/dark theme toggle. Sets the class immediately (no flash), respects the
   visitor's OS preference, and remembers their choice. Button injected on load. */
(function () {
  var KEY = 'noodled-landing-theme', root = document.documentElement;
  function cur() { return root.classList.contains('dark') ? 'dark' : 'light'; }
  function apply(t) {
    root.classList.toggle('dark', t === 'dark');
    var b = document.getElementById('noodThemeBtn');
    if (b) b.textContent = t === 'dark' ? '☀︎' : '☾';
  }
  var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  apply(saved || ((window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'));
  window.noodToggleTheme = function () {
    var n = cur() === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, n); } catch (e) {}
    apply(n);
  };
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.createElement('button');
    b.id = 'noodThemeBtn'; b.className = 'theme-toggle'; b.type = 'button';
    b.setAttribute('aria-label', <?php echo wp_json_encode( __( 'Toggle dark mode', 'noodled' ) ); ?>);
    b.setAttribute('data-tip', <?php echo wp_json_encode( __( 'Switch light / dark', 'noodled' ) ); ?>);
    b.onclick = window.noodToggleTheme;
    b.textContent = cur() === 'dark' ? '☀︎' : '☾';
    var cta = document.querySelector('.nav-cta');
    if (cta && cta.parentNode) cta.parentNode.insertBefore(b, cta.nextSibling);
    else document.body.appendChild(b);
    // Close the mobile nav after tapping a section link.
    document.querySelectorAll('.nav-links a').forEach(function (a) {
      a.addEventListener('click', function () {
        var nav = document.querySelector('.nav');
        if (nav) nav.classList.remove('nav-open');
        var burger = document.querySelector('.nav-burger');
        if (burger) burger.setAttribute('aria-expanded', 'false');
      });
    });
  });
  window.noodToggleNav = function (btn) {
    var nav = document.querySelector('.nav');
    if (!nav) return;
    var open = nav.classList.toggle('nav-open');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
})();
</script>
<style>
/* ============================================================
   Noodled — marketing landing
   Blend identity: c-Seven warm paper + plainspoken voice,
   Noodled azure (#0078D4) as the single accent.
   ============================================================ */

:root {
  --n-blue:       #0078D4;
  --n-blue-hi:    #2E97F0;
  --n-blue-deep:  #0A559E;
  --n-blue-hover: #0A66B8;
  --n-blue-soft:  #E3F1FC;
  --n-blue-wash:  #F1F7FD;

  --ink:        #1A1A1A;
  --ink-soft:   #3A3A3A;
  --slate:      #6B6B6B;
  --rule:       #E6E1DA;
  --paper:      #FAF6F0;
  --paper-alt:  #F3ECE1;
  --white:      #FFFFFF;

  --app-bg:     #16181C;
  --app-panel:  #1B1E24;
  --app-rail:   #121419;
  --app-line:   #2A2E36;
  --app-ink:    #E8EAED;
  --app-dim:    #9CA3AF;
  --app-faint:  #8b90a0; /* >= 4.5:1 on the dark app-bg/footer (was #6B7280, ~3.66:1) */

  --font-display: 'Fraunces', Georgia, serif;
  --font-sans:    'Inter', system-ui, -apple-system, sans-serif;
  --font-hand:    'Caveat', 'Bradley Hand', cursive;
  --font-mono:    'JetBrains Mono', ui-monospace, Menlo, monospace;

  --max: 1180px;
  --shadow-sm: 0 1px 2px rgba(20,12,0,.06);
  --shadow-md: 0 10px 34px rgba(20,30,60,.10);
  --shadow-lg: 0 26px 70px rgba(15,30,70,.18);
  --ease: cubic-bezier(.22,.61,.36,1);
}

/* ── Dark theme (toggle) — flip the tokens; the live-demo section is already dark ── */
html.dark {
  --ink:        #E8EAED;
  --ink-soft:   #C2C7CF;
  --slate:      #9CA3AF;
  --rule:       #2A2E36;
  --paper:      #14161A;
  --paper-alt:  #1B1E24;
  --white:      #1B1E24;
  --n-blue:       #2E97F0;
  --n-blue-hover: #57ADF5;
  --n-blue-soft:  rgba(46,151,240,.16);
  --n-blue-wash:  #121A26;
  --shadow-sm: 0 1px 2px rgba(0,0,0,.4);
  --shadow-md: 0 10px 34px rgba(0,0,0,.5);
  --shadow-lg: 0 26px 70px rgba(0,0,0,.6);
}
html.dark body { background: var(--paper); color: var(--ink); }
html.dark .nav { background: rgba(18,20,24,.82); }
html.dark .nav.is-stuck { box-shadow: 0 6px 24px rgba(0,0,0,.45); }
html.dark .card:hover { border-color: #2A4A66; }
@media (max-width: 700px) { html.dark .nav { background: rgba(18,20,24,.97); } }
/* Hand-drawn / icon SVGs hardcode the light-mode accent; track the dark token. */
html.dark [stroke="#0078D4"], html.dark [stroke="#2E97F0"] { stroke: var(--n-blue); }

/* ── Theme toggle button (injected) ── */
.theme-toggle {
  margin-left: 10px; flex-shrink: 0; width: 40px; height: 40px; border-radius: 50%;
  border: 1px solid var(--rule); background: var(--white); color: var(--ink); cursor: pointer;
  font-size: 17px; line-height: 1; display: inline-flex; align-items: center; justify-content: center;
  box-shadow: var(--shadow-sm); transition: transform .15s ease, background .25s, color .25s, border-color .25s;
}
.theme-toggle:hover { transform: translateY(-1px) scale(1.06); border-color: var(--n-blue); }

/* ── Tooltips (nice, on any [data-tip] element) ── */
[data-tip] { position: relative; }
[data-tip]::after {
  content: attr(data-tip); position: absolute; bottom: calc(100% + 11px); left: 50%;
  transform: translateX(-50%) translateY(5px); width: max-content; max-width: 230px; text-align: center;
  background: var(--ink); color: var(--paper); font-family: var(--font-sans); font-size: 12.5px; font-weight: 500;
  line-height: 1.35; padding: 8px 12px; border-radius: 10px; box-shadow: var(--shadow-md);
  opacity: 0; pointer-events: none; transition: opacity .16s var(--ease), transform .16s var(--ease); z-index: 9999;
}
[data-tip]::before {
  content: ''; position: absolute; bottom: calc(100% + 5px); left: 50%; transform: translateX(-50%);
  border: 6px solid transparent; border-top-color: var(--ink); opacity: 0; transition: opacity .16s; z-index: 9999;
}
[data-tip]:hover::after, [data-tip]:focus-visible::after { opacity: 1; transform: translateX(-50%) translateY(0); }
[data-tip]:hover::before, [data-tip]:focus-visible::before { opacity: 1; }
html.dark [data-tip]::after { background: #20242C; color: var(--ink); box-shadow: 0 10px 30px rgba(0,0,0,.5); }
html.dark [data-tip]::before { border-top-color: #20242C; }
@media (max-width: 700px) { [data-tip]::after, [data-tip]::before { display: none; } }
/* The theme toggle sits at the far-right edge — right-anchor its tip so the
   bubble can't be clipped by `overflow-x: clip`. */
.theme-toggle[data-tip]::after { left: auto; right: 0; transform: translateX(0) translateY(5px); }
.theme-toggle[data-tip]:hover::after, .theme-toggle[data-tip]:focus-visible::after { transform: translateX(0) translateY(0); }
.theme-toggle[data-tip]::before { left: auto; right: 14px; transform: translateX(0); }

/* Keyboard focus indicators on landing interactive elements. */
.theme-toggle:focus-visible, .btn:focus-visible, .nav-links a:focus-visible { outline: 2px solid var(--n-blue); outline-offset: 2px; }

/* ── Mobile overflow guards ── */
@media (max-width: 880px) { .float-card { display: none !important; } }

* { box-sizing: border-box; }
html { scroll-behavior: smooth; overflow-x: clip; }
/* Honor the OS "reduce motion" setting: no wiggle, flip, draw, or smooth scroll. */
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { animation: none !important; transition-duration: .001ms !important; }
}
body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 17px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  overflow-x: clip;
  padding-top: 44px;
}
a { color: inherit; }
::selection { background: var(--n-blue); color: #fff; }

/* ============================================================
   C-SEVEN RIBBON (standard black top bar)
   ============================================================ */
.c7-ribbon{position:fixed;top:0;left:0;right:0;height:44px;background:#000;color:#fff;z-index:9999;display:flex;align-items:center;border-bottom:1px solid rgba(255,255,255,0.08)}
.c7-ribbon-inner{width:100%;padding:0 32px;display:flex;align-items:center;justify-content:space-between;gap:16px}
.c7-back{display:inline-flex;align-items:center;gap:10px;color:#fff;text-decoration:none;font-family:var(--font-sans);font-size:13.5px;font-weight:500;letter-spacing:0.01em;transition:color 0.2s ease,gap 0.25s ease}
.c7-back:hover{color:#d97757;gap:14px}
.c7-back-arrow{transition:transform 0.25s ease;display:inline-flex}
.c7-back:hover .c7-back-arrow{transform:translateX(-3px)}
.c7-brand{display:inline-flex;align-items:center;gap:8px;color:rgba(255,255,255,0.7);text-decoration:none;font-family:var(--font-sans);font-size:12px;font-weight:400;letter-spacing:0.02em;transition:color 0.2s ease}
.c7-brand:hover{color:#fff}
.c7-brand-label{font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.55)}
.c7-brand img{height:18px;width:auto;display:block}
@media(max-width:500px){.c7-ribbon-inner{padding:0 16px}.c7-back{font-size:13px}.c7-brand-label{display:none}.c7-brand img{height:16px}}

/* ============================================================
   The page-threading noodle (fixed SVG, drawn by scroll)
   ============================================================ */
.thread {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}
.thread path {
  fill: none;
  stroke: var(--n-blue);
  stroke-width: 3.5;
  stroke-linecap: round;
  opacity: .16;
}

/* ============================================================
   NAV
   ============================================================ */
.nav {
  position: sticky;
  top: 44px;
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 28px;
  padding: 14px clamp(20px, 5vw, 48px);
  background: rgba(250,246,240,.82);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid transparent;
  transition: border-color .25s, box-shadow .25s, background .25s;
}
.nav.is-stuck {
  border-bottom-color: var(--rule);
  box-shadow: 0 6px 24px rgba(20,30,60,.05);
}
/* On touch/small screens the blur repaints the nav region every frame while
   scrolling — drop it for an opaque bar so scrolling stays smooth. */
@media (max-width: 700px) {
  .nav { backdrop-filter: none; -webkit-backdrop-filter: none; background: rgba(250,246,240,.97); }
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  text-decoration: none;
  font-family: var(--font-display);
  font-weight: 900;
  font-size: 25px;
  letter-spacing: -.02em;
  color: var(--n-blue);
}
.brand svg { display: block; overflow: visible; }
.nav-links {
  display: flex;
  gap: 26px;
  margin-left: 8px;
  font-weight: 500;
  font-size: 15px;
}
.nav-links a {
  position: relative;
  text-decoration: none;
  color: var(--ink-soft);
  padding: 4px 0;
  transition: color .15s;
}
.nav-links a::after {
  content: "";
  position: absolute;
  left: 0; right: 100%;
  bottom: -1px;
  height: 2px;
  background: var(--n-blue);
  border-radius: 2px;
  transition: right .2s var(--ease);
}
.nav-links a:hover { color: var(--n-blue); }
.nav-links a:hover::after { right: 0; }
.nav-cta { margin-left: auto; }
.nav-burger {
  display: none; align-items: center; justify-content: center;
  width: 40px; height: 40px; margin-left: 6px; font-size: 20px; line-height: 1;
  background: var(--white); color: var(--ink); border: 1px solid var(--rule);
  border-radius: 50%; cursor: pointer;
}
.nav-burger:focus-visible { outline: 2px solid var(--n-blue); outline-offset: 2px; }

/* ============================================================
   BUTTONS
   ============================================================ */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 13px 26px;
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 700;
  line-height: 1;
  color: #fff;
  background: var(--n-blue);
  border: none;
  border-radius: 999px;
  cursor: pointer;
  text-decoration: none;
  white-space: nowrap;
  transition: background .14s, transform .12s, box-shadow .2s;
  box-shadow: 0 6px 18px rgba(0,120,212,.26);
}
.btn:hover { background: var(--n-blue-hover); box-shadow: 0 10px 26px rgba(0,120,212,.34); }
.btn:active { transform: translateY(1px); }
.btn--ghost {
  background: transparent;
  color: var(--n-blue);
  box-shadow: inset 0 0 0 2px var(--n-blue);
}
.btn--ghost:hover { background: var(--n-blue); color: #fff; box-shadow: inset 0 0 0 2px var(--n-blue); }
.btn--lg { padding: 16px 32px; font-size: 16px; }

.wrap { max-width: var(--max); margin: 0 auto; padding-inline: clamp(20px, 5vw, 48px); position: relative; z-index: 2; }
.eyebrow {
  display: inline-flex; align-items: center; gap: 8px;
  font-size: 12.5px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase;
  color: var(--n-blue);
}
.eyebrow::before { content: ""; width: 22px; height: 2px; background: var(--n-blue); border-radius: 2px; }
h1,h2,h3 { font-family: var(--font-display); font-weight: 900; letter-spacing: -.018em; line-height: 1.02; margin: 0; }
.hand { font-family: var(--font-hand); font-weight: 600; color: var(--n-blue); }

/* ============================================================
   HERO
   ============================================================ */
.hero {
  position: relative;
  padding: clamp(40px, 7vw, 88px) 0 clamp(48px, 7vw, 96px);
  overflow: clip;
}
.hero__grid {
  display: grid;
  grid-template-columns: 1.04fr .96fr;
  gap: clamp(32px, 5vw, 64px);
  align-items: center;
}
.hero h1 {
  font-size: clamp(3.4rem, 7.4vw, 6.6rem);
  line-height: .94;
  margin-bottom: .5em;
}
.hero h1 .noodle-word { position: relative; color: var(--n-blue); white-space: nowrap; }
.hero h1 .noodle-word svg {
  position: absolute; left: -1%; width: 102%; bottom: -.04em; height: .15em; overflow: visible;
}
.hero__sub {
  margin: 26px 0 0;
  max-width: 30ch;
  font-size: clamp(18px, 1.5vw, 21px);
  line-height: 1.55;
  color: var(--ink-soft);
}
.hero__sub b { color: var(--ink); font-weight: 600; }
.hero__cta { display: flex; gap: 14px; margin-top: 32px; flex-wrap: wrap; align-items: center; }
.hero__note {
  margin-top: 18px; font-size: 14px; color: var(--slate); display: flex; align-items: center; gap: 8px;
}
.hero__note .dot { width: 7px; height: 7px; border-radius: 50%; background: #36b37e; box-shadow: 0 0 0 3px rgba(54,179,126,.18); }
.hero__eyebrow { margin-bottom: 22px; }

.hero__stage { position: relative; height: 100%; min-height: 380px; }
.float-card {
  position: absolute;
  background: var(--white);
  border-radius: 16px;
  box-shadow: var(--shadow-md);
  border: 1px solid var(--rule);
  padding: 16px 18px;
  width: 250px;
  opacity: .9;
  transform: rotate(var(--rot, 0deg));
}
.float-card .fc-title { font-family: var(--font-display); font-weight: 700; font-size: 16px; margin: 0 0 8px; letter-spacing: 0; }
.float-card p { margin: 0; font-size: 13.5px; color: var(--slate); line-height: 1.5; }
.float-card .chip {
  display: inline-block; font-size: 11px; font-weight: 600; color: var(--n-blue);
  background: var(--n-blue-soft); padding: 2px 9px; border-radius: 999px; margin-top: 10px;
}
.float-card .bar { height: 7px; border-radius: 4px; background: var(--paper-alt); margin: 7px 0; }
.float-card .bar.s { width: 60%; }
.wlink { color: var(--n-blue); font-weight: 600; border-bottom: 2px solid var(--n-blue-soft); }

.type-card {
  position: relative; z-index: 3;
  background: var(--white);
  border-radius: 18px;
  box-shadow: var(--shadow-lg);
  border: 1px solid var(--rule);
  padding: 40px 32px 28px;
  width: min(420px, 92%);
  margin-left: auto;
  /* Subtle card lean; the whole card (text included) rides this one angle. */
  transform: rotate(-3deg);
  backface-visibility: hidden;
}
/* stacked-deck look: the backings sit squarely BEHIND the front card at the
   same angle (no extra rotation), just offset down-right so they peek as a
   clean pile rather than skewing the view. */
.type-card::before, .type-card::after {
  content: ""; position: absolute; inset: 0; border-radius: 18px; z-index: -1;
  background: var(--white); border: 1px solid var(--rule); box-shadow: var(--shadow-md);
}
.type-card::before { transform: translate(6px, 12px); }
.type-card::after  { transform: translate(12px, 24px); }
.type-card.land { animation: tcLand .66s var(--ease); }
/* A new note flips in like a card being turned over, with a quick flicker.
   Every frame keeps the resting -3deg z-lean so the card lands at its angle. */
@keyframes tcLand {
  0%   { transform: perspective(1000px) translateY(-12px) rotateY(82deg) rotate(-3deg) scale(.95); opacity: 0; }
  22%  { opacity: .25; }
  38%  { opacity: 1; }
  46%  { transform: perspective(1000px) translateY(0) rotateY(-14deg) rotate(-3deg) scale(1.015); opacity: .55; }
  58%  { opacity: 1; }
  70%  { transform: perspective(1000px) rotateY(7deg) rotate(-3deg) scale(1); opacity: .8; }
  82%  { opacity: 1; }
  100% { transform: perspective(1000px) translateY(0) rotateY(0deg) rotate(-3deg) scale(1); opacity: 1; }
}
.type-card__top { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; }
.demo-pause { margin-left: auto; font: inherit; font-size: 10px; line-height: 1; letter-spacing: 1px; color: inherit; background: rgba(128,128,128,.18); border: 1px solid rgba(128,128,128,.35); border-radius: 6px; padding: 5px 8px; cursor: pointer; }
.demo-pause:hover { background: rgba(128,128,128,.3); }
.demo-pause:focus-visible { outline: 2px solid var(--n-blue-hi, #2E97F0); outline-offset: 2px; }
.demo-pause[hidden] { display: none; }
.type-card__top .tdot { width: 11px; height: 11px; border-radius: 50%; }
.type-card__title { margin-left: 8px; font-size: 13px; color: var(--slate); font-weight: 600; }
.type-body { font-size: 16px; line-height: 1.7; min-height: 188px; }
.type-body h3 { font-family: var(--font-display); font-size: 21px; font-weight: 900; margin: 0 0 8px; letter-spacing: -.01em; }
.type-body .ti { color: var(--slate); }
.type-body .tt { display: inline-block; font-size: 12px; font-weight: 600; color: var(--n-blue); background: var(--n-blue-soft); padding: 1px 8px; border-radius: 999px; }
.type-body .chk { color: var(--n-blue); font-weight: 700; }
.type-body .done { color: var(--slate); text-decoration: line-through; }
.caret { display: inline-block; width: 2px; height: 1.05em; background: var(--n-blue); vertical-align: -2px; animation: blink 1s steps(2) infinite; margin-left: 1px; }
@keyframes blink { 50% { opacity: 0; } }
.type-card__foot { margin-top: 16px; padding-top: 13px; border-top: 1px solid var(--rule); display: flex; gap: 16px; font-size: 12.5px; color: var(--slate); }
.type-card__foot b { color: var(--n-blue); font-weight: 700; font-variant-numeric: tabular-nums; }

.type-body code { font-family: var(--font-mono); font-size: .86em; background: var(--paper-alt); border: 1px solid var(--rule); padding: 1px 6px; border-radius: 5px; }
/* demo note attachments — a fake photo / file / Plaud capture under the typed text */
.tc-attach { margin-top: 14px; display: flex; flex-wrap: wrap; gap: 10px; }
.tc-attach:empty { display: none; }
.tc-photo {
  width: 96px; height: 72px; border-radius: 10px; flex-shrink: 0; position: relative; overflow: hidden;
  border: 1px solid var(--rule); box-shadow: var(--shadow-sm);
  background: linear-gradient(135deg, #7cc6ff 0%, #5b8def 45%, #b58bff 100%);
}
.tc-photo.cam2 { background: linear-gradient(135deg, #ffb36b, #ff7e7e 55%, #8a5cff); }
.tc-photo.cam3 { background: linear-gradient(135deg, #5be1c1, #3a9bd8 55%, #5b6cff); }
.tc-photo::after { content: '\1F5BC'; position: absolute; right: 6px; bottom: 3px; font-size: 13px; filter: drop-shadow(0 1px 2px rgba(0,0,0,.45)); }
.tc-file, .tc-plaud {
  display: inline-flex; align-items: center; gap: 8px; padding: 9px 13px; border-radius: 10px;
  border: 1px solid var(--rule); background: var(--paper-alt); font-size: 12.5px; color: var(--ink-soft); font-weight: 600;
}
.tc-file .ic { font-size: 16px; }
.tc-plaud { background: var(--n-blue-soft); border-color: transparent; color: var(--n-blue-deep); }
html.dark .tc-plaud { color: var(--n-blue-hi); }
.tc-plaud .wave { display: inline-flex; gap: 2px; align-items: flex-end; height: 16px; }
.tc-plaud .wave i { width: 3px; height: 10px; background: currentColor; border-radius: 2px; opacity: .8; animation: tcwave 1s ease-in-out infinite; }
.tc-plaud .wave i:nth-child(2){ height: 16px; animation-delay: .15s; }
.tc-plaud .wave i:nth-child(3){ height: 8px;  animation-delay: .30s; }
.tc-plaud .wave i:nth-child(4){ height: 14px; animation-delay: .45s; }
@keyframes tcwave { 0%,100% { transform: scaleY(.55); } 50% { transform: scaleY(1); } }
@media (max-width: 600px) { .tc-photo { width: 88px; height: 66px; } }

.noodle-word svg path {
  fill: none;
  stroke: var(--n-blue);
  stroke-width: 6;
  stroke-linecap: round;
  stroke-dasharray: 620;
  stroke-dashoffset: 620;
  animation: draw 1.5s var(--ease) .55s forwards;
}
@keyframes draw { to { stroke-dashoffset: 0; } }

@keyframes wiggle {
  0%,100% { transform: translateY(0) rotate(var(--rot, 0deg)); }
  50% { transform: translateY(-6px) rotate(calc(var(--rot, 0deg) + 2deg)); }
}
.wiggle { animation: wiggle 6s ease-in-out infinite; }
.wiggle.slow { animation-duration: 8.5s; }
.float-card { animation: wiggle 7s ease-in-out infinite; }

.card.in .card__ico svg path,
.card.in .card__ico svg circle,
.card.in .card__ico svg line { animation: drawico 1.1s var(--ease) forwards; }
.card__ico svg path, .card__ico svg circle, .card__ico svg line {
  stroke-dasharray: 200; stroke-dashoffset: 200;
}
@keyframes drawico { to { stroke-dashoffset: 0; } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; }
}

/* ============================================================
   reveal
   ============================================================ */
.reveal { opacity: 0; transform: translateY(26px); transition: opacity .7s var(--ease), transform .7s var(--ease); }
.reveal.in { opacity: 1; transform: none; }
.reveal.d1 { transition-delay: .08s; }
.reveal.d2 { transition-delay: .16s; }
.reveal.d3 { transition-delay: .24s; }

/* ============================================================
   trust strip
   ============================================================ */
.trust { padding: 8px 0 4px; }
.trust__inner {
  display: flex; align-items: center; gap: clamp(20px, 4vw, 48px); flex-wrap: wrap; justify-content: center;
  color: var(--slate); font-size: 14px; font-weight: 500;
}
.trust__inner b { color: var(--ink-soft); font-weight: 700; }
.trust .pill {
  display: inline-flex; align-items: center; gap: 8px;
  background: var(--white); border: 1px solid var(--rule); border-radius: 999px;
  padding: 8px 16px; box-shadow: var(--shadow-sm);
}

/* ============================================================
   SECTION: the app, live (dark showpiece)
   ============================================================ */
.live {
  position: relative;
  margin: clamp(70px, 9vw, 120px) 0;
}
.live__head { text-align: center; max-width: 640px; margin: 0 auto clamp(36px, 5vw, 56px); }
.live__head h2 { font-size: clamp(2.2rem, 4.4vw, 3.4rem); }
.live__head p { color: var(--ink-soft); font-size: 18px; margin: 16px 0 0; }

.app {
  position: relative;
  background: var(--app-bg);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: var(--shadow-lg), 0 0 0 1px var(--app-line);
  height: 560px;
  display: grid;
  grid-template-columns: 196px 280px 1fr;
  font-size: 14px;
  color: var(--app-ink);
}
.app__topbar {
  grid-column: 1 / -1;
  height: 46px;
  display: flex; align-items: center; gap: 14px;
  padding: 0 16px;
  background: var(--app-rail);
  border-bottom: 1px solid var(--app-line);
}
.app__topbar .tb-brand { font-family: var(--font-display); font-weight: 900; color: var(--n-blue-hi); font-size: 17px; letter-spacing: -.02em; }
.app__topbar .tb-v { font-size: 11px; color: var(--app-faint); }
.app__topbar .tb-spacer { flex: 1; }
.app__topbar .tb-chip { font-size: 12px; color: var(--app-dim); padding: 5px 11px; border-radius: 7px; background: rgba(255,255,255,.04); }
.app__topbar .tb-chip.act { color: var(--n-blue-hi); background: rgba(46,151,240,.12); }

.app__rail { grid-row: 2; background: var(--app-rail); border-right: 1px solid var(--app-line); padding: 14px 10px; }
.rail-h { font-size: 10.5px; letter-spacing: .12em; text-transform: uppercase; color: var(--app-faint); padding: 4px 10px 10px; }
.rail-item { display: flex; align-items: center; gap: 9px; padding: 8px 10px; border-radius: 8px; color: var(--app-dim); font-weight: 500; cursor: default; }
.rail-item.act { background: rgba(46,151,240,.14); color: #fff; }
.rail-item .nbk { width: 8px; height: 8px; border-radius: 50%; }
.rail-item .ct { margin-left: auto; font-size: 11px; color: var(--app-faint); }

.app__list { grid-row: 2; background: var(--app-panel); border-right: 1px solid var(--app-line); padding: 12px; overflow: hidden; }
.list-search { background: var(--app-rail); border: 1px solid var(--app-line); border-radius: 9px; padding: 8px 12px; color: var(--app-faint); font-size: 13px; margin-bottom: 12px; }
.note-row { padding: 11px 12px; border-radius: 10px; margin-bottom: 4px; cursor: default; border-left: 2px solid transparent; }
.note-row.act { background: rgba(255,255,255,.05); border-left-color: var(--n-blue-hi); }
.note-row .nr-t { font-weight: 600; color: var(--app-ink); font-size: 14px; margin-bottom: 3px; }
.note-row .nr-m { font-size: 12px; color: var(--app-faint); }
.note-row.act .nr-t { color: #fff; }

.app__editor { grid-row: 2; padding: 26px 34px; overflow: hidden; position: relative; }
.ed-toolbar { display: flex; gap: 6px; margin-bottom: 22px; flex-wrap: wrap; }
.ed-toolbar .tool { font-size: 12px; color: var(--app-dim); padding: 5px 10px; border-radius: 7px; background: rgba(255,255,255,.04); }
.ed-title { font-family: var(--font-display); font-weight: 900; font-size: 27px; letter-spacing: -.02em; color: #fff; margin: 0 0 4px; }
.ed-meta { font-size: 12px; color: var(--app-faint); margin-bottom: 22px; }
.ed-body { font-size: 15.5px; line-height: 1.75; color: var(--app-ink); }
.ed-body h2 { font-family: var(--font-display); font-size: 19px; font-weight: 700; color: #fff; margin: 22px 0 10px; letter-spacing: -.01em; }
.ed-body p { margin: 0 0 12px; color: #C9CDD4; }
.ed-body .li { display: flex; gap: 10px; margin: 7px 0; color: #C9CDD4; }
.ed-body .li .bx { color: var(--n-blue-hi); font-weight: 700; }
.ed-body .li.done span { color: var(--app-faint); text-decoration: line-through; }
.ed-body .wl { color: var(--n-blue-hi); border-bottom: 1px solid rgba(46,151,240,.4); }
.ed-body .tg { color: var(--n-blue-hi); font-weight: 600; }
.ed-body code { font-family: var(--font-mono); font-size: 13px; background: rgba(255,255,255,.06); padding: 1px 6px; border-radius: 5px; color: #E6B8FF; }
.ed-caret { display: inline-block; width: 2px; height: 1.1em; background: var(--n-blue-hi); vertical-align: -2px; animation: blink 1s steps(2) infinite; }
.ed-foot { position: absolute; left: 34px; right: 34px; bottom: 16px; display: flex; gap: 18px; font-size: 12px; color: var(--app-faint); border-top: 1px solid var(--app-line); padding-top: 12px; }
.ed-foot b { color: var(--n-blue-hi); font-variant-numeric: tabular-nums; }

.live__anno { position: absolute; font-family: var(--font-hand); font-size: 22px; color: var(--n-blue); pointer-events: none; z-index: 4; }
.live__anno svg { position: absolute; overflow: visible; }
.anno-a { top: -28px; left: 8%; }
.anno-b { right: 4%; top: 38%; text-align: right; }

@media (max-width: 880px) {
  /* Fixed height so the live typewriter doesn't grow the box and shove the rest
     of the page down while scrolling. Editor clips via overflow:hidden. */
  .app { grid-template-columns: 1fr; height: 480px; }
  .app__rail, .app__list { display: none; }
  .live__anno { display: none; }
}

/* ============================================================
   FEATURES
   ============================================================ */
.features { padding: clamp(20px, 4vw, 40px) 0 clamp(60px, 8vw, 100px); }
.features__head { max-width: 720px; margin-bottom: clamp(34px, 5vw, 52px); }
.features__head h2 { font-size: clamp(2.2rem, 4.4vw, 3.3rem); }
.features__head p { color: var(--ink-soft); font-size: 18px; margin: 16px 0 0; }
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}
.card {
  position: relative;
  background: var(--white);
  border: 1px solid var(--rule);
  border-radius: 18px;
  padding: 26px 24px 24px;
  transition: transform .25s var(--ease), box-shadow .25s, border-color .25s;
  overflow: hidden;
}
.card:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); border-color: #D7E6F5; }
.card__ico { width: 52px; height: 52px; margin-bottom: 18px; }
.card__ico svg { width: 52px; height: 52px; overflow: visible; }
.card h3 { font-family: var(--font-display); font-weight: 700; font-size: 20px; letter-spacing: -.01em; margin: 0 0 9px; }
.card p { margin: 0; font-size: 15px; color: var(--slate); line-height: 1.55; }
.card p b { color: var(--ink-soft); font-weight: 600; }
.card--wide { grid-column: span 2; }
.card--blue { background: var(--n-blue); color: #fff; border-color: var(--n-blue); }
.card--blue h3 { color: #fff; }
.card--blue p { color: rgba(255,255,255,.86); }
.card--blue p b { color: #fff; }
.card__tag { position: absolute; top: 20px; right: 22px; font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--n-blue); }
.card--blue .card__tag { color: rgba(255,255,255,.7); }

.kbd-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.kbd { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--ink-soft); }
.kbd kbd {
  font-family: var(--font-mono); font-size: 11.5px; font-weight: 600;
  background: var(--paper-alt); border: 1px solid var(--rule); border-bottom-width: 2px;
  border-radius: 6px; padding: 3px 7px; color: var(--ink);
}

/* ============================================================
   TANGLE -> GRAPH interactive
   ============================================================ */
.tangle { padding: clamp(50px, 7vw, 96px) 0; background: var(--paper-alt); border-block: 1px solid var(--rule); position: relative; }
.tangle__grid { display: grid; grid-template-columns: 1fr 1.1fr; gap: clamp(32px, 5vw, 64px); align-items: center; }
.tangle__copy h2 { font-size: clamp(2rem, 4vw, 3rem); }
.tangle__copy p { color: var(--ink-soft); font-size: 18px; margin: 18px 0 24px; max-width: 42ch; }
.toggle {
  display: inline-flex; background: var(--white); border: 1px solid var(--rule); border-radius: 999px; padding: 4px; gap: 4px; box-shadow: var(--shadow-sm);
}
.toggle button {
  border: none; background: transparent; font-family: var(--font-sans); font-weight: 600; font-size: 14px;
  color: var(--slate); padding: 9px 18px; border-radius: 999px; cursor: pointer; transition: all .2s;
}
.toggle button.act { background: var(--n-blue); color: #fff; }
.graph-stage {
  position: relative; background: var(--white); border: 1px solid var(--rule); border-radius: 20px; box-shadow: var(--shadow-md);
  height: 420px; overflow: hidden;
}
.graph-stage svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.gnode {
  position: absolute; transform: translate(-50%, -50%);
  background: var(--white); border: 1.5px solid var(--n-blue); color: var(--ink);
  font-size: 12.5px; font-weight: 600; padding: 7px 13px; border-radius: 999px;
  box-shadow: 0 4px 12px rgba(0,120,212,.12);
  white-space: nowrap; transition: all .7s var(--ease);
}
.gnode.hub { background: var(--n-blue); color: #fff; border-color: var(--n-blue); font-weight: 700; }

/* ============================================================
   HONEST BIT
   ============================================================ */
.honest { padding: clamp(60px, 9vw, 120px) 0; }
.honest__grid { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(36px, 5vw, 72px); align-items: center; }
.honest h2 { font-size: clamp(2rem, 4vw, 3rem); margin-bottom: 20px; }
.honest p { color: var(--ink-soft); font-size: 17.5px; margin: 0 0 16px; }
.honest p b { color: var(--ink); }
.honest__list { list-style: none; padding: 0; margin: 24px 0 0; display: grid; gap: 14px; }
.honest__list li { display: flex; gap: 14px; align-items: flex-start; font-size: 16px; color: var(--ink-soft); }
.honest__list .tick { flex: none; width: 26px; height: 26px; border-radius: 50%; background: var(--n-blue-soft); color: var(--n-blue); display: grid; place-items: center; font-weight: 800; font-size: 13px; margin-top: 1px; }
.honest__panel {
  background: var(--app-bg); border-radius: 18px; padding: 28px; color: var(--app-ink); box-shadow: var(--shadow-lg); font-family: var(--font-mono); font-size: 13.5px; line-height: 1.9;
}
.honest__panel .c-com { color: var(--app-faint); }
.honest__panel .c-key { color: var(--n-blue-hi); }
.honest__panel .c-str { color: #8FD89A; }
.honest__panel .c-fold { color: #E6B8FF; }
.honest__panel .pl-head { display: flex; gap: 8px; align-items: center; margin-bottom: 16px; font-family: var(--font-sans); }
.honest__panel .pl-head .d { width: 11px; height: 11px; border-radius: 50%; }

/* ============================================================
   FINAL CTA
   ============================================================ */
.finalcta { position: relative; padding: clamp(60px, 8vw, 110px) 0; text-align: center; overflow: clip; }
.finalcta h2 { font-size: clamp(2.6rem, 6vw, 5rem); line-height: .98; }
.finalcta h2 .accent { color: var(--n-blue); position: relative; }
.finalcta p { font-size: 19px; color: var(--ink-soft); margin: 20px auto 32px; max-width: 30ch; }
.finalcta__cta { display: flex; gap: 14px; justify-content: center; flex-wrap: wrap; }
.finalcta .tiny { margin-top: 18px; font-size: 13.5px; color: var(--slate); }

/* ============================================================
   FOOTER
   ============================================================ */
.footer { background: var(--app-bg); color: #fff; padding: 52px 0 34px; position: relative; z-index: 2; }
.footer__row { display: flex; align-items: flex-start; gap: 32px; flex-wrap: wrap; }
.footer__brand { display: flex; flex-direction: column; gap: 12px; max-width: 320px; }
.footer__brand .b { display: inline-flex; align-items: center; gap: 9px; font-family: var(--font-display); font-weight: 900; font-size: 24px; color: var(--n-blue-hi); letter-spacing: -.02em; }
.footer__brand p { margin: 0; color: var(--app-dim); font-size: 14.5px; line-height: 1.6; }
.footer__cols { margin-left: auto; display: flex; gap: clamp(28px, 5vw, 64px); flex-wrap: wrap; }
.footer__col h2 { font-family: inherit; line-height: inherit; margin: 0 0 12px; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: var(--app-faint); font-weight: 700; }
.footer__col a { display: block; color: var(--app-dim); text-decoration: none; font-size: 14.5px; margin-bottom: 9px; transition: color .15s; }
.footer__col a:hover { color: var(--n-blue-hi); }
.footer__fine { margin-top: 40px; padding-top: 22px; border-top: 1px solid var(--app-line); color: var(--app-faint); font-size: 13px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
.footer__fine a { color: var(--app-faint); text-decoration: none; }
.footer__fine a:hover { color: var(--app-dim); }

/* ============================================================
   responsive
   ============================================================ */
@media (max-width: 940px) {
  .grid { grid-template-columns: repeat(2, 1fr); }
  .card--wide { grid-column: span 2; }
}
@media (max-width: 860px) {
  .nav-burger { display: inline-flex; }
  /* Collapse the section links behind the burger instead of hiding them. */
  .nav-links {
    position: absolute; top: 100%; right: 12px; left: 12px;
    flex-direction: column; gap: 4px; padding: 10px;
    background: var(--white); border: 1px solid var(--rule); border-radius: 14px;
    box-shadow: var(--shadow-md); display: none;
  }
  .nav.nav-open .nav-links { display: flex; }
  .nav-links a { padding: 10px 12px; border-radius: 9px; }
  .nav-links a:hover { background: var(--paper-alt); }
  .hero__grid { grid-template-columns: 1fr; }
  .hero__stage { min-height: 340px; margin-top: 8px; }
  .tangle__grid, .honest__grid { grid-template-columns: 1fr; }
  .grid { grid-template-columns: 1fr; }
  .card--wide { grid-column: span 1; }
}
</style>
</head>
<body>

<!-- ============ C-SEVEN RIBBON ============ -->
<div class="c7-ribbon">
  <div class="c7-ribbon-inner">
    <a href="https://c7.ca/lab/" class="c7-back">
      <span class="c7-back-arrow">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"/>
          <polyline points="12 19 5 12 12 5"/>
        </svg>
      </span>
      <?php echo esc_html__( 'Back to the Lab', 'noodled' ); ?>

    </a>
    <a href="https://c7.ca" class="c7-brand" target="_blank" rel="noopener noreferrer" aria-label="<?php echo esc_attr__( 'A product by c-Seven (opens in a new tab)', 'noodled' ); ?>">
      <span class="c7-brand-label"><?php echo esc_html__( 'A product by', 'noodled' ); ?></span>
      <img src="https://c7.ca/wp-content/themes/c7/img/c-Seven-logo-white.png" alt="c-Seven" />
    </a>
  </div>
</div>

<!-- the page-threading noodle (drawn by scroll) -->
<svg class="thread" aria-hidden="true" preserveAspectRatio="none"><path></path></svg>

<!-- ============================ NAV ============================ -->
<header class="nav">
  <a class="brand" href="#top" aria-label="<?php echo esc_attr__( 'Noodled home', 'noodled' ); ?>">
    <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
      <path d="M5 19 C5 11, 12 8, 15 13 C17 16, 12 20, 11 16 C10 12, 17 9, 21 13 C24 16, 23 21, 26 19"
            fill="none" stroke="#0078D4" stroke-width="3" stroke-linecap="round"></path>
    </svg>
    noodled
  </a>
  <nav class="nav-links">
    <a href="#live" data-tip="<?php echo esc_attr__( 'See the editor type in real time', 'noodled' ); ?>"><?php echo esc_html__( 'See it move', 'noodled' ); ?></a>
    <a href="#features"><?php echo esc_html__( 'What it does', 'noodled' ); ?></a>
    <a href="#connect"><?php echo esc_html__( 'Links & voice', 'noodled' ); ?></a>
    <a href="#honest"><?php echo esc_html__( 'The honest bit', 'noodled' ); ?></a>
  </nav>
  <a class="btn nav-cta" href="#get" data-tip="<?php echo esc_attr__( 'Request access — we\'ll email you a login PIN', 'noodled' ); ?>"><?php echo esc_html__( 'Get a noodle', 'noodled' ); ?></a>
  <button class="nav-burger" type="button" aria-label="<?php echo esc_attr__( 'Menu', 'noodled' ); ?>" aria-expanded="false" onclick="noodToggleNav(this)">☰</button>
</header>

<main id="top">

  <!-- ============================ HERO ============================ -->
  <section class="hero">
    <div class="wrap hero__grid">
      <div class="hero__copy">
        <span class="eyebrow hero__eyebrow reveal"><?php echo esc_html__( 'A markdown notebook for tangled minds', 'noodled' ); ?></span>
        <h1 class="reveal d1">
          <?php echo esc_html__( 'Use your', 'noodled' ); ?><br />
          <span class="noodle-word"><?php echo esc_html__( 'noodle', 'noodled' ); ?><svg viewBox="0 0 300 28" preserveAspectRatio="none" aria-hidden="true"><path d="M4 18 C40 8, 70 8, 100 16 C130 24, 160 24, 195 16 C225 9, 262 10, 296 17"></path></svg></span>.
        </h1>
        <p class="hero__sub reveal d2">
          <?php echo wp_kses_post( __( 'Noodled is a fast, <b>local-first</b> notes app where your half-baked thoughts get to connect, link up, and actually go somewhere. Plain markdown. Yours forever.', 'noodled' ) ); ?>

        </p>
        <div class="hero__cta reveal d2">
          <a class="btn btn--lg" href="#get" data-tip="<?php echo esc_attr__( 'Get on the list — it\'s free', 'noodled' ); ?>"><?php echo esc_html__( 'Start noodling — free', 'noodled' ); ?></a>
          <a class="btn btn--ghost btn--lg" href="#live" data-tip="<?php echo esc_attr__( 'Jump to the live editor demo', 'noodled' ); ?>"><?php echo esc_html__( 'Watch it work', 'noodled' ); ?></a>
        </div>
        <div class="hero__note reveal d3">
          <span class="dot"></span> <?php echo esc_html__( 'Runs on your own WordPress. No accounts to beg for.', 'noodled' ); ?>

        </div>
      </div>

      <div class="hero__stage reveal d2">
        <div class="float-card wiggle" style="--rot:-5deg; top: -9%; left: -12%; width: 196px;">
          <p class="fc-title"><?php echo esc_html__( 'Half-thoughts', 'noodled' ); ?></p>
          <div class="bar"></div>
          <div class="bar s"></div>
          <span class="chip"><?php echo esc_html__( '# later', 'noodled' ); ?></span>
        </div>
        <div class="float-card wiggle slow" style="--rot:6deg; bottom: -6%; right: -9%; width: 190px;">
          <p class="fc-title"><?php echo esc_html__( 'Voice memo → text', 'noodled' ); ?></p>
          <p><?php echo esc_html__( 'Plaud dropped a transcript in while you slept.', 'noodled' ); ?></p>
        </div>

        <div class="type-card">
          <div class="type-card__top">
            <span class="tdot" style="background:#ff5f57"></span>
            <span class="tdot" style="background:#febc2e"></span>
            <span class="tdot" style="background:#28c840"></span>
            <span class="type-card__title" id="heroFile" aria-hidden="true"><?php echo esc_html__( 'general / friday-brain-dump.md', 'noodled' ); ?></span>
            <button type="button" class="demo-pause" data-demo-pause aria-pressed="false" aria-label="<?php echo esc_attr__( 'Pause animation', 'noodled' ); ?>"><span aria-hidden="true">&#10074;&#10074;</span></button>
          </div>
          <div class="type-body" id="heroType" aria-hidden="true"></div>
          <div class="tc-attach" id="heroAttach" aria-hidden="true"></div>
          <div class="type-card__foot" aria-hidden="true">
            <span><b id="heroWords">0</b> <?php echo esc_html__( 'words', 'noodled' ); ?></span>
            <span><b id="heroChars">0</b> <?php echo esc_html__( 'chars', 'noodled' ); ?></span>
            <span style="margin-left:auto"><?php echo esc_html__( 'saved · just now', 'noodled' ); ?></span>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ============================ TRUST STRIP ============================ -->
  <section class="trust">
    <div class="wrap trust__inner reveal">
      <span class="pill">&#x2328;&#xFE0E; <?php echo wp_kses_post( __( '<b>Markdown</b> native', 'noodled' ) ); ?></span>
      <span class="pill">&#x2933; <?php echo wp_kses_post( __( '<b>Wiki-links</b> built in', 'noodled' ) ); ?></span>
      <span class="pill">&#x27F3; <?php echo wp_kses_post( __( 'Syncs with <b>GitHub</b>', 'noodled' ) ); ?></span>
      <span class="pill">&#x25CD; <?php echo wp_kses_post( __( '<b>Offline</b> &amp; installable', 'noodled' ) ); ?></span>
      <span class="pill">&#x2731; <?php echo wp_kses_post( __( 'Imports <b>Plaud</b> voice notes', 'noodled' ) ); ?></span>
    </div>
  </section>

  <!-- ============================ THE APP, LIVE ============================ -->
  <section class="live" id="live">
    <div class="wrap">
      <div class="live__head reveal">
        <span class="eyebrow" style="justify-content:center; display:inline-flex;"><?php echo esc_html__( 'The app, live', 'noodled' ); ?></span>
        <h2><?php echo esc_html__( 'Watch a thought tidy itself up.', 'noodled' ); ?></h2>
        <p><?php echo esc_html__( 'This is the real editor. Type markdown, it renders as you go — checklists tick, tags light up, links connect. No "preview" button to babysit.', 'noodled' ); ?></p>
      </div>

      <div style="position:relative;" class="reveal d1">
        <div class="live__anno anno-a">
          <?php echo esc_html__( 'types live', 'noodled' ); ?>

          <svg width="80" height="46" viewBox="0 0 80 46"><path d="M6 4 C30 6, 60 18, 70 40" fill="none" stroke="#0078D4" stroke-width="2.5" stroke-linecap="round"></path><path d="M62 36 L72 41 L66 31" fill="none" stroke="#0078D4" stroke-width="2.5" stroke-linecap="round"></path></svg>
        </div>

        <div class="app">
          <div class="app__topbar">
            <span class="tb-brand" aria-hidden="true">noodled</span>
            <span class="tb-v" aria-hidden="true">v1.1.16</span>
            <span class="tb-spacer"></span>
            <span class="tb-chip act" aria-hidden="true">&#x27F3; <?php echo esc_html__( 'Synced', 'noodled' ); ?></span>
            <span class="tb-chip" aria-hidden="true"><?php echo esc_html__( 'Timer', 'noodled' ); ?></span>
            <span class="tb-chip" aria-hidden="true"><?php echo esc_html__( 'Stats', 'noodled' ); ?></span>
            <span class="tb-chip" aria-hidden="true"><?php echo esc_html__( 'Zen', 'noodled' ); ?></span>
            <button type="button" class="demo-pause" data-demo-pause aria-pressed="false" aria-label="<?php echo esc_attr__( 'Pause animation', 'noodled' ); ?>"><span aria-hidden="true">&#10074;&#10074;</span></button>
          </div>

          <aside class="app__rail" aria-hidden="true">
            <div class="rail-h"><?php echo esc_html__( 'Notebooks', 'noodled' ); ?></div>
            <div class="rail-item act"><span class="nbk" style="background:#9CC9A1"></span> <?php echo esc_html__( 'General', 'noodled' ); ?> <span class="ct">12</span></div>
            <div class="rail-item"><span class="nbk" style="background:#2E9AA5"></span> <?php echo esc_html__( 'Mobile', 'noodled' ); ?> <span class="ct">0</span></div>
            <div class="rail-item"><span class="nbk" style="background:#F5C242"></span> <?php echo esc_html__( 'Plans', 'noodled' ); ?> <span class="ct">4</span></div>
            <div class="rail-item"><span class="nbk" style="background:#E26E6E"></span> <?php echo esc_html__( 'Plaud', 'noodled' ); ?> <span class="ct">15</span></div>
            <div class="rail-h" style="margin-top:14px"><?php echo esc_html__( 'Views', 'noodled' ); ?></div>
            <div class="rail-item">&#x2605; <?php echo esc_html__( 'Starred', 'noodled' ); ?></div>
            <div class="rail-item">&#x2326; <?php echo esc_html__( 'Trash', 'noodled' ); ?></div>
          </aside>

          <div class="app__list" aria-hidden="true">
            <div class="list-search"><?php echo esc_html__( 'Search notes…', 'noodled' ); ?></div>
            <div class="note-row act"><div class="nr-t"><?php echo esc_html__( 'Establishing a local test bed', 'noodled' ); ?></div><div class="nr-m"><?php echo esc_html__( 'just now · General', 'noodled' ); ?></div></div>
            <div class="note-row"><div class="nr-t"><?php echo esc_html__( 'Friday brain-dump', 'noodled' ); ?></div><div class="nr-m"><?php echo esc_html__( '9m ago · General', 'noodled' ); ?></div></div>
            <div class="note-row"><div class="nr-t"><?php echo esc_html__( 'QA playbook', 'noodled' ); ?></div><div class="nr-m"><?php echo esc_html__( '2h ago · Plans', 'noodled' ); ?></div></div>
            <div class="note-row"><div class="nr-t"><?php echo esc_html__( 'Dropshipping notes', 'noodled' ); ?></div><div class="nr-m"><?php echo esc_html__( '5h ago · Plans', 'noodled' ); ?></div></div>
            <div class="note-row"><div class="nr-t"><?php echo esc_html__( 'Standup — voice memo', 'noodled' ); ?></div><div class="nr-m"><?php echo esc_html__( 'yesterday · Plaud', 'noodled' ); ?></div></div>
          </div>

          <div class="app__editor" aria-hidden="true">
            <div class="ed-toolbar">
              <span class="tool">&bull; <?php echo esc_html__( 'List', 'noodled' ); ?></span><span class="tool">&#x2611; <?php echo esc_html__( 'Check', 'noodled' ); ?></span><span class="tool">H</span>
              <span class="tool"><?php echo esc_html__( 'Source', 'noodled' ); ?></span><span class="tool"><?php echo esc_html__( 'TOC', 'noodled' ); ?></span><span class="tool"><?php echo esc_html__( 'Find', 'noodled' ); ?></span>
              <span class="tool"><?php echo esc_html__( 'Read', 'noodled' ); ?></span><span class="tool"><?php echo esc_html__( 'Zen', 'noodled' ); ?></span><span class="tool">&#x23F1; <?php echo esc_html__( 'Goal', 'noodled' ); ?></span><span class="tool">&#x1F399; <?php echo esc_html__( 'Mic', 'noodled' ); ?></span>
            </div>
            <h1 class="ed-title" id="edTitle"><?php echo esc_html__( 'Establishing a local test bed', 'noodled' ); ?></h1>
            <div class="ed-meta"><?php echo esc_html__( '2026-05-30 22:23 · General · auto-saved', 'noodled' ); ?></div>
            <div class="ed-body" id="edType"></div>
            <div class="ed-foot">
              <span><b id="edWords">0</b> <?php echo esc_html__( 'words', 'noodled' ); ?></span>
              <span><b id="edChars">0</b> <?php echo esc_html__( 'chars', 'noodled' ); ?></span>
              <span><b id="edRead">1</b> <?php echo esc_html__( 'min read', 'noodled' ); ?></span>
              <span style="margin-left:auto">&#x25A2; <?php echo esc_html__( 'goal: 250 words', 'noodled' ); ?></span>
            </div>
          </div>
        </div>

        <div class="live__anno anno-b">
          <?php echo esc_html__( 'links connect notes', 'noodled' ); ?>

          <svg width="90" height="40" viewBox="0 0 90 40"><path d="M84 4 C60 8, 30 14, 10 34" fill="none" stroke="#0078D4" stroke-width="2.5" stroke-linecap="round"></path><path d="M18 30 L8 36 L16 24" fill="none" stroke="#0078D4" stroke-width="2.5" stroke-linecap="round"></path></svg>
        </div>
      </div>
    </div>
  </section>

  <!-- ============================ FEATURES ============================ -->
  <section class="features" id="features">
    <div class="wrap">
      <div class="features__head reveal">
        <span class="eyebrow"><?php echo esc_html__( 'Things it does', 'noodled' ); ?></span>
        <h2><?php echo esc_html__( 'Small app. Surprisingly deep noodle.', 'noodled' ); ?></h2>
        <p><?php echo esc_html__( 'Everything below ships in the box — no plugins to chase, no "pro tier" holding your features hostage.', 'noodled' ); ?></p>
      </div>

      <div class="grid">
        <article class="card reveal">
          <div class="card__ico">
            <svg viewBox="0 0 48 48" fill="none" stroke="#0078D4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <path d="M7 34 V14 L17 26 L27 14 V34"></path>
              <path d="M37 14 V32"></path><path d="M31 26 L37 33 L43 26"></path>
            </svg>
          </div>
          <h3><?php echo esc_html__( 'Plain markdown, always', 'noodled' ); ?></h3>
          <p><?php echo wp_kses_post( __( 'Type <b>#</b>, <b>*</b>, <b>- [ ]</b> and watch it render live. Your notes are just <b>.md files</b> with frontmatter — readable in 50 years, not locked in a database you\'ll never see.', 'noodled' ) ); ?></p>
        </article>

        <article class="card card--wide card--blue reveal d1">
          <span class="card__tag"><?php echo esc_html__( 'the good stuff', 'noodled' ); ?></span>
          <div class="card__ico">
            <svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="14" r="6"></circle>
              <circle cx="36" cy="34" r="6"></circle>
              <circle cx="36" cy="12" r="5"></circle>
              <path d="M17 18 C24 24, 28 26, 31 30"></path>
              <path d="M16 12 C24 12, 28 12, 31 12"></path>
            </svg>
          </div>
          <h3><?php echo esc_html__( 'Wiki-links that make your notes a brain', 'noodled' ); ?></h3>
          <p><?php echo wp_kses_post( __( 'Wrap anything in <b>[[double brackets]]</b> and it becomes a link. Noodled tracks backlinks, spots broken ones, and can draw the whole tangle as a graph. Ideas stop being islands.', 'noodled' ) ); ?></p>
        </article>

        <article class="card reveal">
          <div class="card__ico">
            <svg viewBox="0 0 48 48" fill="none" stroke="#0078D4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <rect x="12" y="22" width="24" height="16" rx="3"></rect>
              <path d="M17 22 V16 a7 7 0 0 1 14 0 V22"></path>
              <circle cx="24" cy="30" r="2.4"></circle>
            </svg>
          </div>
          <h3><?php echo esc_html__( 'Local-first & private', 'noodled' ); ?></h3>
          <p><?php echo wp_kses_post( __( 'Notes <i>and</i> attachments live in <b>your</b> database, on <b>your</b> WordPress, behind a passwordless PIN login. Files are served through a private gate — never a public URL — so nobody stumbles onto them.', 'noodled' ) ); ?></p>
        </article>

        <article class="card reveal">
          <div class="card__ico">
            <svg viewBox="0 0 48 48" fill="none" stroke="#0078D4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 20 a13 13 0 0 1 24 -3"></path><path d="M36 8 V17 H27"></path>
              <path d="M36 28 a13 13 0 0 1 -24 3"></path><path d="M12 40 V31 H21"></path>
            </svg>
          </div>
          <h3><?php echo esc_html__( 'Everywhere, in lockstep', 'noodled' ); ?></h3>
          <p><?php echo wp_kses_post( __( 'Two-way <b>GitHub sync</b> keeps the desktop app and the web app identical. Edit on your laptop, pick up on your phone. Pulls quietly every 5 minutes.', 'noodled' ) ); ?></p>
        </article>

        <article class="card reveal d1">
          <div class="card__ico">
            <svg viewBox="0 0 48 48" fill="none" stroke="#0078D4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <line x1="10" y1="24" x2="10" y2="24"></line>
              <line x1="16" y1="18" x2="16" y2="30"></line>
              <line x1="22" y1="12" x2="22" y2="36"></line>
              <line x1="28" y1="16" x2="28" y2="32"></line>
              <line x1="34" y1="20" x2="34" y2="28"></line>
              <line x1="40" y1="23" x2="40" y2="25"></line>
            </svg>
          </div>
          <h3><?php echo esc_html__( 'Talk, don\'t type', 'noodled' ); ?></h3>
          <p><?php echo wp_kses_post( __( '<b>Dictate</b> straight into a note — tap the mic and your words land at the cursor. Or let <b>Plaud</b> drop transcribed recordings into a notebook while you\'re busy living.', 'noodled' ) ); ?></p>
        </article>

        <article class="card card--wide reveal d2">
          <span class="card__tag"><?php echo esc_html__( 'for deep work', 'noodled' ); ?></span>
          <div class="card__ico">
            <svg viewBox="0 0 48 48" fill="none" stroke="#0078D4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="24" cy="24" r="4"></circle>
              <circle cx="24" cy="24" r="11"></circle>
              <circle cx="24" cy="24" r="18"></circle>
            </svg>
          </div>
          <h3><?php echo esc_html__( 'Zen, typewriter & reading modes', 'noodled' ); ?></h3>
          <p><?php echo wp_kses_post( __( 'Fade everything but the line you\'re on. Keep your cursor centered. Or hit reading mode and let the chrome disappear. There\'s a <b>Pomodoro timer</b> and a word-count goal for the days you need a nudge.', 'noodled' ) ); ?></p>
          <div class="kbd-row">
            <span class="kbd"><kbd><?php echo esc_html__( 'Ctrl', 'noodled' ); ?></kbd><kbd>P</kbd> <?php echo esc_html__( 'jump to note', 'noodled' ); ?></span>
            <span class="kbd"><kbd><?php echo esc_html__( 'Ctrl', 'noodled' ); ?></kbd><kbd>J</kbd> <?php echo esc_html__( 'daily journal', 'noodled' ); ?></span>
            <span class="kbd"><kbd><?php echo esc_html__( 'Ctrl', 'noodled' ); ?></kbd><kbd>.</kbd> <?php echo esc_html__( 'quick capture', 'noodled' ); ?></span>
          </div>
        </article>

        <article class="card reveal">
          <div class="card__ico">
            <svg viewBox="0 0 48 48" fill="none" stroke="#0078D4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <rect x="8" y="11" width="32" height="26" rx="3"></rect>
              <circle cx="18" cy="20" r="3"></circle>
              <path d="M10 33 L20 23 L27 30 L33 25 L38 29"></path>
            </svg>
          </div>
          <h3><?php echo esc_html__( 'Drop in a photo. Or fifty.', 'noodled' ); ?></h3>
          <p><?php echo wp_kses_post( __( 'Hit <b>+ Photos</b> and they land in a tidy gallery below your note — tap to open the <b>lightbox</b>, with the camera, date and location read from each shot\'s <b>EXIF</b>. Every image stays private to you.', 'noodled' ) ); ?></p>
        </article>

        <article class="card card--wide reveal d1">
          <span class="card__tag"><?php echo esc_html__( 'for the whole house', 'noodled' ); ?></span>
          <div class="card__ico">
            <svg viewBox="0 0 48 48" fill="none" stroke="#0078D4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="16" cy="16" r="6"></circle>
              <circle cx="33" cy="19" r="5"></circle>
              <path d="M6 39 a10 10 0 0 1 20 0"></path>
              <path d="M28 35 a8 8 0 0 1 14 4"></path>
            </svg>
          </div>
          <h3><?php echo esc_html__( 'A noodle for your people', 'noodled' ); ?></h3>
          <p><?php echo wp_kses_post( __( 'Invite family with a one-tap email PIN. Share a notebook or a single note, read-only or read-write. Or give someone a <b>drop folder</b> — anything they put there shows up in your account under their name. Perfect for kids, parents, or a shared brain.', 'noodled' ) ); ?></p>
        </article>
      </div>
    </div>
  </section>

  <!-- ============================ TANGLE -> GRAPH ============================ -->
  <section class="tangle" id="connect">
    <div class="wrap tangle__grid">
      <div class="tangle__copy reveal">
        <span class="eyebrow"><?php echo esc_html__( 'Connect the dots', 'noodled' ); ?></span>
        <h2><?php echo esc_html__( 'Your thoughts were never a list.', 'noodled' ); ?></h2>
        <p><?php echo esc_html__( 'Most apps file ideas into folders and forget them. Noodled lets them link to each other — so the mess in your head becomes a map you can actually walk.', 'noodled' ); ?></p>
        <div class="toggle" role="group" aria-label="<?php echo esc_attr__( 'View mode', 'noodled' ); ?>">
          <button type="button" data-graph="tangle" aria-pressed="false"><?php echo esc_html__( 'Raw tangle', 'noodled' ); ?></button>
          <button type="button" data-graph="graph" class="act" aria-pressed="true"><?php echo esc_html__( 'Noodled', 'noodled' ); ?></button>
        </div>
        <p style="margin-top:18px; font-size:14px; color:var(--slate);">
          <span class="hand" style="font-size:19px;"><?php echo esc_html__( 'psst —', 'noodled' ); ?></span> <?php echo esc_html__( 'drag your brain into shape. Same notes, suddenly navigable.', 'noodled' ); ?>

        </p>
      </div>

      <div class="graph-stage reveal d1" id="graphStage">
        <svg aria-hidden="true"></svg>
        <span class="gnode hub"><?php echo esc_html__( 'onboarding flow', 'noodled' ); ?></span>
        <span class="gnode"><?php echo esc_html__( 'first question', 'noodled' ); ?></span>
        <span class="gnode"><?php echo esc_html__( 'activation', 'noodled' ); ?></span>
        <span class="gnode"><?php echo esc_html__( 'empty states', 'noodled' ); ?></span>
        <span class="gnode"><?php echo esc_html__( 'QA playbook', 'noodled' ); ?></span>
        <span class="gnode"><?php echo esc_html__( 'voice memo', 'noodled' ); ?></span>
        <span class="gnode"><?php echo esc_html__( '#idea', 'noodled' ); ?></span>
        <span class="gnode"><?php echo esc_html__( 'retention', 'noodled' ); ?></span>
        <span class="gnode"><?php echo esc_html__( 'Dana\'s notes', 'noodled' ); ?></span>
      </div>
    </div>
  </section>

  <!-- ============================ THE HONEST BIT ============================ -->
  <section class="honest" id="honest">
    <div class="wrap honest__grid">
      <div class="reveal">
        <span class="eyebrow"><?php echo esc_html__( 'The honest bit', 'noodled' ); ?></span>
        <h2><?php echo esc_html__( 'It\'s your stuff. We mean it.', 'noodled' ); ?></h2>
        <p><?php echo esc_html__( 'Look — plenty of note apps are lovely until the company gets bought, the prices climb, and your decade of thinking is hostage behind an export button that "isn\'t quite ready yet."', 'noodled' ); ?></p>
        <p><?php echo wp_kses_post( __( 'Noodled is the opposite bet. It\'s a <b>self-contained plugin</b> that lives on hosting <b>you</b> control. The notes are plain files. If we vanished tomorrow, you\'d lose nothing but our company.', 'noodled' ) ); ?></p>
        <ul class="honest__list">
          <li><span class="tick">&#x2713;</span> <?php echo wp_kses_post( __( 'Plain <b>.md</b> on disk — open them in any editor, ever.', 'noodled' ) ); ?></li>
          <li><span class="tick">&#x2713;</span> <?php echo esc_html__( 'Bidirectional GitHub sync — you keep a full version history.', 'noodled' ); ?></li>
          <li><span class="tick">&#x2713;</span> <?php echo esc_html__( 'Passwordless PIN login, 1-year sessions, family sharing.', 'noodled' ); ?></li>
          <li><span class="tick">&#x2713;</span> <?php echo esc_html__( 'Installs as a PWA and works offline on the subway.', 'noodled' ); ?></li>
        </ul>
      </div>

      <div class="honest__panel reveal d1" aria-hidden="true">
        <div class="pl-head">
          <span class="d" style="background:#ff5f57"></span>
          <span class="d" style="background:#febc2e"></span>
          <span class="d" style="background:#28c840"></span>
          <span style="color:var(--app-dim); margin-left:6px; font-size:12px;"><?php echo esc_html__( 'friday-brain-dump.md', 'noodled' ); ?></span>
        </div>
        <span class="c-com">---</span><br />
        <span class="c-key"><?php echo esc_html__( 'title', 'noodled' ); ?></span><?php echo esc_html__( ': Friday brain-dump', 'noodled' ); ?><br />
        <span class="c-key"><?php echo esc_html__( 'created', 'noodled' ); ?></span>: <span class="c-str">2026-05-30T18:04:00</span><br />
        <span class="c-key"><?php echo esc_html__( 'modified', 'noodled' ); ?></span>: <span class="c-str">2026-05-30T22:23:00</span><br />
        <span class="c-key"><?php echo esc_html__( 'source', 'noodled' ); ?></span>: <span class="c-str"><?php echo esc_html__( 'noodled-web', 'noodled' ); ?></span><br />
        <span class="c-com">---</span><br /><br />
        <span class="c-fold"><?php echo esc_html__( '# Friday brain-dump', 'noodled' ); ?></span><br /><br />
        <?php echo esc_html__( 'what if', 'noodled' ); ?> <span class="c-key"><?php echo esc_html__( '[[onboarding flow]]', 'noodled' ); ?></span> <?php echo esc_html__( 'opened', 'noodled' ); ?><br />
        <?php echo esc_html__( 'with a single question?', 'noodled' ); ?><br /><br />
        <?php echo esc_html__( '- [ ] sketch it before standup', 'noodled' ); ?><br />
        <?php echo esc_html__( '- [x] tell Dana so she keeps me honest', 'noodled' ); ?><br /><br />
        <span class="c-com"><?php echo esc_html__( '#idea #product', 'noodled' ); ?></span>
      </div>
    </div>
  </section>

  <!-- ============================ FAQ ============================ -->
  <style>
    .faq__list { max-width: 760px; margin: 30px auto 0; }
    .faq details { border: 1px solid var(--rule); border-radius: 14px; background: var(--white); margin-bottom: 12px; box-shadow: var(--shadow-sm); }
    .faq summary { cursor: pointer; list-style: none; padding: 17px 20px; font-family: var(--font-display); font-weight: 700; font-size: 18px; color: var(--ink); display: flex; justify-content: space-between; align-items: center; gap: 14px; }
    .faq summary::-webkit-details-marker { display: none; }
    .faq summary::after { content: "+"; color: var(--n-blue); font-size: 24px; line-height: 1; flex: none; transition: transform .2s var(--ease); }
    .faq details[open] summary::after { transform: rotate(45deg); }
    .faq summary:focus-visible { outline: 2px solid var(--n-blue); outline-offset: 2px; border-radius: 14px; }
    .faq__a { padding: 0 20px 18px; color: var(--slate); line-height: 1.62; font-size: 15.5px; }
    .faq__a b { color: var(--ink); }
  </style>
  <section class="faq" id="faq">
    <div class="wrap">
      <div class="reveal" style="text-align:center">
        <span class="eyebrow"><?php echo esc_html__( 'Questions, answered straight', 'noodled' ); ?></span>
        <h2><?php echo esc_html__( 'The bits people ask', 'noodled' ); ?></h2>
      </div>
      <div class="faq__list reveal d1">
        <details>
          <summary><?php echo esc_html__( 'Is it actually free?', 'noodled' ); ?></summary>
          <div class="faq__a"><?php echo esc_html__( 'Yes. The plugin is free to download and use. No seats, no per-note limits, no trial clock. If we ever add a paid tier it\'ll be for extras — the core stays free and the plugin never disables itself.', 'noodled' ); ?></div>
        </details>
        <details>
          <summary><?php echo esc_html__( 'Where do my notes actually live?', 'noodled' ); ?></summary>
          <div class="faq__a"><?php echo wp_kses_post( __( 'On <b>your</b> WordPress install, as plain <b>.md</b> files (with optional bidirectional GitHub sync). No third-party cloud, no lock-in. If Noodled disappeared tomorrow you\'d still have every note in a format any editor can open.', 'noodled' ) ); ?></div>
        </details>
        <details>
          <summary><?php echo esc_html__( 'Do I need to be technical to set it up?', 'noodled' ); ?></summary>
          <div class="faq__a"><?php echo wp_kses_post( __( 'If you can install a WordPress plugin, you can run Noodled. Upload the zip, activate, and visit <b>/noodled</b>. There\'s a first-run setup that walks you through the rest.', 'noodled' ) ); ?></div>
        </details>
        <details>
          <summary><?php echo esc_html__( 'Does it work offline and on my phone?', 'noodled' ); ?></summary>
          <div class="faq__a"><?php echo esc_html__( 'Both. It installs as a PWA ("Add to home screen"), reads your previously-opened notes offline, and queues any edits to sync the moment you\'re back online.', 'noodled' ); ?></div>
        </details>
        <details>
          <summary><?php echo esc_html__( 'Can my family or team use it too?', 'noodled' ); ?></summary>
          <div class="faq__a"><?php echo esc_html__( 'Yes — invite people with a one-click PIN email (no passwords). Everyone\'s notes are private by default; you choose exactly which notebooks or notes to share, and there\'s no admin "god-view" of other people\'s notes.', 'noodled' ); ?></div>
        </details>
        <details>
          <summary><?php echo esc_html__( 'How is this different from Notion or Evernote?', 'noodled' ); ?></summary>
          <div class="faq__a"><?php echo esc_html__( 'Those are someone else\'s servers holding your thinking. Noodled is local-first and self-hosted: plain files you own, on infrastructure you control, with the editor power-tools (wiki-links, voice memos, templates, 50+ tools) layered on top — not the other way around.', 'noodled' ); ?></div>
        </details>
      </div>
    </div>
  </section>

  <!-- ============================ FINAL CTA ============================ -->
  <section class="finalcta" id="get">
    <div class="wrap">
      <span class="eyebrow reveal" style="display:inline-flex; justify-content:center;"><?php echo esc_html__( 'Get a noodle', 'noodled' ); ?></span>
      <h2 class="reveal d1"><?php echo esc_html__( 'Go on.', 'noodled' ); ?><br /><span class="accent"><?php echo esc_html__( 'Use your noodle.', 'noodled' ); ?></span></h2>
      <p class="reveal d2"><?php echo esc_html__( 'Request a noodle below. Once you\'re approved, we\'ll email you a login PIN and you can start untangling. It\'s free.', 'noodled' ); ?></p>
      <div class="finalcta__cta reveal d2">
        <a class="btn btn--lg" href="https://c7.ca/noodled/noodled.zip" id="dl-btn"><?php echo esc_html__( 'Download the plugin', 'noodled' ); ?></a>
        <a class="btn btn--ghost" href="#live" data-tip="<?php echo esc_attr__( 'Back to the live editor demo', 'noodled' ); ?>"><?php echo esc_html__( 'See it move again', 'noodled' ); ?></a>
      </div>
      <p class="tiny reveal d3" id="dl-note">WordPress 5.9+ &middot; PHP 8+ &middot; MySQL &middot; made in Toronto by <a href="https://c7.ca" style="color:var(--n-blue); text-decoration:none; font-weight:600;">c-Seven</a></p>
    </div>
  </section>

</main>

<!-- ============================ FOOTER ============================ -->
<footer class="footer">
  <div class="wrap">
    <div class="footer__row">
      <div class="footer__brand">
        <span class="b">
          <svg width="26" height="26" viewBox="0 0 30 30" aria-hidden="true">
            <path d="M5 19 C5 11, 12 8, 15 13 C17 16, 12 20, 11 16 C10 12, 17 9, 21 13 C24 16, 23 21, 26 19" fill="none" stroke="#2E97F0" stroke-width="3" stroke-linecap="round"></path>
          </svg>
          noodled
        </span>
        <p><?php echo esc_html__( 'A local-first markdown notebook for tangled minds. Use your noodle.', 'noodled' ); ?></p>
      </div>
      <div class="footer__cols">
        <div class="footer__col">
          <h2><?php echo esc_html__( 'Product', 'noodled' ); ?></h2>
          <a href="#features"><?php echo esc_html__( 'Features', 'noodled' ); ?></a>
          <a href="#live"><?php echo esc_html__( 'Live demo', 'noodled' ); ?></a>
          <a href="#connect"><?php echo esc_html__( 'Wiki-links', 'noodled' ); ?></a>
          <a href="#get"><?php echo esc_html__( 'Get a noodle', 'noodled' ); ?></a>
        </div>
        <div class="footer__col">
          <h2><?php echo esc_html__( 'Honest', 'noodled' ); ?></h2>
          <a href="#honest"><?php echo esc_html__( 'Your data', 'noodled' ); ?></a>
          <a href="#faq"><?php echo esc_html__( 'How sync works', 'noodled' ); ?></a>
          <a href="#features"><?php echo esc_html__( 'Keyboard shortcuts', 'noodled' ); ?></a>
        </div>
        <div class="footer__col">
          <h2>c-Seven</h2>
          <a href="https://c7.ca">c7.ca</a>
          <a href="https://c7.ca"><?php echo esc_html__( 'Get support', 'noodled' ); ?></a>
          <a href="https://c7.ca"><?php echo esc_html__( 'Say hi to Simon', 'noodled' ); ?></a>
        </div>
      </div>
    </div>
    <div class="footer__fine">
      <span>&copy; <?php echo esc_html__( '2026 c-Seven Media Inc. · High-tech on a human scale.', 'noodled' ); ?></span>
      <span><a href="<?php echo esc_url( add_query_arg( 'noodled_legal', 'privacy', Noodled_App::get_app_url() ) ); ?>"><?php echo esc_html__( 'Privacy', 'noodled' ); ?></a> &nbsp;&middot;&nbsp; <a href="<?php echo esc_url( add_query_arg( 'noodled_legal', 'terms', Noodled_App::get_app_url() ) ); ?>"><?php echo esc_html__( 'Terms', 'noodled' ); ?></a></span>
    </div>
  </div>
</footer>

<script>
/* ============================================================
   Noodled landing — interactions & animation
   ============================================================ */
(function () {
  "use strict";

  /* ---------- generic visibility scanner ---------- */
  const watchers = [];
  function whenVisible(el, cb, opts) {
    opts = opts || {};
    watchers.push({ el: el, cb: cb, once: opts.once !== false, done: false, ratio: opts.ratio || 0.12 });
  }
  function scan() {
    const vh = window.innerHeight;
    for (const w of watchers) {
      if (w.done) continue;
      const r = w.el.getBoundingClientRect();
      if (r.height === 0 && r.width === 0) continue;
      const visiblePx = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      const enough = visiblePx > Math.min(r.height * w.ratio, vh * 0.18);
      const onScreen = r.top < vh * 0.95 && r.bottom > 0;
      if (enough || onScreen) {
        if (w.once) w.done = true;
        w.cb();
      }
    }
  }
  window.addEventListener("resize", scan);

  /* ---------- nav stuck shadow ---------- */
  const nav = document.querySelector(".nav");
  const onScrollNav = () => nav && nav.classList.toggle("is-stuck", window.scrollY > 8);
  onScrollNav();

  /* ---------- reveals ---------- */
  document.querySelectorAll(".reveal").forEach((el) => {
    whenVisible(el, () => el.classList.add("in"));
  });

  /* ============================================================
     The page-threading noodle
     ============================================================ */
  let threadPath = null, threadLen = 0, threadMax = 0;
  function buildThread() {
    const svg = document.querySelector(".thread");
    if (!svg) return;
    const path = svg.querySelector("path");
    const docH = document.documentElement.scrollHeight;
    const W = window.innerWidth;
    svg.setAttribute("viewBox", `0 0 ${W} ${docH}`);
    svg.style.position = "absolute";
    svg.style.top = "0";
    svg.style.left = "0";
    svg.style.height = docH + "px";
    svg.style.width = "100%";

    const segs = Math.max(6, Math.round(docH / 420));
    const stepY = docH / segs;
    let x = W * 0.5, y = 0, d = `M ${x} ${y}`, dir = 1;
    for (let i = 0; i < segs; i++) {
      const ny = y + stepY;
      const nx = W * (0.5 + dir * (0.3 + (i % 3) * 0.04));
      const cx1 = x + dir * W * 0.14, cy1 = y + stepY * 0.45;
      const cx2 = nx - dir * W * 0.14, cy2 = ny - stepY * 0.45;
      d += ` C ${cx1} ${cy1}, ${cx2} ${cy2}, ${nx} ${ny}`;
      x = nx; y = ny; dir *= -1;
    }
    path.setAttribute("d", d);
    threadPath = path;
    threadLen = path.getTotalLength();
    path.style.strokeDasharray = threadLen;
    threadMax = document.documentElement.scrollHeight - window.innerHeight;
    drawThread();
  }
  function drawThread() {
    if (!threadPath) return;
    const p = threadMax > 0 ? Math.min(1, window.scrollY / threadMax) : 1;
    threadPath.style.strokeDashoffset = threadLen * (1 - Math.min(1, p * 1.08));
  }

  /* ---------- unified rAF-throttled scroll loop ----------
     One listener doing all scroll work, coalesced to one frame. Replaces three
     separate handlers (scan / nav / thread) that each forced a layout read on
     every scroll event — the cause of chunky scrolling on mobile. */
  let scrollTicking = false;
  function onScrollFrame() {
    scrollTicking = false;
    onScrollNav();
    drawThread();
    if (watchers.some((w) => !w.done)) scan();
  }
  window.addEventListener("scroll", () => {
    if (!scrollTicking) { scrollTicking = true; requestAnimationFrame(onScrollFrame); }
  }, { passive: true });

  /* ============================================================
     Typewriter
     ============================================================ */
  /* Animation pause (WCAG 2.2.2): one shared state for both typing demos. */
  const reducedMotion = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  let demoPaused = false;
  let demoWaiters = [];
  function later(fn, ms) {
    setTimeout(() => { if (demoPaused) demoWaiters.push(fn); else fn(); }, ms);
  }
  function setDemoPaused(p) {
    demoPaused = p;
    document.querySelectorAll("[data-demo-pause]").forEach((b) => {
      b.setAttribute("aria-pressed", p ? "true" : "false");
      b.firstElementChild.innerHTML = p ? "&#9654;" : "&#10074;&#10074;";
    });
    if (!p) { const w = demoWaiters; demoWaiters = []; w.forEach((f) => f()); }
  }
  document.querySelectorAll("[data-demo-pause]").forEach((b) => {
    if (reducedMotion()) { b.hidden = true; return; }
    b.addEventListener("click", () => setDemoPaused(!demoPaused));
  });

  function typeHTML(el, html, opts) {
    opts = opts || {};
    const speed = opts.speed || 26;
    const onUpdate = opts.onUpdate || function () {};
    const caret = opts.caret !== false;
    return new Promise((resolve) => {
      // Reduced motion: drop the whole line in at once, no per-character typing.
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        el.innerHTML = html; onUpdate(html); return resolve();
      }
      let i = 0;
      el.innerHTML = "";
      const caretEl = document.createElement("span");
      caretEl.className = opts.caretClass || "caret";
      if (caret) el.appendChild(caretEl);
      let buf = "";
      function paint() {
        el.innerHTML = buf;
        if (caret) el.appendChild(caretEl);
      }
      function step() {
        if (i >= html.length) {
          if (caret) caretEl.remove();
          else paint();
          onUpdate(buf, true);
          return resolve();
        }
        const ch = html[i];
        if (ch === "<") {
          const close = html.indexOf(">", i);
          buf += html.slice(i, close + 1);
          i = close + 1;
          paint();
          return step();
        }
        buf += ch;
        i++;
        paint();
        onUpdate(buf, false);
        let delay = speed;
        if (ch === "\n") delay = speed * 1.1;
        if (".!?:".includes(ch)) delay = speed * 7;
        if (ch === ",") delay = speed * 3;
        delay += Math.random() * 22;
        later(step, delay);
      }
      step();
    });
  }
  function countWords(html) {
    const txt = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (!txt) return { w: 0, c: 0 };
    return { w: txt.split(" ").length, c: txt.replace(/\s/g, "").length };
  }

  /* ============================================================
     HERO self-typing note
     ============================================================ */
  function runHeroNote() {
    const body = document.getElementById("heroType");
    const fileEl = document.getElementById("heroFile");
    const attachEl = document.getElementById("heroAttach");
    const wc = document.getElementById("heroWords");
    const cc = document.getElementById("heroChars");
    if (!body) return;

    const PHOTO = (c) => `<div class="tc-photo ${c || ''}"></div>`;
    const FILE  = (n) => `<div class="tc-file"><span class="ic">\uD83D\uDCC4</span> ${n}</div>`;
    const PLAUD = (t) => `<div class="tc-plaud"><span class="wave"><i></i><i></i><i></i><i></i></span> from Plaud \u00B7 ${t}</div>`;

    const NOTES = [
      { file: "skate / saturday-session.md", steps: [
          { type: `Today I\u2019m gonna land that kickflip\u2026`, speed: 36 },
          { erase: true },
          { type: `Yeah. Right. \uD83D\uDE0C Film the homies instead with the drone, safer on the knees. <span class="tt">#skate</span>`, speed: 26 } ] },
      { file: "voice / from-plaud.md", attach: PLAUD("0:38"), steps: [
          { type: `<h3>Voice memo at the park</h3>\u201CNote to self: stretch <em>before</em> skating, not in the ER waiting room.\u201D Transcribed one-handed while bandaging an ankle.` } ] },
      { file: "home / parenting.md", steps: [
          { type: `<h3>11:47pm search history</h3>\u201Chow to discipline kids in 2026 without screens, sugar, raising your voice, bribery, or eye contact.\u201D <span class="tt">#kids</span>\n\n0 useful results. Closed 14 tabs. We move.` } ] },
      { file: "drones / repair-log.md", attach: PHOTO("cam2"), steps: [
          { type: `<h3>Drone down. Again.</h3>A brand-new failure mode this time. Genuinely impressed. Soldering the <span class="wlink">[[motor lead]]</span> back on for the third time. Before/after for the shame wall: <span class="tt">#drones</span>` } ] },
      { file: "dev / wtf.md", attach: FILE("build-error.log"), steps: [
          { type: `<h3>It\u2019s 2026, why</h3>Build died with <code>PC LOAD LETTER</code>.\n\n\u2026 what the actual f does that even mean. Attaching the log so future-me can also have no idea. <span class="tt">#programming</span>` } ] },
      { file: "home / dishwasher.md", attach: PHOTO("cam3"), steps: [
          { type: `<h3>The dishwasher is dying</h3>Death rattle is back. Manual says check the <span class="wlink">[[drain pump]]</span>. Reality: hand-wash duty till further notice. No skipping the dishes in this house. \u270B <span class="tt">#fixit</span>` } ] },
      { file: "home / dinner.md", steps: [
          { type: `<h3>The 5pm crisis</h3>Tonight\u2019s contenders: tacos (again), \u201CI don\u2019t care, you pick,\u201D or a noble surrender to takeout. Leaning takeout. Guilt: <span class="tt">#pending</span>` } ] },
      { file: "ideas / shower-thoughts.md", attach: PHOTO(""), steps: [
          { type: `<h3>Don\u2019t lose this one</h3>Half-formed idea I refuse to forget. Snapped the whiteboard before the kids \u201Cimprove\u201D it: <span class="tt">#idea</span>` } ] },
      { file: "home / fix-it.md", steps: [
          { type: `<h3>I\u2019ve got this</h3>Watched 3 YouTube videos. Now confident <em>and</em> wrong. Parts ordered. Told the family \u201CI\u2019ve got it.\u201D <span class="wlink">[[I do not got it]]</span> <span class="tt">#fixit</span>` } ] },
      { file: "dev / shipped-it.md", steps: [
          { type: `<h3>Famous last words</h3>\u201CIt works on my machine.\u201D Shipped it. It did not, in fact, work on the machine. A memoir, in production. <span class="tt">#programming</span>` } ] },
      { file: "dev / css-again.md", steps: [
          { type: `<h3>Two hours. One div.</h3>Just needed to center it. Tried flexbox, grid, margin auto, and a quiet prayer. It is now perfectly centered on every screen except mine. <span class="tt">#css</span>` } ] },
      { file: "dev / it-works-now.md", attach: FILE("stack-trace.txt"), steps: [
          { type: `<h3>Changed nothing. Works now.</h3>Reverted my "fix," reloaded, and it just... works. I have learned nothing and I am deeply afraid. <span class="wlink">[[do not touch it]]</span> <span class="tt">#programming</span>` } ] },
      { file: "dev / npm-install.md", steps: [
          { type: `<h3>npm install</h3>Pulled 1,400 packages to make one button slightly rounder. node_modules now has its own gravitational field. <span class="tt">#frontend</span>` } ] },
      { file: "cats / coworker.md", attach: PHOTO("cam2"), steps: [
          { type: `<h3>Standup, interrupted</h3>The cat strolled across the keyboard and pushed straight to main. Honestly? Cleaner than my last PR. <span class="tt">#cats</span>` } ] },
      { file: "cats / 3am.md", steps: [
          { type: `<h3>3:04am</h3>The cat has decided the hallway requires sprinting. Full speed. Both directions. A welfare check on the entire household. <span class="tt">#cats</span>` } ] },
      { file: "family / tech-support.md", steps: [
          { type: `<h3>Helping Mom with the laptop</h3>Step 1: breathe. Step 2: "no, the OTHER click." Step 3: it was muted the entire time. Nobody fist-fought. Personal growth. <span class="wlink">[[she clicked the toolbar ad again]]</span> <span class="tt">#patience</span>` } ] },
      { file: "family / the-printer.md", attach: PHOTO("cam3"), steps: [
          { type: `<h3>The printer war, day 9</h3>Mom swears it's "out of ink." It is out of paper. We both walked away. Slowly. <span class="tt">#techsupport</span>` } ] },
      { file: "groceries / toddler-menu.md", steps: [
          { type: `<h3>Grocery list (per the 2-year-old)</h3>1. mac and cheese\n2. the OTHER mac and cheese\n3. cheese, but the orange one\n4. (vetoed: every vegetable known to science)\n5. mac and cheese <span class="tt">#groceries</span>` } ] },
      { file: "home / honey-do.md", attach: FILE("the-list.pdf"), steps: [
          { type: `<h3>The Honey-Do list has arrived</h3>"Honey, do the gutters." "Honey, do the shelf." "Honey, do the thing from March." It's not a list, it's a roadmap. With deadlines. And a stakeholder. <span class="wlink">[[the thing from March]]</span> <span class="tt">#honeydo</span>` } ] },
      { file: "home / honey-do-2.md", steps: [
          { type: `<h3>Sprint review: Honey-Do</h3>Closed 1 ticket (changed a lightbulb). Reopened: 3. New blocker: "while you're up there..." Velocity trending down. <span class="tt">#honeydo</span> <span class="tt">#home</span>` } ] },
      { file: "dev / the-bug.md", steps: [
          { type: `<h3>Four hours of debugging</h3>It was a missing comma. Then the comma was fine. It was me. I was the missing comma all along. <span class="tt">#programming</span>` } ] },
      { file: "cats / logistics.md", steps: [
          { type: `<h3>Supply chain update</h3>Bought the cat a $40 bed. Cat sleeps exclusively in the $0 box it shipped in. The box has been <span class="wlink">[[promoted to furniture]]</span>. <span class="tt">#cats</span>` } ] },
      { file: "home / negotiations.md", steps: [
          { type: `<h3>Dinner negotiations, round 6</h3>Offered: nuggets, fruit, one noble pea. Counter-offer: mac and cheese, in the blue bowl, NOT the green one. Deal reached. <span class="tt">#parenting</span>` } ] },
      { file: "family / passwords.md", steps: [
          { type: `<h3>"What's my password?"</h3>It's the one on the sticky note. On the monitor. That you are currently looking at. I love you so much. <span class="tt">#techsupport</span>` } ] },
      { file: "home / saturday.md", attach: PLAUD("0:51"), steps: [
          { type: `<h3>Voice memo, while "relaxing"</h3>"Honey, do you have a sec?" Reader: I did not have a sec. The sec became the whole Saturday. It's backlog grooming, but for the garage. <span class="tt">#honeydo</span>` } ] },
    ];

    const sleep = (ms) => new Promise(r => later(r, ms));
    const setCounts = (buf) => { const { w, c } = countWords(buf); if (wc) wc.textContent = w; if (cc) cc.textContent = c; };

    function eraseAll(speed) {
      return new Promise(resolve => {
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { body.innerHTML = ""; setCounts(""); return resolve(); }
        (function step() {
          const txt = body.textContent || "";
          if (!txt.length) { body.innerHTML = ""; setCounts(""); return resolve(); }
          body.textContent = txt.slice(0, -1);
          setCounts(body.textContent);
          later(step, speed);
        })();
      });
    }

    function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    async function runNote(n) {
      const card = body.closest(".type-card");
      if (card) { card.classList.remove("land"); void card.offsetWidth; card.classList.add("land"); }
      if (attachEl) attachEl.innerHTML = "";
      body.innerHTML = ""; setCounts("");
      if (fileEl) fileEl.textContent = n.file;
      for (const s of n.steps) {
        if (s.erase) { await sleep(650); await eraseAll(26); await sleep(220); }
        else { await typeHTML(body, s.type, { speed: s.speed || 28, onUpdate: setCounts }); }
      }
      if (n.attach && attachEl) attachEl.innerHTML = n.attach;
      await sleep(n.attach ? 4400 : 3700);
    }

    async function cycle() { if (reducedMotion()) { await runNote(NOTES[0]); return; } for (;;) { for (const n of shuffle(NOTES)) await runNote(n); } }
    whenVisible(body.closest(".type-card") || body, () => setTimeout(cycle, 400), { ratio: 0.2 });
  }

  /* ============================================================
     APP live demo
     ============================================================ */
  function runAppDemo() {
    const body = document.getElementById("edType");
    const titleEl = document.getElementById("edTitle");
    const wc = document.getElementById("edWords");
    const cc = document.getElementById("edChars");
    const rt = document.getElementById("edRead");
    if (!body) return;

    const NOTES = [
      { title: "Brain dump \u2192 plan", steps: [
          { type: `ok dishwasher is dying again, there's a part, the youtube guy said pump or gasket, need it before it floods, and remember to tell everyone i've got it`, speed: 13 },
          { erase: true },
          { type: `<h2>Dishwasher fix plan</h2><div class="li"><span class="bx">\u25A2</span><span>Check the <span class="wl">[[drain pump]]</span>. The YouTube guy was right (annoyingly)</span></div><div class="li"><span class="bx">\u25A2</span><span>Order the gasket before it floods. Again.</span></div><div class="li done"><span class="bx">\u25A3</span><span>Tell the family "I've got this." Narrator: he did not.</span></div><p><span class="tg">#fixit</span> <span class="tg">#home</span></p>`, speed: 13 } ] },
      { title: "Drone repair log", steps: [
          { type: `<h2>Drone repair log</h2><p>Third solder on the <span class="wl">[[motor lead]]</span>. A brand-new failure mode every single time. Honestly, a real artist.</p><div class="li done"><span class="bx">\u25A3</span><span>Re-tin the pad</span></div><div class="li"><span class="bx">\u25A2</span><span>Maybe stop flying it into the fence</span></div><p><span class="tg">#drones</span></p>`, speed: 14 } ] },
      { title: "Shipped it", steps: [
          { type: `<h2>Famous last words</h2><p>"It works on my machine." Shipped it. <span class="wl">[[OPcache]]</span> had other plans.</p><div class="li"><span class="bx">\u25A2</span><span>Flush the cache <em>before</em> declaring victory</span></div><p><span class="tg">#programming</span> <span class="tg">#humility</span></p>`, speed: 14 } ] },
      { title: "Helping Mom with the laptop", steps: [
          { type: `<h2>Tech support: house call</h2><p>\u201CIt\u2019s broken.\u201D It was muted. The whole time. Nobody fist-fought. Growth.</p><div class="li done"><span class="bx">\u25A3</span><span>Unmute it (the fix, every time)</span></div><div class="li"><span class="bx">\u25A2</span><span>Stop her clicking <span class="wl">[[the toolbar ad]]</span> again</span></div><p><span class="tg">#patience</span> <span class="tg">#techsupport</span></p>`, speed: 14 } ] },
      { title: "Grocery list (per the toddler)", steps: [
          { type: `<h2>Approved menu</h2><div class="li done"><span class="bx">\u25A3</span><span>Mac and cheese</span></div><div class="li done"><span class="bx">\u25A3</span><span>The OTHER mac and cheese</span></div><div class="li"><span class="bx">\u25A2</span><span>Cheese, but the orange one</span></div><div class="li"><span class="bx">\u25A2</span><span>Every vegetable known to science <em>(vetoed)</em></span></div><p><span class="tg">#groceries</span></p>`, speed: 14 } ] },
      { title: "Sprint review: Honey-Do", steps: [
          { type: `<h2>It\u2019s not a list, it\u2019s a roadmap</h2><p>With deadlines. And a stakeholder. Velocity trending down.</p><div class="li done"><span class="bx">\u25A3</span><span>Changed a lightbulb (1 point)</span></div><div class="li"><span class="bx">\u25A2</span><span>The <span class="wl">[[thing from March]]</span></span></div><div class="li"><span class="bx">\u25A2</span><span>\u201CWhile you\u2019re up there\u2026\u201D (new blocker)</span></div><p><span class="tg">#honeydo</span></p>`, speed: 14 } ] },
      { title: "Standup, interrupted", steps: [
          { type: `<h2>The cat pushed to main</h2><p>Strolled across the keyboard and shipped it. Honestly? Cleaner than my last PR.</p><div class="li"><span class="bx">\u25A2</span><span>Revert <span class="wl">[[the cat\u2019s commit]]</span></span></div><div class="li"><span class="bx">\u25A2</span><span>Add branch protection (from the cat)</span></div><p><span class="tg">#cats</span> <span class="tg">#programming</span></p>`, speed: 14 } ] },
      { title: "Two hours. One div.", steps: [
          { type: `<h2>Just needed to center it</h2><p>Tried flexbox, grid, margin auto, and a quiet prayer. Now perfectly centered on every screen <em>except mine</em>.</p><div class="li done"><span class="bx">\u25A3</span><span>Blame the browser</span></div><div class="li"><span class="bx">\u25A2</span><span>Accept that <span class="wl">[[CSS]]</span> won again</span></div><p><span class="tg">#css</span></p>`, speed: 13 } ] },
      { title: "npm install", steps: [
          { type: `<h2>1,400 packages</h2><p>Pulled half the internet to make one button slightly rounder. <code>node_modules</code> now has its own gravitational field.</p><div class="li"><span class="bx">\u25A2</span><span>Pretend to read the <span class="wl">[[audit warnings]]</span></span></div><p><span class="tg">#frontend</span></p>`, speed: 14 } ] },
      { title: "Changed nothing. Works now.", steps: [
          { type: `<h2>Deeply afraid</h2><p>Reverted my \u201Cfix,\u201D reloaded, and it just\u2026 works. I have learned nothing.</p><div class="li done"><span class="bx">\u25A3</span><span>Do not touch it</span></div><div class="li"><span class="bx">\u25A2</span><span>Never speak of <span class="wl">[[the bug]]</span> again</span></div><p><span class="tg">#programming</span></p>`, speed: 14 } ] },
      { title: "3:04am", steps: [
          { type: `<h2>Welfare check: the cat</h2><p>The hallway, apparently, requires sprinting. Full speed. Both directions. A thorough audit of the household.</p><div class="li"><span class="bx">\u25A2</span><span>Investigate the <span class="wl">[[3am zoomies]]</span></span></div><p><span class="tg">#cats</span></p>`, speed: 14 } ] },
    ];

    const sleep = (ms) => new Promise(r => later(r, ms));
    const setCounts = (buf) => {
      const { w, c } = countWords(buf);
      if (wc) wc.textContent = w; if (cc) cc.textContent = c;
      if (rt) rt.textContent = Math.max(1, Math.round(w / 200));
    };
    function eraseAll(speed) {
      return new Promise(resolve => {
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { body.innerHTML = ""; setCounts(""); return resolve(); }
        (function step() {
          const txt = body.textContent || "";
          if (!txt.length) { body.innerHTML = ""; setCounts(""); return resolve(); }
          body.textContent = txt.slice(0, -1); setCounts(body.textContent);
          later(step, speed);
        })();
      });
    }
    async function runNote(n) {
      body.innerHTML = ""; setCounts("");
      if (titleEl) titleEl.textContent = n.title;
      // Keep the highlighted note-list row in step with the note being typed.
      const actRow = document.querySelector(".note-row.act .nr-t");
      if (actRow) actRow.textContent = n.title;
      for (const s of n.steps) {
        if (s.erase) { await sleep(600); await eraseAll(11); await sleep(220); }
        else { await typeHTML(body, s.type, { speed: s.speed || 14, caretClass: "ed-caret", onUpdate: setCounts }); }
      }
      await sleep(5200);
    }
    function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    async function cycle() { if (reducedMotion()) { await runNote(NOTES[0]); return; } for (;;) { for (const n of shuffle(NOTES)) await runNote(n); } }
    whenVisible(body.closest(".app") || body, () => setTimeout(cycle, 300), { ratio: 0.18 });
  }

  /* ============================================================
     TANGLE -> GRAPH toggle
     ============================================================ */
  function runGraph() {
    const stage = document.getElementById("graphStage");
    if (!stage) return;
    const svg = stage.querySelector("svg");
    const nodes = Array.from(stage.querySelectorAll(".gnode"));
    const buttons = document.querySelectorAll("[data-graph]");

    const messy = [
      [18, 22], [70, 16], [40, 42], [82, 52], [24, 70],
      [58, 76], [88, 82], [12, 86], [50, 56],
    ];
    const hubIndex = nodes.findIndex((n) => n.classList.contains("hub"));
    const tidy = nodes.map((_, i) => {
      if (i === hubIndex) return [50, 50];
      const others = nodes.length - 1;
      const k = i < hubIndex ? i : i - 1;
      const ang = (k / others) * Math.PI * 2 - Math.PI / 2;
      return [50 + Math.cos(ang) * 33, 50 + Math.sin(ang) * 36];
    });

    function place(coords, linked) {
      nodes.forEach((n, i) => {
        n.style.left = coords[i][0] + "%";
        n.style.top = coords[i][1] + "%";
      });
      svg.innerHTML = "";
      const ns = "http://www.w3.org/2000/svg";
      const rect = stage.getBoundingClientRect();
      const pairs = linked
        ? nodes.map((_, i) => (i === hubIndex ? null : [hubIndex, i])).filter(Boolean)
        : [[0, 2], [1, 8], [3, 5], [4, 7], [2, 6], [8, 1], [5, 6], [0, 4]];
      pairs.forEach((pr, idx) => {
        const a = coords[pr[0]], b = coords[pr[1]];
        const x1 = (a[0] / 100) * rect.width, y1 = (a[1] / 100) * rect.height;
        const x2 = (b[0] / 100) * rect.width, y2 = (b[1] / 100) * rect.height;
        const wob = linked ? 0 : ((idx * 37) % 60) - 30;
        const mx = (x1 + x2) / 2 + wob, my = (y1 + y2) / 2 + (linked ? 0 : ((idx * 53) % 60) - 30);
        const p = document.createElementNS(ns, "path");
        p.setAttribute("d", `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`);
        p.setAttribute("fill", "none");
        p.setAttribute("stroke", "#0078D4");
        p.setAttribute("stroke-width", linked ? "2.4" : "2");
        p.setAttribute("stroke-linecap", "round");
        p.setAttribute("opacity", linked ? "0.5" : "0.3");
        svg.appendChild(p);
      });
    }

    let mode = "graph";
    function set(next) {
      mode = next;
      buttons.forEach((b) => { b.classList.toggle("act", b.dataset.graph === next); b.setAttribute("aria-pressed", b.dataset.graph === next ? "true" : "false"); });
      place(next === "graph" ? tidy : messy, next === "graph");
    }
    buttons.forEach((b) => b.addEventListener("click", () => set(b.dataset.graph)));
    window.addEventListener("resize", () => place(mode === "graph" ? tidy : messy, mode === "graph"));

    set("tangle");
    whenVisible(stage, () => setTimeout(() => set("graph"), 800), { ratio: 0.2 });
  }

  /* ---------- boot ---------- */
  function boot() {
    runHeroNote();
    runAppDemo();
    runGraph();
    buildThread();
    scan();
    setTimeout(() => { buildThread(); scan(); }, 300);
    setTimeout(() => { buildThread(); scan(); }, 900);
    window.addEventListener("load", () => { buildThread(); scan(); });
    setTimeout(() => document.querySelectorAll(".reveal:not(.in)").forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight * 1.1) el.classList.add("in");
    }), 1500);
    setTimeout(() => document.querySelectorAll(".reveal:not(.in)").forEach((el) => el.classList.add("in")), 4000);
    let rt;
    window.addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(buildThread, 220);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ── DYNAMIC VERSION FROM METADATA ──
(async function () {
  const METADATA_URL = 'https://c7.ca/noodled/metadata.json';
  try {
    const res = await fetch(METADATA_URL);
    if (!res.ok) throw new Error('fetch failed');
    const data = await res.json();
    const version = data.version || '';
    const url = data.download_url || '';
    if (!version || !url) return;

    const btn = document.getElementById('dl-btn');
    if (btn) {
      btn.href = url;
      btn.setAttribute('download', '');
      btn.textContent = <?php echo wp_json_encode( /* translators: %s: plugin version number */ __( 'Download v%s', 'noodled' ) ); ?>.replace('%s', version);
    }

    // Keep the demo chrome's version label in step with the real release.
    document.querySelectorAll('.tb-v').forEach(el => { el.textContent = 'v' + version; });

    const note = document.getElementById('dl-note');
    if (note) {
      note.innerHTML = 'WordPress Plugin &middot; v' + version + ' &middot; Free &middot; made in Toronto by <a href="https://c7.ca" style="color:var(--n-blue); text-decoration:none; font-weight:600;">c-Seven</a>';
    }
  } catch (e) {
    // Fall back to hardcoded values if metadata not yet available
  }
})();
</script>
</body>
</html>
