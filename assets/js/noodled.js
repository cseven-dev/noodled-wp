/* noodled for WordPress
   API adapter + UI logic */

// i18n: wp.i18n is guaranteed by the floor shim + bundle loaded before this file.
const { __, _n, _x, sprintf } = window.wp.i18n;

// ── API Adapter ──
const api = {
  _base: noodledConfig.apiBase,
  _nonce: noodledConfig.nonce,

  async _fetch(endpoint, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    let url = this._base + endpoint;
    // Cache-bust reads: a unique URL per request defeats SiteGround's dynamic
    // cache, Cloudflare, the service worker, and the browser HTTP cache — so a
    // user always gets their own fresh data, never a stale or another user's copy.
    if (method === 'GET') {
      this._cb = (this._cb || 0) + 1;
      url += (url.includes('?') ? '&' : '?') + '_cb=' + Date.now() + '-' + this._cb;
    }
    const headers = {
      'X-WP-Nonce': this._nonce,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache',
      ...options.headers,
    };
    try {
      const res = await fetch(url, { ...options, headers, credentials: 'same-origin', cache: 'no-store' });
      setOnline(true);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || err.error || `API error ${res.status}`);
      }
      return res.json();
    } catch (e) {
      if (e.message === 'Failed to fetch' || e.name === 'TypeError') {
        setOnline(false);
      }
      throw e;
    }
  },

  get_notebooks()                        { return this._fetch('/notebooks'); },
  create_notebook(name)                  { return this._fetch('/notebooks', { method: 'POST', body: JSON.stringify({ name }) }); },
  rename_notebook(oldName, newName)       { return this._fetch('/notebooks/rename', { method: 'POST', body: JSON.stringify({ old_name: oldName, new_name: newName }) }); },
  delete_notebook(name)                  { return this._fetch('/notebooks/delete', { method: 'POST', body: JSON.stringify({ name }) }); },
  set_notebook_color(name, color)        { return this._fetch('/notebooks/color', { method: 'POST', body: JSON.stringify({ name, color }) }); },
  set_notebook_parent(name, parent)      { return this._fetch('/notebooks/parent', { method: 'POST', body: JSON.stringify({ name, parent }) }); },
  get_notes(notebook)                    { return this._fetch('/notes' + (notebook ? '?notebook=' + encodeURIComponent(notebook) : '')); },
  get_note(notebook, noteId)             { return this._fetch('/notes/' + noteId).then(note => { cacheBody(note); return note; }).catch(async err => { const c = await readCachedBody(noteId); if (c) return c; throw err; }); },
  create_note(notebook, title, body)     { return this._fetch('/notes', { method: 'POST', body: JSON.stringify({ notebook, title, body: body || '' }) }); },
  save_note(notebook, noteId, title, body, opts) { const p = { title, body }; if (opts && opts.base) p.base_modified = opts.base; if (opts && opts.force) p.force = true; if (opts && opts.snapshot) p.snapshot = true; return this._fetch('/notes/' + noteId, { method: 'PUT', body: JSON.stringify(p) }); },
  delete_note(notebook, noteId)          { return this._fetch('/notes/' + noteId, { method: 'DELETE' }); },
  move_note(from, noteId, to)            { return this._fetch('/notes/' + noteId + '/move', { method: 'POST', body: JSON.stringify({ notebook: to }) }); },
  toggle_pin(notebook, noteId)           { return this._fetch('/notes/' + noteId + '/pin', { method: 'POST' }); },
  get_trash()                            { return this._fetch('/trash'); },
  restore_note(noteId)                   { return this._fetch('/trash/' + noteId + '/restore', { method: 'POST' }); },
  permanent_delete(noteId)               { return this._fetch('/trash/' + noteId, { method: 'DELETE' }); },
  empty_trash()                          { return this._fetch('/trash', { method: 'DELETE' }); },
  trash_count()                          { return this._fetch('/trash/count'); },
  search(query, f)                       { let qs = '/search?q=' + encodeURIComponent(query); if (f) ['notebook', 'days', 'tag'].forEach(k => { if (f[k]) qs += '&' + k + '=' + encodeURIComponent(f[k]); }); return this._fetch(qs); },
  get_backlinks(title)                   { return this._fetch('/backlinks?title=' + encodeURIComponent(title)); },
  get_bodies()                           { return this._fetch('/bodies'); },
  get_titles()                           { return this._fetch('/titles'); },
  save_attachment(nb, noteId, name, b64) { return this._fetch('/attachments', { method: 'POST', body: JSON.stringify({ note_id: noteId, filename: name, data: b64 }) }); },
  delete_attachment(id)                  { return this._fetch('/attachments/' + id, { method: 'DELETE' }); },
  reorder_attachments(noteId, ids)       { return this._fetch('/attachments/reorder', { method: 'POST', body: JSON.stringify({ note_id: noteId, ids }) }); },
  set_attachment_alt(id, alt)            { return this._fetch('/attachments/' + id + '/alt', { method: 'POST', body: JSON.stringify({ alt }) }); },
  set_attachment_text(id, text)          { return this._fetch('/attachments/' + id + '/text', { method: 'POST', body: JSON.stringify({ text }) }); },
  unindexed_attachments()                { return this._fetch('/attachments/unindexed'); },
  search_files(q)                        { return this._fetch('/search/files?q=' + encodeURIComponent(q)); },
  import_evernote(formData)              { return fetch(this._base + '/import/evernote', { method: 'POST', headers: { 'X-WP-Nonce': this._nonce }, credentials: 'same-origin', body: formData }).then(r => r.json()); },
  admin_users()                          { return this._fetch('/admin/users'); },
  admin_invite(email, name, role, drop)  { return this._fetch('/admin/users', { method: 'POST', body: JSON.stringify({ email, name, role, drop }) }); },
  admin_delete_user(id)                  { return this._fetch('/admin/users/' + id, { method: 'DELETE' }); },
  admin_approve(id)                      { return this._fetch('/admin/users/' + id + '/approve', { method: 'POST' }); },
  admin_send_pin(id)                     { return this._fetch('/admin/users/' + id + '/pin', { method: 'POST' }); },
  admin_set_drop(id, enabled)            { return this._fetch('/admin/users/' + id + '/drop', { method: 'POST', body: JSON.stringify({ enabled }) }); },
  get_config()                           { return this._fetch('/config'); },
  set_config(key, value)                 { return this._fetch('/config', { method: 'PUT', body: JSON.stringify({ key, value }) }); },
  clip_setup()                           { return this._fetch('/clip/setup'); },
  clip_reset()                           { return this._fetch('/clip/setup', { method: 'POST' }); },
  get_version()                          { return Promise.resolve(noodledConfig.version); },
  sync_plaud()                           { return this._fetch('/plaud/sync', { method: 'POST' }); },
  git_push()                             { return this._fetch('/sync/push', { method: 'POST' }); },
  git_pull()                             { return this._fetch('/sync/pull', { method: 'POST' }); },
  git_status()                           { return this._fetch('/sync/status'); },
  // Sharing (user-to-user)
  notebook_shares(nbId)                  { return this._fetch('/notebooks/' + nbId + '/shares'); },
  notebook_unshare(nbId, email)          { return this._fetch('/notebooks/' + nbId + '/unshare', { method: 'POST', body: JSON.stringify({ email }) }); },
  note_shares(noteId)                    { return this._fetch('/notes/' + noteId + '/shares'); },
  note_share(noteId, email, canWrite)    { return this._fetch('/notes/' + noteId + '/shares', { method: 'POST', body: JSON.stringify({ email, access: canWrite ? 'write' : 'read' }) }); },
  note_unshare(noteId, email)            { return this._fetch('/notes/' + noteId + '/unshare', { method: 'POST', body: JSON.stringify({ email }) }); },
  get_revisions(noteId)                  { return this._fetch('/notes/' + noteId + '/revisions'); },
  // AI assistant (server-proxied; keys never reach the browser)
  ai_summarize(noteId, digest)           { return this._fetch('/ai/summarize', { method: 'POST', body: JSON.stringify({ note_id: noteId, digest: !!digest }) }); },
  ai_ask(q)                              { return this._fetch('/ai/ask', { method: 'POST', body: JSON.stringify({ q }) }); },
  get_tasks()                            { return this._fetch('/tasks'); },
  toggle_task(noteId, idx)               { return this._fetch('/notes/' + noteId + '/task-toggle', { method: 'POST', body: JSON.stringify({ idx }) }); },
};

// ── State ──
let notebooks = [];
let notes = [];
let filteredNotes = [];
let activeNotebook = null;
let activeNote = null;
let viewingTrash = false;
let config = { theme: 'dark' };
let saveTimer = null;
let sortMode = 'modified'; // 'modified', 'created', 'alpha'
let searchQuery = '';
// The free-text part of the search box (filter tokens like tag:x removed),
// lower-cased; it drives the list and in-note highlighting.
let searchFree = '';
let showRawMarkdown = false;
let bulkMode = false;
let bulkSelected = new Set();
let readingMode = false;
let viewingStarred = false;
// Title index of every note the user can open, across all notebooks (/titles).
// null until loaded; `notes` only holds the open notebook.
let noteIndex = null;

// ── Init ──
document.addEventListener('DOMContentLoaded', async () => {
  // Failsafe: always hide splash after 3 seconds
  setTimeout(() => {
    const s = document.getElementById('splash');
    if (s && !s.classList.contains('hidden')) {
      s.classList.add('hidden');
      console.warn('Noodled: splash timeout — API may be unreachable');
    }
  }, 3000);

  showLoadingSkeleton();

  // Esc in the search box clears it and returns focus to the list
  document.getElementById('searchInput')?.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); clearSearch(); e.target.blur(); }
  });

  // Start the independent reads immediately so they overlap the config round-trip
  // instead of running in series (config -> notebooks -> notes was 3 serial RTTs).
  const notesP = loadNotes().catch(e => console.error('Noodled: notes load failed', e.message));
  const trashP = updateTrashCount().catch(() => {});

  try {
    config = await api.get_config();
  } catch (e) {
    console.warn('Noodled: config load failed', e.message);
    config = { theme: 'dark' };
  }
  applyTheme(config.theme || 'dark');
  applyReadingPrefs();

  // Notebooks need config.notebook_order for the saved sort, so they follow config;
  // notes/trash were already in flight in parallel.
  await loadNotebooks().catch(e => console.error('Noodled: notebooks load failed', e.message));
  await Promise.allSettled([ notesP, trashP ]);

  // Offline-first (#6): mark which notes are already cached, then warm the cache
  // with recent bodies so they open with no connection. Both off the critical path.
  loadOfflineReady().then(() => renderNoteList());
  warmOfflineCache();
  // Ask the browser to keep the offline cache from being evicted under pressure.
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}

  maybeWhatsNew();
  maybeSeedStarter();
  maybeOnboarding();
  handleLaunchParams();

  document.getElementById('splash')?.classList.add('hidden');
  document.addEventListener('keydown', handleGlobalKey);

  // Table editing and service-worker messages
  setupTableEditing();
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', onSwMessage);

  // Restore last note (or open the one a ?noodled_note= link points to)
  const _openId = new URLSearchParams(location.search).get('noodled_note');
  if (_openId) selectNote(+_openId); else restoreLastNote();

  // Auto-sync every 5 minutes
  startAutoSync(5);

  // Offline detection
  window.addEventListener('online', () => setOnline(true));
  window.addEventListener('offline', () => setOnline(false));
});

// ── Theme ──
const _systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function effectiveTheme(mode) {
  if (mode === 'auto') return (_systemDark && _systemDark.matches) ? 'dark' : 'light';
  return mode === 'light' ? 'light' : 'dark';
}
function applyTheme(mode) {
  config.theme = mode;
  document.documentElement.setAttribute('data-theme', effectiveTheme(mode));
  const btn = document.getElementById('themeBtn');
  if (btn) {
    /* translators: %s is the current theme mode (dark, light, or auto) */
    btn.title = sprintf( __( 'Theme: %s (click to change)', 'noodled' ), mode );
    /* translators: %s is the current theme mode (dark, light, or auto) */
    btn.setAttribute('aria-label', sprintf( __( 'Theme: %s. Click to change.', 'noodled' ), mode ));
    btn.innerHTML = icon('sun-moon');
  }
}
// When in auto mode, follow live OS changes.
if (_systemDark) { try { _systemDark.addEventListener('change', () => { if (config.theme === 'auto') applyTheme('auto'); }); } catch (e) {} }

// Briefly enable color transitions so a theme switch eases rather than snaps.
function themeFlash() {
  const h = document.documentElement;
  h.classList.add('theme-switching');
  clearTimeout(window._themeFlashT);
  window._themeFlashT = setTimeout(() => h.classList.remove('theme-switching'), 380);
}

async function toggleTheme() {
  const next = config.theme === 'dark' ? 'light' : (config.theme === 'light' ? 'auto' : 'dark');
  themeFlash();
  applyTheme(next);
  /* translators: %s is the current theme mode (dark, light, or auto) */
  showToast(sprintf( __( 'Theme: %s', 'noodled' ), next ));
  try { await api.set_config('theme', next); } catch (e) {}
}

// ── Notebooks ──
async function loadNotebooks() {
  notebooks = await api.get_notebooks();
  // Apply saved order
  const order = config.notebook_order;
  if (order && order.length) {
    notebooks.sort((a, b) => {
      const ai = order.indexOf(a.name);
      const bi = order.indexOf(b.name);
      if (ai === -1 && bi === -1) return 0;
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });
  }
  renderNotebooks();
}

const nbColors = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#06b6d4','#f97316'];

function renderNotebooks() {
  const el = document.getElementById('nbList');
  // Group by parent_id to render a collapsible tree. Sibling order follows the
  // notebooks array (already sorted by sort_order from the server).
  // Your own notebooks render as the tree; notebooks shared with you (drop folders
  // and other people's shares) are grouped under "Others' Noodles" instead of
  // mixing into your list.
  const mine = notebooks.filter(nb => nb.access === 'owner');
  const shared = notebooks.filter(nb => nb.access !== 'owner');
  const childrenOf = {};
  mine.forEach(nb => { const p = nb.parent || 0; (childrenOf[p] = childrenOf[p] || []).push(nb); });
  const known = new Set(mine.map(n => n.id));
  const collapsed = new Set(config.nb_collapsed || []);
  let ci = 0; // color index, advanced in traversal order

  function nbItem(nb, depth) {
    const name = nb.name;
    // Display label may differ from the addressing name (e.g. a member's drop
    // folder shows as "Shared with {Admin}" but is still addressed by name).
    const label = nb.label || nb.name;
    const active = activeNotebook === name ? ' active' : '';
    const color = nb.color ? (nb.color[0] === '#' ? nb.color : '#' + nb.color) : nbColors[ci % nbColors.length];
    ci++;
    const kids = childrenOf[nb.id] || [];
    const isCollapsed = collapsed.has(name);
    const caret = kids.length
      ? `<span class="nb-caret${isCollapsed ? '' : ' open'}" role="button" tabindex="0" data-nb="${escAttr(name)}" aria-label="${escAttr(__( 'Expand or collapse', 'noodled' ))}" aria-expanded="${isCollapsed ? 'false' : 'true'}" onclick="event.stopPropagation();toggleNbCollapse(this.dataset.nb)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();toggleNbCollapse(this.dataset.nb)}"><span aria-hidden="true">&#9656;</span></span>`
      : '<span class="nb-caret-spacer" aria-hidden="true"></span>';
    const shared = nb.access !== 'owner' ? '<span style="font-size:9px;color:var(--text-muted);margin-left:4px" title="' + escAttr(__( 'Shared with you', 'noodled' )) + '" aria-hidden="true">' + icon('link') + '</span><span class="sr-only">' + esc(__( '(shared with you)', 'noodled' )) + '</span>' : '';
    const readOnly = nb.access === 'read' ? '<span style="font-size:9px;color:var(--text-muted);margin-left:2px" title="' + escAttr(__( 'Read only', 'noodled' )) + '" aria-hidden="true">' + icon('lock') + '</span><span class="sr-only">' + esc(__( '(read only)', 'noodled' )) + '</span>' : '';
    /* translators: %s is the notebook name */
    const nbAria = escAttr(sprintf( __( 'Notebook %s', 'noodled' ), label ));
    let html = `<div class="nb-item${active}" role="button" tabindex="0" style="padding-left:${8 + depth * 14}px" data-nb="${escAttr(name)}" aria-label="${nbAria}" onclick="selectNotebook(this.dataset.nb)" oncontextmenu="event.preventDefault(); showNbContext(event, this.dataset.nb)" ondragover="noteDragOver(event)" ondragleave="this.classList.remove('drop-target')" ondrop="noteDrop(event, this.dataset.nb)">
      ${caret}<span class="nb-color" style="background:${color}"></span>
      <span class="nb-name">${esc(label)}${shared}${readOnly}</span>
      <span class="count">${nb.count}</span>
    </div>`;
    if (kids.length && !isCollapsed) html += kids.map(k => nbItem(k, depth + 1)).join('');
    return html;
  }

  const roots = (childrenOf[0] || []).slice();
  // Orphans (parent points at a notebook outside your own set) render at top level.
  mine.forEach(nb => { if (nb.parent && !known.has(nb.parent)) roots.push(nb); });
  let html = roots.map(nb => nbItem(nb, 0)).join('');

  // ── "Others' Noodles": everything shared with you, grouped (by person when
  // someone shared more than one notebook). ──
  if (shared.length) {
    const okey = '__others__';
    const oCol = collapsed.has(okey);
    html += `<div class="nb-item nb-others-head" role="button" tabindex="0" aria-expanded="${oCol ? 'false' : 'true'}" aria-label="${escAttr(__( "Others' Noodles", 'noodled' ))}" onclick="toggleNbCollapse('${okey}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleNbCollapse('${okey}')}">
      <span class="nb-caret${oCol ? '' : ' open'}" aria-hidden="true">&#9656;</span>
      <span class="nb-name">${icon('users')} ${esc(__( "Others' Noodles", 'noodled' ))}</span>
      <span class="count">${shared.length}</span>
    </div>`;
    if (!oCol) {
      const byPerson = {};
      shared.forEach(nb => { const p = nb.owner_name || __( 'Shared with me', 'noodled' ); (byPerson[p] = byPerson[p] || []).push(nb); });
      Object.keys(byPerson).sort((a, b) => a.localeCompare(b)).forEach(person => {
        const list = byPerson[person];
        // A single shared folder (e.g. a drop folder already named after the
        // person) renders directly; 2+ get a person sub-heading.
        if (list.length > 1) {
          html += `<div class="nb-person-head">${esc(person)}</div>`;
          list.forEach(nb => { html += nbItem(nb, 2); });
        } else {
          html += nbItem(list[0], 1);
        }
      });
    }
  }
  el.innerHTML = html;

  document.getElementById('nbAll').className = 'nb-all' + (activeNotebook === null && !viewingTrash && !viewingStarred && !viewingTasks && _activeSmart === null ? ' active' : '');
  document.getElementById('nbStarred')?.classList.toggle('active', viewingStarred);
  renderSmartNotebooks();
  setupNotebookDrag();
}

async function selectNotebook(name) {
  if (!(await discardIfFreshEmpty())) await doSave();
  viewingTrash = false;
  viewingStarred = false;
  viewingTasks = false;
  _activeSmart = null;
  activeNotebook = name;
  renderNotebooks();
  renderNoteListSkeleton(); // shimmer while the new notebook's notes load
  await loadNotes();
}

async function createNotebook() {
  const name = await showPrompt(__( 'New Notebook', 'noodled' ), __( 'Notebook name:', 'noodled' ));
  if (!name) return;
  await api.create_notebook(name);
  await loadNotebooks();
  selectNotebook(name);
}

function toggleNbCollapse(name) {
  const set = new Set(config.nb_collapsed || []);
  if (set.has(name)) set.delete(name); else set.add(name);
  config.nb_collapsed = [...set];
  api.set_config('nb_collapsed', config.nb_collapsed).catch(() => {});
  renderNotebooks();
}
function moveNotebookInto(name) {
  const nb = notebooks.find(n => n.name === name); if (!nb) return;
  const candidates = notebooks.filter(n => n.name !== name && n.access === 'owner');
  const opts = `<option value="">${esc(__( 'Top level', 'noodled' ))}</option>`
    + candidates.map(c => `<option value="${escAttr(c.name)}"${nb.parent === c.id ? ' selected' : ''}>${esc(c.label || c.name)}</option>`).join('');
  const el = document.getElementById('modalContainer');
  /* translators: %s is the notebook name */
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this)document.getElementById('modalContainer').innerHTML=''">
    <div class="modal modal-sm">
      <h2>${esc(sprintf( /* translators: %s: notebook name */ __( 'Move "%s" into…', 'noodled' ), nb.label || nb.name ))}</h2>
      <select id="nbParentSel" aria-label="${escAttr(__( 'New parent notebook', 'noodled' ))}" style="width:100%;padding:9px 11px;border:1px solid var(--border);border-radius:8px;background:var(--bg-input,#252530);color:var(--text);font-size:16px;margin-bottom:12px">${opts}</select>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Cancel', 'noodled' ))}</button>
        <button class="btn btn-sm btn-accent" data-nb="${escAttr(name)}" onclick="doMoveNotebook(this.dataset.nb)">${esc(__( 'Move', 'noodled' ))}</button>
      </div>
    </div></div>`;
}
async function doMoveNotebook(name) {
  const parent = document.getElementById('nbParentSel')?.value || '';
  const r = await api.set_notebook_parent(name, parent).catch(() => null);
  document.getElementById('modalContainer').innerHTML = '';
  if (r && r.error) { showToast(r.error); return; }
  await loadNotebooks();
  showToast(__( 'Notebook moved', 'noodled' ));
}

function showNbContext(event, name) {
  const nb = notebooks.find(n => n.name === name);
  const items = [
    { label: __( 'Rename', 'noodled' ), action: () => renameNotebook(name) },
    { label: __( 'Notebook color', 'noodled' ), action: () => setNotebookColor(name) },
    { label: __( 'Set cover image', 'noodled' ), action: () => setNotebookCover(name) },
  ];
  if (nb && nb.access === 'owner') {
    items.push({ label: __( 'Move into…', 'noodled' ), action: () => moveNotebookInto(name) });
    items.push({ label: __( 'Share...', 'noodled' ), action: () => showShareDialog(nb) });
  }
  items.push({ sep: true });
  items.push({ label: __( 'Delete', 'noodled' ), danger: true, action: () => deleteNotebook(name) });
  showContextMenu(event, items);
}

async function showShareDialog(nb) {
  const el = document.getElementById('modalContainer');
  el.innerHTML = `
    <div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
      <div class="modal modal-sm">
        <h2>${esc(sprintf( /* translators: %s is the name of the notebook or note being shared */ __( 'Share "%s"', 'noodled' ), nb.name ))}</h2>
        <p style="font-size:12px;color:var(--text-muted);margin-bottom:12px">${esc(__( 'Enter their email to grant access', 'noodled' ))}</p>
        <input id="shareEmail" placeholder="${escAttr(__( 'Email address', 'noodled' ))}" aria-label="${escAttr(__( 'Email address to share with', 'noodled' ))}" autofocus>
        <div style="display:flex;gap:8px;margin-bottom:16px">
          <label style="font-size:12px;color:var(--text)"><input type="checkbox" id="shareWrite"> ${esc(__( 'Can edit', 'noodled' ))}</label>
        </div>
        <div class="modal-buttons">
          <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Cancel', 'noodled' ))}</button>
          <button class="btn btn-sm btn-accent" onclick="doShare(${nb.id})">${esc(__( 'Share', 'noodled' ))}</button>
        </div>
        <div id="shareMsg" style="margin-top:8px;font-size:12px"></div>
        <div id="nbShareList" style="margin-top:14px"></div>
      </div>
    </div>
  `;
  document.getElementById('shareEmail').focus();
  renderNotebookShareList(nb.id);
}

async function doShare(notebookId) {
  const email = document.getElementById('shareEmail').value;
  const canWrite = document.getElementById('shareWrite').checked;
  const msg = document.getElementById('shareMsg');
  if (!email) { msg.textContent = __( 'Email required', 'noodled' ); msg.style.color = 'var(--red)'; return; }

  try {
    const r = await api._fetch('/share', {
      method: 'POST',
      body: JSON.stringify({ notebook_id: notebookId, email, can_write: canWrite })
    });
    if (r.error) { msg.textContent = r.error; msg.style.color = 'var(--red)'; }
    else { msg.textContent = __( 'Shared!', 'noodled' ); msg.style.color = 'var(--green)'; renderNotebookShareList(notebookId); }
  } catch (e) {
    /* translators: %s is the error message, or a list of failed notes with their errors */
    msg.textContent = sprintf( __( 'Failed: %s', 'noodled' ), e.message ); msg.style.color = 'var(--red)';
  }
}

async function renderNotebookShareList(notebookId) {
  const list = document.getElementById('nbShareList');
  if (!list) return;
  const shares = await api.notebook_shares(notebookId);
  if (!Array.isArray(shares) || !shares.length) { list.innerHTML = '<div style="font-size:12px;color:var(--text-muted)">' + esc(__( 'Not shared with anyone yet.', 'noodled' )) + '</div>'; return; }
  list.innerHTML = '<div style="font-size:11px;color:var(--text-muted);margin-bottom:4px">' + esc(__( 'Shared with', 'noodled' )) + '</div>' + shares.map(s =>
    `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;font-size:13px">
       <span>${esc(s.display_name || s.email)} <span style="color:var(--text-muted)">(${s.can_write == 1 ? esc(__( 'edit', 'noodled' )) : esc(__( 'read', 'noodled' ))})</span></span>
       <button class="btn btn-sm" onclick="removeNotebookShare(${notebookId}, '${esc(s.email)}')">${esc(__( 'Remove', 'noodled' ))}</button>
     </div>`).join('');
}

async function removeNotebookShare(notebookId, email) {
  await api.notebook_unshare(notebookId, email);
  renderNotebookShareList(notebookId);
}

// ── Note-level user sharing ──
function showNoteShareDialog(noteId) {
  const note = filteredNotes.find(n => n.id === noteId) || activeNote;
  const title = note ? note.title : __( 'note', 'noodled' );
  const el = document.getElementById('modalContainer');
  el.innerHTML = `
    <div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
      <div class="modal">
        <h2>${esc(sprintf( /* translators: %s is the name of the notebook or note being shared */ __( 'Share "%s"', 'noodled' ), title ))}</h2>
        <p style="font-size:12px;color:var(--text-muted);margin-bottom:12px">${esc(__( 'Give another noodled user access to just this note.', 'noodled' ))}</p>
        <div style="display:flex;gap:8px;align-items:center">
          <input id="nShareEmail" placeholder="${escAttr(__( 'Email address', 'noodled' ))}" aria-label="${escAttr(__( 'Email address to share with', 'noodled' ))}" style="flex:1" autofocus>
          <label style="font-size:12px;white-space:nowrap"><input type="checkbox" id="nShareWrite"> ${esc(__( 'Can edit', 'noodled' ))}</label>
          <button class="btn btn-sm btn-accent" onclick="doNoteShare(${noteId})">${esc(__( 'Share', 'noodled' ))}</button>
        </div>
        <div id="nShareMsg" style="margin-top:8px;font-size:12px"></div>
        <div id="nShareList" style="margin-top:14px"></div>
        <div class="modal-buttons">
          <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button>
        </div>
      </div>
    </div>`;
  document.getElementById('nShareEmail').focus();
  renderNoteShareList(noteId);
}

async function renderNoteShareList(noteId) {
  const list = document.getElementById('nShareList');
  if (!list) return;
  const shares = await api.note_shares(noteId);
  if (!Array.isArray(shares) || !shares.length) { list.innerHTML = '<div style="font-size:12px;color:var(--text-muted)">' + esc(__( 'Not shared with anyone yet.', 'noodled' )) + '</div>'; return; }
  list.innerHTML = '<div style="font-size:11px;color:var(--text-muted);margin-bottom:4px">' + esc(__( 'Shared with', 'noodled' )) + '</div>' + shares.map(s =>
    `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;font-size:13px">
       <span>${esc(s.display_name || s.email)} <span style="color:var(--text-muted)">(${s.can_write == 1 ? esc(__( 'edit', 'noodled' )) : esc(__( 'read', 'noodled' ))})</span></span>
       <button class="btn btn-sm" onclick="removeNoteShare(${noteId}, '${esc(s.email)}')">${esc(__( 'Remove', 'noodled' ))}</button>
     </div>`).join('');
}

async function doNoteShare(noteId) {
  const email = document.getElementById('nShareEmail').value.trim();
  const canWrite = document.getElementById('nShareWrite').checked;
  const msg = document.getElementById('nShareMsg');
  if (!email) { msg.textContent = __( 'Email required', 'noodled' ); msg.style.color = 'var(--red)'; return; }
  try {
    const r = await api.note_share(noteId, email, canWrite);
    if (r.error) { msg.textContent = r.error; msg.style.color = 'var(--red)'; return; }
    msg.textContent = __( 'Shared!', 'noodled' ); msg.style.color = 'var(--green)';
    document.getElementById('nShareEmail').value = '';
    renderNoteShareList(noteId);
  } catch (e) { /* translators: %s is the error message, or a list of failed notes with their errors */ msg.textContent = sprintf( __( 'Failed: %s', 'noodled' ), e.message ); msg.style.color = 'var(--red)'; }
}

async function removeNoteShare(noteId, email) {
  await api.note_unshare(noteId, email);
  renderNoteShareList(noteId);
}

async function renameNotebook(name) {
  const newName = await showPrompt(__( 'Rename Notebook', 'noodled' ), __( 'New name:', 'noodled' ), name);
  if (!newName || newName === name) return;
  await api.rename_notebook(name, newName);
  if (activeNotebook === name) activeNotebook = newName;
  await loadNotebooks();
  await loadNotes();
}

async function deleteNotebook(name) {
  // Only an admin's own notebooks are backed up, and only once GitHub sync is set up.
  const nb = notebooks.find(n => n.name === name);
  let backedUp = false;
  if (nb && nb.access === 'owner' && noodledConfig.user && noodledConfig.user.admin) {
    try { const s = await api.git_status(); backedUp = !!(s && s.initialized); } catch (e) {}
  }
  const msg = backedUp
    /* translators: %s is the notebook name */
    ? sprintf( /* translators: %s: notebook name */ __( 'Delete notebook "%s"? Its notes move to Trash and are removed from the GitHub backup.', 'noodled' ), name )
    /* translators: %s is the notebook name */
    : sprintf( /* translators: %s: notebook name */ __( 'Delete notebook "%s"? Its notes move to Trash.', 'noodled' ), name );
  if (!(await showConfirm(msg, { danger: true, okLabel: __( 'Delete', 'noodled' ) }))) return;
  await api.delete_notebook(name);
  if (activeNotebook === name) activeNotebook = null;
  activeNote = null;
  await loadNotebooks();
  await loadNotes();
  renderContent();
}

// ── Notes ──
// One-time "what's new" popup when the app version changes (not on first run).
// The release notes come from the server (already sanitized to <ul>/<li>); with
// no notes for this version it falls back to a toast.
function maybeWhatsNew() {
  try {
    const v = (typeof noodledConfig !== 'undefined' && noodledConfig.version) || '';
    const seen = localStorage.getItem('noodled_seen_version');
    if (seen && v && seen !== v) setTimeout(() => showWhatsNew(v), 1200);
    if (v) localStorage.setItem('noodled_seen_version', v);
  } catch (e) {}
}

function showWhatsNew(v) {
  const notes = (typeof noodledConfig !== 'undefined' && noodledConfig.whatsNew) || '';
  const el = document.getElementById('modalContainer');
  /* translators: %s is the new version number */
  if (!notes || !el || el.innerHTML.trim()) { showToast(sprintf( __( 'Updated to v%s', 'noodled' ), v )); return; }
  /* translators: %s is the new version number */
  const title = sprintf( __( "What's new in v%s", 'noodled' ), v );
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this)document.getElementById('modalContainer').innerHTML=''">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="wnTitle">
      <h2 id="wnTitle">${esc(title)}</h2>
      <div class="whats-new" style="max-height:60vh;overflow-y:auto;font-size:14px;line-height:1.5">${notes}</div>
      <div class="modal-buttons">
        <button class="btn btn-accent" id="wnClose" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Got it', 'noodled' ))}</button>
      </div>
    </div></div>`;
  el.querySelectorAll('.whats-new ul').forEach(u => { u.style.paddingLeft = '20px'; u.style.margin = '0'; });
  el.querySelectorAll('.whats-new li').forEach(li => { li.style.marginBottom = '8px'; });
  const btn = document.getElementById('wnClose'); if (btn) btn.focus();
}

// First run only (once per device): if a brand-new account has no notes, seed a
// friendly starter note so they don't land on a blank app.
async function maybeSeedStarter() {
  try {
    if (localStorage.getItem('noodled_seeded')) return;
    localStorage.setItem('noodled_seeded', '1');
    if (!Array.isArray(notes) || notes.length || viewingTrash) return;
    const body = __( '# Welcome to noodled 🍜\n\nThis is your first note. A few things to try:\n\n- Type `#`, `*`, and `- [ ]` and watch it render live\n- Link notes with `[[double brackets]]`\n- Tap the **+** to add a photo, voice note, or location\n- Open the **menu** (top right) for everything else\n\nDelete this whenever you like. Use your noodle.\n', 'noodled' );
    const note = await api.create_note(activeNotebook || 'General', __( 'Welcome to noodled', 'noodled' ), body);
    if (note && !note.error) { await loadNotebooks(); await loadNotes(); }
  } catch (e) {}
}

// First run only (once per device): a short welcome that orients people to the
// few entry points that matter, so the 50+ tools don't overwhelm (coach finding).
// Distinct from the starter note (which is content) — this points at where things
// live. Shown once for everyone, including existing members, then never again.
function maybeOnboarding() {
  try {
    if (localStorage.getItem('noodled_onboarded')) return;
    const el = document.getElementById('modalContainer');
    if (!el) return;
    localStorage.setItem('noodled_onboarded', '1');
    const brand = (typeof noodledConfig !== 'undefined' && noodledConfig.brandName) || 'noodled';
    el.innerHTML = `<div class="modal-overlay"><div class="modal onboard" role="dialog" aria-modal="true" aria-labelledby="obTitle">
      <h2 id="obTitle">${esc(sprintf( /* translators: %s is the app/brand name */ __( 'Welcome to %s', 'noodled' ), brand ))}</h2>
      <p style="font-size:13px;color:var(--text-muted);line-height:1.5">${esc(__( "A few places to know, then you're off:", 'noodled' ))}</p>
      <ul class="onboard-tips">
        <li><span aria-hidden="true">${icon('plus')}</span> ${esc(__( 'The + button — new note, photo, voice note, or location', 'noodled' ))}</li>
        <li><span aria-hidden="true">/</span> ${esc(__( 'Type “/” in a note for headings, tables, to-dos and more', 'noodled' ))}</li>
        <li><span aria-hidden="true">${icon('search')}</span> ${esc(__( 'Search finds anything across every note', 'noodled' ))}</li>
        <li><span aria-hidden="true">${icon('menu')}</span> ${esc(__( 'The menu (top right) holds everything else — tasks, calendar, graph…', 'noodled' ))}</li>
      </ul>
      <div class="modal-buttons"><button class="btn btn-accent" id="obDone">${esc(__( 'Start noodling', 'noodled' ))}</button></div>
    </div></div>`;
    el.querySelector('#obDone').onclick = () => { el.innerHTML = ''; };
    setTimeout(() => { const b = el.querySelector('#obDone'); if (b) b.focus(); }, 40);
  } catch (e) {}
}

// Home-screen shortcuts (?noodled_do=…) and the PWA share target
// (?noodled_share=1&title=&text=&url=) → run the matching action on launch.
function handleLaunchParams() {
  try {
    const p = new URLSearchParams(window.location.search);
    const act = p.get('noodled_do');
    if (act === 'new') createNote();
    else if (act === 'journal') openDailyJournal();
    else if (act === 'capture') toggleQuickCapture();
    else if (p.get('noodled_share') && p.get('pending')) consumePendingShare();
    else if (p.get('noodled_share')) {
      const body = [p.get('text') || '', p.get('url') || ''].filter(Boolean).join('\n\n');
      const title = p.get('title') || '';
      if (title || body) confirmShared(title, body).then(ok => { if (ok) createNoteFromShared(title, body); });
    }
    if (act || p.get('noodled_share')) history.replaceState(null, '', window.location.pathname);
  } catch (e) {}
}
// Anything can send a signed-in user to ?noodled_share=1, so ask before saving.
// The text goes through showConfirm, which escapes it (shown as text, never HTML).
function confirmShared(title, body) {
  const preview = body.length > 200 ? body.slice(0, 200) + '…' : body;
  const msg = sprintf( /* translators: %s: title of the incoming shared note */ __( 'Save this shared note? Title: "%s"', 'noodled' ), title || __( '(untitled)', 'noodled' ) )
    + (preview ? '\n\n' + preview : '');
  return showConfirm(msg, { okLabel: __( 'Save', 'noodled' ), cancelLabel: __( 'Discard', 'noodled' ) });
}
async function createNoteFromShared(title, body) {
  await doSave();
  const nb = activeNotebook || 'General';
  const note = await api.create_note(nb, title || dateTimeTitle(), body || '');
  if (!note || note.error) return false;
  activeNote = await api.get_note(null, note.id);
  await loadNotebooks(); await loadNotes(); renderNoteList(); renderContent();
  document.querySelector('.col-content')?.classList.add('open'); closeSidebar();
  setTimeout(focusNoteBody, 120);
  return true;
}
// A POST share (possibly with files) that the service worker stored in
// IndexedDB (handleShare in sw.js). Read once and delete; older than an hour is
// stale and dropped.
async function consumePendingShare() {
  const rec = await idb.get('meta', 'share::pending').catch(() => null);
  if (!rec) return;
  await idb.del('meta', 'share::pending').catch(() => {});
  if (!rec.at || Date.now() - rec.at > 3600000) return;
  const body = [rec.text || '', rec.url || ''].filter(Boolean).join('\n\n');
  const files = Array.isArray(rec.files) ? rec.files : [];
  if (!rec.title && !body && !files.length) return;
  if (!(await confirmShared(rec.title || '', body))) return;
  if (!(await createNoteFromShared(rec.title || '', body))) return;
  for (const f of files) await attachFile(f);
}

async function loadNotes() {
  _bodiesLoaded = false; // list responses are body-free; re-hydrate lazily on demand
  try {
    notes = await api.get_notes(activeNotebook);
    cacheNotesList(activeNotebook, notes);
  } catch (e) {
    // Offline / fetch failed → fall back to the last cached copy so notes stay readable.
    const cached = await readCachedNotesList(activeNotebook);
    if (cached) { notes = cached; showToast(__( 'Offline — showing cached notes', 'noodled' )); }
    else throw e;
  }
  filterNotes();
  loadNoteIndex();
}
// Refresh the cross-notebook title index after a list load, debounced so a
// burst of loadNotes() calls makes one request. Errors keep the old index.
let _noteIndexTimer = null;
function loadNoteIndex() {
  clearTimeout(_noteIndexTimer);
  _noteIndexTimer = setTimeout(() => {
    api.get_titles().then(r => { noteIndex = Array.isArray(r) ? r : null; }).catch(() => {});
  }, 300);
}
// A note by exact title (case-insensitive, trimmed): the loaded list first,
// then the cross-notebook index.
function findNoteByTitle(t) {
  const k = String(t || '').trim().toLowerCase();
  if (!k) return null;
  const hit = n => n && (n.title || '').trim().toLowerCase() === k;
  return notes.find(hit) || (noteIndex || []).find(hit) || null;
}
// Per-user, per-notebook list cache in IndexedDB (localStorage mirrored as the
// fallback for private mode). Body-free — the offline body cache is Phase 1.
function cacheNotesList(nb, list) {
  try { localStorage.setItem('noodled_notes_cache', JSON.stringify({ nb, notes: list })); } catch (e) {}
  idb.put('meta', { key: 'notes::' + userScope() + '::' + (nb || '*'), nb, notes: list, time: Date.now() }).catch(() => {});
}
async function readCachedNotesList(nb) {
  try {
    const rec = await idb.get('meta', 'notes::' + userScope() + '::' + (nb || '*'));
    if (rec && Array.isArray(rec.notes)) return rec.notes;
  } catch (e) {}
  try {
    const c = JSON.parse(localStorage.getItem('noodled_notes_cache') || 'null');
    if (c && c.nb === nb && Array.isArray(c.notes)) return c.notes;
  } catch (e) {}
  return null;
}

// ── Offline body cache (#6) ───────────────────────────────────────────────────
// Stores full note objects so any cached note opens with no connection. Capped:
// all pinned are kept plus the BODY_CACHE_CAP most-recently-cached, LRU evicted.
// Scoped per user (key prefix) so a shared device never leaks across members.
const BODY_CACHE_CAP = 200;
const _offlineReady = new Set(); // note ids with a cached body (drives the list marker)
function bodyKey(id) { return 'body::' + userScope() + '::' + id; }
function cacheBody(note) {
  if (!note || !note.id || note.body == null) return;
  _offlineReady.add(note.id);
  idb.put('bodies', { key: bodyKey(note.id), user: userScope(), id: note.id, note, pinned: !!note.pinned, time: Date.now() }).catch(() => {});
}
async function readCachedBody(id) {
  try { const rec = await idb.get('bodies', bodyKey(id)); return rec ? rec.note : null; }
  catch (e) { return null; }
}
// Pull already-cached ids into memory at startup so the list can mark "available
// offline" without a per-row async lookup.
async function loadOfflineReady() {
  try {
    const me = userScope();
    (await idb.getAll('bodies') || []).forEach(r => { if (r.user === me && r.id) _offlineReady.add(r.id); });
  } catch (e) {}
}
// LRU eviction: keep all pinned + the BODY_CACHE_CAP most-recent bodies for this user.
async function evictBodyCache() {
  try {
    const me = userScope();
    const rows = (await idb.getAll('bodies') || []).filter(r => r.user === me);
    const rest = rows.filter(r => !r.pinned).sort((a, b) => (b.time || 0) - (a.time || 0));
    for (const r of rest.slice(BODY_CACHE_CAP)) { _offlineReady.delete(r.id); await idb.del('bodies', r.key); }
  } catch (e) {}
}
// Shared-device privacy (decision #1): wipe all offline data so a previous
// member's notes never linger when a different member signs in on this browser.
async function purgeOfflineCache() {
  _offlineReady.clear();
  try { await idb.clear('bodies'); } catch (e) {}
  try { await idb.clear('meta'); } catch (e) {}
  try { localStorage.removeItem('noodled_notes_cache'); localStorage.removeItem(SAVE_QUEUE_KEY); } catch (e) {}
}
// Warm the offline cache: hydrate all bodies in scope (via ensureBodies) and
// persist them, so recent notes open offline without opening each one first.
// Runs once per session, online only, deferred off the critical path.
let _offlineWarmed = false;
function warmOfflineCache() {
  if (_offlineWarmed || !navigator.onLine) return;
  _offlineWarmed = true;
  setTimeout(() => { ensureBodies().then(() => renderNoteList()).catch(() => {}); }, 3000);
}

// Note bodies are no longer shipped in the list (fast first paint). Features that
// genuinely need all content — search, tag cloud, link graph, stats — call this
// to hydrate `notes[]` with bodies once per load via one lean request.
let _bodiesLoaded = false;
let _bodiesPromise = null;
async function ensureBodies() {
  if (_bodiesLoaded) return;
  if (!_bodiesPromise) {
    _bodiesPromise = (async () => {
      try {
        const rows = await api.get_bodies();
        const byId = {};
        (rows || []).forEach(r => { byId[r.id] = r.body; });
        const merge = arr => arr.forEach(n => { if (n && n.body == null && byId[n.id] != null) n.body = byId[n.id]; });
        merge(notes); merge(filteredNotes);
        _bodiesLoaded = true;
        // Warm the offline-open cache (#6) with everything just hydrated, then
        // trim to the cap. Best-effort, off the critical path.
        try { notes.forEach(n => { if (n && n.body != null) cacheBody(n); }); evictBodyCache(); } catch (e) {}
      } catch (e) { /* offline / failed → features degrade to title+preview */ }
      finally { _bodiesPromise = null; }
    })();
  }
  return _bodiesPromise;
}

function sortFiltered() {
  filteredNotes.sort((a, b) => {
    if (a.pinned !== b.pinned) return b.pinned ? 1 : -1;
    if (sortMode === 'alpha') return (a.title || '').localeCompare(b.title || '');
    if (sortMode === 'created') return (b.created || '').localeCompare(a.created || '');
    const cmp = (b.modified || '').localeCompare(a.modified || '');
    return cmp !== 0 ? cmp : (b.created || '').localeCompare(a.created || '');
  });
}

// Quick list filters (chips): show only notes with attachments / with tasks.
let listFilters = { att: false, tasks: false };
function toggleListFilter(k) {
  listFilters[k] = !listFilters[k];
  const btn = document.getElementById(k === 'att' ? 'fcAtt' : 'fcTasks');
  if (btn) { btn.classList.toggle('on', listFilters[k]); btn.setAttribute('aria-pressed', listFilters[k] ? 'true' : 'false'); }
  filterNotes();
}
function applyListFilters(arr) {
  if (listFilters.att) arr = arr.filter(n => (n.att || 0) > 0);
  if (listFilters.tasks) arr = arr.filter(n => n.tasks && n.tasks.total > 0);
  return arr;
}

let searchScope = 'notebook';
function toggleSearchScope() {
  searchScope = searchScope === 'notebook' ? 'all' : 'notebook';
  const btn = document.getElementById('searchScopeBtn');
  if (btn) { btn.textContent = searchScope === 'all' ? __( 'All', 'noodled' ) : _x( 'Here', 'search scope: the current notebook only', 'noodled' ); btn.classList.toggle('on', searchScope === 'all'); }
  filterNotes();
}

function filterNotes() {
  const raw = document.getElementById('searchInput').value;
  searchQuery = raw.toLowerCase();
  const q = searchQuery.trim();
  // Filter tokens (tag:x, notebook:"Name", modified:7d, ...) are split from the free text.
  const parsed = parseSearchQuery(raw);
  searchFree = parsed.free.toLowerCase();
  const free = searchFree.trim();
  // "Everywhere" scope: search ALL accessible notebooks via the server (only
  // meaningful when a single notebook is open; "All Notes" already loads them).
  // The server applies the first notebook:, modified: and tag: tokens; the rest
  // are applied here.
  const sent = {}, rest = [];
  parsed.filters.forEach(f => {
    if (['notebook', 'modified', 'tag'].includes(f.key) && !(f.key in sent)) sent[f.key] = f.value; else rest.push(f);
  });
  const days = parseInt(sent.modified, 10) || 0;
  queueFileSearch(free);
  if (q && searchScope === 'all' && activeNotebook && !viewingTrash && (free.length >= 2 || sent.notebook || sent.tag || days)) {
    api.search(free, { notebook: sent.notebook, tag: sent.tag, days }).then(results => {
      if (searchQuery.trim() !== q) return; // a newer keystroke superseded this
      filteredNotes = applyListFilters((Array.isArray(results) ? results : []).filter(n => matchFilters(n, rest)));
      sortFiltered(); if (free) titleMatchesFirst(free); renderNoteList();
    }).catch(() => {});
    return;
  }
  if (q) {
    // Full-body search needs the bodies hydrated; fetch them once, then re-filter.
    if (free && !_bodiesLoaded) ensureBodies().then(() => { if (searchQuery.trim()) filterNotes(); });
    // Token-AND: every word must appear somewhere (title, body, or notebook),
    // so "dish pump" matches a note containing both words in any order. Until
    // bodies arrive this searches title/preview/notebook, then upgrades.
    const toks = free ? free.split(/\s+/) : [];
    filteredNotes = notes.filter(n => {
      if (!matchFilters(n, parsed.filters)) return false;
      const hay = ((n.title || '') + ' ' + (n.body || n.preview || '') + ' ' + (n.notebook || '')).toLowerCase();
      return toks.every(t => hay.includes(t));
    });
    filteredNotes = filteredNotes.concat(fileHitNotes(filteredNotes, parsed.filters));
  } else {
    filteredNotes = [...notes];
  }
  filteredNotes = applyListFilters(filteredNotes);
  sortFiltered();
  if (free) titleMatchesFirst(free);
  partitionSharedLast();
  renderNoteList();
}

// PDF search: notes whose attachment text matches the free text (3+ characters),
// from GET /search/files, debounced. _fileHits maps note id to its first hit
// ({ filename, snippet }) for the query in _fileHitsQ.
let _fileHits = {}, _fileHitsQ = '', _fileSearchTimer = null;
function queueFileSearch(free) {
  clearTimeout(_fileSearchTimer);
  if (free.length < 3 || viewingTrash) { _fileHits = {}; _fileHitsQ = ''; return; }
  if (_fileHitsQ === free) return; // already have this query's hits
  _fileSearchTimer = setTimeout(async () => {
    let hits;
    try { hits = await api.search_files(free); } catch (e) { return; }
    if (searchFree.trim() !== free) return; // a newer keystroke superseded this
    const map = {};
    (Array.isArray(hits) ? hits : []).forEach(h => { if (h && h.note_id && !map[h.note_id]) map[h.note_id] = h; });
    _fileHits = map; _fileHitsQ = free;
    const extra = fileHitNotes(filteredNotes, parseSearchQuery(document.getElementById('searchInput').value).filters);
    if (extra.length) { filteredNotes = filteredNotes.concat(applyListFilters(extra)); renderNoteList(); }
    else if (Object.keys(map).length) renderNoteList();
  }, 350);
}
// Notes in the loaded list that only match through a PDF, not already shown.
function fileHitNotes(shown, filters) {
  if (!_fileHitsQ || _fileHitsQ !== searchFree.trim()) return [];
  const have = new Set(shown.map(n => n.id));
  return notes.filter(n => _fileHits[n.id] && !have.has(n.id) && matchFilters(n, filters));
}
function fileHitHtml(n) {
  const free = searchFree.trim();
  const h = (free.length >= 3 && _fileHitsQ === free) ? _fileHits[n.id] : null;
  if (!h) return '';
  // The snippet is one line: start it shortly before the match so the match shows.
  let snip = h.snippet || '';
  const at = snip.toLowerCase().indexOf(free);
  if (at > 24) snip = '…' + snip.slice(at - 16).replace(/^\S{0,15}\s/, '');
  /* translators: %s is the attached file name */
  return `<div class="file-hit">${icon('paperclip')}<span class="fh-name">${esc(sprintf( __( 'In %s', 'noodled' ), h.filename || '' ))}</span><span class="fh-snip">${highlightMatch(snip, free)}</span></div>`;
}

// Split a search string into free text and filter tokens. Keys kept as filters:
// tag, has, source, notebook, modified, created (key:value or key:"two words").
// Any other token, including unknown key:value ones, stays free text.
function parseSearchQuery(q) {
  const keys = ['tag', 'has', 'source', 'notebook', 'modified', 'created'];
  const free = [], filters = [];
  const re = /(\w+):"([^"]*)"|(\w+):(\S+)|(\S+)/g;
  let m;
  while ((m = re.exec(q || ''))) {
    const key = (m[1] || m[3] || '').toLowerCase();
    const value = m[1] ? m[2] : m[4];
    if (key && keys.includes(key) && value !== '') filters.push({ key, value: key === 'tag' ? value.replace(/^#/, '') : value });
    else free.push(m[0]);
  }
  return { free: free.join(' '), filters };
}

// Does a note pass every filter token? (has:task|open|done|file, source:x,
// notebook:x, tag:x, modified:Nd, created:Nd; values compared case-insensitively.)
function matchFilters(note, filters) {
  for (const f of filters || []) {
    const key = f.key, v = String(f.value).toLowerCase();
    if (key === 'has') {
      const t = note.tasks || {};
      if (v === 'task' && !(t.total > 0)) return false;
      if (v === 'open' && !(t.total > (t.done || 0))) return false;
      if (v === 'done' && !((t.done || 0) > 0)) return false;
      if (v === 'file' && !(note.att > 0)) return false;
    } else if (key === 'source') { if ((note.source || '').toLowerCase() !== v) return false; }
    else if (key === 'notebook') { if ((note.notebook || '').toLowerCase() !== v) return false; }
    else if (key === 'modified' || key === 'created') {
      const days = parseInt(v, 10);
      if (days) { const ts = note[key]; if (!ts) return false; const age = (Date.now() - new Date(String(ts).replace(' ', 'T')).getTime()) / 86400000; if (age > days) return false; }
    } else if (key === 'tag') {
      if (Array.isArray(note.tags)) { if (!note.tags.some(t => String(t).toLowerCase() === v)) return false; }
      else {
        const hay = ((note.body || '') + ' ' + (note.title || '') + ' ' + (note.preview || '')).toLowerCase();
        if (!new RegExp('#' + v.replace(/[^a-z0-9_-]/g, '') + '\\b').test(hay)) return false;
      }
    }
  }
  return true;
}

// While searching, list notes whose TITLE holds every search word ahead of
// notes that only match in the body. Stable: each group keeps the sort order
// (pinned first within each group, as sortFiltered left them).
function titleMatchesFirst(q) {
  const toks = q.split(/\s+/);
  const inTitle = n => { const t = (n.title || '').toLowerCase(); return toks.every(k => t.includes(k)); };
  filteredNotes = filteredNotes.filter(inTitle).concat(filteredNotes.filter(n => !inTitle(n)));
}

// The default "All Notes" browse view (no notebook / trash / starred / tasks /
// smart notebook selected, not searching).
function isAllNotesView() {
  return !activeNotebook && !viewingTrash && !viewingStarred && !viewingTasks && _activeSmart === null;
}

// In All Notes, list your own notes first, then notes from folders shared with
// you, so the two don't read as one merged/duplicate list. Stable — each side
// keeps its existing sort order. Shared notes stay IN the list (just grouped
// below a divider), so the All Notes filter still includes them. Optics only.
function partitionSharedLast() {
  if (!isAllNotesView() || (searchQuery || '').trim()) return;
  if (!filteredNotes.some(n => n.shared)) return;
  filteredNotes = filteredNotes.filter(n => !n.shared).concat(filteredNotes.filter(n => n.shared));
}

function onSearch() { updateSearchClear(); filterNotes(); }

// Search filters popover (funnel button in the search box): pick a notebook, a
// tag or a modified range; the choice is written into the search box as a token.
function showSearchFilters() {
  const menu = document.getElementById('searchFilterMenu');
  const btn = document.getElementById('searchFilterBtn');
  if (!menu) return;
  if (menu.classList.contains('show')) { closeSearchFilters(); return; }
  const counts = tagCounts();
  const tags = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b)).slice(0, 30);
  const item = (key, value, label) => `<div class="dropdown-item" data-key="${escAttr(key)}" data-value="${escAttr(value)}">${esc(label)}</div>`;
  const ranges = [['1d', __( 'Today', 'noodled' )], ['7d', __( 'Past week', 'noodled' )], ['30d', __( 'Past month', 'noodled' )], ['365d', __( 'Past year', 'noodled' )]];
  menu.innerHTML = `<div class="sf-head">${esc(__( 'Notebook', 'noodled' ))}</div>`
    + (notebooks || []).map(nb => item('notebook', nb.name, nb.label || nb.name)).join('')
    + `<div class="dropdown-sep"></div><div class="sf-head">${esc(__( 'Tag', 'noodled' ))}</div>`
    + (tags.length ? `<div class="sf-tags">${tags.map(t => `<div class="dropdown-item sf-tag" data-key="tag" data-value="${escAttr(t)}">#${esc(t)}</div>`).join('')}</div>`
      : `<div class="sf-empty">${esc(__( 'No tags yet.', 'noodled' ))}</div>`)
    + `<div class="dropdown-sep"></div><div class="sf-head">${esc(__( 'Modified', 'noodled' ))}</div>`
    + ranges.map(([v, l]) => item('modified', v, l)).join('')
    + `<div class="sf-hint">${esc(__( 'You can also type tag:, notebook: or modified:7d', 'noodled' ))}</div>`;
  menu.onclick = e => {
    const it = e.target.closest('.dropdown-item');
    if (!it) return;
    e.stopPropagation();
    applySearchFilter(it.dataset.key, it.dataset.value);
  };
  menu.classList.add('show');
  if (btn) btn.setAttribute('aria-expanded', 'true');
  armDropdownMenu(menu);
  document.addEventListener('keydown', searchFiltersKeydown, true);
  setTimeout(() => document.addEventListener('click', closeSearchFilters, { once: true }), 10);
}
function closeSearchFilters() {
  const menu = document.getElementById('searchFilterMenu');
  if (menu) menu.classList.remove('show');
  document.getElementById('searchFilterBtn')?.setAttribute('aria-expanded', 'false');
  document.removeEventListener('keydown', searchFiltersKeydown, true);
  document.removeEventListener('click', closeSearchFilters);
}
// Esc closes the filters popover and puts focus back on its button.
function searchFiltersKeydown(e) {
  if (e.key !== 'Escape') return;
  e.preventDefault(); e.stopPropagation();
  closeSearchFilters();
  document.getElementById('searchFilterBtn')?.focus();
}
// Put key:value into the search box, replacing any token with the same key.
function applySearchFilter(key, value) {
  const inp = document.getElementById('searchInput');
  if (!inp) return;
  const token = (key === 'notebook' || /\s/.test(value)) ? `${key}:"${value.replace(/"/g, '')}"` : `${key}:${value}`;
  const re = new RegExp('(^|\\s)' + key + ':("[^"]*"|\\S+)', 'gi');
  const rest = inp.value.replace(re, ' ').replace(/\s+/g, ' ').trim();
  inp.value = (rest ? rest + ' ' : '') + token;
  closeSearchFilters();
  onSearch();
  inp.focus();
}

// Light haptic tap on supported devices (mobile). Silently no-ops elsewhere.
function haptic(pattern) { try { if (navigator.vibrate) navigator.vibrate(pattern || 8); } catch (e) {} }

// Drag a note row onto a notebook to move it (desktop drag-and-drop).
let _dragNoteId = 0;
function noteDragStart(e, id) {
  _dragNoteId = id;
  if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(id)); } catch (_) {} }
  document.body.classList.add('dragging-note');
}
function noteDragEnd() {
  document.body.classList.remove('dragging-note');
  document.querySelectorAll('.nb-item.drop-target').forEach(el => el.classList.remove('drop-target'));
}
function noteDragOver(e) { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; e.currentTarget.classList.add('drop-target'); }
function noteDrop(e, notebookName) {
  e.preventDefault();
  e.currentTarget.classList.remove('drop-target');
  const id = _dragNoteId || +((e.dataTransfer && e.dataTransfer.getData('text/plain')) || 0);
  _dragNoteId = 0;
  document.body.classList.remove('dragging-note');
  if (id && notebookName) moveNote(id, notebookName);
}

// Per-notebook accent color (owner only).
function setNotebookColor(name) {
  const el = document.getElementById('modalContainer');
  const sw = nbColors.concat(['#64748b']).map(c => `<button class="nbc-sw" style="background:${c}" data-nb="${escAttr(name)}" data-color="${c}" onclick="applyNbColor(this.dataset.nb, this.dataset.color)" aria-label="${escAttr(c)}"></button>`).join('');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}"><div class="modal"><h2>${esc(__( 'Notebook color', 'noodled' ))}</h2><div class="nbc-grid">${sw}</div><div class="modal-buttons"><button class="btn btn-sm" data-nb="${escAttr(name)}" onclick="applyNbColor(this.dataset.nb, '')">${esc(__( 'Reset', 'noodled' ))}</button><button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button></div></div></div>`;
}
function applyNbColor(name, color) {
  const nb = notebooks.find(n => n.name === name); if (nb) nb.color = color;
  api.set_notebook_color(name, color).catch(() => {});
  document.getElementById('modalContainer').innerHTML = '';
  renderNotebooks();
}

function cycleSort() {
  const modes = ['modified', 'created', 'alpha'];
  const labels = { modified: _x( 'Modified', 'sort order: by modified date', 'noodled' ), created: __( 'Created', 'noodled' ), alpha: __( 'A-Z', 'noodled' ) };
  sortMode = modes[(modes.indexOf(sortMode) + 1) % modes.length];
  document.getElementById('sortBtn').textContent = labels[sortMode];
  filterNotes();
}

// Wrap search-term matches in the open note's body with <mark>, scroll to the
// first, and clear them the moment the user starts editing. Marks serialize away
// harmlessly (htmlToMarkdown keeps the text, drops the tag), so it's safe.
function highlightSearchInBody() {
  const q = (searchFree || '').trim();
  const el = document.getElementById('noteBody');
  if (!q || !el) return;
  const toks = q.split(/\s+/).filter(Boolean).map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!toks.length) return;
  const test = new RegExp('(' + toks.join('|') + ')', 'i');
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (!n.nodeValue || !test.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
      const p = n.parentNode;
      if (!p || p.nodeName === 'MARK' || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE') return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const targets = [];
  let node;
  while ((node = walker.nextNode())) targets.push(node);
  const reg = new RegExp('(' + toks.join('|') + ')', 'gi');
  targets.forEach(textNode => {
    const s = textNode.nodeValue;
    const frag = document.createDocumentFragment();
    let last = 0, m;
    reg.lastIndex = 0;
    while ((m = reg.exec(s))) {
      if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      const mk = document.createElement('mark');
      mk.className = 'search-hl';
      mk.textContent = m[0];
      frag.appendChild(mk);
      last = m.index + m[0].length;
      if (m.index === reg.lastIndex) reg.lastIndex++;
    }
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    textNode.parentNode.replaceChild(frag, textNode);
  });
  const first = el.querySelector('.search-hl');
  if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el.addEventListener('input', clearSearchHighlights, { once: true });
}

function clearSearchHighlights() {
  const el = document.getElementById('noteBody');
  if (!el) return;
  el.querySelectorAll('mark.search-hl').forEach(mk => {
    mk.parentNode.replaceChild(document.createTextNode(mk.textContent), mk);
  });
  el.normalize();
}

function highlightMatch(text, query) {
  if (!query) return esc(text);
  const escaped = esc(text);
  const re = new RegExp('(' + query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
  return escaped.replace(re, '<mark>$1</mark>');
}

// Bucket a note's date into a list section label.
function dateGroup(dateStr) {
  if (!dateStr) return __( 'Earlier', 'noodled' );
  const d = new Date(dateStr.replace(' ', 'T') + (dateStr.length <= 16 ? 'Z' : ''));
  if (isNaN(d)) return __( 'Earlier', 'noodled' );
  const now = new Date();
  const day = 86400000;
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const t = d.getTime();
  if (t >= startToday) return __( 'Today', 'noodled' );
  if (t >= startToday - day) return __( 'Yesterday', 'noodled' );
  if (t >= startToday - 7 * day) return __( 'This week', 'noodled' );
  if (t >= startToday - 30 * day) return __( 'This month', 'noodled' );
  return __( 'Earlier', 'noodled' );
}

function renderNoteList() {
  const el = document.getElementById('noteList');
  setupNoteSwipe();
  setupPullRefresh();
  const countEl = document.getElementById('noteCount');
  const q = (document.getElementById('searchInput') || {}).value || '';
  const searching = !!q.trim();

  const setCount = (n) => { if (countEl) countEl.textContent = searching
    ? sprintf( /* translators: %d: number of search results */ _n( '%d result', '%d results', n, 'noodled' ), n )
    : sprintf( /* translators: %d: number of notes */ _n( '%d note', '%d notes', n, 'noodled' ), n ); };

  if (!filteredNotes.length) {
    el.innerHTML = emptyListHtml(q.trim());
    setCount(0);
    return;
  }

  const cover = activeNotebook ? getNotebookCover(activeNotebook) : '';
  const coverHtml = cover ? `<div class="nb-cover" style="background-image:url('${cover}')"></div>` : '';
  // Group by date when browsing (not searching, default sort, not trash).
  const grouped = !searchQuery && sortMode === 'modified' && !viewingTrash;
  // In All Notes, drop a divider where the shared notes begin (own notes were
  // sorted ahead of them in partitionSharedLast). Only when there's a mix.
  const showSharedDivider = isAllNotesView() && !searchQuery
    && filteredNotes.some(n => n.shared) && filteredNotes.some(n => !n.shared);
  let sharedHeaderDone = false;
  let lastGroup = null;
  const out = [];
  if (viewingTrash && filteredNotes.length) {
    out.push(`<div style="padding:8px;border-bottom:1px solid var(--border);text-align:center"><button class="btn btn-sm" style="color:var(--red)" onclick="emptyTrash()">${esc(__( 'Empty Trash', 'noodled' ))}</button></div>`);
  }
  filteredNotes.forEach(n => {
    if (showSharedDivider && n.shared && !sharedHeaderDone) {
      sharedHeaderDone = true;
      lastGroup = null; // restart date grouping under the shared section
      out.push(`<div class="note-group note-group-shared">${icon('users')} ${esc(__( "Others' Noodles", 'noodled' ))}</div>`);
    }
    if (grouped) {
      const g = n.pinned ? __( 'Pinned', 'noodled' ) : dateGroup(n.modified || n.created);
      if (g !== lastGroup) { lastGroup = g; out.push(`<div class="note-group">${esc(g)}</div>`); }
    }
    out.push(renderNoteItem(n));
  });
  el.innerHTML = coverHtml + out.join('');
  setCount(filteredNotes.length);
}

// Context-aware empty state for the note list.
function emptyListHtml(query) {
  if (query) {
    return `<div class="empty-state list-empty">
      <div class="empty-icon" aria-hidden="true">${icon('search', 'ic-lg')}</div>
      <div class="empty-title">${esc(__( 'No matching notes', 'noodled' ))}</div>
      <div class="empty-sub">${esc(sprintf( /* translators: %s: the search query */ __( 'Nothing matches "%s".', 'noodled' ), query ))}</div>
      <button class="btn btn-sm" style="margin-top:12px" onclick="clearSearch()">${esc(__( 'Clear search', 'noodled' ))}</button>
    </div>`;
  }
  if (viewingTrash) {
    return `<div class="empty-state list-empty"><div class="empty-icon" aria-hidden="true">${icon('trash-2', 'ic-lg')}</div><div class="empty-title">${esc(__( 'Trash is empty', 'noodled' ))}</div><div class="empty-sub">${esc(__( 'Deleted notes show up here.', 'noodled' ))}</div></div>`;
  }
  if (viewingStarred) {
    return `<div class="empty-state list-empty"><div class="empty-icon" aria-hidden="true">${icon('star', 'ic-lg')}</div><div class="empty-title">${esc(__( 'No starred notes yet', 'noodled' ))}</div><div class="empty-sub">${esc(__( 'Star a note from its menu to keep it here.', 'noodled' ))}</div></div>`;
  }
  const where = activeNotebook
    /* translators: %s is the notebook name */
    ? sprintf( /* translators: %s: notebook name */ __( 'No notes in %s yet', 'noodled' ), activeNotebook )
    : __( 'No notes yet', 'noodled' );
  return `<div class="empty-state list-empty">
    <div class="empty-icon" aria-hidden="true">${icon('notebook', 'ic-lg')}</div>
    <div class="empty-title">${esc(where)}</div>
    <div class="empty-sub">${esc(__( 'Create your first note to get started.', 'noodled' ))}</div>
    <button class="btn btn-sm btn-accent" style="margin-top:12px" onclick="createNote()">${icon('plus')} ${esc(__( 'New note', 'noodled' ))}</button>
  </div>`;
}

// Swipe actions on note rows (mobile) are implemented by setupNoteSwipe() lower
// in this file (the version using swipeTrash/swipePin + _touchMoved).

// Shimmer placeholder rows shown while a notebook's notes load.
function renderNoteListSkeleton() {
  const el = document.getElementById('noteList');
  if (!el) return;
  let rows = '';
  for (let i = 0; i < 7; i++) {
    rows += '<div class="skel-row"><div class="skel-line skel-title"></div><div class="skel-line skel-meta"></div><div class="skel-line skel-prev"></div></div>';
  }
  el.innerHTML = rows;
}

function clearSearch() {
  const inp = document.getElementById('searchInput');
  if (inp) inp.value = '';
  searchQuery = '';
  searchFree = '';
  updateSearchClear();
  filterNotes();
}

function updateSearchClear() {
  const inp = document.getElementById('searchInput');
  const btn = document.getElementById('searchClear');
  if (inp && btn) btn.hidden = !inp.value.trim();
}

function renderNoteItem(n) {
  {
    // The server ships a ready-made preview + task counts so the list never
    // carries (or re-parses) full note bodies. Fall back to body if present
    // (e.g. a freshly-saved note merged in client-side).
    const preview = (n.preview != null && n.preview !== '')
      ? n.preview
      : (n.body || '').replace(/[#>*`_~|\[\]]/g, '').replace(/\s+/g, ' ').trim().substring(0, 160);
    const isActive = activeNote && activeNote.id === n.id;
    const badge = n.source === 'plaud' ? '<span class="source-badge">plaud</span>' : '';
    const pin = n.pinned ? '<span style="margin-right:4px;font-size:11px" title="' + escAttr(__( 'Pinned', 'noodled' )) + '">' + icon('pin', 'ic-fill') + '</span>' : '';
    const star = isStarred(n.id) ? '<span style="margin-right:4px;font-size:11px;color:var(--yellow)" title="' + escAttr(__( 'Starred', 'noodled' )) + '">' + icon('star', 'ic-fill') + '</span>' : '';
    const sharedBadge = n.shared ? '<span style="margin-right:4px;font-size:11px" title="' + escAttr(__( 'Shared with you', 'noodled' )) + '">' + icon('link') + '</span>' : '';
    /* translators: %d is the number of attachments */
    const attBadge = (n.att > 0) ? `<span class="att-badge" title="${escAttr(sprintf( _n( '%d attachment', '%d attachments', n.att, 'noodled' ), n.att ))}">${icon('paperclip')} ${n.att}</span>` : '';
    // Task counts come from the server (n.tasks); fall back to scanning the body
    // only if it happens to be present.
    const tasks = (n.tasks && n.tasks.total > 0) ? n.tasks : (n.body ? checklistProgress(n.body) : null);
    /* translators: %1$d is completed tasks, %2$d is total tasks */
    const taskBadge = tasks ? `<span class="att-badge task-badge ${tasks.done === tasks.total ? 'all-done' : ''}" title="${escAttr(sprintf( __( '%1$d of %2$d tasks done', 'noodled' ), tasks.done, tasks.total ))}">${icon('check')} ${tasks.done}/${tasks.total}</span>` : '';
    const time = relativeTime(n.modified || n.created);
    const fullDate = n.modified || n.created || '';
    // Offline-first (#6): a quiet dot marking notes whose body is cached locally.
    const offlineDot = _offlineReady.has(n.id) ? `<span class="offline-dot" title="${escAttr(__( 'Available offline', 'noodled' ))}" aria-label="${escAttr(__( 'Available offline', 'noodled' ))}">&#8226;</span>` : '';
    /* translators: %s is the note title */
    const checkbox = bulkMode ? `<input type="checkbox" class="bulk-cb" aria-label="${escAttr(sprintf( __( 'Select note: %s', 'noodled' ), n.title || __( 'Untitled', 'noodled' ) ))}" ${bulkSelected.has(n.id) ? 'checked' : ''} onclick="toggleBulkSelect(${n.id}, event)">` : '';
    const noteColor = getNoteColor(n.id);
    const colorStyle = noteColor ? `border-left:3px solid ${noteColor}` : '';
    // In bulk mode the row contains a real checkbox, so it must NOT be a role=button
    // (a button can't contain interactive descendants); the checkbox is the control.
    /* translators: %s is the note title */
    const rowRole = bulkMode ? '' : `role="button" tabindex="0" aria-label="${escAttr(sprintf( __( 'Open note: %s', 'noodled' ), n.title || __( 'Untitled', 'noodled' ) ))}"`;
    // First image attachment as a small thumbnail (server sends 0 for locked notes).
    const thumb = n.thumb ? `<img class="note-thumb" src="${escAttr(api._base)}/file/${parseInt(n.thumb, 10)}?thumb=1" alt="" loading="lazy" decoding="async" width="44" height="44">` : '';
    return `
      <div class="note-item ${isActive ? 'active' : ''}${thumb ? ' has-thumb' : ''}" data-note-id="${n.id}" style="${colorStyle}"
           ${rowRole}
           ${bulkMode ? '' : `draggable="true" ondragstart="noteDragStart(event, ${n.id})" ondragend="noteDragEnd()"`}
           onclick="${bulkMode ? `toggleBulkSelect(${n.id}, event)` : `handleNoteTap(event, ${n.id})`}"
           oncontextmenu="event.preventDefault(); showNoteContext(event, ${n.id})">
        <div class="title">${checkbox}${pin}${star}${sharedBadge}${highlightMatch(n.title, searchFree.trim())}${badge}</div>
        <div class="meta">
          <span class="note-time" data-ts="${escAttr(fullDate)}" title="${escAttr(fullDate)}">${esc(time)}</span>
          <span>${esc(n.notebook)}</span>
          ${offlineDot}
          ${attBadge}
          ${taskBadge}
        </div>
        <div class="preview">${highlightMatch(preview, searchFree.trim())}</div>
        ${fileHitHtml(n)}
        ${thumb}
      </div>
    `;
  }
}

async function selectNote(noteId) {
  if (typeof dictating !== 'undefined' && dictating) stopDictation();
  // Show immediate loading feedback
  const item = document.querySelector(`.note-item[data-note-id="${noteId}"]`);
  if (item) item.classList.add('loading');

  if (!(await discardIfFreshEmpty())) await doSave();
  try {
    activeNote = await api.get_note(null, noteId);
  } catch (e) {
    // Offline → read from the cached list copy (body only, no attachments).
    const c = notes.find(n => n.id === noteId);
    if (c) { activeNote = { ...c }; showToast(__( 'Offline — showing cached note', 'noodled' )); }
    else throw e;
  }
  trackRecentNote(noteId);
  renderNoteList();
  renderContent();
}

// Recently-viewed note stack (for the Ctrl-E quick switcher).
let _recentViewed = [];
function trackRecentNote(id) {
  _recentViewed = _recentViewed.filter(x => x !== id);
  _recentViewed.unshift(id);
  if (_recentViewed.length > 12) _recentViewed.length = 12;
}

// A localized "date and time it was started" title, used as the default for
// quick-add notes (new, upload, voice, location). The user can edit it after.
function dateTimeTitle() {
  try { return new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); }
  catch (e) { return new Date().toLocaleString(); }
}

// Put the caret in the note body so typed/dictated text becomes note content,
// not the title. The title is pre-filled with the date/time and stays editable.
function focusNoteBody() {
  const code = document.getElementById('noteBodyCode');
  if (code) { code.focus(); return; }
  const raw = document.getElementById('noteBodyRaw');
  if (raw) { raw.focus(); return; }
  const body = document.getElementById('noteBody');
  if (body) {
    body.focus();
    const sel = window.getSelection();
    const r = document.createRange();
    r.selectNodeContents(body); r.collapse(false);
    sel.removeAllRanges(); sel.addRange(r);
  }
}

// A quick-added note (date/time default title) abandoned with no content gets
// deleted outright on switch-away, so misfired "+" taps don't pile up as
// empty date-titled notes. It becomes a keeper on any edit to title or body.
let _freshNote = null; // { id, title } until the note earns content

async function discardIfFreshEmpty() {
  if (!activeNote || !_freshNote || activeNote.id !== _freshNote.id) return false;
  const title = document.getElementById('titleInput')?.value || activeNote.title;
  const body = currentBody();
  if (title !== _freshNote.title || (body || '').trim()) { _freshNote = null; return false; }
  const id = activeNote.id;
  const nb = activeNote.notebook;
  _freshNote = null;
  activeNote = null;
  try {
    await api.delete_note(nb, id);
    await api.permanent_delete(id);
  } catch (e) {}
  notes = notes.filter(n => n.id !== id);
  filterNotes();
  loadNotebooks(); // background count refresh
  return true;
}

async function createNote() {
  if (!(await discardIfFreshEmpty())) await doSave();
  const nb = activeNotebook || 'General';
  const note = await api.create_note(nb, dateTimeTitle(), '');
  _freshNote = { id: note.id, title: note.title };
  await loadNotebooks();
  await loadNotes();
  activeNote = note;
  renderNoteList();
  renderContent();
  document.querySelector('.col-content')?.classList.add('open');
  closeSidebar();
  setTimeout(focusNoteBody, 100);
}

// ── Code notes ──────────────────────────────────────────────────────────────
// A "code note" is a note whose whole body is a single fenced code block. It's
// edited in a plain monospace <textarea> (not the contenteditable surface), so
// the markdown editor never reflows, collapses whitespace, or interprets #/*/[
// in your code — every character is kept exactly. Stored as ```lang … ``` so it
// round-trips through GitHub sync and renders as a highlighted, copyable block
// anywhere it's only being read.
function codeNoteParts(body) {
  const m = /^```([\w+.#-]*)[ \t]*\n([\s\S]*?)\n?```\s*$/.exec((body || '').trim());
  return m ? { lang: m[1] || '', code: m[2] } : null;
}

// The note body as it stands in whichever editor is mounted (code textarea,
// raw-markdown textarea, or the rendered contenteditable). Returns null when no
// editor is present yet (e.g. mid-load), so callers can bail without clobbering.
function currentBody() {
  const code = document.getElementById('noteBodyCode');
  if (code) {
    const lang = (code.dataset.lang || '').trim();
    return '```' + lang + '\n' + code.value + '\n```';
  }
  if (showRawMarkdown) {
    const raw = document.getElementById('noteBodyRaw');
    return raw ? raw.value : null;
  }
  const el = document.getElementById('noteBody');
  return el ? htmlToMarkdown(el) : null;
}

// Tab inserts two spaces (expected in a code editor) rather than leaving the
// field. Shift+Tab keeps its default (move focus back) as the keyboard escape,
// so this isn't a focus trap.
function codeEditorKey(e) {
  if (e.key === 'Tab' && !e.shiftKey) {
    e.preventDefault();
    const ta = e.target;
    const s = ta.selectionStart, en = ta.selectionEnd;
    ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(en);
    ta.selectionStart = ta.selectionEnd = s + 2;
    schedSave();
  }
}

// Re-wrap with the chosen language as the user types it, then save.
function onCodeLangInput() {
  const code = document.getElementById('noteBodyCode');
  const input = document.getElementById('codeLangInput');
  if (code && input) code.dataset.lang = input.value.trim();
  schedSave();
}

async function createCodeNote() {
  await doSave();
  const nb = activeNotebook || 'General';
  const note = await api.create_note(nb, dateTimeTitle(), '```\n\n```');
  if (!note || note.error) { showToast(__( 'Could not create note', 'noodled' )); return; }
  await loadNotebooks();
  await loadNotes();
  activeNote = note;
  renderNoteList();
  renderContent();
  document.querySelector('.col-content')?.classList.add('open');
  closeSidebar();
  setTimeout(focusNoteBody, 100);
}

// ── Quick-add speed dial (the mobile + button) ──────────────────────────────
// Opens a small menu: new note, photo/document, voice note, or location note.
// Every option creates a note titled with the date/time it was started and
// drops the user into the editor; the title stays editable afterwards.
function quickAddOpen() {
  const c = document.getElementById('quickAddContainer');
  if (!c || c.dataset.open === '1') return;
  haptic();
  const items = [
    { icon: icon('file-plus'), label: __( 'New note', 'noodled' ),         sub: __( 'Blank note', 'noodled' ),        run: quickAddNote },
    { icon: icon('paperclip'), label: __( 'Photo or document', 'noodled' ), sub: __( 'Upload files', 'noodled' ),      run: quickAddFiles },
    { icon: icon('mic'), label: __( 'Voice note', 'noodled' ),        sub: __( 'Dictate to text', 'noodled' ),   run: quickAddVoice },
    { icon: icon('map-pin'), label: __( 'Location note', 'noodled' ),     sub: __( 'Pin where you are', 'noodled' ), run: quickAddLocation },
    { icon: icon('code'), label: __( 'Code note', 'noodled' ),         sub: __( 'Keeps characters exactly', 'noodled' ), run: createCodeNote },
  ];
  window._quickAddRun = items.map(it => it.run);
  c.innerHTML =
    '<div class="quick-add-scrim" id="quickAddScrim" onclick="quickAddClose()"></div>' +
    '<div class="quick-add-menu" id="quickAddMenu" role="menu" aria-label="' + escAttr(__( 'Add', 'noodled' )) + '">' +
      items.map((it, i) =>
        '<button class="quick-add-item" role="menuitem" onclick="quickAddPick(' + i + ')">' +
          '<span class="qa-icon" aria-hidden="true">' + it.icon + '</span>' +
          '<span class="qa-label"><span>' + esc(it.label) + '</span><span class="qa-sub">' + esc(it.sub) + '</span></span>' +
        '</button>'
      ).join('') +
    '</div>';
  c.dataset.open = '1';
  const btn = document.getElementById('quickAddBtn');
  if (btn) { btn.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
  requestAnimationFrame(() => {
    document.getElementById('quickAddScrim')?.classList.add('show');
    document.getElementById('quickAddMenu')?.classList.add('show');
  });
  document.addEventListener('keydown', quickAddEsc);
}

function quickAddClose() {
  const c = document.getElementById('quickAddContainer');
  if (!c || c.dataset.open !== '1') return;
  c.dataset.open = '0';
  document.getElementById('quickAddScrim')?.classList.remove('show');
  document.getElementById('quickAddMenu')?.classList.remove('show');
  const btn = document.getElementById('quickAddBtn');
  if (btn) { btn.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
  document.removeEventListener('keydown', quickAddEsc);
  setTimeout(() => { if (c.dataset.open !== '1') c.innerHTML = ''; }, 240);
}

function quickAddEsc(e) { if (e.key === 'Escape') quickAddClose(); }

function toggleQuickAdd(e) {
  if (e) e.stopPropagation();
  const c = document.getElementById('quickAddContainer');
  if (c && c.dataset.open === '1') quickAddClose(); else quickAddOpen();
}

function quickAddPick(i) {
  const run = (window._quickAddRun || [])[i];
  quickAddClose();
  if (typeof run === 'function') run();
}

// Blank note titled with the date/time, straight into the editor.
function quickAddNote() { createNote(); }

// Voice note: new date/time note opened in the editor with dictation
// (speech → text) auto-started, so the mic is live as soon as it opens.
async function quickAddVoice() {
  await doSave();
  const nb = activeNotebook || 'General';
  const note = await api.create_note(nb, dateTimeTitle(), '');
  if (!note || note.error) { showToast(__( 'Could not create note', 'noodled' )); return; }
  activeNote = note;
  await loadNotebooks();
  await loadNotes();
  renderNoteList();
  renderContent();
  document.querySelector('.col-content')?.classList.add('open');
  closeSidebar();
  // Focus the body and begin listening once the editor is in the DOM.
  setTimeout(() => {
    focusNoteBody();
    if (typeof dictating !== 'undefined' && !dictating) toggleVoiceMemo();
  }, 250);
}

// Location note: capture the current GPS position and create a note with the
// coordinates plus an embedded, pinned map, then open it in the editor.
function quickAddLocation() {
  if (!navigator.geolocation) { showToast(__( 'Location is not available on this device', 'noodled' )); return; }
  showToast(__( 'Getting your location…', 'noodled' ));
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = Math.round(pos.coords.latitude * 1e6) / 1e6;
      const lng = Math.round(pos.coords.longitude * 1e6) / 1e6;
      createNoteFromLocation(lat, lng);
    },
    (err) => {
      if (err && err.code === err.PERMISSION_DENIED) showToast(__( 'Location access denied', 'noodled' ));
      else showToast(__( 'Could not get your location', 'noodled' ));
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  );
}

// Best-effort reverse geocode (OpenStreetMap Nominatim) → a short place name.
async function reverseGeocode(lat, lng) {
  try {
    const url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&lat=' + lat + '&lon=' + lng;
    const res = await fetch(url, { headers: { 'Accept-Language': navigator.language || 'en' } });
    if (!res.ok) return '';
    const d = await res.json();
    const a = d.address || {};
    const road = [a.house_number, a.road].filter(Boolean).join(' ');
    const place = a.city || a.town || a.village || a.suburb || a.county || '';
    return [road, place].filter(Boolean).join(', ') || (d.display_name ? d.display_name.split(',').slice(0, 2).join(',') : '');
  } catch (e) { return ''; }
}

async function createNoteFromLocation(lat, lng) {
  await doSave();
  const nb = activeNotebook || 'General';
  const place = await reverseGeocode(lat, lng);
  // A coordinates line (with the place name when we have one) plus a standalone
  // OpenStreetMap link; the renderer turns the link into an embedded pinned map.
  const mapUrl = 'https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lng + '#map=16/' + lat + '/' + lng;
  /* translators: %1$s is latitude, %2$s is longitude */
  const coords = sprintf( __( '📍 %1$s, %2$s', 'noodled' ), lat, lng );
  /* translators: %1$s is a place name (e.g. street, city), %2$s is latitude, %3$s is longitude */
  const head = place ? sprintf( __( '📍 Near %1$s (%2$s, %3$s)', 'noodled' ), place, lat, lng ) : coords;
  const body = head + '\n\n' + mapUrl + '\n';
  const note = await api.create_note(nb, dateTimeTitle(), body);
  if (!note || note.error) { showToast(__( 'Could not create note', 'noodled' )); return; }
  activeNote = await api.get_note(null, note.id);
  await loadNotebooks();
  await loadNotes();
  renderNoteList();
  renderContent();
  document.querySelector('.col-content')?.classList.add('open');
  closeSidebar();
  setTimeout(focusNoteBody, 100);
}

function showNoteContext(event, noteId) {
  if (viewingTrash) {
    showContextMenu(event, [
      { label: __( 'Restore', 'noodled' ), action: () => restoreNote(noteId) },
      { sep: true },
      { label: __( 'Delete permanently', 'noodled' ), danger: true, action: () => permanentDelete(noteId) },
    ]);
    return;
  }

  const note = filteredNotes.find(n => n.id === noteId);
  const pinLabel = note && note.pinned ? __( 'Unpin', 'noodled' ) : __( 'Pin to top', 'noodled' );

  const moveItems = notebooks
    .filter(nb => !note || nb.name !== note.notebook)
    .map(nb => ({
      /* translators: %s is the notebook name */
      label: sprintf( __( 'Move to %s', 'noodled' ), nb.name ),
      action: () => moveNote(noteId, nb.name)
    }));

  const starLabel = isStarred(noteId) ? __( 'Unstar', 'noodled' ) : __( 'Star', 'noodled' );
  showContextMenu(event, [
    { label: pinLabel, action: () => togglePin(noteId) },
    { label: starLabel, action: () => toggleStar(noteId) },
    { label: __( 'Color', 'noodled' ), action: () => showColorPicker(noteId) },
    { label: __( 'Duplicate', 'noodled' ), action: () => duplicateNote(noteId) },
    { label: __( 'Open in split', 'noodled' ), action: () => openInSplit(noteId) },
    { label: __( 'Copy text', 'noodled' ), action: () => copyNoteText(noteId) },
    { label: __( 'History…', 'noodled' ), action: () => openNoteHistory(noteId) },
    { label: __( 'Share with people…', 'noodled' ), action: () => showNoteShareDialog(noteId) },
    { label: __( 'Public link', 'noodled' ), action: () => shareNoteLink(noteId) },
    { label: __( 'Stop public link', 'noodled' ), action: () => unshareNoteLink(noteId) },
    { sep: true },
    ...moveItems,
    { sep: true },
    { label: __( 'Delete', 'noodled' ), danger: true, action: () => deleteNote(noteId) },
  ]);
}

// Open a note then show its version history (showHistory reads activeNote).
async function openNoteHistory(noteId) {
  if (!activeNote || activeNote.id !== noteId) await selectNote(noteId);
  showHistory();
}

async function togglePin(noteId) {
  const note = notes.find(n => n.id === noteId) || filteredNotes.find(n => n.id === noteId);
  if (!note) return;
  const prev = !!note.pinned;
  // Optimistic: flip locally and re-sort instantly (notes/filteredNotes share
  // object refs), then reconcile with the server in the background.
  note.pinned = !prev;
  haptic();
  filterNotes();
  try { await api.toggle_pin(note.notebook, noteId); }
  catch (e) { note.pinned = prev; filterNotes(); showToast(__( 'Could not update pin', 'noodled' )); }
}

async function copyNoteText(noteId) {
  const note = await api.get_note(null, noteId);
  if (note.body) {
    await navigator.clipboard.writeText(note.body);
    showToast(__( 'Copied to clipboard', 'noodled' ));
  }
}

async function deleteNote(noteId) {
  const note = filteredNotes.find(n => n.id === noteId);
  if (!note) return;
  await api.delete_note(note.notebook, noteId);
  if (activeNote && activeNote.id === noteId) {
    activeNote = null;
    renderContent();
  }
  await loadNotebooks();
  await loadNotes();
  updateTrashCount();
  showUndoToast(__( 'Note moved to trash', 'noodled' ), () => undoDelete(noteId));
}

async function moveNote(noteId, toNotebook) {
  const note = notes.find(n => n.id === noteId) || filteredNotes.find(n => n.id === noteId);
  if (!note) return;
  const fromNotebook = note.notebook;
  if (fromNotebook === toNotebook) return;
  // Optimistic: drop the row from the current notebook view immediately (unless
  // we're in an All/Search view that still includes it), then reconcile.
  if (activeNotebook && activeNotebook !== toNotebook) {
    notes = notes.filter(n => n.id !== noteId);
  } else {
    note.notebook = toNotebook;
  }
  filterNotes();
  try {
    adoptMtime(await api.move_note(fromNotebook, noteId, toNotebook));
    loadNotebooks(); // refresh notebook counts in the background
    /* translators: %s is the destination notebook name */
    showUndoToast(sprintf( __( 'Moved to %s', 'noodled' ), toNotebook ), () => moveNote(noteId, fromNotebook));
    return;
  } catch (e) {
    showToast(__( 'Could not move note', 'noodled' ));
    await loadNotes();
  }
}

async function selectTrash() {
  if (!(await discardIfFreshEmpty())) await doSave();
  viewingTrash = true;
  viewingStarred = false;
  viewingTasks = false;
  _activeSmart = null;
  activeNotebook = null;
  activeNote = null;
  notes = await api.get_trash();
  filterNotes();
  renderContent();
  document.getElementById('nbAll').className = 'nb-all';
  document.querySelectorAll('.nb-item').forEach(el => el.classList.remove('active'));
  document.getElementById('nbTrash').classList.add('active');
}

async function restoreNote(noteId) {
  await api.restore_note(noteId);
  if (activeNote && activeNote.id === noteId) { activeNote = null; renderContent(); }
  notes = await api.get_trash();
  filterNotes();
  await updateTrashCount();
  await loadNotebooks();
  showToast(__( 'Restored', 'noodled' ));
}

async function emptyTrash() {
  if (!(await showConfirm(__( 'Permanently delete ALL notes in trash? This cannot be undone.', 'noodled' ), { danger: true, okLabel: __( 'Empty trash', 'noodled' ) }))) return;
  await api.empty_trash();
  activeNote = null;
  renderContent();
  notes = await api.get_trash();
  filterNotes();
  await updateTrashCount();
  showToast(__( 'Trash emptied', 'noodled' ));
}

async function permanentDelete(noteId) {
  if (!(await showConfirm(__( 'Permanently delete this note? This cannot be undone.', 'noodled' ), { danger: true, okLabel: __( 'Delete permanently', 'noodled' ) }))) return;
  await api.permanent_delete(noteId);
  if (activeNote && activeNote.id === noteId) { activeNote = null; renderContent(); }
  notes = await api.get_trash();
  filterNotes();
  await updateTrashCount();
}

async function updateTrashCount() {
  try {
    const count = await api.trash_count();
    document.getElementById('trashCount').textContent = count;
  } catch (e) {}
}

// ── Content rendering ──
function renderContent() {
  const el = document.getElementById('colContent');
  if (!activeNote) {
    // Same markup as #emptyState in templates/app.php.
    el.innerHTML = '<div class="empty-state" id="emptyState"><div class="empty-icon" aria-hidden="true">' + icon('file-text', 'ic-lg') + '</div><div class="empty-title">' + esc(__( 'No note selected', 'noodled' )) + '</div><div class="empty-sub">' + esc(__( 'Pick a note from the list or create a new one', 'noodled' )) + '</div></div>';
    return;
  }

  const n = activeNote;
  // A locked note shows an unlock panel instead of an editor (its body is
  // encrypted ciphertext until unlocked).
  const locked = noteIsLocked(n.body);
  // A note whose whole body is one fenced code block is edited as plain code.
  const codeParts = ( locked || showRawMarkdown ) ? null : codeNoteParts(n.body);
  const isCode = !!codeParts;
  el.innerHTML = `
    <div class="content-toolbar">
      <input class="content-title-input" id="titleInput" value="${escAttr(n.title)}"
             placeholder="${escAttr(__( 'Note title', 'noodled' ))}" aria-label="${escAttr(__( 'Note title', 'noodled' ))}" onchange="saveTitleOnly()" onkeydown="if(event.key==='Tab'){event.preventDefault();focusNoteBody();}">
      <span class="save-status" id="saveIndicator" role="status" aria-live="polite"></span>
      <div class="editor-actions">
        ${isCode ? `<input id="codeLangInput" class="code-lang-input" value="${escAttr(codeParts.lang)}"
               placeholder="${escAttr(__( 'language', 'noodled' ))}" oninput="onCodeLangInput()"
               aria-label="${escAttr(__( 'Code language', 'noodled' ))}" title="${escAttr(__( 'Code language (for syntax highlighting)', 'noodled' ))}"
               spellcheck="false" autocapitalize="off" autocomplete="off">` : ''}
        <button class="btn btn-sm" onclick="insertBullet()" title="${escAttr(__( 'Bullet list', 'noodled' ))}" aria-label="${escAttr(__( 'Bullet list', 'noodled' ))}">${icon('list')}</button>
        <button class="btn btn-sm" onclick="insertChecklistItem()" title="${escAttr(__( 'Checklist', 'noodled' ))}" aria-label="${escAttr(__( 'Checklist', 'noodled' ))}">${icon('list-checks')}</button>
        <button class="btn btn-sm" onclick="insertHeading()" title="${escAttr(__( 'Heading', 'noodled' ))}" aria-label="${escAttr(__( 'Heading', 'noodled' ))}">${icon('heading')}</button>
        <span class="toolbar-divider" aria-hidden="true"></span>
        <button class="btn btn-sm" onclick="showHistory()" title="${escAttr(__( 'Version history', 'noodled' ))}" aria-label="${escAttr(__( 'Version history', 'noodled' ))}">${icon('history')}</button>
        ${(noodledConfig.aiEnabled && !locked) ? `<button class="btn btn-sm" onclick="summarizeNote()" title="${escAttr(__( 'Summarize with AI', 'noodled' ))}" aria-label="${escAttr(__( 'Summarize with AI', 'noodled' ))}">${icon('sparkles')}</button>` : ''}
        <button class="btn btn-sm" onclick="copyBody()" title="${escAttr(__( 'Copy', 'noodled' ))}" aria-label="${escAttr(__( 'Copy note', 'noodled' ))}">${icon('copy')}</button>
        <button class="btn btn-sm" onclick="uploadFiles()" title="${escAttr(__( 'Add files', 'noodled' ))}" aria-label="${escAttr(__( 'Add files', 'noodled' ))}">${icon('paperclip')}</button>
        <button class="btn btn-sm" onclick="toggleVoiceMemo()" id="voiceBtn" title="${escAttr(__( 'Dictate', 'noodled' ))}" aria-label="${escAttr(__( 'Dictate', 'noodled' ))}">${icon('mic')}</button>
        <button class="btn btn-sm" onclick="recordAudioMemo()" id="audioBtn" aria-pressed="false" title="${escAttr(__( 'Record audio memo', 'noodled' ))}" aria-label="${escAttr(__( 'Record audio memo', 'noodled' ))}">${icon('circle-dot')}</button>
        <span class="toolbar-divider" aria-hidden="true"></span>
        <div class="toolbar-menu-wrap">
          <button class="btn btn-sm" id="editorMenuBtn" onclick="toggleEditorMenu()" title="${escAttr(__( 'More tools', 'noodled' ))}" aria-label="${escAttr(__( 'More tools', 'noodled' ))}" aria-haspopup="true" aria-expanded="false">${icon('ellipsis')}</button>
          <div class="toolbar-dropdown" id="editorMenu" role="menu" aria-labelledby="editorMenuBtn">
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="toggleMarkdownView()">${showRawMarkdown ? esc(__( 'Preview mode', 'noodled' )) : esc(__( 'Source mode', 'noodled' ))}</div>
            ${noodledConfig.aiEnabled ? `<div class="dropdown-item" role="menuitem" tabindex="0" onclick="askYourNotes()">${esc(__( 'Ask your notes…', 'noodled' ))}</div>` : ''}
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="${locked ? 'unlockCurrentNote' : 'lockCurrentNote'}()">${locked ? esc(__( 'Unlock note', 'noodled' )) : esc(__( 'Lock note', 'noodled' ))}</div>
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="toggleFindReplace()">${esc(__( 'Find & replace', 'noodled' ))}</div>
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="showTOC()">${esc(__( 'Table of contents', 'noodled' ))}</div>
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="exportNote()">${esc(__( 'Export as HTML', 'noodled' ))}</div>
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="downloadNoteMd()">${esc(__( 'Download as Markdown', 'noodled' ))}</div>
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="printNote()">${esc(__( 'Print / Save as PDF', 'noodled' ))}</div>
            <div class="dropdown-sep"></div>
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="toggleReadingMode()">${esc(__( 'Reading mode', 'noodled' ))}</div>
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="toggleTypewriter()">${esc(__( 'Typewriter mode', 'noodled' ))}</div>
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="toggleZenMode()">${esc(__( 'Zen mode', 'noodled' ))}</div>
            <div class="dropdown-sep"></div>
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="showHistory()">${esc(__( 'Version history', 'noodled' ))}</div>
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="setWordGoal()">${esc(__( 'Word count goal', 'noodled' ))}</div>
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="saveAsTemplate()">${esc(__( 'Save as template', 'noodled' ))}</div>
            <div class="dropdown-item" role="menuitem" tabindex="0" onclick="showReadingPrefs()">${esc(__( 'Reading preferences', 'noodled' ))}</div>
            <div class="dropdown-sep"></div>
            <div class="dropdown-item dropdown-danger" onclick="deleteCurrentNote()">${esc(__( 'Delete note', 'noodled' ))}</div>
          </div>
        </div>
      </div>
    </div>
    <div class="content-body" id="dropZone">
      ${locked
        ? `<div class="note-locked" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:14px;text-align:center;color:var(--text-muted);padding:24px">
             <div aria-hidden="true">${icon('lock', 'ic-lg')}</div>
             <div>${esc(__( 'This note is locked and encrypted on your device.', 'noodled' ))}</div>
             <button class="btn btn-accent" onclick="unlockCurrentNote()">${esc(__( 'Unlock', 'noodled' ))}</button>
           </div>`
        : isCode
        ? `<textarea id="noteBodyCode" class="raw-markdown code-note-editor" data-lang="${escAttr(codeParts.lang)}"
               aria-label="${escAttr(__( 'Code', 'noodled' ))}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"
               placeholder="${escAttr(__( 'Paste or type code — every character is kept exactly', 'noodled' ))}"
               oninput="schedSave(); updateWordCount()" onkeydown="codeEditorKey(event)">${escAttr(codeParts.code)}</textarea>`
        : showRawMarkdown
        ? `<textarea id="noteBodyRaw" class="raw-markdown" aria-label="${escAttr(__( 'Note body (Markdown source)', 'noodled' ))}" oninput="schedSave(); updateWordCount()">${escAttr(n.body || '')}</textarea>`
        : `<div class="rendered-content" id="noteBody" contenteditable="true"
               role="textbox" aria-multiline="true" aria-label="${escAttr(__( 'Note body', 'noodled' ))}"
               data-placeholder="${escAttr(__( 'Start typing…', 'noodled' ))}"
               oninput="schedSave(); updateWordCount()" onkeydown="handleContentKey(event)"
               >${renderMarkdown(n.body)}</div>`
      }
    </div>
    <div class="editor-footer" id="editorFooter"></div>
  `;
  setupDropZone();
  setupLinkClicks();
  updateWordCount();
  renderSaveState();
  renderBacklinks();
  renderAttachmentGallery();
  resolveTransclusions();
  renderRichBlocks();
  fitNoteColumns();
  watchNoteColumns();
  // Opened from a search? Briefly highlight the matches in the body.
  if ((searchFree || '').trim()) setTimeout(highlightSearchInBody, 40);
  // Fade in transition
  el.classList.remove('note-fade');
  void el.offsetWidth; // trigger reflow
  el.classList.add('note-fade');
  // Remember last note + update page title
  if (activeNote) {
    localStorage.setItem('noodled_last_note', activeNote.id);
    document.title = activeNote.title + ' — ' + (noodledConfig.brandName || 'noodled');
  }
}

// Resolve ![[Note Title]] embeds: pull the target note's body and render it
// inline. Dedupes by note id (so A->B->A can't loop) and goes a few levels deep.
async function resolveTransclusions(root) {
  root = root || document.getElementById('noteBody');
  if (!root) return;
  const seen = new Set();
  if (activeNote) seen.add(activeNote.id);
  for (let pass = 0; pass < 4; pass++) {
    const blocks = [...root.querySelectorAll('.transclude[data-embed]:not([data-resolved])')];
    if (!blocks.length) break;
    for (const el of blocks) {
      el.setAttribute('data-resolved', '1');
      const title = el.getAttribute('data-embed') || '';
      const note = findNoteByTitle(title);
      if (!note) { el.innerHTML = `<div class="transclude-head">${esc(title)}</div><div class="transclude-missing">${esc(__( 'Note not found', 'noodled' ))}</div>`; continue; }
      if (seen.has(note.id)) { el.innerHTML = `<div class="transclude-head">${esc(title)}</div><div class="transclude-missing">${esc(__( 'Already shown above', 'noodled' ))}</div>`; continue; }
      seen.add(note.id);
      let body = note.body;
      if (body == null) { try { const full = await api.get_note(null, note.id); body = full ? full.body : ''; } catch (e) { body = ''; } }
      el.innerHTML = `<div class="transclude-head" role="button" tabindex="0" onclick="selectNote(${note.id})" onkeydown="if(event.key==='Enter')selectNote(${note.id})">${esc(title)} &rsaquo;</div><div class="transclude-body">${renderMarkdown(body || '')}</div>`;
    }
  }
}

function setupLinkClicks() {
  const el = document.getElementById('noteBody');
  if (!el) return;
  el.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (a && !a.classList.contains('wikilink')) {
      e.preventDefault();
      // Blocked (href="#" data-href) and in-page links do nothing. Anything else
      // must pass the renderer's allow-list too: HTML pasted or edited into the
      // contenteditable body has not been through renderMarkdown.
      const raw = a.getAttribute('href') || '';
      if (raw.charAt(0) === '#' || !isSafeNoteUrl(raw)) return;
      let u;
      try { u = new URL(a.href, location.href); } catch (err) { return; }
      if ((u.protocol === 'http:' || u.protocol === 'https:') && u.origin === location.origin && /\.html?$/i.test(u.href)) {
        // Our own HTML pages open in the same window (no top bar), swipe back to
        // return. Note content never navigates the app window anywhere else.
        window.location.href = u.href;
      } else {
        window.open(u.href, '_blank', 'noopener');
      }
    }
  });
}

function updateWordCount() {
  const el = document.getElementById('editorFooter');
  if (!el || !activeNote) return;
  const body = document.getElementById('noteBody') || document.getElementById('noteBodyRaw') || document.getElementById('noteBodyCode');
  if (!body) return;
  const text = body.innerText || body.value || '';
  const words = text.trim().split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  const charCount = text.length;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));
  const goals = config.word_goals || {};
  const goal = goals[activeNote.id];
  let goalText = '';
  if (goal) {
    const pct = Math.min(100, Math.round(wordCount / goal * 100));
    /* translators: %1$d is the percentage complete, %2$d is the word-count goal */
    goalText = ' \u00b7 ' + sprintf( __( '%1$d%% of %2$d goal', 'noodled' ), pct, goal );
  }
  // Checklist progress \u2014 read checkboxes straight from the DOM when rendered
  // (cheap on every keystroke), else fall back to parsing the markdown.
  let prog = null;
  const nb = document.getElementById('noteBody');
  if (nb) {
    const boxes = nb.querySelectorAll('.checklist input[type="checkbox"]');
    if (boxes.length) prog = { total: boxes.length, done: [...boxes].filter(b => b.checked).length };
  } else {
    prog = checklistProgress(activeNote.body || '');
  }
  /* translators: %1$d is the word count, %2$d is the character count, %3$d is the estimated read time in minutes */
  el.innerHTML = esc(sprintf( __( '%1$d words \u00b7 %2$d chars \u00b7 %3$d min read', 'noodled' ), wordCount, charCount, readTime )) + (goalText ? esc(goalText) : '');
  if (prog) {
    el.innerHTML += ` <span class="footer-tasks">\u00b7 \u2713 ${prog.done}/${prog.total}<span class="ftbar"><span style="width:${Math.round(prog.done / prog.total * 100)}%"></span></span></span>`;
  }
}

// Count checklist items in a markdown string \u2192 {done,total} or null.
function checklistProgress(md) {
  if (!md) return null;
  let total = 0, done = 0;
  (md.split('\n')).forEach(line => {
    const m = line.trim().match(/^-\s+\[([ xX])\]/);
    if (m) { total++; if (m[1].toLowerCase() === 'x') done++; }
  });
  return total ? { done, total } : null;
}

function setupDropZone() {
  const dz = document.getElementById('dropZone');
  if (!dz) return;
  dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('drop-active'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('drop-active'));
  dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('drop-active'); handleDrop(e); });
}

async function saveTitleOnly() {
  if (!activeNote) return;
  const title = document.getElementById('titleInput')?.value || activeNote.title;
  const cb = currentBody();
  const body = cb === null ? (activeNote.body || '') : cb;
  const n = activeNote;
  const oldTitle = n.title || '';
  const result = await saveOpenNote(n, title, body);
  if (result && !result.error && !result.conflict) {
    await loadNotebooks();
    await loadNotes();
    if (oldTitle.trim() && oldTitle.trim().toLowerCase() !== (result.title || title).trim().toLowerCase()) {
      await updateLinksAfterRename(n.id, oldTitle.trim(), (result.title || title).trim());
    }
  }
}

// After a rename, offer to point [[Old]] / ![[Old]] links in other notes at the
// new title. Each note is fetched fresh and saved with its own base, so a note
// changed elsewhere (conflict) or one the user cannot write (403) is skipped.
async function updateLinksAfterRename(noteId, oldTitle, newTitle) {
  let hits = [];
  try { hits = await api.get_backlinks(oldTitle); } catch (e) { return; }
  hits = (Array.isArray(hits) ? hits : []).filter(h => h && h.id !== noteId);
  if (!hits.length) return;
  /* translators: %d is the number of notes that link to the renamed note */
  if (!(await showConfirm(sprintf( _n( 'Update %d link to use the new title?', 'Update %d links to use the new title?', hits.length, 'noodled' ), hits.length )))) return;
  const re = new RegExp('(!?)\\[\\[' + oldTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\]\\]', 'gi');
  let ok = 0, skipped = 0;
  for (const h of hits) {
    try {
      const fresh = await api.get_note(null, h.id);
      const body = (fresh.body || '').replace(re, (m, bang) => bang + '[[' + newTitle + ']]');
      if (body === (fresh.body || '')) continue;
      const r = await api.save_note(fresh.notebook, fresh.id, fresh.title, body, { base: fresh.mtime });
      if (r && !r.error && !r.conflict) ok++; else skipped++;
    } catch (e) { skipped++; }
  }
  if (ok) await loadNotes();
  if (!ok && !skipped) return;
  showToast(skipped
    /* translators: %1$d is the number of notes updated, %2$d is the number skipped (changed elsewhere or read-only) */
    ? sprintf( /* translators: 1: number of notes updated, 2: number of notes skipped */ _n( 'Updated links in %1$d note, skipped %2$d', 'Updated links in %1$d notes, skipped %2$d', ok, 'noodled' ), ok, skipped )
    /* translators: %d is the number of notes updated */
    : sprintf( /* translators: %d: number of notes updated */ _n( 'Updated links in %d note', 'Updated links in %d notes', ok, 'noodled' ), ok ));
}

// A broken [[link]] was clicked: offer to create the missing note.
async function createLinkedNote(t) {
  t = String(t || '').trim();
  if (!t) return;
  /* translators: %s is the title of the note to create */
  if (!(await showConfirm(sprintf( __( 'Create a note called "%s"?', 'noodled' ), t )))) return;
  const nb = (activeNote && activeNote.notebook) || activeNotebook || 'General';
  let note;
  try { note = await api.create_note(nb, t, ''); } catch (e) { showToast(__( 'Could not create the note', 'noodled' )); return; }
  if (!note || note.error || !note.id) { showToast(__( 'Could not create the note', 'noodled' )); return; }
  await loadNotes();
  await selectNote(note.id);
}

// ── Keyboard handling in contenteditable ──
function handleContentKey(e) {
  if (e.ctrlKey && e.key === 'b') { e.preventDefault(); document.execCommand('bold'); schedSave(); return; }
  if (e.ctrlKey && e.key === 'i') { e.preventDefault(); document.execCommand('italic'); schedSave(); return; }
  // Ctrl/Cmd+Shift+X: strikethrough.
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'X' || e.key === 'x')) { e.preventDefault(); document.execCommand('strikeThrough'); schedSave(); return; }
  // Ctrl/Cmd+Shift+C: wrap the selection (or insert) inline code.
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'C' || e.key === 'c')) {
    e.preventDefault();
    const t = window.getSelection().toString();
    document.execCommand('insertHTML', false, '<code>' + esc(t || 'code') + '</code>');
    schedSave(); return;
  }

  if (e.key === 'Enter') {
    const sel = window.getSelection();
    if (!sel.rangeCount) return;
    let node = sel.anchorNode;
    let li = null, ul = null;
    while (node && node.id !== 'noteBody') {
      if (node.nodeName === 'LI') li = node;
      if (node.nodeName === 'UL' || node.nodeName === 'OL') ul = node;
      node = node.parentNode;
    }
    if (li && ul) {
      const isChecklist = ul.classList.contains('checklist');
      const text = li.textContent.trim();
      if (text === '') {
        e.preventDefault();
        const p = document.createElement('p');
        p.innerHTML = '<br>';
        ul.parentNode.insertBefore(p, ul.nextSibling);
        li.remove();
        if (ul.children.length === 0) ul.remove();
        const r = document.createRange();
        r.setStart(p, 0); r.collapse(true);
        sel.removeAllRanges(); sel.addRange(r);
        schedSave();
        return;
      }
      e.preventDefault();
      const newLi = document.createElement('li');
      if (isChecklist) {
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.onclick = function(evt) { evt.stopPropagation(); const md = htmlToMarkdown(document.getElementById('noteBody')); activeNote.body = md; doSave(); };
        const span = document.createElement('span');
        span.innerHTML = '<br>';
        newLi.appendChild(cb);
        newLi.appendChild(span);
      } else {
        newLi.innerHTML = '<br>';
      }
      if (li.nextSibling) ul.insertBefore(newLi, li.nextSibling); else ul.appendChild(newLi);
      const r = document.createRange();
      const target = isChecklist ? newLi.querySelector('span') : newLi;
      r.setStart(target, 0); r.collapse(true);
      sel.removeAllRanges(); sel.addRange(r);
      schedSave();
      return;
    }
    // Not already in a list: typing "N. text" then Enter auto-starts an ordered list.
    if (!li) {
      const ed = document.getElementById('noteBody');
      let anchor = sel.anchorNode, lineText = '', replaceNode = null;
      if (anchor && anchor.nodeType === 3) {
        lineText = anchor.textContent || '';
        const par = anchor.parentNode;
        replaceNode = (par && par !== ed && (par.nodeName === 'DIV' || par.nodeName === 'P') && par.childNodes.length === 1) ? par : anchor;
      } else if (anchor && anchor !== ed && anchor.nodeType === 1) {
        lineText = anchor.textContent || '';
        replaceNode = anchor;
      }
      const m = lineText.match(/^(\d{1,3})\.\s+(.+)$/);
      if (m && replaceNode) {
        e.preventDefault();
        const startNum = parseInt(m[1], 10) || 1;
        const ol = document.createElement('ol');
        if (startNum !== 1) ol.setAttribute('start', String(startNum));
        const li1 = document.createElement('li'); li1.textContent = m[2];
        const li2 = document.createElement('li'); li2.innerHTML = '<br>';
        ol.appendChild(li1); ol.appendChild(li2);
        replaceNode.replaceWith(ol);
        const r2 = document.createRange();
        r2.setStart(li2, 0); r2.collapse(true);
        sel.removeAllRanges(); sel.addRange(r2);
        schedSave();
        return;
      }
    }
  }
}

function insertBullet() {
  const el = document.getElementById('noteBody');
  if (!el) return;
  const li = document.createElement('li');
  li.textContent = __( 'item', 'noodled' );
  const sel = window.getSelection();
  let ul = document.createElement('ul');
  ul.appendChild(li);
  if (sel.rangeCount) { const range = sel.getRangeAt(0); range.collapse(false); range.insertNode(ul); }
  else el.appendChild(ul);
  const r = document.createRange();
  r.selectNodeContents(li);
  sel.removeAllRanges(); sel.addRange(r);
  schedSave();
}

function insertNumberedList() {
  const el = document.getElementById('noteBody');
  if (!el) return;
  const li = document.createElement('li');
  li.textContent = __( 'item', 'noodled' );
  const sel = window.getSelection();
  const ol = document.createElement('ol');
  ol.appendChild(li);
  if (sel.rangeCount) { const range = sel.getRangeAt(0); range.collapse(false); range.insertNode(ol); }
  else el.appendChild(ol);
  const r = document.createRange();
  r.selectNodeContents(li);
  sel.removeAllRanges(); sel.addRange(r);
  schedSave();
}

function insertChecklistItem() {
  const el = document.getElementById('noteBody');
  if (!el) return;
  const md = htmlToMarkdown(el);
  activeNote.body = md + '\n- [ ] ';
  saveAndRerender();
}

function insertHeading() {
  const el = document.getElementById('noteBody');
  if (!el) return;
  const sel = window.getSelection();
  if (sel.rangeCount) {
    const range = sel.getRangeAt(0);
    let node = range.startContainer;
    while (node && node !== el && !['H1','H2','H3','P','DIV'].includes(node.nodeName)) node = node.parentNode;
    if (node && node !== el) {
      const tag = node.nodeName;
      let newTag = 'H1';
      if (tag === 'H1') newTag = 'H2'; else if (tag === 'H2') newTag = 'H3'; else if (tag === 'H3') newTag = 'P';
      const newEl = document.createElement(newTag);
      newEl.innerHTML = node.innerHTML;
      node.replaceWith(newEl);
      const r = document.createRange();
      r.selectNodeContents(newEl); r.collapse(false);
      sel.removeAllRanges(); sel.addRange(r);
      schedSave();
      return;
    }
  }
  const md = htmlToMarkdown(el);
  activeNote.body = md + '\n## ';
  saveAndRerender();
}

// save_note returns a note row WITHOUT its attachments array. Carry the existing
// one forward so the gallery doesn't vanish after an autosave / rerender.
function adoptSaved(result) {
  if (result && !result.error) {
    if (result.attachments === undefined && activeNote && activeNote.attachments !== undefined) {
      result.attachments = activeNote.attachments;
    }
    activeNote = result;
    adoptMtime(result);
  }
  return result;
}

// After any server call that changed a note, take the fresh version stamp from
// the response (the open note, its list row, and its offline cache copy), so the
// next save's base matches the server and doesn't raise a false conflict.
function adoptMtime(r) {
  if (!r || r.error || !r.id || !r.mtime) return r;
  if (activeNote && activeNote.id === r.id) { activeNote.mtime = r.mtime; activeNote.modified = r.modified; }
  const n = notes.find(x => x.id === r.id);
  if (n) { n.mtime = r.mtime; n.modified = r.modified; }
  if (r.body != null) readCachedBody(r.id).then(c => { if (c) cacheBody({ ...c, ...r, attachments: c.attachments }); }).catch(() => {});
  return r;
}

// Save the open note with a conflict base. The base is read inside the serialized
// function, so a save queued behind another one uses that save's new mtime.
async function saveOpenNote(n, title, body, opts) {
  const cur = () => (activeNote && activeNote.id === n.id) ? activeNote : n;
  const r = await serialSave(() => api.save_note(n.notebook, n.id, title, body,
    { base: cur().mtime || cur().modified || '', ...(opts || {}) }));
  if (r && r.conflict) { showConflict(r.server, { title, body }); return r; }
  if (r && !r.error) adoptSaved(r);
  return r;
}

async function saveAndRerender() {
  const title = document.getElementById('titleInput')?.value || activeNote.title;
  const n = activeNote, body = activeNote.body;
  const result = await saveOpenNote(n, title, body);
  if (!result || result.error || result.conflict) return;
  await loadNotes();
  renderContent();
  setTimeout(() => {
    const el = document.getElementById('noteBody');
    if (el) { el.focus(); const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); }
  }, 50);
}

function toggleToolbarMore() {
  document.querySelector('.content-toolbar')?.classList.toggle('expanded');
}

// Expose dropdown items as keyboard-operable menu items and focus the first.
function armDropdownMenu(menu) {
  menu.setAttribute('role', 'menu');
  const items = menu.querySelectorAll('.dropdown-item');
  items.forEach(it => { it.setAttribute('role', 'menuitem'); it.tabIndex = 0; });
  menu.querySelectorAll('.dropdown-sep').forEach(s => s.setAttribute('role', 'separator'));
  setTimeout(() => { if (items[0]) items[0].focus(); }, 0);
}

// ── Branded menu dashboard (hamburger) ──
// A full-screen (mobile) / centered (desktop) panel of every tool, grouped into
// sections, styled in the noodled brand (Fraunces headings + accent), honouring
// the app's current dark/light theme. Replaces the old ⋮ dropdown.
function openMenuDashboard() {
  const c = document.getElementById('menuDashboard');
  if (!c || c.classList.contains('open')) return;
  c.innerHTML = renderMenuDashboard();
  c.classList.add('open');
  document.body.classList.add('menu-dash-open');
  document.getElementById('appMenuBtn')?.setAttribute('aria-expanded', 'true');
  document.addEventListener('keydown', menuDashEsc);
  setTimeout(() => c.querySelector('.md-close')?.focus(), 30);
}
function closeMenuDashboard() {
  const c = document.getElementById('menuDashboard');
  if (!c || !c.classList.contains('open')) return;
  c.classList.remove('open');
  document.body.classList.remove('menu-dash-open');
  const mBtn = document.getElementById('appMenuBtn');
  mBtn?.setAttribute('aria-expanded', 'false');
  document.removeEventListener('keydown', menuDashEsc);
  try { mBtn?.focus(); } catch (e) {}
  setTimeout(() => { if (!c.classList.contains('open')) c.innerHTML = ''; }, 240);
}
function menuDashEsc(e) {
  if (e.key === 'Escape') { closeMenuDashboard(); return; }
  // Keep Tab inside the panel (same trap as setupModalA11y).
  if (e.key === 'Tab') {
    const panel = document.querySelector('#menuDashboard .md-panel');
    if (!panel) return;
    const f = [...panel.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    return;
  }
  // Arrow-key navigation between the (visible) option cards.
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const active = document.activeElement;
  if (!active || !active.classList || !active.classList.contains('md-card')) return;
  e.preventDefault();
  const cards = Array.from(document.querySelectorAll('#menuDashboard .md-card')).filter(c => !c.hasAttribute('data-hidden'));
  const i = cards.indexOf(active);
  const next = e.key === 'ArrowDown' ? cards[i + 1] : cards[i - 1];
  if (next) next.focus();
}

// Type-to-filter the dashboard cards (and hide empty sections).
function filterMenuDash(q) {
  q = (q || '').trim().toLowerCase();
  const root = document.getElementById('menuDashboard');
  if (!root) return;
  root.querySelectorAll('.md-sec').forEach(sec => {
    const cards = sec.querySelectorAll('.md-card');
    if (!cards.length) { sec.style.display = q ? 'none' : ''; return; } // theme section
    let any = false;
    cards.forEach(card => {
      const show = !q || card.textContent.toLowerCase().includes(q);
      card.style.display = show ? '' : 'none';
      if (show) { card.removeAttribute('data-hidden'); any = true; } else { card.setAttribute('data-hidden', '1'); }
    });
    sec.style.display = any ? '' : 'none';
  });
}
// Back-compat: anything that still calls toggleAppMenu now toggles the dashboard.
function toggleAppMenu() {
  const c = document.getElementById('menuDashboard');
  if (c && c.classList.contains('open')) closeMenuDashboard(); else openMenuDashboard();
}
// Admin-only: open the public marketing/landing page in preview mode. The preview
// gets a "Back to app" button (injected server-side) to return here.
function viewMarketingSite() {
  const base = (typeof noodledConfig !== 'undefined' && noodledConfig.appUrl) || '/';
  window.location.href = base + (base.indexOf('?') >= 0 ? '&' : '?') + 'noodled_preview=landing';
}

function menuDashPick(fn) {
  // Close synchronously (no animation/timeout) so the action stays inside the
  // user gesture — required for the file picker (Photo or document) and the mic
  // permission prompt — and never opens behind the closing panel.
  const c = document.getElementById('menuDashboard');
  if (c) { c.classList.remove('open'); c.innerHTML = ''; }
  document.body.classList.remove('menu-dash-open');
  document.getElementById('appMenuBtn')?.setAttribute('aria-expanded', 'false');
  document.removeEventListener('keydown', menuDashEsc);
  try { document.getElementById('appMenuBtn')?.focus(); } catch (e) {}
  try { if (typeof window[fn] === 'function') window[fn](); } catch (e) {}
}

// ── Per-note lock (optional client-side end-to-end encryption) ───────────────
// A locked note's body is AES-256-GCM encrypted in the browser with a key
// derived (PBKDF2) from a protection passphrase that never leaves the device and
// never reaches the server or GitHub. Locking is opt-in per note; every other
// note stays plaintext and fully searchable. A forgotten passphrase means locked
// notes are unrecoverable by anyone (that is the guarantee). The passphrase is
// validated against a stored verifier and cached in memory for the session only.
const NOTE_ENC_PREFIX = 'noodled:enc:v1:';
const PROTECT_CHECK = 'noodled-protect-v1';

function noteIsLocked(body) { return typeof body === 'string' && body.startsWith(NOTE_ENC_PREFIX); }

function _b64bytes(buf) { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
function _bytesFromB64(b64) { const s = atob(b64); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }

async function _deriveKey(pass, salt) {
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' },
    km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}
async function encryptBody(plain, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv   = crypto.getRandomValues(new Uint8Array(12));
  const key  = await _deriveKey(pass, salt);
  const ct   = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain)));
  const out  = new Uint8Array(salt.length + iv.length + ct.length);
  out.set(salt, 0); out.set(iv, salt.length); out.set(ct, salt.length + iv.length);
  return NOTE_ENC_PREFIX + _b64bytes(out);
}
async function decryptBody(body, pass) {
  const raw  = _bytesFromB64(body.slice(NOTE_ENC_PREFIX.length));
  const salt = raw.slice(0, 16), iv = raw.slice(16, 28), ct = raw.slice(28);
  const key  = await _deriveKey(pass, salt);
  const pt   = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return new TextDecoder().decode(pt);
}

// Make sure we hold a validated passphrase this session. Creates one (with a
// loss warning) the first time, or asks for the existing one and verifies it.
async function ensureUnlocked() {
  if (window._protectPass) return true;
  const verifier = config && config.protect_verifier;
  if (verifier) {
    const p = await promptPassphrase('enter');
    if (p == null) return false;
    try { if ((await decryptBody(verifier, p)) !== PROTECT_CHECK) { showToast(__( 'Wrong passphrase', 'noodled' )); return false; } }
    catch (e) { showToast(__( 'Wrong passphrase', 'noodled' )); return false; }
    window._protectPass = p; return true;
  }
  const np = await promptPassphrase('create');
  if (np == null) return false;
  try {
    const v = await encryptBody(PROTECT_CHECK, np);
    config.protect_verifier = v;
    await api.set_config('protect_verifier', v);
    window._protectPass = np; return true;
  } catch (e) { showToast(__( 'Could not set passphrase', 'noodled' )); return false; }
}

function promptPassphrase(mode) {
  return new Promise(resolve => {
    const el = document.getElementById('modalContainer');
    if (!el) { resolve(null); return; }
    const create = mode === 'create';
    el.innerHTML = `<div class="modal-overlay"><div class="modal modal-sm">
      <h2>${esc(create ? __( 'Set a protection passphrase', 'noodled' ) : __( 'Enter passphrase', 'noodled' ))}</h2>
      ${create ? `<p style="font-size:12px;color:var(--text-muted);line-height:1.5">${esc(__( 'Locked notes are encrypted on your device. If you forget this passphrase, those notes cannot be recovered by anyone, including the site admin.', 'noodled' ))}</p>` : ''}
      ${create ? `<p style="font-size:12px;color:var(--text-muted);line-height:1.5">${esc(__( 'Earlier unlocked versions are removed from version history.', 'noodled' ))}</p>` : ''}
      <input type="password" id="ppass1" aria-label="${escAttr(__( 'Passphrase', 'noodled' ))}" autocomplete="${create ? 'new-password' : 'current-password'}" style="width:100%;margin-top:8px" placeholder="${escAttr(__( 'Passphrase', 'noodled' ))}">
      ${create ? `<input type="password" id="ppass2" aria-label="${escAttr(__( 'Confirm passphrase', 'noodled' ))}" autocomplete="new-password" style="width:100%;margin-top:8px" placeholder="${escAttr(__( 'Confirm passphrase', 'noodled' ))}">` : ''}
      <div id="pperr" role="alert" style="color:var(--red);font-size:12px;margin-top:6px;min-height:14px"></div>
      <div class="modal-buttons">
        <button class="btn btn-sm" id="ppcancel">${esc(__( 'Cancel', 'noodled' ))}</button>
        <button class="btn btn-sm btn-accent" id="ppok">${esc(create ? __( 'Set', 'noodled' ) : __( 'Unlock', 'noodled' ))}</button>
      </div></div></div>`;
    const close = (v) => { el.innerHTML = ''; resolve(v); };
    const submit = () => {
      const p1 = el.querySelector('#ppass1').value;
      if (!p1) { el.querySelector('#pperr').textContent = __( 'Required', 'noodled' ); return; }
      if (create) {
        const p2 = el.querySelector('#ppass2').value;
        if (p1 !== p2) { el.querySelector('#pperr').textContent = __( 'Passphrases do not match', 'noodled' ); return; }
        if (p1.length < 6) { el.querySelector('#pperr').textContent = __( 'Use at least 6 characters', 'noodled' ); return; }
      }
      close(p1);
    };
    el.querySelector('#ppcancel').onclick = () => close(null);
    el.querySelector('#ppok').onclick = submit;
    el.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); }));
    setTimeout(() => { const i = el.querySelector('#ppass1'); if (i) i.focus(); }, 40);
  });
}

async function lockCurrentNote() {
  if (!activeNote || noteIsLocked(activeNote.body)) return;
  if (!(await ensureUnlocked())) return;
  await doSave(); // flush pending edits into activeNote.body first
  const plain = (currentBody() ?? activeNote.body) || '';
  let enc;
  try { enc = await encryptBody(plain, window._protectPass); }
  catch (e) { showToast(__( 'Encryption failed', 'noodled' )); return; }
  const r = await saveOpenNote(activeNote, activeNote.title, enc);
  if (r && r.conflict) return;
  if (r && !r.error) { await loadNotes(); renderNoteList(); renderContent(); showToast(__( 'Note locked', 'noodled' )); }
  else showToast(__( 'Could not lock note', 'noodled' ));
}

async function unlockCurrentNote() {
  if (!activeNote || !noteIsLocked(activeNote.body)) return;
  if (!(await ensureUnlocked())) return;
  let plain;
  try { plain = await decryptBody(activeNote.body, window._protectPass); }
  catch (e) { showToast(__( 'Could not decrypt (wrong passphrase?)', 'noodled' )); window._protectPass = ''; return; }
  const r = await saveOpenNote(activeNote, activeNote.title, plain);
  if (r && r.conflict) return;
  if (r && !r.error) { await loadNotes(); renderNoteList(); renderContent(); showToast(__( 'Note unlocked', 'noodled' )); }
  else showToast(__( 'Could not unlock note', 'noodled' ));
}

// ── Web clipper: a bookmarklet that posts the current page/selection to the
// token-authed /clip intake, which files it under a "Web Clips" notebook. ──
function buildClipBookmarklet(token, endpoint) {
  // The bookmarklet runs on third-party pages where wp.i18n does not exist, so the
  // translated messages are baked into its source here as single-quoted literals
  // ("%" is hex-escaped so the javascript: URL survives percent-decoding).
  const lit = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/[\r\n]+/g, ' ').replace(/%/g, '\\x25') + "'";
  const msgSaved = lit(__( 'Saved to noodled ✓', 'noodled' ));
  const msgFailed = lit(__( 'Clip failed', 'noodled' ));
  /* translators: %s: error message returned by the server */
  const msgFailedWith = lit(__( 'Clip failed: %s', 'noodled' ));
  const msgOffline = lit(__( 'Clip failed (offline?)', 'noodled' ));
  return "javascript:(function(){var t=document.title||'',u=location.href,s='';"
    + "try{s=window.getSelection?String(window.getSelection()):''}catch(e){}"
    + "var b=new URLSearchParams();b.append('token','" + token + "');"
    + "b.append('title',t);b.append('url',u);b.append('text',s);"
    + "fetch('" + endpoint + "',{method:'POST',body:b}).then(function(r){return r.json().catch(function(){return{ok:r.ok}})})"
    + ".then(function(j){alert(j&&j.ok?" + msgSaved + ":(j&&j.error?" + msgFailedWith + ".replace('%s',function(){return j.error}):" + msgFailed + "))})"
    + ".catch(function(){alert(" + msgOffline + ")})})();";
}

function showWebClipper() {
  const el = document.getElementById('modalContainer');
  if (!el) return;
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this)document.getElementById('modalContainer').innerHTML=''"><div class="modal"><h2>${esc(__( 'Web clipper', 'noodled' ))}</h2><p style="font-size:13px;color:var(--text-muted)">${esc(__( 'Loading…', 'noodled' ))}</p></div></div>`;
  api.clip_setup().then(cfg => {
    const bm = buildClipBookmarklet(cfg.token, cfg.endpoint);
    const modal = el.querySelector('.modal');
    if (!modal) return;
    modal.innerHTML = `
      <h2>${esc(__( 'Web clipper', 'noodled' ))}</h2>
      <p style="font-size:13px;line-height:1.5">${esc(__( 'Drag this button to your browser’s bookmarks bar. Then on any web page, click it to save the page (and any text you’ve selected) into your', 'noodled' ))} <strong>Web Clips</strong> ${esc(__( 'notebook.', 'noodled' ))}</p>
      <p style="margin:14px 0"><a id="clipBmLink" class="btn btn-accent" style="text-decoration:none" onclick="event.preventDefault()">✂️ ${esc(__( 'Clip to noodled', 'noodled' ))}</a></p>
      <p style="font-size:12px;color:var(--text-muted)">${esc(__( 'On mobile (no bookmarks bar), copy the code below and make a new bookmark with it as the address:', 'noodled' ))}</p>
      <textarea id="clipBmCode" aria-label="${escAttr(__( 'Bookmarklet code', 'noodled' ))}" readonly spellcheck="false" style="width:100%;height:64px;font-family:monospace;font-size:11px" onclick="this.select()"></textarea>
      <p style="font-size:12px;color:var(--text-muted);line-height:1.5;margin-top:12px;border-top:1px solid var(--border);padding-top:12px">${esc(__( 'Want a desktop drop folder too? The same token powers the noodled_dropbox watcher — drop a file in the folder and it becomes a note. Run the watcher script on your computer and paste this token into its config.', 'noodled' ))}</p>
      <div style="font-size:12px;line-height:1.5;margin-top:12px;border-top:1px solid var(--border);padding-top:12px">
        <strong>${esc(__( 'iPhone share sheet', 'noodled' ))}</strong>
        <ol style="margin:6px 0 8px 18px;padding:0">
          <li>${esc(__( 'Open the Shortcuts app and make a new shortcut.', 'noodled' ))}</li>
          <li>${esc(__( 'Turn on "Show in Share Sheet" and set it to receive URLs and Text from the Share Sheet.', 'noodled' ))}</li>
          <li>${esc(__( 'Add the action "Get Contents of URL". Set the URL to the address below and the Method to POST.', 'noodled' ))}</li>
          <li>${esc(__( 'Set Request Body to Form and add four text fields: token (the token below), title, url and text. Set url and text to the Shortcut Input.', 'noodled' ))}</li>
          <li>${esc(__( 'Save the shortcut. In Safari or any app, tap Share and pick it to save into your Web Clips notebook.', 'noodled' ))}</li>
        </ol>
        <label for="clipIosEndpoint" style="display:block;color:var(--text-muted)">${esc(__( 'Address (URL)', 'noodled' ))}</label>
        <input id="clipIosEndpoint" type="text" readonly spellcheck="false" style="width:100%;font-family:monospace;font-size:11px" onclick="this.select()">
        <label for="clipIosToken" style="display:block;color:var(--text-muted);margin-top:6px">${esc(__( 'Token', 'noodled' ))}</label>
        <input id="clipIosToken" type="text" readonly spellcheck="false" style="width:100%;font-family:monospace;font-size:11px" onclick="this.select()">
      </div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="regenClipToken()">${esc(__( 'Reset token', 'noodled' ))}</button>
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Done', 'noodled' ))}</button>
      </div>`;
    // Set the bookmarklet href/textarea via properties so the javascript: URL
    // isn't mangled by HTML attribute escaping.
    const a = modal.querySelector('#clipBmLink'); if (a) a.setAttribute('href', bm);
    const ta = modal.querySelector('#clipBmCode'); if (ta) ta.value = bm;
    const ie = modal.querySelector('#clipIosEndpoint'); if (ie) ie.value = cfg.endpoint || '';
    const it = modal.querySelector('#clipIosToken'); if (it) it.value = cfg.token || '';
  }).catch(() => {
    const modal = el.querySelector('.modal');
    if (modal) modal.innerHTML = `<h2>${esc(__( 'Web clipper', 'noodled' ))}</h2><p>${esc(__( 'Could not load the clipper. Try again.', 'noodled' ))}</p><div class="modal-buttons"><button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button></div>`;
  });
}

async function regenClipToken() {
  if (!(await showConfirm(__( 'Reset the clip token? Your old bookmarklet will stop working and you’ll need to re-drag the new one.', 'noodled' ), { okLabel: __( 'Reset', 'noodled' ) }))) return;
  try { await api.clip_reset(); } catch (e) {}
  showWebClipper();
}

// ── Captain's Log: a (mostly true) ramen-flavoured history of noodled ─────────
// Curated lore. Each end of day, prepend one { v, date, text } at the
// __EOD_INSERT__ anchor below (and add an `eras` chapter when a day opens one).
const CAPTAINS_LOG = {
  eras: [
    {
      emoji: '🖥️', title: 'I — The Desktop Dawn', dates: 'May 30', stardate: '0.1–0.2.4',
      log: `We launched a humble Python vessel, built from pywebview and sheer stubbornness. Our first act of command was to rename the ship from "noodle" to "noodled" — a single extra 'd' that somehow doubled crew morale. We learned to pin notes, lash them together with [[double brackets]], and fish anything back out of the trash. By 0.2.0 the holodeck auto-synced to GitHub. A rogue SSL certificate nearly wrecked us on the Windows shoals; certifi bailed out the broth just in time.`,
      highlights: ['noodle → noodled rebrand', 'Wiki-links, pinning, trash', 'GitHub auto-sync', 'Windows SSL fix (certifi)'],
    },
    {
      emoji: '🌐', title: 'II — The Web Awakening', dates: 'May 30 – Jun 1', stardate: '1.1.1–1.1.48',
      log: `The vessel grew a second body: a WordPress lifeform at noodled.ca with its own database and a magic-link airlock — no passwords, only PINs, very civilized. We beamed aboard Plaud transcripts, file uploads and PWA powers, then began The Polishing: "30 features", then "40 more", shipped faster than the Captain could log them. We uncloaked a real menace too — SiteGround's cache was quietly serving one crewmate's notes to another. We vanquished it with cache-busting and no-store shields. (Also: iOS Safari kept zooming our text fields like an over-eager tractor beam, so we pinned every field to 16px until it stood down.)`,
      highlights: ['WordPress reincarnation + magic-link', 'Plaud sync, uploads, PWA', 'Per-user privacy + sharing', 'Slew the SiteGround cross-user leak'],
    },
    {
      emoji: '🛠️', title: 'III — The Feature Frenzy', dates: 'Jun 2 – 4', stardate: '1.1.49–1.1.137',
      log: `Engineering went briefly feral. In roughly a day we materialized tasks, smart notebooks, a calendar, a force-directed link graph, nested notebooks, note transclusion, and rich markdown — mermaid diagrams and math summoned from a CDN like dilithium from a replicator. We added reminders, a table editor, and durable version history with a visual diff. An away-team hardened the shields against XSS and rogue uploads, we ran four accessibility passes (WCAG AA), and wrapped some 660 strings for every language in the quadrant. The very ☰ menu you opened this from was forged in this era.`,
      highlights: ['Tasks, calendar, link graph, nesting', 'Rich markdown (mermaid/math/callouts)', 'Reminders + version-history diff', 'WCAG 2.2 AA + i18n (~660 strings)', 'Server-side note list for speed'],
    },
    {
      emoji: '📡', title: 'IV — Offline & Identity', dates: 'Jun 5 – 7', stardate: '1.1.138–1.1.143',
      log: `We cut the cord. Notes now open and edit with no subspace link at all and sync themselves the instant we reconnect, even with the app closed (on the Chromium-class ships; the iSafari runabouts sync on next boarding). Reminders learned to phone home by web push. Then we sorted out identity: stay logged in on every device at once without one knocking another offline, and sign in with a face or a fingerprint — passkeys, no PIN to type. Very 24th century.`,
      highlights: ['Offline-first + background sync', 'Web push reminders', 'Multi-device sessions', 'Passkeys / WebAuthn'],
    },
    {
      emoji: '🍜', title: 'V — The Hardening & Hijinks', dates: 'Jun 10 – 11', stardate: '1.1.145–1.1.153',
      log: `Logged for the historians, blushing: we once shipped an update-server address pointing at a folder that did not exist, so the fleet could not find its own updates. We fixed it and moved on. We also caught two note-eating gremlins (creating or moving a note could clobber a same-named one — no longer). Then the fun: code notes that keep every character, lock-a-note with real AES-256, a web clipper, and a desktop drop folder that beams files straight aboard. And — breaking the fourth wall of the viewscreen — this very Captain's Log. If you are reading this sentence, the recursion is complete.`,
      highlights: ['Note-eating bugs squashed', 'Code notes + lock-a-note (AES-256)', 'Web clipper + desktop drop folder', 'This Captain’s Log (hi)'],
    },
  ],
  stardates: [
    // __EOD_INSERT__ (newest entries go here, one { v, date, text } per day)
    { v: '1.1.153', date: 'Jun 11', text: 'The Captain’s Log itself logs on. Hello from inside the page.' },
    { v: '1.1.152', date: 'Jun 11', text: 'Desktop drop folder: drop a file on your desktop, it beams aboard as a note.' },
    { v: '1.1.151', date: 'Jun 11', text: 'Web clipper + lock-a-note (AES-256). Clip the web; encrypt the secrets.' },
    { v: '1.1.150', date: 'Jun 10', text: 'Admin tool to merge duplicate "person" notebooks. De-cloning, essentially.' },
    { v: '1.1.149', date: 'Jun 10', text: 'Code notes (every character preserved) and a tidy divider for shared notes.' },
    { v: '1.1.148', date: 'Jun 10', text: 'Fixed sign-in links crying "too many attempts" because email bots clicked them first.' },
    { v: '1.1.147', date: 'Jun 10', text: 'Load-bearing hardening between the fixes — the boring, important kind.' },
    { v: '1.1.145–1.1.146', date: 'Jun 10', text: 'Squashed a note-eater, then fixed the update URL that pointed nowhere. We earned that coffee.' },
    { v: '1.1.144', date: 'Jun 10', text: 'Beamed into a transporter buffer and never fully rematerialized. We don’t talk about 1.1.144.' },
    { v: '1.1.140–1.1.143', date: 'Jun 5–7', text: 'Web push, multi-device sessions, passkeys, and a move-note data-loss fix.' },
    { v: '1.1.138–1.1.139', date: 'Jun 5', text: 'Offline-first opens notes with no signal; Plaud on the web; a gentle first-run welcome.' },
    { v: '1.1.127–1.1.137', date: 'Jun 3–4', text: 'The Frenzy: reminders, tables, version diff, tasks, smart notebooks, calendar, graph, nesting, embeds, rich markdown, audio memos, Others’ Noodles, a11y + i18n.' },
    { v: '1.1.105–1.1.126', date: 'Jun 3', text: 'Speed + mobile overhaul: server-side note list, the quick-add speed dial, location notes, and the branded ☰ menu you’re standing in.' },
    { v: '1.1.49–1.1.104', date: 'Jun 2', text: 'Security QA (XSS, upload allowlist), the 10-note landing demo, four WCAG AA passes, and ~660 strings wrapped for translation.' },
    { v: '1.1.41–1.1.48', date: 'Jun 1', text: '"Get a noodle" onboarding, owner approve/deny, sharing with email pings, and ~30 desktop-parity features.' },
    { v: '1.1.1–1.1.40', date: 'May 31', text: 'The great polishing: "30 features", then "40 more", most shipped faster than they could be written down.' },
    { v: '0.2.4', date: 'May 30', text: 'The web plugin’s first cut: multi-tenant privacy, magic-link, PHP 8.2 compatibility.' },
    { v: '0.2.0–0.2.2', date: 'May 30', text: 'Desktop core: shortcuts, pinning, wiki-links, trash, word count, GitHub auto-sync, the SSL fix.' },
    { v: '0.1.1', date: 'May 30', text: 'Stardate one. "noodle" becomes "noodled". A splash screen. A dream.' },
  ],
};

function showCaptainsLog() {
  const el = document.getElementById('modalContainer');
  if (!el) return;
  const brand = (typeof noodledConfig !== 'undefined' && noodledConfig.brandName) || 'noodled';
  const ver = (typeof noodledConfig !== 'undefined' && noodledConfig.version) || '∞';
  const eras = CAPTAINS_LOG.eras.slice().reverse().map(e => `
    <div class="clog-era">
      <div class="clog-era-head">
        <span class="clog-emoji" aria-hidden="true">${e.emoji}</span>
        <span><span class="clog-era-title">${esc(e.title)}</span>
        <span class="clog-stardate">${esc(__( 'Stardate', 'noodled' ))} ${esc(e.stardate)} · ${esc(e.dates)}</span></span>
      </div>
      <p class="clog-log">${esc(e.log)}</p>
      <div class="clog-chips">${e.highlights.map(h => `<span class="clog-chip">${esc(h)}</span>`).join('')}</div>
    </div>`).join('');
  const rows = CAPTAINS_LOG.stardates.map(s =>
    `<div class="clog-row"><span class="clog-v">${esc(s.v)}</span><span class="clog-rt"><span class="clog-rdate">${esc(s.date)}</span> ${esc(s.text)}</span></div>`
  ).join('');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal modal-lg clog-modal">
      <h2 class="clog-title">🚀🍜 ${esc(sprintf( /* translators: %s is the brand name */ __( "%s — Captain's Log", 'noodled' ), brand ))}</h2>
      <p class="clog-sub">${esc(sprintf( /* translators: %s is the version number */ __( "Captain's Log, Stardate %s. The voyage so far: 150-plus releases in under a fortnight, not one of them sober about ramen.", 'noodled' ), ver ))}</p>
      <div class="clog-scroll">
        ${eras}
        <details class="clog-manifest">
          <summary>${esc(__( 'Full ship’s manifest (every stardate)', 'noodled' ))}</summary>
          <div class="clog-rows">${rows}</div>
        </details>
      </div>
      <div class="modal-buttons">
        <button class="btn btn-sm btn-accent" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Engage', 'noodled' ))}</button>
      </div>
    </div>
  </div>`;
}

function renderMenuDashboard() {
  const isOwner = !!(typeof noodledConfig !== 'undefined' && noodledConfig.user && noodledConfig.user.owner);
  const userName = (typeof noodledConfig !== 'undefined' && noodledConfig.user && noodledConfig.user.name) || '';
  const sections = [
    { title: __( 'Start a note', 'noodled' ), items: [
      { icon: icon('file-plus'), label: __( 'New note', 'noodled' ), fn: 'createNote', desc: __( "A blank page with today's date already on it. No staring required.", 'noodled' ) },
      { icon: icon('paperclip'), label: __( 'Photo or document', 'noodled' ), fn: 'quickAddFiles', desc: __( "Drop in a photo, a PDF, or fifty. We'll start the note for you.", 'noodled' ) },
      { icon: icon('mic'), label: __( 'Voice note', 'noodled' ), fn: 'quickAddVoice', desc: __( "Talk, don't type. The mic's already listening.", 'noodled' ) },
      { icon: icon('map-pin'), label: __( 'Location note', 'noodled' ), fn: 'quickAddLocation', desc: __( 'Drop a pin where you stand. Future-you will want to know.', 'noodled' ) },
      { icon: icon('code'), label: __( 'Code note', 'noodled' ), fn: 'createCodeNote', desc: __( 'A plain monospace page that keeps every character — no formatting, no surprises.', 'noodled' ) },
    ] },
    { title: __( 'Capture', 'noodled' ), items: [
      { icon: icon('layout-template'), label: __( 'New from template', 'noodled' ), fn: 'showTemplates', desc: __( 'Start from a shape, not a blank stare.', 'noodled' ) },
      { icon: icon('book-open'), label: __( 'Daily journal', 'noodled' ), fn: 'openDailyJournal', desc: __( "Today's page, ready and waiting. Brain-dump and go.", 'noodled' ) },
      { icon: icon('zap'), label: __( 'Quick capture', 'noodled' ), fn: 'toggleQuickCapture', desc: __( 'A thought, before it wanders off. In and out in two seconds.', 'noodled' ) },
      { icon: icon('scissors'), label: __( 'Web clipper', 'noodled' ), fn: 'showWebClipper', desc: __( 'Save a page or selection from any browser straight into noodled.', 'noodled' ) },
    ] },
    { title: __( 'Organize', 'noodled' ), items: [
      { icon: icon('tag'), label: __( 'Browse tags', 'noodled' ), fn: 'showTagCloud', desc: __( "Every #hashtag you've ever scribbled, gathered in one spot.", 'noodled' ) },
      { icon: icon('tags'), label: __( 'Manage tags', 'noodled' ), fn: 'manageTags', desc: __( 'Rename the typos. Retire the ones from 2019.', 'noodled' ) },
      { icon: icon('link'), label: __( 'Note links', 'noodled' ), fn: 'showLinkGraph', desc: __( 'See the whole tangle. Your notes were never a list.', 'noodled' ) },
      { icon: icon('chart-column'), label: __( 'Statistics', 'noodled' ), fn: 'showStats', desc: __( "Proof you've been busy. Or proof you haven't.", 'noodled' ) },
      { icon: icon('rocket'), label: __( "Captain's Log", 'noodled' ), fn: 'showCaptainsLog', desc: __( "noodled's whole voyage so far, with jokes.", 'noodled' ) },
    ] },
    { title: __( 'Tools', 'noodled' ), items: [
      { icon: icon('timer'), label: __( 'Focus timer', 'noodled' ), fn: 'showFocusOptions', desc: __( 'A Pomodoro nudge for the days your brain wanders.', 'noodled' ) },
      { icon: icon('keyboard'), label: __( 'Keyboard shortcuts', 'noodled' ), fn: 'showShortcutsHelp', desc: __( 'The fast way to do everything. Cheat sheet included.', 'noodled' ) },
    ] },
    { title: __( 'Data & sync', 'noodled' ), items: [
      { icon: icon('refresh-cw'), label: __( 'Sync now', 'noodled' ), fn: 'syncPull', desc: __( "Push and pull with GitHub now. Don't wait for the clock.", 'noodled' ) },
      { icon: icon('inbox'), label: __( 'Import from Evernote', 'noodled' ), fn: 'importEvernote', desc: __( "Bring the old shoebox over. We'll unpack the .enex.", 'noodled' ) },
      { icon: icon('search'), label: __( 'Make PDFs searchable', 'noodled' ), fn: 'makePdfsSearchable', desc: __( 'Read the text inside your PDFs so search can find them. Scanned pages without text are skipped.', 'noodled' ) },
      { icon: icon('download'), label: __( 'Download everything (zip)', 'noodled' ), fn: 'exportBackup', desc: __( 'Zip the whole lot up. Belt, meet suspenders.', 'noodled' ) },
      { icon: icon('upload'), label: __( 'Import backup', 'noodled' ), fn: 'importBackup', desc: __( 'Put a backup back. No questions asked.', 'noodled' ) },
    ] },
  ];
  const accountItems = [];
  if (isOwner) {
    accountItems.push({ icon: icon('globe'), label: __( 'View marketing site', 'noodled' ), fn: 'viewMarketingSite', desc: __( 'Peek at your public landing page. A Back button brings you home.', 'noodled' ) });
    accountItems.push({ icon: icon('users'), label: __( 'Manage people', 'noodled' ), fn: 'manageUsers', desc: __( 'Invite the family. Hand out PINs, not passwords.', 'noodled' ) });
  }
  if (window.PublicKeyCredential) {
    accountItems.push({ icon: icon('key-round'), label: __( 'Set up a passkey', 'noodled' ), fn: 'registerPasskey', desc: __( 'Sign in with Face ID or a fingerprint next time, no PIN to type.', 'noodled' ) });
  }
  accountItems.push({ icon: icon('log-out'), label: __( 'Logout', 'noodled' ), fn: 'doLogout', danger: true, desc: __( 'Lock it up behind you.', 'noodled' ) });

  const card = (it) => `<button class="md-card${it.danger ? ' md-danger' : ''}" onclick="menuDashPick('${it.fn}')"><span class="md-ic" aria-hidden="true">${it.icon}</span><span class="md-txt"><span class="md-lbl">${esc(it.label)}</span><span class="md-desc">${esc(it.desc || '')}</span></span></button>`;
  const section = (s) => `<section class="md-sec"><h3 class="md-sec-t">${esc(s.title)}</h3><div class="md-grid">${s.items.map(card).join('')}</div></section>`;

  const theme = config.theme || 'dark';
  const modes = [ ['light', __( 'Light', 'noodled' )], ['dark', __( 'Dark', 'noodled' )], ['auto', __( 'Auto', 'noodled' )] ];
  const themeSeg = modes.map(([m, lbl]) => `<button class="md-seg${theme === m ? ' on' : ''}" data-mode="${m}" onclick="setTheme('${m}')">${esc(lbl)}</button>`).join('');

  return `
    <div class="md-scrim" onclick="closeMenuDashboard()"></div>
    <div class="md-panel" role="dialog" aria-modal="true" aria-label="${escAttr(__( 'Menu', 'noodled' ))}">
      <div class="md-head">
        <div class="md-brand">
          <span class="md-logo">${esc((typeof noodledConfig !== 'undefined' && noodledConfig.brandName) || 'noodled')}</span>
          <span class="md-tag">${esc(__( 'Use your noodle.', 'noodled' ))}</span>
        </div>
        <button class="md-close" onclick="closeMenuDashboard()" aria-label="${escAttr(__( 'Close menu', 'noodled' ))}">${icon('x')}</button>
      </div>
      <div class="md-body">
        <div class="md-filter-wrap">
          <input type="search" id="mdFilter" class="md-filter" placeholder="${escAttr(__( 'Filter…', 'noodled' ))}" aria-label="${escAttr(__( 'Filter menu', 'noodled' ))}" oninput="filterMenuDash(this.value)" onkeydown="if(event.key==='ArrowDown'){event.preventDefault();document.querySelector('#menuDashboard .md-card:not([data-hidden])')?.focus();}">
        </div>
        ${sections.map(section).join('')}
        <section class="md-sec">
          <h3 class="md-sec-t">${esc(__( 'Appearance', 'noodled' ))}</h3>
          <div class="md-theme">
            <span class="md-theme-lbl">${esc(__( 'Theme', 'noodled' ))}</span>
            <div class="md-seg-wrap" role="group" aria-label="${escAttr(__( 'Theme', 'noodled' ))}">${themeSeg}</div>
          </div>
        </section>
        <section class="md-sec">
          <h3 class="md-sec-t">${esc(__( 'Account', 'noodled' ))}</h3>
          ${userName ? `<div class="md-user">${esc(userName)}</div>` : ''}
          <div class="md-grid">${accountItems.map(card).join('')}</div>
        </section>
      </div>
    </div>`;
}

// Set theme directly (dashboard segmented control) and persist it.
async function setTheme(mode) {
  themeFlash();
  applyTheme(mode);
  document.querySelectorAll('.md-seg').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
  try { await api.set_config('theme', mode); } catch (e) {}
}

function toggleEditorMenu() {
  const menu = document.getElementById('editorMenu');
  if (menu) menu.classList.toggle('show');
  const open = !!menu?.classList.contains('show');
  document.getElementById('editorMenuBtn')?.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) {
    armDropdownMenu(menu);
    document.addEventListener('keydown', editorMenuKeydown, true);
    setTimeout(() => document.addEventListener('click', () => { menu.classList.remove('show'); document.getElementById('editorMenuBtn')?.setAttribute('aria-expanded', 'false'); }, { once: true }), 10);
  } else {
    document.removeEventListener('keydown', editorMenuKeydown, true);
  }
}
// Esc closes the editor menu and puts focus back on its button.
function editorMenuKeydown(e) {
  if (e.key !== 'Escape') return;
  document.removeEventListener('keydown', editorMenuKeydown, true);
  const menu = document.getElementById('editorMenu');
  if (!menu || !menu.classList.contains('show')) return;
  e.preventDefault(); e.stopPropagation();
  menu.classList.remove('show');
  const btn = document.getElementById('editorMenuBtn');
  if (btn) { btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
}

async function deleteCurrentNote() {
  if (!activeNote) return;
  if (typeof dictating !== 'undefined' && dictating) stopDictation();
  /* translators: %s is the note title */
  if (!(await showConfirm(sprintf( __( 'Delete "%s"?', 'noodled' ), activeNote.title ), { danger: true, okLabel: __( 'Delete', 'noodled' ) }))) return;
  const deletedId = activeNote.id;
  await api.delete_note(activeNote.notebook, activeNote.id);
  activeNote = null;
  renderContent();
  document.querySelector('.col-content')?.classList.remove('open');
  await loadNotebooks();
  await loadNotes();
  updateTrashCount();
  showUndoToast(__( 'Note moved to trash', 'noodled' ), () => undoDelete(deletedId));
}

function toggleMarkdownView() {
  if (!activeNote) return;
  // Capture whatever's in the current editor (code/raw/rendered) before swapping.
  const cb = currentBody();
  if (cb !== null) activeNote.body = cb;
  showRawMarkdown = !showRawMarkdown;
  renderContent();
}

// ── Auto-save ──
function schedSave() {
  hasUnsavedChanges = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(doSave, 2000);
}

// Saves run one at a time: a save that starts while another is in flight waits
// for it, so it sends the mtime the first one returned as its base (overlapping
// saves would send a stale base and raise a false "changed elsewhere" conflict).
let _saveChain = Promise.resolve();
function serialSave(fn) {
  const p = _saveChain.then(fn, fn);
  _saveChain = p.catch(() => {});
  return p;
}
function doSave() { return serialSave(doSaveNow); }

async function doSaveNow() {
  if (!activeNote || viewingTrash || _conflictOpen) return;
  // Version history is snapshotted server-side on each content-changing save.
  const title = document.getElementById('titleInput')?.value || activeNote.title;
  const body = currentBody();
  if (body === null) return; // no editor mounted yet — don't clobber
  // Any real edit graduates a fresh quick-add note into a keeper
  if (_freshNote && activeNote.id === _freshNote.id && (title !== _freshNote.title || (body || '').trim())) _freshNote = null;
  activeNote.body = body;
  // Pass the version we last saw so the server can flag a clobber (another
  // device edited this note since we loaded it).
  const base = activeNote.mtime || activeNote.modified || '';
  const result = await queuedSave(activeNote.notebook, activeNote.id, title, body, base);
  if (result && result.conflict) { showConflict(result.server, { title, body }); return; }
  if (!result.error) {
    adoptSaved(result);
    // Update local note in array instead of full reload
    const idx = notes.findIndex(n => n.id === result.id);
    if (idx >= 0) {
      notes[idx] = { ...notes[idx], title: result.title, body: result.body, modified: result.modified };
    }
    // Update just the note item in the DOM
    const item = document.querySelector(`.note-item[data-note-id="${result.id}"]`);
    if (item) {
      const titleEl = item.querySelector('.title');
      const metaEl = item.querySelector('.meta span');
      if (titleEl) titleEl.lastChild.textContent = result.title;
      if (metaEl) metaEl.textContent = relativeTime(result.modified);
    }
  }
}

// ── HTML to Markdown converter ──
function htmlToMarkdown(el) {
  const lines = [];
  function walk(node) {
    if (node.nodeType === 3) { const t = node.textContent; if (t.trim()) lines.push(t); return; }
    if (node.nodeType !== 1) return;
    const tag = node.nodeName;
    // Transclusion blocks are non-editable and carry their source in data-embed.
    if (node.classList && node.classList.contains('transclude')) { lines.push('![[' + (node.getAttribute('data-embed') || '') + ']]'); return; }
    // Rich blocks (mermaid/math/callout) stash exact source in a data attribute.
    if (node.classList && node.classList.contains('mermaid-block')) { lines.push('```mermaid'); lines.push(_b64dec(node.getAttribute('data-code') || '')); lines.push('```'); return; }
    if (node.classList && node.classList.contains('math-block')) { lines.push('```' + (node.getAttribute('data-lang') || 'math')); lines.push(_b64dec(node.getAttribute('data-code') || '')); lines.push('```'); return; }
    if (node.classList && node.classList.contains('callout')) { lines.push(_b64dec(node.getAttribute('data-callout') || '')); return; }
    // Video/map embeds keep the original URL line in data-url.
    if (node.classList && node.classList.contains('embed-container') && node.hasAttribute('data-url')) { lines.push(node.getAttribute('data-url')); return; }
    // Code blocks: lang from data-lang, live source from the <pre> (still editable).
    if (node.classList && node.classList.contains('code-block')) {
      const pre = node.querySelector('pre');
      lines.push('```' + (node.getAttribute('data-lang') || ''));
      lines.push(pre ? pre.textContent : '');
      lines.push('```');
      return;
    }
    if (tag === 'H1') { lines.push('# ' + inlineHtmlToMd(node)); return; }
    if (tag === 'H2') { lines.push('## ' + inlineHtmlToMd(node)); return; }
    if (tag === 'H3') { lines.push('### ' + inlineHtmlToMd(node)); return; }
    if (tag === 'HR') { lines.push('---'); return; }
    if (tag === 'BR') { lines.push(''); return; }
    if (tag === 'BLOCKQUOTE') {
      // Two separate quotes stay separate: keep a blank line between them
      // (adjacent quote lines are merged into one quote on render).
      let prev = node.previousSibling;
      while (prev && prev.nodeType === 3 && !prev.textContent.trim()) prev = prev.previousSibling;
      if (prev && prev.nodeName === 'BLOCKQUOTE' && lines.length && lines[lines.length - 1] !== '') lines.push('');
      // Every quote line keeps its "> " prefix (lines are joined with <br> on render).
      inlineHtmlToMd(node).split('\n').forEach(l => lines.push(l === '' ? '' : '> ' + l));
      return;
    }
    if (tag === 'PRE') { lines.push('```'); lines.push(node.textContent); lines.push('```'); return; }
    if (tag === 'UL' || tag === 'OL') {
      // Two lists of the same kind stay separate: keep a blank line between them
      // (adjacent same-kind list lines are merged into one list on render).
      const listKind = el => el.nodeName === 'OL' ? 'ol' : el.nodeName === 'UL' ? (el.classList.contains('checklist') ? 'check' : 'ul') : '';
      let prev = node.previousSibling;
      while (prev && prev.nodeType === 3 && !prev.textContent.trim()) prev = prev.previousSibling;
      if (prev && listKind(prev) && listKind(prev) === listKind(node) && lines.length && lines[lines.length - 1] !== '') lines.push('');
      listToMd(node, '');
      return;
    }
    if (tag === 'P') { lines.push(inlineHtmlToMd(node)); return; }
    if (tag === 'IMG') { lines.push(`![${node.getAttribute('alt') || ''}](${node.getAttribute('data-src') || node.getAttribute('src') || ''})`); return; }
    if (tag === 'TABLE') { tableToMd(node); return; }
    for (const child of node.childNodes) walk(child);
  }
  // Serialize a UL/OL preserving inline formatting (bold/links inside items
  // were flattened to plain text by textContent) and nested lists (2-space indent).
  function listToMd(node, indent) {
    const isChecklist = node.classList.contains('checklist');
    const bullet = node.getAttribute('data-bullet') || '-';
    const start = parseInt(node.getAttribute('start'), 10);
    let num = isNaN(start) ? 1 : start;
    for (const li of node.children) {
      if (li.nodeName !== 'LI') continue;
      const nested = Array.from(li.children).filter(c => c.nodeName === 'UL' || c.nodeName === 'OL');
      // inlineHtmlToMd serializes the CHILDREN of the node it's given, so feed it
      // a clone of the li with nested lists and the checkbox stripped out.
      const clone = li.cloneNode(true);
      clone.querySelectorAll('ul, ol, input').forEach(x => x.remove());
      const inline = inlineHtmlToMd(clone).replace(/\n/g, ' ').trim();
      if (isChecklist) {
        const cb = li.querySelector('input[type="checkbox"]');
        lines.push(`${indent}${bullet} [${cb && cb.checked ? 'x' : ' '}] ${inline}`);
      } else if (node.nodeName === 'OL') { lines.push(`${indent}${num}. ${inline}`); num++; }
      else lines.push(`${indent}${bullet} ${inline}`);
      nested.forEach(n2 => listToMd(n2, indent + '  '));
    }
  }
  // Serialize a rendered <table> back to a GFM markdown table. Without this,
  // editing any note that contains a table silently destroyed it on save.
  function tableToMd(table) {
    const rows = [...table.querySelectorAll('tr')];
    if (!rows.length) return;
    const cell = c => inlineHtmlToMd(c).replace(/\n/g, ' ').replace(/\|/g, '\\|').trim();
    const row = tr => '| ' + [...tr.children].map(cell).join(' | ') + ' |';
    // Preserve per-column alignment (set as inline text-align by the renderer/paste).
    const marker = c => { const a = (c.style && c.style.textAlign) || ''; return a === 'center' ? ':-:' : a === 'right' ? '--:' : a === 'left' ? ':--' : '---'; };
    lines.push(row(rows[0]));
    lines.push('| ' + [...rows[0].children].map(marker).join(' | ') + ' |');
    for (let r = 1; r < rows.length; r++) lines.push(row(rows[r]));
  }
  function inlineHtmlToMd(node) {
    let result = '';
    for (const child of node.childNodes) {
      if (child.nodeType === 3) { result += child.textContent; }
      else if (child.nodeType === 1) {
        const t = child.nodeName;
        const inner = inlineHtmlToMd(child);
        if (t === 'STRONG' || t === 'B') result += `**${inner}**`;
        else if (t === 'EM' || t === 'I') result += `*${inner}*`;
        else if (t === 'CODE') result += '`' + inner + '`';
        else if (t === 'A') {
          if (child.classList.contains('wikilink')) result += `[[${inner}]]`;
          else if (/^https?:\/\//.test(inner) && inner === child.getAttribute('href')) result += inner; // bare (autolinked) URL
          else result += `[${inner}](${child.getAttribute('data-href') || child.getAttribute('href') || ''})`;
        }
        else if (t === 'SPAN') result += inner;
        else if (t === 'BR') result += '\n';
        else if (t === 'IMG') result += `![${child.getAttribute('alt') || ''}](${child.getAttribute('data-src') || child.getAttribute('src') || ''})`;
        else result += inner;
      }
    }
    return result;
  }
  for (const child of el.childNodes) walk(child);
  return lines.join('\n');
}

// ── File attachments ──
function fileToB64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Shrink big phone photos client-side before upload: faster, smaller, and well
// under the 10 MB cap. (Re-encoding drops EXIF, so we only touch large rasters.)
async function compressImage(file) {
  if (!/^image\//.test(file.type) || /svg|gif/i.test(file.type)) return file;
  if (file.size < 1.2 * 1024 * 1024) return file; // small enough — keep original + EXIF
  try {
    const bitmap = await createImageBitmap(file);
    const max = 1800;
    let { width, height } = bitmap;
    if (width > max || height > max) {
      const s = Math.min(max / width, max / height);
      width = Math.round(width * s); height = Math.round(height * s);
    }
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
    if (bitmap.close) bitmap.close();
    const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.82));
    if (!blob || blob.size >= file.size) return file; // never inflate
    const name = file.name.replace(/\.(png|webp|bmp|heic|heif|tiff?|jpeg)$/i, '.jpg');
    return new File([blob], name, { type: 'image/jpeg' });
  } catch (e) { return file; }
}

let _tmpAttSeq = 0;
async function attachFile(file) {
  if (!activeNote) return;
  const note = activeNote;
  // Optimistic tile with a spinner so multi-file adds feel instant.
  const placeholder = { id: 'tmp-' + (++_tmpAttSeq), name: file.name, filename: file.name, _pending: true };
  (note.attachments = note.attachments || []).push(placeholder);
  if (activeNote === note) renderAttachmentGallery();
  try {
    const f = await compressImage(file);
    const b64 = await fileToB64(f);
    const result = await api.save_attachment(note.notebook, note.id, f.name, b64);
    const i = note.attachments.indexOf(placeholder);
    if (result && result.filename) {
      if (i >= 0) note.attachments[i] = result; else note.attachments.push(result);
      if (activeNote === note) { renderAttachmentGallery(); syncAttBadge(); }
      /* translators: %s is the attached file name */
      showToast(sprintf( __( 'Attached: %s', 'noodled' ), result.filename ));
      if (result.mime === 'application/pdf' && !String(note.body || '').startsWith(NOTE_ENC_PREFIX)) indexPdfInBackground(result.id, f);
    } else {
      if (i >= 0) note.attachments.splice(i, 1);
      if (activeNote === note) renderAttachmentGallery();
      showToast((result && result.error) || __( 'Upload failed', 'noodled' ));
    }
  } catch (e) {
    const i = note.attachments.indexOf(placeholder);
    if (i >= 0) note.attachments.splice(i, 1);
    if (activeNote === note) renderAttachmentGallery();
    showToast(__( 'Upload failed', 'noodled' ));
  }
}

async function handleDrop(e) {
  if (!activeNote || !e.dataTransfer.files.length) return;
  for (const file of e.dataTransfer.files) await attachFile(file);
}

// ── Add files: one flow for any document (images, PDFs, docs, HTML, …) ──
function uploadFiles() {
  const input = document.getElementById('filesInput');
  if (input) { input.value = ''; input.click(); }
}

// Attach to the open note; if none is open, create a note to hold them.
async function handleFiles(input) {
  const files = Array.from(input.files || []);
  if (!files.length) return;

  if (activeNote) {
    let ok = 0;
    for (const f of files) { await attachFile(f); ok++; }
    /* translators: %d is the number of files added */
    showToast(sprintf( _n( '%d file added', '%d files added', ok, 'noodled' ), ok ));
    return;
  }
  await createNoteFromFiles(files);
}

// Quick-add: always start a NEW note for the upload, even if one is already open.
function quickAddFiles() {
  const input = document.getElementById('quickFilesInput');
  if (input) { input.value = ''; input.click(); }
}
async function quickHandleFiles(input) {
  const files = Array.from(input.files || []);
  if (files.length) await createNoteFromFiles(files);
}

// Create a fresh note titled with the date/time it was started, upload every
// file into it, then drop the user straight into the editor to add text.
async function createNoteFromFiles(files) {
  await doSave();
  const nb = activeNotebook || 'General';
  /* translators: %d is the number of files being uploaded */
  showToast(sprintf( _n( 'Uploading %d file…', 'Uploading %d files…', files.length, 'noodled' ), files.length ));
  const note = await api.create_note(nb, dateTimeTitle(), '');
  if (!note || note.error) { showToast(__( 'Could not create note', 'noodled' )); return; }
  let ok = 0;
  for (const f of files) {
    try { const cf = await compressImage(f); const b64 = await fileToB64(cf); const r = await api.save_attachment(note.notebook, note.id, cf.name, b64); if (r && r.filename) ok++; } catch (e) {}
  }
  activeNote = await api.get_note(null, note.id);
  await loadNotebooks();
  await loadNotes();
  renderNoteList();
  renderContent();
  document.querySelector('.col-content')?.classList.add('open');
  closeSidebar();
  setTimeout(focusNoteBody, 100);
  /* translators: %d is the number of files added */
  showToast(sprintf( _n( '%d file added', '%d files added', ok, 'noodled' ), ok ));
}

// Delete an attachment (from a gallery × or the lightbox trash button).
async function deleteAttachment(id) {
  if (!(await showConfirm(__( 'Delete this attachment?', 'noodled' ), { danger: true, okLabel: __( 'Delete', 'noodled' ) }))) return;
  try { await api.delete_attachment(id); }
  catch (e) { showToast(__( 'Delete failed', 'noodled' )); return; }
  if (activeNote && activeNote.attachments) activeNote.attachments = activeNote.attachments.filter(a => a.id !== id);
  renderAttachmentGallery();
  syncAttBadge();
  showToast(__( 'Deleted', 'noodled' ));
}

// Keep the note-list paperclip count in sync after an attach/delete on the open
// note (the server att_count only refreshes on a full reload otherwise).
function syncAttBadge() {
  if (!activeNote) return;
  const c = (activeNote.attachments || []).length;
  for (const arr of [typeof notes !== 'undefined' ? notes : null, typeof filteredNotes !== 'undefined' ? filteredNotes : null]) {
    if (!arr) continue;
    const it = arr.find(n => n.id === activeNote.id);
    if (it) it.att = c;
  }
  renderNoteList();
}

// ── Evernote import (per-user, from the app) ──
function importEvernote() {
  const input = document.getElementById('enexImportInput');
  if (input) { input.value = ''; input.click(); }
}

async function handleEvernoteImport(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  showToast(__( 'Importing from Evernote…', 'noodled' ));
  const fd = new FormData();
  fd.append('file', file);
  try {
    const res = await api.import_evernote(fd);
    /* translators: %s is the error message */
    if (res && res.error) { showToast(sprintf( __( 'Import failed: %s', 'noodled' ), res.error )); return; }
    await loadNotebooks();
    await loadNotes();
    const n = res.imported || 0;
    let m;
    if (res.skipped) {
      /* translators: %1$d is notes imported, %2$d is notes skipped */
      m = sprintf( __( 'Imported %1$d notes, %2$d skipped', 'noodled' ), n, res.skipped );
    } else {
      /* translators: %d is the number of notes imported */
      m = sprintf( _n( 'Imported %d note', 'Imported %d notes', n, 'noodled' ), n );
    }
    showToast(m);
  } catch (e) { showToast(__( 'Import failed', 'noodled' )); }
}

// ── Owner: manage people (mobile-friendly user management, owner-only) ──
function manageUsers() {
  const menu = document.getElementById('appMenu'); if (menu) menu.classList.remove('show');
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal modal-lg mu-modal">
      <h2>${esc(__( 'People', 'noodled' ))}</h2>
      <div id="muBody" style="max-height:64vh;overflow:auto;margin-top:8px">${esc(__( 'Loading…', 'noodled' ))}</div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button>
      </div>
    </div></div>`;
  renderManageUsers();
}

async function renderManageUsers() {
  const body = document.getElementById('muBody');
  if (!body) return;
  let users;
  try { users = await api.admin_users(); } catch (e) { body.textContent = __( 'Could not load people.', 'noodled' ); return; }
  if (users.error) { body.textContent = users.error; return; }
  const pending = users.filter(u => u.role === 'pending');
  const members = users.filter(u => u.role !== 'pending');
  let h = '';
  if (pending.length) {
    h += '<div class="mu-head">' + esc(__( 'Pending requests', 'noodled' )) + '</div>';
    pending.forEach(u => {
      h += `<div class="mu-card"><div class="mu-info"><b>${esc(u.display_name || u.email)}</b><span class="mu-sub">${esc(u.email)}</span></div>
        <div class="mu-actions"><button class="btn btn-sm btn-accent" onclick="muApprove(${u.id})">${esc(__( 'Approve', 'noodled' ))}</button><button class="btn btn-sm mu-remove" onclick="muRemove(${u.id})">${esc(__( 'Deny', 'noodled' ))}</button></div></div>`;
    });
  }
  h += '<div class="mu-head">' + esc(__( 'Members', 'noodled' )) + '</div>';
  members.forEach(u => {
    const drop = u.role === 'member'
      ? `<label class="mu-drop"><input type="checkbox" ${u.drop ? 'checked' : ''} onchange="muDrop(${u.id}, this.checked)"> ${esc(__( 'Drop folder', 'noodled' ))}</label>` : '';
    /* translators: %s is the member name or email */
    const removeAria = escAttr(sprintf( __( 'Remove %s', 'noodled' ), u.display_name || u.email || __( 'member', 'noodled' ) ));
    h += `<div class="mu-card"><div class="mu-info"><b>${esc(u.display_name || u.email)}</b><span class="mu-sub">${esc(u.email)}<span class="mu-role">${esc(u.role)}</span></span><span class="mu-pin" id="mu-pin-${u.id}"></span></div>
      <div class="mu-actions">${drop}<button class="btn btn-sm" onclick="muPin(${u.id})">${esc(__( 'Send PIN', 'noodled' ))}</button><button class="btn btn-sm mu-remove" aria-label="${removeAria}" onclick="muRemove(${u.id})">${esc(__( 'Remove', 'noodled' ))}</button></div></div>`;
  });
  h += `<div class="mu-head">${esc(__( 'Invite someone', 'noodled' ))}</div>
    <div class="mu-invite">
      <input id="muEmail" type="email" inputmode="email" placeholder="${escAttr(__( 'email', 'noodled' ))}" aria-label="${escAttr(__( 'Member email', 'noodled' ))}" class="login-input" style="margin:0">
      <input id="muName" type="text" placeholder="${escAttr(__( 'name (optional)', 'noodled' ))}" aria-label="${escAttr(__( 'Member name (optional)', 'noodled' ))}" class="login-input" style="margin:0">
      <div class="mu-invite-row">
        <label class="mu-drop"><input type="checkbox" id="muInviteDrop"> ${esc(__( 'drop folder', 'noodled' ))}</label>
        <button class="btn btn-sm btn-accent" onclick="muInvite()">${esc(__( 'Invite', 'noodled' ))}</button>
        <span id="muInviteStatus" class="mu-status"></span>
      </div>
    </div>`;
  body.innerHTML = h;
}

async function muApprove(id) { try { await api.admin_approve(id); } catch (e) { showToast(__( 'Failed', 'noodled' )); } renderManageUsers(); }
async function muRemove(id) { if (!(await showConfirm(__( 'Remove this person? Their notes stay but they lose access.', 'noodled' ), { danger: true, okLabel: __( 'Remove', 'noodled' ) }))) return; try { await api.admin_delete_user(id); } catch (e) { showToast(__( 'Failed', 'noodled' )); } renderManageUsers(); }
async function muDrop(id, on) { try { const r = await api.admin_set_drop(id, on); if (r && r.error) showToast(r.error); } catch (e) { showToast(__( 'Failed', 'noodled' )); } }
async function muPin(id) {
  const out = document.getElementById('mu-pin-' + id); if (out) out.textContent = '…';
  /* translators: %s is the generated PIN code */
  try { const d = await api.admin_send_pin(id); if (out) out.innerHTML = d.error ? esc(d.error) : (sprintf( __( ' PIN %s', 'noodled' ), '<b>' + esc(d.pin) + '</b>' ) + (d.emailed ? ' ' + icon('check') : '')); }
  catch (e) { if (out) out.textContent = __( 'failed', 'noodled' ); }
}
async function muInvite() {
  const email = document.getElementById('muEmail').value.trim();
  const name = document.getElementById('muName').value.trim();
  const drop = document.getElementById('muInviteDrop').checked;
  const st = document.getElementById('muInviteStatus');
  if (!email) { st.textContent = __( 'email?', 'noodled' ); return; }
  st.textContent = '…';
  let d;
  try { d = await api.admin_invite(email, name, 'member', drop); } catch (e) { st.textContent = __( 'failed', 'noodled' ); return; }
  if (d.error) { st.textContent = d.error; return; }
  document.getElementById('muEmail').value = '';
  document.getElementById('muName').value = '';
  document.getElementById('muInviteDrop').checked = false;
  st.innerHTML = esc(__( 'invited', 'noodled' )) + ' ' + icon('check');
  renderManageUsers();
}

// ── Checkbox toggle ──
async function toggleCheck(checkIndex) {
  if (!activeNote) return;
  haptic();
  const el = document.getElementById('noteBody');
  if (el) {
    // The native click already flipped the checkbox in the DOM — serialize that
    // straight to markdown. This is the single source of truth, so the change
    // always persists (no second toggle to cancel it out).
    activeNote.body = htmlToMarkdown(el);
  } else {
    // Fallback (no live contenteditable, e.g. a non-rendered context): toggle the
    // nth checklist line in the stored markdown by index.
    const lines = (activeNote.body || '').split('\n');
    let count = 0;
    for (let i = 0; i < lines.length; i++) {
      if (/^\s*[-*+]\s+\[[ xX]\]/.test(lines[i])) {
        if (count === checkIndex) {
          lines[i] = /^\s*[-*+]\s+\[ \]/.test(lines[i]) ? lines[i].replace(/^(\s*[-*+]\s+)\[ \]/, '$1[x]') : lines[i].replace(/^(\s*[-*+]\s+)\[[xX]\]/, '$1[ ]');
          break;
        }
        count++;
      }
    }
    activeNote.body = lines.join('\n');
  }
  const n = activeNote, body = activeNote.body;
  const r = await saveOpenNote(n, n.title, body);
  if (r && !r.error && !r.conflict) renderContent();
}

// ── Copy ──
async function copyBody() {
  if (!activeNote) return;
  const text = activeNote.body || '';
  try { await navigator.clipboard.writeText(text); showToast(__( 'Copied to clipboard', 'noodled' )); }
  catch { showToast(__( 'Copy failed', 'noodled' )); }
}

// ── Global keyboard shortcuts ──
function handleGlobalKey(e) {
  const tag = e.target.tagName;
  const isEditable = e.target.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA';
  if (e.ctrlKey && e.key === 'n') { e.preventDefault(); createNote(); return; }
  if (e.ctrlKey && e.key === 's') { e.preventDefault(); doSave(); return; }
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K') && !e.shiftKey) { e.preventDefault(); showCommandPalette(); return; }
  if (e.ctrlKey && e.shiftKey && (e.key === 'F' || e.key === 'f')) { e.preventDefault(); document.getElementById('searchInput').focus(); return; }
  if (e.ctrlKey && e.key === 'p') { e.preventDefault(); showCommandPalette(); return; }
  if (e.ctrlKey && e.key === 'j') { e.preventDefault(); openDailyJournal(); return; }
  if (e.ctrlKey && e.key === 'e') { e.preventDefault(); showRecentSwitcher(); return; }
  if (e.ctrlKey && e.key === '.') { e.preventDefault(); toggleQuickCapture(); return; }
  if (e.ctrlKey && e.key === 'h') { e.preventDefault(); toggleFindReplace(); return; }
  if (e.key === 'Escape' && readingMode) { toggleReadingMode(); return; }
  if (e.key === '?' && !isEditable) { e.preventDefault(); showShortcutsHelp(); return; }
}

// ── Shortcuts help ──
function showShortcutsHelp() {
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}"><div class="modal modal-sm"><h2>${esc(__( 'Keyboard Shortcuts', 'noodled' ))}</h2><div class="shortcuts-grid"><kbd>Ctrl+N</kbd> <span>${esc(__( 'New note', 'noodled' ))}</span><kbd>Ctrl+S</kbd> <span>${esc(__( 'Force save', 'noodled' ))}</span><kbd>Ctrl+P</kbd> <span>${esc(__( 'Quick open', 'noodled' ))}</span><kbd>Ctrl+Shift+F</kbd> <span>${esc(__( 'Focus search', 'noodled' ))}</span><kbd>Ctrl+B</kbd> <span>${esc(__( 'Bold', 'noodled' ))}</span><kbd>Ctrl+I</kbd> <span>${esc(__( 'Italic', 'noodled' ))}</span><kbd>?</kbd> <span>${esc(__( 'This help', 'noodled' ))}</span></div><div class="modal-buttons"><button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button></div></div></div>`;
}

// ── Markdown renderer ──
function renderMarkdown(text) {
  if (!text) return '';
  const lines = text.split('\n');
  const out = [];
  let inCodeBlock = false, codeBuffer = [], listStack = [], codeLang = '';

  // listStack holds the open list levels, outermost first: { type: 'ul'|'ol'|'check', indent }.
  // A nested list sits inside its parent <li> (the shape listToMd serializes).
  function listCloseTag(t) { return t === 'check' ? '</ul>' : `</${t}>`; }
  function closeList() { while (listStack.length) { const l = listStack.pop(); out.push(listCloseTag(l.type) + (listStack.length ? '</li>' : '')); } }
  // Put the list at the right nesting level for an item indented by `indent`
  // columns (tab = 4), opening/closing levels as needed. Deeper than the current
  // level = child of the previous item (any amount: 2 spaces, 4 spaces or a tab).
  function openListLevel(type, indent, start, marker) {
    while (listStack.length > 1 && indent < listStack[listStack.length - 1].indent) { const l = listStack.pop(); out.push(listCloseTag(l.type) + '</li>'); }
    const top = listStack[listStack.length - 1];
    if (top && indent > top.indent) out[out.length - 1] = out[out.length - 1].replace(/<\/li>$/, '');
    else if (top && top.type === type) return;
    else if (top) { listStack.pop(); out.push(listCloseTag(top.type)); }
    const bulletAttr = type !== 'ol' && marker && marker !== '-' ? ` data-bullet="${marker}"` : '';
    out.push(type === 'check' ? `<ul class="checklist"${bulletAttr}>` : (type === 'ol' && start !== 1) ? `<ol start="${start}">` : `<${type}${bulletAttr}>`);
    listStack.push({ type, indent });
  }
  function escLine(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  // Markdown URLs land in href/src attributes. Only allow-listed schemes are
  // emitted (isSafeNoteUrl); the quote char is escaped so a crafted URL can't
  // break out of the attribute. (u is already escLine'd, so &/</> are escaped and
  // the browser decodes no other entity; we only neutralise " here.) A blocked URL
  // is kept, inert, in data-href / data-src so saving the note does not lose it.
  function safeUrl(u, image) {
    const t = u.trim();
    const seen = t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); // what the browser reads
    return { ok: isSafeNoteUrl(seen, image), attr: t.replace(/"/g, '&quot;') };
  }
  function linkTag(url) {
    const r = safeUrl(url, false);
    const href = r.ok ? r.attr : '#" data-href="' + r.attr;
    return `<a href="${href}" target="_blank" rel="noopener noreferrer" title="${escAttr(__( 'Opens in a new tab', 'noodled' ))}">`;
  }
  function imgTag(url, alt) {
    const r = safeUrl(url, true);
    return r.ok ? `<img src="${r.attr}" alt="${attrText(alt)}">` : `<img data-src="${r.attr}" alt="${attrText(alt)}">`;
  }
  function attrText(s) { return s.replace(/"/g, '&quot;'); }
  function inlineFormat(s) {
    // Tags built by the early passes are swapped for a NUL-delimited token and put
    // back at the end. Otherwise the later passes (bare URL, emphasis, code, #tag)
    // would rewrite text INSIDE an attribute value (an image alt, a link href, a
    // wiki link's preview title) and inject markup that breaks out of the attribute.
    const kept = [];
    const keep = html => '\u0000' + (kept.push(html) - 1) + '\u0000';
    return s
      .replace(/\u0000/g, '')
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (m, alt, url) => keep(imgTag(url, alt)))
      .replace(/\[\[([^\]]+)\]\]/g, (match, title) => {
        // The line is already escLine'd: undo that for the lookup and the attributes;
        // the label is used as is (escaping it again would show &amp;).
        const raw = title.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
        const target = findNoteByTitle(raw);
        if (target) return keep(`<a href="#" class="wikilink" title="${escAttr((target.preview || target.title || '').slice(0, 140))}" onclick="event.preventDefault(); selectNote(${target.id})">`) + title + '</a>';
        return keep(`<a href="#" class="wikilink broken" title="${escAttr(sprintf( /* translators: %s: title of the wiki-link target */ __( 'No note named "%s" yet', 'noodled' ), raw ))}" data-title="${escAttr(raw)}" onclick="event.preventDefault(); createLinkedNote(this.dataset.title)">`) + title + '</a>';
      })
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, txt, url) => keep(linkTag(url)) + `${txt}</a>`)
      // Autolink bare URLs (not already inside a markdown link's href/text).
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (m, pre, url) => `${pre}` + keep(`<a href="${url.replace(/"/g, '&quot;')}" target="_blank" rel="noopener noreferrer" title="${escAttr(__( 'Opens in a new tab', 'noodled' ))}">`) + `${url}</a>`)
      .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[(\d+:\d+(?::\d+)?)\]\s*/g, '<span class="timestamp">[$1]</span> ')
      /* translators: %s is the tag name */
      .replace(/(^|\s)#([a-zA-Z][\w-]*)/g, (m, pre, tag) => `${pre}<span class="tag" role="button" tabindex="0" aria-label="${escAttr(sprintf( __( 'Filter by tag %s', 'noodled' ), tag ))}" onclick="filterByTag('${tag}')">#${tag}</span>`)
      .replace(/\u0000(\d+)\u0000/g, (m, i) => kept[+i] || '');
  }

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (raw.trimStart().startsWith('```')) {
      if (inCodeBlock) { out.push(codeBlockHtml(codeBuffer, codeLang)); codeBuffer = []; inCodeBlock = false; codeLang = ''; }
      else { closeList(); inCodeBlock = true; codeLang = raw.trim().slice(3).trim(); }
      continue;
    }
    if (inCodeBlock) { codeBuffer.push(raw); continue; }
    const trimmed = raw.trim();
    if (trimmed === '') { closeList(); out.push('<br>'); continue; }
    if (/^-{3,}$/.test(trimmed) || /^\*{3,}$/.test(trimmed) || /^\*(\s*\*){2,}$/.test(trimmed)) { closeList(); out.push('<hr>'); continue; }
    const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) { closeList(); out.push(`<h${hMatch[1].length}>${inlineFormat(escLine(hMatch[2]))}</h${hMatch[1].length}>`); continue; }
    const listIndent = raw.match(/^[ \t]*/)[0].replace(/\t/g, '    ').length;
    const checkMatch = trimmed.match(/^([-*+])\s+\[([ xX])\]\s*(.*)$/);
    if (checkMatch) {
      openListLevel('check', listIndent, 1, checkMatch[1]);
      const checked = checkMatch[2].toLowerCase() === 'x';
      const checkIdx = out.filter(l => l.includes('type="checkbox"')).length;
      // preventDefault stops the browser's native toggle so toggleCheck() is the
      // single source of truth — otherwise the native flip + the markdown flip
      // cancel out and the change never persists.
      // Let the checkbox flip natively; toggleCheck just serializes the new DOM
      // state. (No preventDefault + no markdown re-toggle = no double-toggle.)
      out.push(`<li><input type="checkbox" ${checked ? 'checked' : ''} aria-label="${escAttr(checkMatch[3].trim() || __( 'Checklist item', 'noodled' ))}" contenteditable="false" onmousedown="event.stopPropagation(); event.stopImmediatePropagation();" onclick="event.stopPropagation(); toggleCheck(${checkIdx})"><span class="${checked ? 'check-done' : ''}">${inlineFormat(escLine(checkMatch[3]))}</span></li>`);
      continue;
    }
    const bulletMatch = trimmed.match(/^([-*+])\s+(.+)$/);
    if (bulletMatch) { openListLevel('ul', listIndent, 1, bulletMatch[1]); out.push(`<li>${inlineFormat(escLine(bulletMatch[2]))}</li>`); continue; }
    const numMatch = trimmed.match(/^(\d{1,3})\.\s+(.+)$/);
    if (numMatch) { openListLevel('ol', listIndent, parseInt(numMatch[1], 10)); out.push(`<li>${inlineFormat(escLine(numMatch[2]))}</li>`); continue; }
    // Callouts: > [!type] Title  (use [!type]- for a collapsible one). Consumes
    // following > lines as the body.
    const calloutMatch = trimmed.match(/^>\s*\[!([a-zA-Z]+)\](-?)\s*(.*)$/);
    if (calloutMatch) {
      closeList();
      const ctype = calloutMatch[1].toLowerCase();
      const collapsible = calloutMatch[2] === '-';
      const ctitle = calloutMatch[3].trim();
      const srcLines = [raw];
      const bodyParts = [];
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith('>')) {
        i++;
        srcLines.push(lines[i]);
        const c = lines[i].trim().replace(/^>\s?/, '');
        bodyParts.push(c === '' ? '' : inlineFormat(escLine(c)));
      }
      out.push(calloutHtml(ctype, ctitle, bodyParts, collapsible, srcLines.join('\n')));
      continue;
    }
    if (trimmed.startsWith('> ')) { closeList(); out.push(`<blockquote>${inlineFormat(escLine(trimmed.substring(2)))}</blockquote>`); continue; }
    // Note transclusion: a line that is only ![[Note Title]] embeds that note.
    const embedMatch = trimmed.match(/^!\[\[([^\]]+)\]\]$/);
    if (embedMatch) {
      closeList();
      out.push(`<div class="transclude" data-embed="${escAttr(embedMatch[1].trim())}" contenteditable="false"><div class="transclude-body">${esc(__( 'Loading…', 'noodled' ))}</div></div>`);
      continue;
    }
    // Table: consume the whole block at once (header + optional separator + body
    // rows) so per-column alignment from the separator applies consistently and
    // the first row always becomes the accessible <th> header.
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      closeList();
      const splitCells = ln => ln.split('|').filter((_, j, a) => j > 0 && j < a.length - 1).map(c => c.trim());
      const nextLine = (lines[i + 1] || '').trim();
      const hasSep = /^\|[\s:|-]+\|$/.test(nextLine) && nextLine.includes('-');
      const aligns = hasSep ? parseTableAligns(nextLine) : [];
      const header = splitCells(trimmed);
      let html = '<table><thead><tr>' + header.map((c, k) => `<th scope="col"${alignAttr(aligns[k])}>${inlineFormat(escLine(c))}</th>`).join('') + '</tr></thead><tbody>';
      let j = i + (hasSep ? 2 : 1);
      for (; j < lines.length; j++) {
        const rowLn = (lines[j] || '').trim();
        if (!rowLn.startsWith('|') || !rowLn.endsWith('|')) break;
        html += '<tr>' + splitCells(rowLn).map((c, k) => `<td${alignAttr(aligns[k])}>${inlineFormat(escLine(c))}</td>`).join('') + '</tr>';
      }
      out.push(html + '</tbody></table>');
      i = j - 1; // the loop's i++ advances past the last consumed row
      continue;
    }
    closeList();
    // Check for standalone media URLs
    const mediaEmbed = /^https?:\/\/\S+$/.test(trimmed) ? embedMedia(trimmed) : null;
    if (mediaEmbed) { out.push(mediaEmbed); continue; }
    out.push(`<p>${inlineFormat(escLine(raw))}</p>`);
  }
  closeList();
  if (inCodeBlock) out.push(codeBlockHtml(codeBuffer, codeLang));
  let html = out.join('\n');
  html = html.replace(/<\/blockquote>\n<blockquote>/g, '<br>');
  html = html.replace(/<\/(h[1-3]|ul|ol|pre|blockquote|hr)>\n<br>\n/g, '</$1>\n');
  return html;
}

// ── UI helpers ──
function icon(name, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"></use></svg>'; }
// Allow-list for URLs taken from note content (markdown links and images, clicks
// in the note body). The browser drops tab/CR/LF anywhere in a URL and leading or
// trailing control chars and spaces, so "java\tscript:" and "\x01javascript:" are
// javascript: URLs. Removing every char <= 0x20 and DEL before parsing is at least
// as strict. Relative paths and #fragments resolve to the page's own http(s)
// scheme. Images may also be raster data: URIs (not SVG).
const SAFE_LINK_PROTOCOLS = ['http:', 'https:', 'mailto:', 'tel:'];
function isSafeNoteUrl(url, image) {
  const s = String(url == null ? '' : url).replace(/[\u0000- \u007f]/g, '');
  if (!s) return false;
  if (image && /^data:image\/(png|jpe?g|gif|webp|avif|bmp)[;,]/i.test(s)) return true;
  let u;
  try { u = new URL(s, location.href); } catch (e) { return false; }
  return image ? (u.protocol === 'http:' || u.protocol === 'https:') : SAFE_LINK_PROTOCOLS.includes(u.protocol);
}
function esc(s) { if (!s) return ''; return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function escAttr(s) { return (s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

// Keep "2m ago" timestamps honest without a full re-render: re-tick every minute.
setInterval(() => {
  document.querySelectorAll('.note-time[data-ts]').forEach(s => {
    const t = relativeTime(s.dataset.ts);
    if (t && s.textContent !== t) s.textContent = t;
  });
}, 60000);

function relativeTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr.replace(' ', 'T') + (dateStr.includes('Z') ? '' : 'Z'));
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return __( 'just now', 'noodled' );
  /* translators: %d is the number of minutes ago */
  if (diff < 3600) return sprintf( __( '%dm ago', 'noodled' ), Math.floor(diff / 60) );
  /* translators: %d is the number of hours ago */
  if (diff < 86400) return sprintf( __( '%dh ago', 'noodled' ), Math.floor(diff / 3600) );
  if (diff < 172800) return __( 'yesterday', 'noodled' );
  /* translators: %d is the number of days ago */
  if (diff < 604800) return sprintf( __( '%dd ago', 'noodled' ), Math.floor(diff / 86400) );
  return d.toLocaleDateString(undefined, {month: 'short', day: 'numeric' });
}

function dismissToast(t, now) {
  if (!t) return;
  clearTimeout(t._t);
  t.classList.remove('show');
  // "now" removes synchronously: showToast loops on the stack size, so a deferred
  // removal would never let that loop end.
  if (now) t.remove(); else setTimeout(() => t.remove(), 240);
}
function showToast(msg) {
  let stack = document.getElementById('toastStack');
  if (!stack) {
    stack = document.createElement('div'); stack.id = 'toastStack';
    // Live region so screen readers announce each toast (WCAG 4.1.3).
    stack.setAttribute('role', 'status'); stack.setAttribute('aria-live', 'polite');
    document.body.appendChild(stack);
  }
  // If the newest toast is the same message, just refresh its timer (no clutter).
  const last = stack.lastElementChild;
  if (last && last.dataset.msg === msg && last.classList.contains('show')) {
    clearTimeout(last._t); last._t = setTimeout(() => dismissToast(last), 2200); return;
  }
  const t = document.createElement('div');
  t.className = 'toast-item'; t.dataset.msg = msg; t.textContent = msg;
  stack.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  t._t = setTimeout(() => dismissToast(t), 2200);
  while (stack.children.length > 4) dismissToast(stack.firstElementChild, true);
}

function setStatus(msg) {
  const el = document.getElementById('status');
  el.textContent = msg;
  setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 4000);
}

// ── Modal prompt ──
function showPrompt(title, label, defaultVal = '') {
  return new Promise(resolve => {
    const el = document.getElementById('modalContainer');
    el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';resolve_modal(null);}"><div class="modal modal-sm"><h2>${esc(title)}</h2><label for="modalInput" style="font-size:12px;color:var(--text-muted)">${esc(label)}</label><input id="modalInput" value="${escAttr(defaultVal)}" autofocus><div class="modal-buttons"><button class="btn btn-sm" onclick="resolve_modal(null)">${esc(__( 'Cancel', 'noodled' ))}</button><button class="btn btn-sm btn-accent" onclick="resolve_modal(document.getElementById('modalInput').value)">${esc(__( 'OK', 'noodled' ))}</button></div></div></div>`;
    window.resolve_modal = (val) => { el.innerHTML = ''; resolve(val); };
    const inp = document.getElementById('modalInput');
    inp.focus();
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') window.resolve_modal(inp.value);
      if (e.key === 'Escape') window.resolve_modal(null);
    });
  });
}

// Themed confirm dialog (replaces the browser's native confirm()). Resolves true
// on OK, false on Cancel/Escape/overlay-click.
function showConfirm(message, opts = {}) {
  return new Promise(resolve => {
    const el = document.getElementById('modalContainer');
    const okLabel = opts.okLabel || __( 'OK', 'noodled' );
    const cancelLabel = opts.cancelLabel || __( 'Cancel', 'noodled' );
    const okClass = opts.danger ? 'btn-danger' : 'btn-accent';
    const done = (val) => { el.innerHTML = ''; document.removeEventListener('keydown', onKey, true); resolve(val); };
    window.resolve_confirm = done;
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); done(false); }
      else if (e.key === 'Enter') { e.preventDefault(); done(true); }
    }
    el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){resolve_confirm(false);}">
      <div class="confirm-box" role="alertdialog" aria-modal="true" aria-label="${escAttr(message)}">
        <p>${esc(message)}</p>
        <div class="modal-buttons">
          <button class="btn btn-sm" onclick="resolve_confirm(false)">${esc(cancelLabel)}</button>
          <button class="btn btn-sm ${okClass}" onclick="resolve_confirm(true)">${esc(okLabel)}</button>
        </div>
      </div>
    </div>`;
    document.addEventListener('keydown', onKey, true);
    setTimeout(() => { const b = el.querySelector('.btn-accent, .btn-danger'); if (b) b.focus(); }, 0);
  });
}

// ── Context menu ──
// Esc closes the context menu and returns focus to what had it before.
let _ctxReturnFocus = null;
function ctxMenuKeydown(e) {
  if (e.key !== 'Escape') return;
  e.preventDefault(); e.stopPropagation();
  const back = _ctxReturnFocus;
  closeContextMenu();
  if (back && typeof back.focus === 'function') { try { back.focus(); } catch (_) {} }
}

function showContextMenu(event, items) {
  closeContextMenu();
  _ctxReturnFocus = document.activeElement;
  document.addEventListener('keydown', ctxMenuKeydown, true);
  const el = document.getElementById('ctxContainer');
  const menu = document.createElement('div');
  menu.className = 'ctx-menu';
  menu.style.left = event.clientX + 'px';
  menu.style.top = event.clientY + 'px';
  items.forEach(item => {
    if (item.sep) { const sep = document.createElement('div'); sep.className = 'ctx-sep'; menu.appendChild(sep); return; }
    const div = document.createElement('div');
    div.className = 'ctx-item' + (item.danger ? ' danger' : '');
    div.textContent = item.label;
    div.setAttribute('role', 'menuitem');
    div.tabIndex = 0;
    div.addEventListener('click', () => { closeContextMenu(); item.action(); });
    menu.appendChild(div);
  });
  menu.setAttribute('role', 'menu');
  el.appendChild(menu);
  // Focus the first item so the menu is keyboard navigable on open.
  setTimeout(() => { const f = menu.querySelector('.ctx-item'); if (f) f.focus(); }, 0);
  document.addEventListener('click', closeContextMenu, { once: true });
}

function closeContextMenu() {
  document.getElementById('ctxContainer').innerHTML = '';
  document.removeEventListener('keydown', ctxMenuKeydown, true);
  _ctxReturnFocus = null;
}
document.addEventListener('scroll', closeContextMenu, true);

// ── Offline indicator ──
let _isOnline = true;
function setOnline(online) {
  const was = _isOnline;
  _isOnline = online;
  updateOfflineBanner();
  // Coming back online with queued edits → flush them now.
  if (online && !was && saveQueue.length) retrySaveQueue();
}

// The banner shows only while offline; pending changes show in the save status.
function updateOfflineBanner() {
  const el = document.getElementById('offlineBanner');
  updateSyncPill();
  if (!el) return;
  if (!_isOnline) {
    el.textContent = __( "You're offline — changes are saved on this device and will sync when you reconnect", 'noodled' );
    el.classList.add('show');
  } else {
    el.classList.remove('show');
  }
}

// ── Save status (editor toolbar, #saveIndicator): the first matching state wins ──
let _saving = false;
let _lastSavedAt = null;
let _saveFailedId = null; // note whose last save ended in a conflict or an error
let _syncPillTimer = null;
function markSaved() { _lastSavedAt = Date.now(); _saving = false; _saveFailedId = null; updateSyncPill(); }
function updateSyncPill() {
  renderSaveState();
  // Keep the "x ago" title fresh without spamming work.
  if (!_syncPillTimer) _syncPillTimer = setInterval(updateSyncPill, 30000);
}
function renderSaveState() {
  const el = document.getElementById('saveIndicator');
  if (!el) return;
  const id = activeNote ? activeNote.id : null;
  const owner = !!(noodledConfig.user && noodledConfig.user.owner);
  let ic = '', text = '', title = '', cls = '';
  if (!_isOnline) {
    ic = 'cloud-off';
    text = saveQueue.some(q => q.noteId === id) ? __( 'Offline, saved on this device', 'noodled' ) : __( 'Offline', 'noodled' );
  } else if (_saving) {
    ic = 'loader'; cls = 'ic-spin'; text = __( 'Saving…', 'noodled' );
  } else if (saveQueue.length) {
    ic = 'refresh-cw'; text = __( 'Waiting to sync', 'noodled' );
  } else if (id && _saveFailedId === id) {
    ic = 'triangle-alert'; text = __( 'Not saved', 'noodled' );
  } else if (owner && activeNote && activeNote.backup === 'failed') {
    el.innerHTML = '<button class="save-status-btn" onclick="checkBackupStatus()" title="' + escAttr(__( 'GitHub backup failed. Click to retry.', 'noodled' )) + '">'
      + icon('triangle-alert') + '<span>' + esc(__( 'Not backed up', 'noodled' )) + '</span></button>';
    el.removeAttribute('title');
    return;
  } else if (_lastSavedAt) {
    ic = 'check'; text = __( 'Saved', 'noodled' ); title = relativeTime(new Date(_lastSavedAt).toISOString());
  }
  el.innerHTML = ic ? icon(ic, cls) + '<span>' + esc(text) + '</span>' : '';
  if (title) el.title = title; else el.removeAttribute('title');
}

// ── IndexedDB layer (offline store shared by the app + service worker) ────────
// localStorage is too small for note bodies and the service worker can't read it,
// so the offline-open cache (#6) and the durable save queue (#4) live here. Every
// record key is prefixed with the signed-in user (see userScope) so a shared
// device never surfaces one member's notes to another; the store is wiped on
// logout / user-switch. All ops are best-effort: localStorage stays as the
// synchronous fallback if IndexedDB is unavailable (private mode, old browser).
const IDB_NAME = 'noodled';
const IDB_VERSION = 1;
let _idbPromise = null;
function idbReady() {
  if (_idbPromise) return _idbPromise;
  _idbPromise = new Promise((resolve, reject) => {
    let req;
    try { req = indexedDB.open(IDB_NAME, IDB_VERSION); }
    catch (e) { return reject(e); }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('bodies')) db.createObjectStore('bodies', { keyPath: 'key' });
      if (!db.objectStoreNames.contains('meta'))   db.createObjectStore('meta',   { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
  return _idbPromise;
}
function idbTx(store, mode, fn) {
  return idbReady().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const r = fn(tx.objectStore(store));
    let out;
    if (r) r.onsuccess = () => { out = r.result; };
    tx.oncomplete = () => resolve(out);
    tx.onerror = () => reject(tx.error);
    tx.onabort  = () => reject(tx.error);
  }));
}
const idb = {
  get:    (store, key)   => idbTx(store, 'readonly',  os => os.get(key)),
  getAll: (store)        => idbTx(store, 'readonly',  os => os.getAll()),
  put:    (store, value) => idbTx(store, 'readwrite', os => os.put(value)),
  del:    (store, key)   => idbTx(store, 'readwrite', os => os.delete(key)),
  clear:  (store)        => idbTx(store, 'readwrite', os => os.clear()),
};
// Stable per-user scope key: the signed-in email (only ever stored in this user's
// own browser). Falls back to 'anon' for a logged-out shell.
function userScope() {
  try { return (noodledConfig.user && noodledConfig.user.email) || 'anon'; }
  catch (e) { return 'anon'; }
}

const SAVE_QUEUE_KEY = 'noodled_save_queue';
function persistSaveQueue() {
  try { localStorage.setItem(SAVE_QUEUE_KEY, JSON.stringify(saveQueue)); } catch (e) {}
  // Mirror to IndexedDB (per-user) so a Background Sync handler can flush the
  // queue even when the app is closed (Phase 2). Best-effort.
  idb.put('meta', { key: 'queue::' + userScope(), items: saveQueue }).catch(() => {});
  updateOfflineBanner();
}
function loadSaveQueue() {
  const fromLocal = () => {
    try { const q = JSON.parse(localStorage.getItem(SAVE_QUEUE_KEY) || '[]'); if (Array.isArray(q)) saveQueue = q; } catch (e) {}
  };
  const finish = () => {
    // Record who's active + how the SW should authenticate the background flush
    // (the noodled_session cookie rides along automatically; the nonce is only
    // needed for the WP-admin path and is refreshed every load).
    idb.put('meta', { key: 'activeUser', email: userScope(), nonce: noodledConfig.nonce, apiBase: noodledConfig.apiBase }).catch(() => {});
    idb.get('meta', 'queue::' + userScope()).then(rec => {
      if (rec && Array.isArray(rec.items) && rec.items.length) saveQueue = rec.items;
      else fromLocal();
    }).catch(fromLocal).finally(() => {
      if (saveQueue.length && !saveRetryTimer) saveRetryTimer = setInterval(retrySaveQueue, 15000);
      updateOfflineBanner();
    });
  };
  // If a different member is now signed in on this browser, purge the previous
  // user's offline data first (decision #1), then load this user's queue.
  idb.get('meta', 'activeUser')
    .then(prev => (prev && prev.email && prev.email !== userScope()) ? purgeOfflineCache() : null)
    .catch(() => {})
    .finally(finish);
}

// ── Sync pull ──
async function syncPull() {
  const btn = document.getElementById('syncPullBtn');
  btn.disabled = true;
  btn.textContent = __( 'Syncing...', 'noodled' );
  try {
    const r = await api._fetch('/sync/pull', { method: 'POST' });
    if (r.error) {
      /* translators: %s is the error message */
      showToast(sprintf( __( 'Sync failed: %s', 'noodled' ), r.error ));
    } else {
      /* translators: %d is the number of notes synced */
      showToast(sprintf( _n( 'Synced: %d note', 'Synced: %d notes', r.notes || 0, 'noodled' ), r.notes || 0 ));
      await loadNotebooks();
      await loadNotes();
      updateTrashCount();
      checkBackupStatus();
    }
  } catch (e) {
    showToast(__( 'Sync failed', 'noodled' ));
  }
  btn.disabled = false;
  btn.textContent = _x( 'Sync', 'button: sync with GitHub', 'noodled' );
}

// Admins only (sync/status sends `unsynced` to admins alone): say when notes are
// not on GitHub yet, list the failing ones with their error, offer a retry.
async function checkBackupStatus() {
  let s;
  try { s = await api.git_status(); } catch (e) { return; }
  if (!s || !(s.unsynced > 0)) return;
  /* translators: %d is the number of notes */
  let msg = sprintf( _n( '%d note is not backed up to GitHub yet.', '%d notes are not backed up to GitHub yet.', s.unsynced, 'noodled' ), s.unsynced );
  const failed = (s.failed || []).map(f =>
    /* translators: 1: note title, 2: notebook name, 3: error message from GitHub */
    sprintf( __( '%1$s (%2$s): %3$s', 'noodled' ), f.title || __( 'Untitled Note', 'noodled' ), f.notebook || '', f.error || '' ));
  /* translators: %s is the error message, or a list of failed notes with their errors */
  if (failed.length) msg += ' ' + sprintf( __( 'Failed: %s', 'noodled' ), failed.join('; ') );
  if (!(await showConfirm(msg, { okLabel: __( 'Retry now', 'noodled' ) }))) return;
  try {
    const r = await api.git_push();
    if (r && r.error) {
      /* translators: %s is the error message */
      showToast(sprintf( __( 'Sync failed: %s', 'noodled' ), r.error ));
      return;
    }
    /* translators: 1: notes pushed now, 2: notes still waiting */
    showToast(sprintf( __( 'Backed up %1$d, %2$d still waiting', 'noodled' ), (r && r.pushed) || 0, (r && r.remaining) || 0 ));
  } catch (e) {
    showToast(__( 'Sync failed', 'noodled' ));
  }
}

// ── Plaud sync ──
async function syncPlaud() {
  const btn = document.getElementById('plaudSyncBtn');
  if (btn) { btn.disabled = true; btn.textContent = __( 'Syncing Plaud...', 'noodled' ); }
  try {
    const r = await api.sync_plaud();
    if (r.error) {
      /* translators: %s is the error message */
      showToast(sprintf( __( 'Plaud sync failed: %s', 'noodled' ), r.error ));
    } else {
      /* translators: %d is the number of new recordings imported */
      showToast(sprintf( _n( 'Plaud: %d new recording imported', 'Plaud: %d new recordings imported', r.downloaded, 'noodled' ), r.downloaded ));
      if (r.downloaded > 0) {
        await loadNotebooks();
        await loadNotes();
      }
    }
  } catch (e) {
    showToast(__( 'Plaud sync failed', 'noodled' ));
  }
  if (btn) { btn.disabled = false; btn.textContent = __( 'Plaud', 'noodled' ); }
}

// ── Pull to refresh ──
(function() {
  let startY = 0, pulling = false, pullEl = null;
  const noteList = () => document.querySelector('.note-list');

  document.addEventListener('touchstart', e => {
    const nl = noteList();
    if (!nl || nl.scrollTop > 0) return;
    if (document.querySelector('.col-content.open')) return;
    startY = e.touches[0].clientY;
    pulling = true;
  }, { passive: true });

  document.addEventListener('touchmove', e => {
    if (!pulling) return;
    const dy = e.touches[0].clientY - startY;
    if (dy < 0) { pulling = false; return; }
    if (dy > 20) {
      if (!pullEl) {
        pullEl = document.getElementById('pullIndicator');
        if (pullEl) pullEl.classList.add('show');
      }
    }
  }, { passive: true });

  document.addEventListener('touchend', async () => {
    if (pullEl && pullEl.classList.contains('show')) {
      pullEl.textContent = __( 'Syncing...', 'noodled' );
      try {
        await loadNotebooks();
        await loadNotes();
        showToast(__( 'Refreshed', 'noodled' ));
      } catch (e) {}
      pullEl.classList.remove('show');
      pullEl.textContent = __( '↓ Pull to refresh', 'noodled' );
    }
    pulling = false;
    pullEl = null;
  });
})();

// ── Swipe between notes ──
(function() {
  let sx = 0, sy = 0, tracking = false;
  document.addEventListener('touchstart', e => {
    const col = document.querySelector('.col-content.open');
    if (!col) return;
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
    tracking = true;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!tracking) return;
    const dy = Math.abs(e.touches[0].clientY - sy);
    if (dy > 30) { tracking = false; return; }
    const dx = e.touches[0].clientX - sx;
    if (Math.abs(dx) > 80 && activeNote) {
      tracking = false;
      const idx = filteredNotes.findIndex(n => n.id === activeNote.id);
      if (idx === -1) return;
      const nextIdx = dx < 0 ? idx + 1 : idx - 1;
      if (nextIdx >= 0 && nextIdx < filteredNotes.length) {
        selectNote(filteredNotes[nextIdx].id);
      }
    }
  }, { passive: true });
  document.addEventListener('touchend', () => { tracking = false; });
})();

// ── Starred notes ──
async function toggleStar(noteId) {
  // Stars stored in config as array of note IDs
  const stars = config.starred || [];
  const idx = stars.indexOf(noteId);
  if (idx >= 0) stars.splice(idx, 1);
  else stars.push(noteId);
  config.starred = stars;
  try { await api.set_config('starred', stars); } catch (e) {}
  if (viewingStarred) await showStarred();
  else renderNoteList();
}

function isStarred(noteId) {
  return (config.starred || []).includes(noteId);
}

async function showStarred() {
  if (!(await discardIfFreshEmpty())) await doSave();
  viewingStarred = true;
  viewingTrash = false;
  viewingTasks = false;
  _activeSmart = null;
  activeNotebook = null;
  const stars = config.starred || [];
  const allNotes = await api.get_notes(null);
  notes = allNotes.filter(n => stars.includes(n.id));
  filterNotes();
  renderNotebooks();
  document.getElementById('nbAll').className = 'nb-all';
  document.querySelectorAll('.nb-item').forEach(el => el.classList.remove('active'));
  document.getElementById('nbStarred').classList.add('active');
}

// ── Unified task / agenda view ──
let viewingTasks = false;
let _agendaTasks = [];
async function showTasks() {
  if (!(await discardIfFreshEmpty())) await doSave();
  viewingTasks = true; viewingTrash = false; viewingStarred = false; activeNotebook = null; _activeSmart = null;
  let tasks = [];
  try { tasks = await api.get_tasks(); } catch (e) {}
  _agendaTasks = Array.isArray(tasks) ? tasks : [];
  renderNotebooks();
  document.getElementById('nbAll').className = 'nb-all';
  document.querySelectorAll('.nb-item').forEach(el => el.classList.remove('active'));
  document.getElementById('nbTasks')?.classList.add('active');
  renderAgenda();
}
function taskDisplayText(text) {
  return (text || '').replace(/\s*(?:\u{1F4C5}|@due|due:)\s*\d{4}-\d{2}-\d{2}/u, '').trim();
}
function formatDue(due) {
  try { return new Date(due + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); }
  catch (e) { return due; }
}
function agendaTaskRow(t) {
  const dueBadge = t.due ? `<span class="agenda-due">${esc(formatDue(t.due))}</span>` : '';
  return `<div class="agenda-task ${t.done ? 'done' : ''}">
    <input type="checkbox" ${t.done ? 'checked' : ''} aria-label="${escAttr(taskDisplayText(t.text))}" onclick="toggleAgendaTask(${t.note_id}, ${t.idx}, this)">
    <div class="agenda-body" role="button" tabindex="0" onclick="selectNote(${t.note_id})" onkeydown="if(event.key==='Enter'){selectNote(${t.note_id});}">
      <div class="agenda-text">${esc(taskDisplayText(t.text))}</div>
      <div class="agenda-meta">${esc(t.title || __( 'Untitled', 'noodled' ))}${t.notebook ? ' &middot; ' + esc(t.notebook) : ''}${dueBadge}</div>
    </div>
  </div>`;
}
function renderAgenda() {
  const list = document.getElementById('noteList');
  if (!list) return;
  const tasks = _agendaTasks || [];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const open = tasks.filter(t => !t.done), done = tasks.filter(t => t.done);
  const b = { overdue: [], today: [], upcoming: [], someday: [] };
  open.forEach(t => {
    if (!t.due) { b.someday.push(t); return; }
    const d = new Date(t.due + 'T00:00:00');
    if (d < today) b.overdue.push(t);
    else if (d.getTime() === today.getTime()) b.today.push(t);
    else b.upcoming.push(t);
  });
  const byDue = (x, y) => (x.due || '9999').localeCompare(y.due || '9999');
  [b.overdue, b.today, b.upcoming].forEach(a => a.sort(byDue));
  const tc = document.getElementById('taskCount'); if (tc) tc.textContent = open.length || '';
  const sec = (label, arr, cls) => arr.length
    ? `<div class="agenda-sec ${cls || ''}"><div class="agenda-head">${esc(label)} <span>${arr.length}</span></div>${arr.map(agendaTaskRow).join('')}</div>` : '';
  let html = sec(__( 'Overdue', 'noodled' ), b.overdue, 'overdue')
    + sec(__( 'Today', 'noodled' ), b.today, 'today')
    + sec(__( 'Upcoming', 'noodled' ), b.upcoming)
    + sec(__( 'No date', 'noodled' ), b.someday);
  if (done.length) {
    html += `<details class="agenda-sec"><summary class="agenda-head">${esc(__( 'Completed', 'noodled' ))} <span>${done.length}</span></summary>${done.map(agendaTaskRow).join('')}</details>`;
  }
  if (!tasks.length) {
    html = `<div style="padding:32px 20px;text-align:center;color:var(--text-muted);font-size:13px">${esc(__( 'No tasks yet. Add a checklist to any note and it shows up here.', 'noodled' ))}</div>`;
  }
  list.innerHTML = html;
}
async function toggleAgendaTask(noteId, idx, el) {
  if (el) el.disabled = true;
  const r = await api.toggle_task(noteId, idx).catch(() => null);
  const t = (_agendaTasks || []).find(x => x.note_id === noteId && x.idx === idx);
  if (t) t.done = !t.done;
  adoptMtime(r);
  if (r && !r.error && activeNote && activeNote.id === noteId) { activeNote.body = r.body; renderContent(); }
  renderAgenda();
}

// ── Smart notebooks / saved searches ──
let _activeSmart = null;
function renderSmartNotebooks() {
  const el = document.getElementById('smartList');
  if (!el) return;
  const sns = config.smart_notebooks || [];
  el.innerHTML = sns.map((sn, i) =>
    `<div class="nb-item smart-item${_activeSmart === i ? ' active' : ''}" role="button" tabindex="0" aria-label="${escAttr(sn.name)}" onclick="showSmartNotebook(${i})" oncontextmenu="event.preventDefault();deleteSmartNotebook(${i})" onkeydown="if(event.key==='Enter')showSmartNotebook(${i})">
      <span class="nb-name">${icon('filter')} ${esc(sn.name)}</span>
    </div>`).join('')
    + `<div class="nb-item smart-add" role="button" tabindex="0" onclick="createSmartNotebook()" onkeydown="if(event.key==='Enter')createSmartNotebook()" aria-label="${escAttr(__( 'New smart notebook', 'noodled' ))}"><span class="nb-name" style="color:var(--text-muted)">+ ${esc(__( 'Smart notebook', 'noodled' ))}</span></div>`;
}
// Match a note against a saved query: free text + key:value tokens
// (has:task|open|file, source:x, notebook:x, tag:x, modified:Nd, created:Nd).
function matchSmartQuery(note, q) {
  const parsed = parseSearchQuery((q || '').trim());
  if (!matchFilters(note, parsed.filters)) return false;
  const free = parsed.free.toLowerCase().split(/\s+/).filter(Boolean);
  if (free.length) {
    const hay = ((note.title || '') + ' ' + (note.preview || '') + ' ' + (note.body || '')).toLowerCase();
    if (!free.every(w => hay.includes(w))) return false;
  }
  return true;
}
async function showSmartNotebook(i) {
  const sn = (config.smart_notebooks || [])[i];
  if (!sn) return;
  viewingTrash = false; viewingStarred = false; viewingTasks = false; activeNotebook = null;
  _activeSmart = i;
  let all = [];
  try { all = await api.get_notes(null); } catch (e) {}
  try {
    const rows = await api.get_bodies(); const byId = {};
    (rows || []).forEach(r => { byId[r.id] = r.body; });
    (all || []).forEach(n => { if (byId[n.id] != null) n.body = byId[n.id]; });
  } catch (e) {}
  notes = (all || []).filter(n => matchSmartQuery(n, sn.query));
  filterNotes();
  renderNotebooks();
}
function createSmartNotebook() {
  const el = document.getElementById('modalContainer');
  const inStyle = 'width:100%;padding:9px 11px;border:1px solid var(--border);border-radius:8px;background:var(--bg-input,#252530);color:var(--text);font-size:16px;box-sizing:border-box';
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this)document.getElementById('modalContainer').innerHTML=''">
    <div class="modal">
      <h2>${esc(__( 'New smart notebook', 'noodled' ))}</h2>
      <label for="snName" style="display:block;font-size:12px;color:var(--text-muted);margin-bottom:4px">${esc(__( 'Name', 'noodled' ))}</label>
      <input id="snName" style="${inStyle};margin-bottom:10px" placeholder="${escAttr(__( 'e.g. Open tasks', 'noodled' ))}">
      <label for="snQuery" style="display:block;font-size:12px;color:var(--text-muted);margin-bottom:4px">${esc(__( 'Query', 'noodled' ))}</label>
      <input id="snQuery" style="${inStyle};margin-bottom:6px" placeholder="${escAttr(__( 'e.g. has:open tag:work modified:7d', 'noodled' ))}">
      <div style="font-size:11px;color:var(--text-muted);margin-bottom:12px;line-height:1.5">${esc(__( 'Tokens: has:task / has:open / has:file, tag:x, source:x, notebook:x, modified:Nd, created:Nd, plus any free text.', 'noodled' ))}</div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Cancel', 'noodled' ))}</button>
        <button class="btn btn-sm btn-accent" onclick="saveSmartNotebook()">${esc(__( 'Create', 'noodled' ))}</button>
      </div>
    </div></div>`;
}
async function saveSmartNotebook() {
  const name = (document.getElementById('snName')?.value || '').trim();
  const query = (document.getElementById('snQuery')?.value || '').trim();
  if (!name || !query) { showToast(__( 'Give it a name and a query', 'noodled' )); return; }
  config.smart_notebooks = config.smart_notebooks || [];
  config.smart_notebooks.push({ name, query });
  await api.set_config('smart_notebooks', config.smart_notebooks).catch(() => {});
  document.getElementById('modalContainer').innerHTML = '';
  renderSmartNotebooks();
  showSmartNotebook(config.smart_notebooks.length - 1);
}
async function deleteSmartNotebook(i) {
  const sns = config.smart_notebooks || [];
  if (!sns[i]) return;
  const ok = await showConfirm(sprintf( /* translators: %s: smart notebook name */ __( 'Delete smart notebook "%s"?', 'noodled' ), sns[i].name ));
  if (!ok) return;
  sns.splice(i, 1);
  config.smart_notebooks = sns;
  await api.set_config('smart_notebooks', sns).catch(() => {});
  if (_activeSmart === i) { _activeSmart = null; selectNotebook(null); }
  else renderSmartNotebooks();
}

// ── Link graph (wiki-link map of notes) ──
async function showGraph() {
  let all = [], bodies = [];
  try { all = await api.get_notes(null); } catch (e) {}
  try { bodies = await api.get_bodies(); } catch (e) {}
  const byId = {}; (bodies || []).forEach(r => { byId[r.id] = r.body; });
  const titleToId = {}; (all || []).forEach(n => { titleToId[(n.title || '').toLowerCase()] = n.id; });
  const edges = [], deg = {};
  (all || []).forEach(n => {
    const body = byId[n.id] || n.body || '';
    const seen = new Set();
    const re = /\[\[([^\]\|]+)(?:\|[^\]]+)?\]\]/g; let m;
    while ((m = re.exec(body))) {
      const tid = titleToId[m[1].trim().toLowerCase()];
      if (tid && tid !== n.id && !seen.has(tid)) {
        seen.add(tid); edges.push({ s: n.id, t: tid });
        deg[n.id] = (deg[n.id] || 0) + 1; deg[tid] = (deg[tid] || 0) + 1;
      }
    }
  });
  let nodes = (all || []).map(n => ({ id: n.id, title: n.title || __( 'Untitled', 'noodled' ), deg: deg[n.id] || 0 }))
    .filter(n => n.deg > 0)
    .sort((a, b) => b.deg - a.deg);
  let dropped = 0; const CAP = 120;
  if (nodes.length > CAP) { dropped = nodes.length - CAP; nodes = nodes.slice(0, CAP); }
  const keep = new Set(nodes.map(n => n.id));
  renderGraph(nodes, edges.filter(e => keep.has(e.s) && keep.has(e.t)), dropped);
}
function layoutGraph(nodes, edges, w, h) {
  const k = Math.sqrt((w * h) / Math.max(1, nodes.length)) * 0.6;
  const idx = {}; nodes.forEach((n, i) => { idx[n.id] = i; const a = i / nodes.length * Math.PI * 2; n.x = w / 2 + Math.cos(a) * w * 0.32; n.y = h / 2 + Math.sin(a) * h * 0.32; });
  for (let iter = 0; iter < 120; iter++) {
    const disp = nodes.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      let dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y; const d = Math.hypot(dx, dy) || 0.01;
      const f = k * k / d, ux = dx / d, uy = dy / d;
      disp[i].x += ux * f; disp[i].y += uy * f; disp[j].x -= ux * f; disp[j].y -= uy * f;
    }
    edges.forEach(e => {
      const a = idx[e.s], b = idx[e.t]; if (a == null || b == null) return;
      let dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y; const d = Math.hypot(dx, dy) || 0.01;
      const f = d * d / k, ux = dx / d, uy = dy / d;
      disp[a].x -= ux * f; disp[a].y -= uy * f; disp[b].x += ux * f; disp[b].y += uy * f;
    });
    const temp = (1 - iter / 120) * (w * 0.06);
    nodes.forEach((n, i) => {
      const dl = Math.hypot(disp[i].x, disp[i].y) || 0.01;
      n.x += disp[i].x / dl * Math.min(dl, temp); n.y += disp[i].y / dl * Math.min(dl, temp);
      n.x = Math.max(24, Math.min(w - 24, n.x)); n.y = Math.max(24, Math.min(h - 24, n.y));
    });
  }
}
function renderGraph(nodes, edges, dropped) {
  const W = 800, H = 600;
  const el = document.getElementById('modalContainer');
  if (!nodes.length) {
    el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this)document.getElementById('modalContainer').innerHTML=''"><div class="modal modal-sm"><h2>${esc(__( 'Link graph', 'noodled' ))}</h2><p style="font-size:13px;color:var(--text-muted)">${esc(__( 'No links between notes yet. Connect notes with [[wiki-links]] and they will appear here.', 'noodled' ))}</p><div class="modal-buttons"><button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button></div></div></div>`;
    return;
  }
  layoutGraph(nodes, edges, W, H);
  const idx = {}; nodes.forEach((n, i) => { idx[n.id] = i; });
  const lines = edges.map(e => { const a = nodes[idx[e.s]], b = nodes[idx[e.t]]; return `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" class="graph-edge"/>`; }).join('');
  const circles = nodes.map(n => {
    const r = 4 + Math.min(8, n.deg);
    const active = activeNote && activeNote.id === n.id;
    const open = `document.getElementById('modalContainer').innerHTML='';selectNote(${n.id})`;
    return `<g class="graph-node${active ? ' active' : ''}" tabindex="0" role="button" aria-label="${escAttr(n.title)}" onclick="${open}" onkeydown="if(event.key==='Enter'){${open};}"><circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${r}"/><text x="${n.x.toFixed(1)}" y="${(n.y - r - 3).toFixed(1)}">${esc(n.title.slice(0, 24))}</text></g>`;
  }).join('');
  /* translators: 1: number shown, 2: number hidden */
  const note = dropped ? `<div style="font-size:11px;color:var(--text-muted);text-align:center;margin-top:6px">${esc(sprintf( __( 'Showing the %1$d most-linked notes (%2$d more hidden).', 'noodled' ), nodes.length, dropped ))}</div>` : '';
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this)document.getElementById('modalContainer').innerHTML=''">
    <div class="modal graph-modal">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <h2 style="margin:0;font-size:15px">${esc(__( 'Link graph', 'noodled' ))}</h2>
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''" aria-label="${escAttr(__( 'Close', 'noodled' ))}"><span aria-hidden="true">&times;</span></button>
      </div>
      <svg class="graph-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escAttr(__( 'Note link graph', 'noodled' ))}">${lines}${circles}</svg>
      ${note}
    </div></div>`;
}

// ── Duplicate note ──
async function duplicateNote(noteId) {
  const note = await api.get_note(null, noteId);
  if (!note) return;
  /* translators: %s is the original note title */
  const newNote = await api.create_note(note.notebook, sprintf( __( '%s (copy)', 'noodled' ), note.title ), note.body);
  await loadNotebooks();
  await loadNotes();
  if (newNote && !newNote.error) {
    selectNote(newNote.id);
    showToast(__( 'Duplicated', 'noodled' ));
  }
}

// ── Export note as HTML ──
function exportNote() {
  if (!activeNote) return;
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${esc(activeNote.title)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;line-height:1.7;color:#333}
h1,h2,h3{color:#111}code{background:#f4f4f4;padding:2px 5px;border-radius:3px}
pre{background:#f4f4f4;padding:16px;border-radius:6px;overflow-x:auto}
blockquote{border-left:3px solid #3b82f6;padding-left:12px;color:#666;margin:1em 0}
img{max-width:100%}hr{border:none;border-top:1px solid #ddd;margin:2em 0}</style></head>
<body><h1>${esc(activeNote.title)}</h1>${renderMarkdown(activeNote.body)}</body></html>`;
  const blob = new Blob([html], { type: 'text/html' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (activeNote.title || 'note') + '.html';
  a.click();
  URL.revokeObjectURL(a.href);
  showToast(__( 'Exported', 'noodled' ));
}

// ── Reading mode ──
function toggleReadingMode() {
  readingMode = !readingMode;
  document.body.classList.toggle('reading-mode', readingMode);
  if (readingMode) {
    const el = document.getElementById('noteBody');
    if (el) el.contentEditable = 'false';
  } else {
    const el = document.getElementById('noteBody');
    if (el) el.contentEditable = 'true';
  }
}

// ── Auto-link URLs on paste ──
// Per-column table alignment helpers (shared by the renderer, the serializer,
// and table paste). A GFM separator cell of ":--"/":-:"/"--:" maps to a CSS
// text-align that round-trips through tableToMd.
function parseTableAligns(sep) {
  return sep.split('|').filter((_, j, a) => j > 0 && j < a.length - 1).map(c => {
    c = c.trim(); const l = c.startsWith(':'), r = c.endsWith(':');
    return (l && r) ? 'center' : r ? 'right' : l ? 'left' : '';
  });
}
function alignAttr(a) { return a ? ` style="text-align:${a}"` : ''; }
// Build a real <table> from a pasted TSV (Sheets/Excel) or markdown table, or
// null if the clipboard text isn't tabular. Conservative on purpose so normal
// multi-line pastes are never hijacked.
function tableFromPaste(text) {
  const lines = (text || '').replace(/\r/g, '').split('\n').filter(l => l.trim() !== '');
  if (lines.length < 2) return null;
  let rows, aligns = [];
  const isMdSep = /^\|?[\s:|-]+\|?$/.test(lines[1].trim()) && lines[1].includes('-');
  if (lines.every(l => l.includes('|')) && isMdSep) {
    const split = ln => ln.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
    aligns = parseTableAligns(lines[1].trim());
    rows = [split(lines[0]), ...lines.slice(2).map(split)];
  } else if (lines.every(l => l.includes('\t'))) {
    rows = lines.map(l => l.split('\t').map(c => c.trim()));
  } else {
    return null;
  }
  const cols = Math.max(...rows.map(r => r.length));
  if (cols < 2 || rows.length < 2) return null;
  const pad = r => { const a = r.slice(); while (a.length < cols) a.push(''); return a; };
  const th = (t, k) => `<th scope="col"${alignAttr(aligns[k])}>${esc(t || '')}</th>`;
  const td = (t, k) => `<td${alignAttr(aligns[k])}>${esc(t || '')}</td>`;
  let html = '<table><thead><tr>' + pad(rows[0]).map(th).join('') + '</tr></thead><tbody>';
  for (let r = 1; r < rows.length; r++) html += '<tr>' + pad(rows[r]).map(td).join('') + '</tr>';
  return html + '</tbody></table>';
}

document.addEventListener('paste', e => {
  const el = document.getElementById('noteBody');
  if (!el || document.activeElement !== el) return;
  const text = (e.clipboardData || window.clipboardData).getData('text');
  // Tabular paste → a real, editable table (round-trips via tableToMd on save).
  const tbl = tableFromPaste(text);
  if (tbl) { e.preventDefault(); document.execCommand('insertHTML', false, tbl); schedSave(); return; }
  if (/^https?:\/\/\S+$/.test(text.trim())) {
    e.preventDefault();
    const url = text.trim();
    document.execCommand('insertHTML', false, `<a href="${escAttr(url)}" target="_blank" rel="noopener noreferrer" title="${escAttr(__( 'Opens in a new tab', 'noodled' ))}">${esc(url)}</a>`);
    schedSave();
    return;
  }
  // Image paste from clipboard
  const items = e.clipboardData?.items;
  if (!items || !activeNote) return;
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      e.preventDefault();
      const file = item.getAsFile();
      if (file) {
        const name = 'paste-' + Date.now() + '.' + (file.type.split('/')[1] || 'png');
        const renamed = new File([file], name, { type: file.type });
        attachFile(renamed);
      }
      return;
    }
  }
});

// ── Note version history (durable, server-side revisions) ──
async function showHistory() {
  if (!activeNote) return;
  if (noteIsLocked(activeNote.body)) { showToast(__( 'Version history is not shown for locked notes', 'noodled' )); return; }
  let history = [];
  try { history = await api.get_revisions(activeNote.id); } catch (e) {}
  if (!Array.isArray(history)) history = [];
  activeNote._history = history;
  if (!history.length) { showToast(__( 'No earlier versions yet', 'noodled' )); return; }
  // Why each version was saved (the server's revision reason).
  const reasons = {
    edit: __( 'Edited', 'noodled' ), sync: __( 'Before GitHub sync', 'noodled' ), move: __( 'Before move', 'noodled' ),
    restore: __( 'Before restore', 'noodled' ), conflict: __( 'Before overwrite', 'noodled' ), ai: __( 'Before AI summary', 'noodled' ),
  };
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal">
      <h2>${esc(__( 'Note History', 'noodled' ))}</h2>
      <div style="max-height:300px;overflow-y:auto">
        ${history.map((h, i) => `<div class="history-item" role="button" tabindex="0" onclick="showHistoryDiff(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();showHistoryDiff(${i});}" style="padding:10px;cursor:pointer;border-bottom:1px solid var(--border)">
          <div style="font-size:12px;color:var(--text-muted)">${relativeTime(h.time)}${reasons[h.reason] ? ' · ' + esc(reasons[h.reason]) : ''} · ${esc(h.title || '')} <span style="float:right;color:var(--accent)">${esc(__( 'View changes', 'noodled' ))} &rsaquo;</span></div>
          <div style="font-size:11px;color:var(--text);margin-top:4px">${esc((h.body || '').substring(0, 100))}...</div>
        </div>`).join('')}
      </div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button>
      </div>
    </div>
  </div>`;
}

async function restoreHistory(index) {
  if (!activeNote) return;
  const history = activeNote._history || [];
  const h = history[index];
  if (!h) return;
  try {
    await doSave(); // flush pending edits so they are snapshotted before the restore
    if (_conflictOpen) return; // that flush raised a conflict; let the user settle it first
    // Save the exact revision text (no editor round trip); the server snapshots first.
    const r = await saveOpenNote(activeNote, h.title, h.body, { snapshot: true });
    if (r && r.conflict) return;
    if (!r || r.error) { showToast(__( 'Could not restore this version', 'noodled' )); return; }
    document.getElementById('modalContainer').innerHTML = '';
    await loadNotes(); renderContent();
    showToast(__( 'Restored from history', 'noodled' ));
  } catch (e) { showToast(__( 'Could not restore this version', 'noodled' )); }
}

// ── Line-level diff (LCS) between a historical version and the current note ──
function lineDiff(oldStr, newStr) {
  const a = (oldStr || '').split('\n'), b = (newStr || '').split('\n');
  const n = a.length, m = b.length;
  // Guard the O(n*m) table for very large notes.
  if (n > 600 || m > 600) {
    const out = [];
    a.forEach(l => { if (!b.includes(l)) out.push(['del', l]); });
    b.forEach(l => out.push([a.includes(l) ? 'ctx' : 'add', l]));
    return out;
  }
  const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const rows = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { rows.push(['ctx', a[i]]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { rows.push(['del', a[i]]); i++; }
    else { rows.push(['add', b[j]]); j++; }
  }
  while (i < n) rows.push(['del', a[i++]]);
  while (j < m) rows.push(['add', b[j++]]);
  return rows;
}

function showHistoryDiff(index) {
  if (!activeNote) return;
  const h = (activeNote._history || [])[index];
  if (!h) return;
  const rows = lineDiff(h.body, activeNote.body);
  const adds = rows.filter(r => r[0] === 'add').length;
  const dels = rows.filter(r => r[0] === 'del').length;
  const sym = t => t === 'add' ? '+' : t === 'del' ? '−' : ' ';
  const diffHtml = rows.length
    ? rows.map(([t, txt]) => `<div class="diff-line diff-${t}"><span class="diff-sym" aria-hidden="true">${sym(t)}</span>${esc(txt) || '&nbsp;'}</div>`).join('')
    : `<div class="diff-line diff-ctx">${esc(__( 'No differences.', 'noodled' ))}</div>`;
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal modal-lg">
      <h2>${esc(__( 'Changes since this version', 'noodled' ))}</h2>
      <div style="font-size:12px;color:var(--text-muted);margin:-4px 0 10px">${relativeTime(h.time)} &middot; <span style="color:var(--green,#34d399)">+${adds}</span> / <span style="color:var(--red,#f87171)">&minus;${dels}</span></div>
      <div class="diff-view">${diffHtml}</div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="showHistory()">${esc(__( 'Back', 'noodled' ))}</button>
        <button class="btn btn-sm btn-accent" onclick="restoreHistory(${index})">${esc(__( 'Restore this version', 'noodled' ))}</button>
      </div>
    </div>
  </div>`;
}

// ── Lightweight table editor (operates on the rendered contenteditable table) ──
let _tblCell = null;
function setupTableEditing() {
  if (window._tblBound) return; window._tblBound = true;
  document.addEventListener('click', e => {
    const cell = e.target.closest('#noteBody td, #noteBody th');
    if (cell) { _tblCell = cell; showTableTools(cell); }
    else if (!e.target.closest('#tableTools')) hideTableTools();
  });
  // Keyboard path (the floating toolbar is mouse-only): Alt+Shift+Arrows operate
  // on the table cell holding the caret, so keyboard users can edit tables too.
  document.addEventListener('keydown', e => {
    if (!e.altKey || !e.shiftKey) return;
    const act = { ArrowDown: 'row+', ArrowRight: 'col+', ArrowUp: 'row-', ArrowLeft: 'col-' }[e.key];
    if (!act) return;
    const sel = window.getSelection();
    const anchor = sel && sel.anchorNode;
    const node = anchor ? (anchor.nodeType === 1 ? anchor : anchor.parentElement) : null;
    const cell = node && node.closest ? node.closest('#noteBody td, #noteBody th') : null;
    if (!cell) return;
    e.preventDefault();
    _tblCell = cell;
    tableAct(act);
  });
  // Keyboard users never fire the mouse "click" path, so reveal the toolbar
  // whenever the caret lands in a table cell (its buttons' tooltips document the
  // Alt+Shift+Arrow shortcuts, giving a discoverable keyboard entry point).
  document.addEventListener('selectionchange', () => {
    const ed = document.getElementById('noteBody');
    const sel = window.getSelection();
    if (!ed || !sel || !sel.isCollapsed || !sel.anchorNode || !ed.contains(sel.anchorNode)) return;
    const node = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
    const cell = node && node.closest ? node.closest('#noteBody td, #noteBody th') : null;
    if (cell) { _tblCell = cell; showTableTools(cell); }
    else { const b = document.getElementById('tableTools'); if (b && b.style.display !== 'none') hideTableTools(); }
  });
  window.addEventListener('scroll', hideTableTools, true);
}
function showTableTools(cell) {
  const table = cell.closest('table'); if (!table) return;
  let bar = document.getElementById('tableTools');
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'tableTools'; bar.className = 'table-tools';
    bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', __( 'Table editing — Alt+Shift+Arrow keys add or remove rows and columns', 'noodled' ));
    bar.innerHTML =
      `<button type="button" data-act="row+" title="${escAttr(__( 'Add row (Alt+Shift+Down)', 'noodled' ))}" aria-label="${escAttr(__( 'Add row', 'noodled' ))}">+ ${esc(__( 'Row', 'noodled' ))}</button>` +
      `<button type="button" data-act="col+" title="${escAttr(__( 'Add column (Alt+Shift+Right)', 'noodled' ))}" aria-label="${escAttr(__( 'Add column', 'noodled' ))}">+ ${esc(__( 'Col', 'noodled' ))}</button>` +
      `<button type="button" data-act="row-" title="${escAttr(__( 'Delete row (Alt+Shift+Up)', 'noodled' ))}" aria-label="${escAttr(__( 'Delete row', 'noodled' ))}">&minus; ${esc(__( 'Row', 'noodled' ))}</button>` +
      `<button type="button" data-act="col-" title="${escAttr(__( 'Delete column (Alt+Shift+Left)', 'noodled' ))}" aria-label="${escAttr(__( 'Delete column', 'noodled' ))}">&minus; ${esc(__( 'Col', 'noodled' ))}</button>`;
    bar.addEventListener('mousedown', e => e.preventDefault()); // keep the caret in the cell
    bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) tableAct(b.dataset.act); });
    document.body.appendChild(bar);
  }
  const r = table.getBoundingClientRect();
  bar.style.display = 'flex';
  bar.style.left = Math.round(r.left + window.scrollX) + 'px';
  bar.style.top = Math.round(r.top + window.scrollY - 40) + 'px';
}
function hideTableTools() { const b = document.getElementById('tableTools'); if (b) b.style.display = 'none'; }
function tableAct(act) {
  const ed = document.getElementById('noteBody');
  if (!_tblCell || !ed || !ed.contains(_tblCell)) { hideTableTools(); return; }
  const cell = _tblCell, tr = cell.parentElement, table = cell.closest('table');
  const colIdx = [...tr.children].indexOf(cell);
  const allRows = [...table.querySelectorAll('tr')];
  if (act === 'row+') {
    const nr = document.createElement('tr');
    for (let i = 0; i < tr.children.length; i++) { const td = document.createElement('td'); td.innerHTML = '<br>'; nr.appendChild(td); }
    let tbody = table.tBodies[0]; if (!tbody) { tbody = document.createElement('tbody'); table.appendChild(tbody); }
    if (tr.parentElement === tbody) tr.after(nr); else tbody.insertBefore(nr, tbody.firstChild);
  } else if (act === 'col+') {
    allRows.forEach(row => {
      const head = row.parentElement.tagName === 'THEAD';
      const c = document.createElement(head ? 'th' : 'td');
      if (head) { c.setAttribute('scope', 'col'); c.textContent = __( 'Column', 'noodled' ); } else c.innerHTML = '<br>';
      const ref = row.children[colIdx];
      if (ref) ref.after(c); else row.appendChild(c);
    });
  } else if (act === 'row-') {
    if (tr.parentElement.tagName === 'THEAD') { showToast(__( 'Keep the header row', 'noodled' )); return; }
    if (allRows.length <= 2) { showToast(__( 'A table needs at least one body row', 'noodled' )); return; }
    tr.remove();
  } else if (act === 'col-') {
    if (tr.children.length <= 1) { showToast(__( 'A table needs at least one column', 'noodled' )); return; }
    allRows.forEach(row => { if (row.children[colIdx]) row.children[colIdx].remove(); });
  }
  hideTableTools();
  schedSave();
}

// ── Base64url helpers (passkeys) ──────────────────────────────
function urlB64ToBytes(base64) {
  const pad = '='.repeat((4 - base64.length % 4) % 4);
  const b64 = (base64 + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64), arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

// ── Passkeys (WebAuthn): one-tap biometric sign-in for returning visits ──────
function bufToB64u(buf) {
  let s = ''; const b = new Uint8Array(buf);
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
// Register a passkey for the signed-in user (called from the menu).
async function registerPasskey() {
  if (!window.PublicKeyCredential) { showToast(__( 'Passkeys are not supported on this device.', 'noodled' )); return; }
  try {
    showToast(__( 'Follow your device prompt…', 'noodled' ));
    const opts = await api._fetch('/auth/passkey/register-options', { method: 'POST', body: '{}' });
    if (!opts || opts.error) { showToast((opts && opts.error) || __( 'Could not start passkey setup.', 'noodled' )); return; }
    opts.challenge = urlB64ToBytes(opts.challenge);
    opts.user.id = urlB64ToBytes(opts.user.id);
    (opts.excludeCredentials || []).forEach(c => { c.id = urlB64ToBytes(c.id); });
    const cred = await navigator.credentials.create({ publicKey: opts });
    const out = {
      id: cred.id,
      clientDataJSON: bufToB64u(cred.response.clientDataJSON),
      attestationObject: bufToB64u(cred.response.attestationObject),
      label: (navigator.platform || '') + ' ' + (/iPhone|iPad|Android/.test(navigator.userAgent) ? 'phone' : 'device'),
    };
    const r = await api._fetch('/auth/passkey/register', { method: 'POST', body: JSON.stringify(out) });
    showToast(r && r.success ? __( 'Passkey saved. Next time, just tap to sign in.', 'noodled' ) : ((r && r.error) || __( 'Passkey setup failed.', 'noodled' )));
  } catch (e) {
    if (e && e.name === 'NotAllowedError') showToast(__( 'Passkey setup cancelled.', 'noodled' ));
    else showToast(__( 'Passkey setup failed.', 'noodled' ));
  }
}
function onSwMessage(e) {
  if (!e.data) return;
  // The service worker flushed queued edits in the background (#4): re-sync the
  // in-memory queue from IndexedDB, refresh the list, and confirm.
  if (e.data.type === 'noodled-synced') {
    (e.data.saved || []).forEach(s => adoptReplayed(s.note, s.item));
    idb.get('meta', 'queue::' + userScope()).then(rec => {
      saveQueue = (rec && Array.isArray(rec.items)) ? rec.items : [];
      // Keep the localStorage copy in step too: loadSaveQueue falls back to it when
      // the IndexedDB queue is empty, and a stale copy would replay saved edits.
      try { localStorage.setItem(SAVE_QUEUE_KEY, JSON.stringify(saveQueue)); } catch (e) {}
      updateOfflineBanner();
      loadNotes().then(renderNoteList).catch(() => {});
    }).catch(() => {});
  }
}

// ── Bulk select mode ──
function toggleBulkMode() {
  bulkMode = !bulkMode;
  bulkSelected.clear();
  renderNoteList();
  const bar = document.getElementById('bulkBar');
  if (bar) bar.classList.toggle('show', bulkMode);
}

function toggleBulkSelect(noteId, e) {
  if (e) e.stopPropagation();
  if (bulkSelected.has(noteId)) bulkSelected.delete(noteId);
  else bulkSelected.add(noteId);
  renderNoteList();
  const countEl = document.getElementById('bulkCount');
  if (countEl) countEl.textContent = bulkSelected.size;
}

async function bulkDelete() {
  if (!bulkSelected.size) return;
  /* translators: %d is the number of notes selected for deletion */
  if (!(await showConfirm(sprintf( _n( 'Delete %d note?', 'Delete %d notes?', bulkSelected.size, 'noodled' ), bulkSelected.size ), { danger: true, okLabel: __( 'Delete', 'noodled' ) }))) return;
  for (const id of bulkSelected) {
    const note = notes.find(n => n.id === id);
    if (note) await api.delete_note(note.notebook, id);
  }
  bulkSelected.clear();
  toggleBulkMode();
  await loadNotebooks();
  await loadNotes();
  updateTrashCount();
  showToast(__( 'Deleted', 'noodled' ));
}

// Pick an existing writable notebook from a list (free-text prompts let a typo
// silently scatter notes into a brand-new notebook).
function showNotebookPicker(title) {
  return new Promise(resolve => {
    const el = document.getElementById('modalContainer');
    el.innerHTML = `<div class="modal-overlay"><div class="modal modal-sm"><h2>${esc(title)}</h2>
      <div style="max-height:300px;overflow-y:auto" id="nbPickList"></div>
      <div class="modal-buttons"><button class="btn btn-sm" id="nbPickCancel">${esc(__( 'Cancel', 'noodled' ))}</button></div>
    </div></div>`;
    const done = v => { el.innerHTML = ''; resolve(v); };
    const list = el.querySelector('#nbPickList');
    notebooks.filter(nb => nb.access !== 'read').forEach(nb => {
      const div = document.createElement('div');
      div.className = 'template-item';
      div.setAttribute('role', 'button');
      div.setAttribute('tabindex', '0');
      div.textContent = nb.label || nb.name;
      div.addEventListener('click', () => done(nb.name));
      div.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); done(nb.name); } });
      list.appendChild(div);
    });
    el.querySelector('.modal-overlay').addEventListener('click', e => { if (e.target === e.currentTarget) done(null); });
    el.querySelector('#nbPickCancel').addEventListener('click', () => done(null));
  });
}

async function bulkMove() {
  if (!bulkSelected.size) return;
  /* translators: %d is the number of selected notes */
  const target = await showNotebookPicker(sprintf( _n( 'Move %d note to…', 'Move %d notes to…', bulkSelected.size, 'noodled' ), bulkSelected.size ));
  if (!target) return;
  for (const id of bulkSelected) {
    const note = notes.find(n => n.id === id);
    if (note) adoptMtime(await api.move_note(note.notebook, id, target));
  }
  bulkSelected.clear();
  toggleBulkMode();
  await loadNotebooks();
  await loadNotes();
  /* translators: %s is the destination notebook name */
  showToast(sprintf( __( 'Moved to %s', 'noodled' ), target ));
}

// ── Notebook drag reorder ──
function setupNotebookDrag() {
  const list = document.getElementById('nbList');
  if (!list) return;
  let dragEl = null;
  list.querySelectorAll('.nb-item').forEach(item => {
    item.setAttribute('draggable', 'true');
    item.addEventListener('dragstart', e => {
      dragEl = item;
      item.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    item.addEventListener('dragend', () => {
      item.classList.remove('dragging');
      dragEl = null;
      // Save new order
      const items = list.querySelectorAll('.nb-item');
      const order = Array.from(items).map(el => {
        const nameEl = el.querySelector('.nb-name');
        if (!nameEl) return '';
        // Get only the first text node to avoid shared/read-only icon text
        const textNode = Array.from(nameEl.childNodes).find(n => n.nodeType === 3);
        return textNode ? textNode.textContent.trim() : nameEl.textContent.trim();
      });
      api.set_config('notebook_order', order).catch(() => {});
      config.notebook_order = order;
    });
    item.addEventListener('dragover', e => {
      e.preventDefault();
      if (!dragEl || dragEl === item) return;
      const rect = item.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      if (e.clientY < mid) list.insertBefore(dragEl, item);
      else list.insertBefore(dragEl, item.nextSibling);
    });
  });
}

// ── Word count goal ──
async function setWordGoal() {
  if (!activeNote) return;
  const goals = config.word_goals || {};
  const current = goals[activeNote.id] || '';
  const goal = await showPrompt(__( 'Word Count Goal', 'noodled' ), __( 'Target words:', 'noodled' ), current.toString());
  if (goal === null) return;
  activeNote.wordGoal = parseInt(goal) || 0;
  if (activeNote.wordGoal > 0) goals[activeNote.id] = activeNote.wordGoal;
  else delete goals[activeNote.id];
  config.word_goals = goals;
  api.set_config('word_goals', goals).catch(() => {});
  updateWordCount();
}

// ── Tag system ──
// Show every note with this tag, across all notebooks.
async function filterByTag(tag) {
  await selectNotebook(null);
  // On the phone the open note covers the list: go back to it to show the results.
  document.querySelector('.col-content')?.classList.remove('open');
  const inp = document.getElementById('searchInput');
  if (inp) inp.value = 'tag:' + tag;
  onSearch();
}

// Tag -> number of notes using it. The title index carries server-derived tags
// for every note in every notebook; before it loads, scan the loaded bodies.
function tagCounts() {
  const counts = {};
  const add = list => list.forEach(t => { counts[t] = (counts[t] || 0) + 1; });
  if (Array.isArray(noteIndex)) noteIndex.forEach(n => add(n.tags || []));
  else notes.forEach(n => add([...new Set(((n.body || '').match(/(^|\s)#([a-zA-Z][\w-]*)/g) || []).map(m => m.trim().substring(1)))]));
  return counts;
}

function getAllTags() {
  return Object.keys(tagCounts()).sort();
}

async function showTagCloud() {
  if (!Array.isArray(noteIndex)) await ensureBodies(); // no index yet: tags come from the bodies
  const tags = getAllTags();
  if (!tags.length) { showToast(__( 'No tags found', 'noodled' )); return; }
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal modal-sm"><h2>${esc(__( 'Tags', 'noodled' ))}</h2>
      <div style="display:flex;flex-wrap:wrap;gap:8px;max-height:300px;overflow-y:auto">
        ${tags.map(t => `<span class="tag-chip" role="button" tabindex="0" aria-label="${escAttr(sprintf( /* translators: %s is the tag name */ __( 'Filter by tag %s', 'noodled' ), t ))}" onclick="document.getElementById('modalContainer').innerHTML=''; filterByTag('${t}')">#${esc(t)}</span>`).join('')}
      </div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button>
      </div>
    </div>
  </div>`;
}

// ── Note templates ──
const defaultTemplates = [
  { name: __( 'Meeting Notes', 'noodled' ), body: __( '## Meeting Notes\n\n**Date:** \n**Attendees:** \n\n### Agenda\n- \n\n### Action Items\n- [ ] \n\n### Notes\n', 'noodled' ) },
  { name: __( 'Journal Entry', 'noodled' ), body: '## ' + new Date().toLocaleDateString(undefined, {weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) + __( '\n\n### Gratitude\n- \n\n### Today\n\n\n### Reflection\n', 'noodled' ) },
  { name: __( 'Project Plan', 'noodled' ), body: __( '## Project: \n\n### Goal\n\n\n### Tasks\n- [ ] \n- [ ] \n- [ ] \n\n### Timeline\n\n| Phase | Start | End |\n|-------|-------|-----|\n| Planning | | |\n| Execution | | |\n| Review | | |\n\n### Notes\n', 'noodled' ) },
  { name: __( 'Quick List', 'noodled' ), body: __( '## List\n\n- [ ] \n- [ ] \n- [ ] \n', 'noodled' ) },
];

function showTemplates() {
  const templates = config.templates || defaultTemplates;
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal modal-sm"><h2>${esc(__( 'New from Template', 'noodled' ))}</h2>
      <div style="max-height:300px;overflow-y:auto">
        ${templates.map((t, i) => `<div class="template-item" style="display:flex;align-items:center;gap:6px"><span style="flex:1" role="button" tabindex="0" aria-label="${escAttr(sprintf( /* translators: %s is the template name */ __( 'Create note from %s template', 'noodled' ), t.name ))}" onclick="createFromTemplate(${i})">${esc(t.name)}</span>${t.custom ? `<button class="btn btn-sm" title="${escAttr(__( 'Delete template', 'noodled' ))}" onclick="event.stopPropagation(); deleteTemplate(${i})" style="padding:2px 8px">${icon('x')}</button>` : ''}</div>`).join('')}
      </div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Cancel', 'noodled' ))}</button>
      </div>
    </div>
  </div>`;
}

async function createFromTemplate(index) {
  const templates = config.templates || defaultTemplates;
  const t = templates[index];
  if (!t) return;
  document.getElementById('modalContainer').innerHTML = '';
  const nb = activeNotebook || 'General';
  const note = await api.create_note(nb, t.name, t.body);
  await loadNotebooks();
  await loadNotes();
  if (note && !note.error) selectNote(note.id);
}

// ── Focus timer (Pomodoro) ──
let focusInterval = null;
let focusRemaining = 0;

function startFocusTimer(minutes = 25) {
  if (focusInterval) { clearInterval(focusInterval); focusInterval = null; }
  focusRemaining = minutes * 60;
  const el = document.getElementById('focusTimer');
  if (el) el.classList.add('show');
  updateFocusDisplay();
  focusInterval = setInterval(() => {
    focusRemaining--;
    updateFocusDisplay();
    if (focusRemaining <= 0) {
      clearInterval(focusInterval);
      focusInterval = null;
      showToast(__( 'Focus session complete!', 'noodled' ));
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      const el = document.getElementById('focusTimer');
      if (el) el.classList.remove('show');
    }
  }, 1000);
}

function stopFocusTimer() {
  if (focusInterval) { clearInterval(focusInterval); focusInterval = null; }
  const el = document.getElementById('focusTimer');
  if (el) el.classList.remove('show');
}

function updateFocusDisplay() {
  const el = document.getElementById('focusTime');
  if (!el) return;
  const m = Math.floor(focusRemaining / 60);
  const s = focusRemaining % 60;
  el.textContent = `${m}:${s.toString().padStart(2, '0')}`;
}

function showFocusOptions() {
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal modal-sm"><h2>${esc(__( 'Focus Timer', 'noodled' ))}</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''; startFocusTimer(15)">${esc(sprintf( /* translators: %d is the number of minutes */ __( '%d min', 'noodled' ), 15 ))}</button>
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''; startFocusTimer(25)">${esc(sprintf( /* translators: %d is the number of minutes */ __( '%d min', 'noodled' ), 25 ))}</button>
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''; startFocusTimer(45)">${esc(sprintf( /* translators: %d is the number of minutes */ __( '%d min', 'noodled' ), 45 ))}</button>
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''; startFocusTimer(60)">${esc(sprintf( /* translators: %d is the number of minutes */ __( '%d min', 'noodled' ), 60 ))}</button>
      </div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Cancel', 'noodled' ))}</button>
      </div>
    </div>
  </div>`;
}

// ── Quick capture ──
function toggleQuickCapture() {
  const el = document.getElementById('quickCapture');
  if (!el) return;
  el.classList.toggle('show');
  if (el.classList.contains('show')) {
    document.getElementById('qcInput')?.focus();
  }
}

async function submitQuickCapture() {
  const input = document.getElementById('qcInput');
  if (!input || !input.value.trim()) return;
  const text = input.value.trim();
  const nb = activeNotebook || 'General';
  const title = text.substring(0, 50);
  await api.create_note(nb, title, text);
  input.value = '';
  toggleQuickCapture();
  await loadNotebooks();
  await loadNotes();
  showToast(__( 'Captured!', 'noodled' ));
}

// ── Note linking graph ──
async function showLinkGraph() {
  await ensureBodies(); // wiki-links live in note bodies
  const links = {};
  const allNotes = notes;
  allNotes.forEach(n => {
    const matches = (n.body || '').match(/\[\[([^\]]+)\]\]/g) || [];
    links[n.title] = matches.map(m => m.slice(2, -2));
  });

  // Build adjacency display
  const connected = Object.entries(links).filter(([_, targets]) => targets.length > 0);
  const orphans = allNotes.filter(n => !links[n.title]?.length && !Object.values(links).flat().includes(n.title));

  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal"><h2>${esc(__( 'Note Links', 'noodled' ))}</h2>
      <div style="max-height:350px;overflow-y:auto;font-size:13px">
        ${connected.length ? connected.map(([title, targets]) =>
          `<div style="margin-bottom:12px"><strong>${esc(title)}</strong><div style="padding-left:16px;color:var(--text-muted)">${targets.map(t => {
            const found = allNotes.find(n => n.title.toLowerCase() === t.toLowerCase());
            return found ? `<a href="#" style="color:var(--accent)" onclick="event.preventDefault();document.getElementById('modalContainer').innerHTML='';selectNote(${found.id})">${esc(t)}</a>` : `<span style="color:var(--red)">${esc(t)}</span>`;
          }).join(', ')}</div></div>`
        ).join('') : '<div style="color:var(--text-muted)">' + esc(__( 'No wiki-links found. Use [[Note Title]] to link notes.', 'noodled' )) + '</div>'}
        ${orphans.length ? `<div style="margin-top:12px;border-top:1px solid var(--border);padding-top:8px"><div style="color:var(--text-muted);font-size:11px;margin-bottom:4px">${esc(sprintf( /* translators: %d is the number of unlinked notes */ _n( '%d unlinked note', '%d unlinked notes', orphans.length, 'noodled' ), orphans.length ))}</div></div>` : ''}
      </div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button>
      </div>
    </div>
  </div>`;
}

// ── Color-coded notes ──
const noteColors = ['', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
const noteColorNames = [__( 'None', 'noodled' ), __( 'Blue', 'noodled' ), __( 'Green', 'noodled' ), __( 'Yellow', 'noodled' ), __( 'Red', 'noodled' ), __( 'Purple', 'noodled' ), __( 'Pink', 'noodled' )];

function showColorPicker(noteId) {
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal"><h2>${esc(__( 'Note Color', 'noodled' ))}</h2>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        ${noteColors.map((c, i) => `<div role="button" tabindex="0" aria-label="${escAttr(noteColorNames[i])}" onclick="setNoteColor(${noteId},'${c}');document.getElementById('modalContainer').innerHTML='';" style="width:36px;height:36px;border-radius:50%;cursor:pointer;border:2px solid var(--border);${c ? 'background:' + c : 'background:var(--bg-input)'}" title="${escAttr(noteColorNames[i])}"></div>`).join('')}
      </div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Cancel', 'noodled' ))}</button>
      </div>
    </div>
  </div>`;
}

async function setNoteColor(noteId, color) {
  const colors = config.note_colors || {};
  if (color) colors[noteId] = color;
  else delete colors[noteId];
  config.note_colors = colors;
  api.set_config('note_colors', colors).catch(() => {});
  renderNoteList();
}

function getNoteColor(noteId) {
  return (config.note_colors || {})[noteId] || '';
}

// ── Split view ──
let splitNote = null;

function openInSplit(noteId) {
  api.get_note(null, noteId).then(note => {
    splitNote = note;
    renderSplitView();
  });
}

function renderSplitView() {
  if (!splitNote) return;
  const el = document.getElementById('splitView');
  if (!el) return;
  el.classList.add('show');
  el.innerHTML = `
    <div class="content-toolbar">
      <span class="content-title-input" style="border:none;background:none;font-weight:600">${esc(splitNote.title)}</span>
      <span class="spacer"></span>
      <button class="btn btn-sm" onclick="closeSplitView()">${esc(__( 'Close', 'noodled' ))}</button>
    </div>
    <div class="content-body"><div class="rendered-content">${renderMarkdown(splitNote.body)}</div></div>
  `;
}

function closeSplitView() {
  splitNote = null;
  const el = document.getElementById('splitView');
  if (el) { el.classList.remove('show'); el.innerHTML = ''; }
}

// ── Daily journal ──
async function openDailyJournal() { return openJournalForDate(null); }

// Open (or create) the Journal entry for a given YYYY-MM-DD (today if null).
async function openJournalForDate(key) {
  const d = key ? new Date(key + 'T12:00:00') : new Date();
  const title = d.toLocaleDateString(undefined, {weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const nbName = 'Journal';
  const allNotes = await api.get_notes(nbName);
  const existing = (allNotes || []).find(n => n.title === title);
  if (existing) { selectNote(existing.id); return; }
  const body = `## ${title}` + __( '\n\n### Today\n\n\n### Notes\n\n', 'noodled' );
  const note = await api.create_note(nbName, title, body);
  await loadNotebooks();
  await loadNotes();
  if (note && !note.error) selectNote(note.id);
}

// ── Calendar view (journal navigation + notes-by-date markers) ──
let _calMonth = null;
async function showCalendar() {
  if (!_calMonth) { const n = new Date(); _calMonth = new Date(n.getFullYear(), n.getMonth(), 1); }
  let all = [];
  try { all = await api.get_notes(null); } catch (e) {}
  const days = {};
  (all || []).forEach(n => {
    [n.created, n.modified].forEach(d => { if (d) { const k = String(d).slice(0, 10); days[k] = (days[k] || 0) + 1; } });
  });
  renderCalendar(days);
}
function calShift(delta) { _calMonth = new Date(_calMonth.getFullYear(), _calMonth.getMonth() + delta, 1); showCalendar(); }
function calPick(key) { document.getElementById('modalContainer').innerHTML = ''; openJournalForDate(key); }
function renderCalendar(days) {
  const pad = x => String(x).padStart(2, '0');
  const y = _calMonth.getFullYear(), m = _calMonth.getMonth();
  const startDow = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const t = new Date(); const tk = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
  const monthLabel = _calMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const dowHeaders = [...Array(7)].map((_, i) => `<div class="cal-dowh">${esc(new Date(2023, 0, 1 + i).toLocaleDateString(undefined, { weekday: 'narrow' }))}</div>`).join('');
  let cells = '';
  for (let i = 0; i < startDow; i++) cells += '<div class="cal-cell empty"></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${y}-${pad(m + 1)}-${pad(d)}`;
    const has = days[key];
    cells += `<div class="cal-cell${key === tk ? ' today' : ''}${has ? ' has' : ''}" role="button" tabindex="0" aria-label="${escAttr(key)}" onclick="calPick('${key}')" onkeydown="if(event.key==='Enter')calPick('${key}')"><span>${d}</span>${has ? '<i class="cal-dot" aria-hidden="true"></i>' : ''}</div>`;
  }
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this)document.getElementById('modalContainer').innerHTML=''">
    <div class="modal modal-sm cal-modal">
      <div class="cal-nav">
        <button class="btn btn-sm" onclick="calShift(-1)" aria-label="${escAttr(__( 'Previous month', 'noodled' ))}"><span aria-hidden="true">&lsaquo;</span></button>
        <h2 style="margin:0;font-size:15px">${esc(monthLabel)}</h2>
        <button class="btn btn-sm" onclick="calShift(1)" aria-label="${escAttr(__( 'Next month', 'noodled' ))}"><span aria-hidden="true">&rsaquo;</span></button>
      </div>
      <div style="font-size:11px;color:var(--text-muted);text-align:center;margin:-2px 0 8px">${esc(__( 'Tap a day to open its journal. Dots mark days with notes.', 'noodled' ))}</div>
      <div class="cal-grid cal-dow">${dowHeaders}</div>
      <div class="cal-grid">${cells}</div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button>
        <button class="btn btn-sm btn-accent" onclick="document.getElementById('modalContainer').innerHTML='';openDailyJournal()">${esc(__( "Today's journal", 'noodled' ))}</button>
      </div>
    </div></div>`;
}

// ── Dictation (speech-to-text) ──
let recognition = null;
let dictating = false;

function setDictateBtn(on) {
  const btn = document.getElementById('voiceBtn');
  if (btn) {
    if (on) { btn.textContent = __( 'Stop', 'noodled' ); btn.classList.add('recording'); }
    else { btn.innerHTML = icon('mic'); btn.classList.remove('recording'); }
  }
  if (on) showDictationBar(); else hideDictationBar();
}

// A prominent "Listening…" bar with a big Stop button, shown while dictating so
// it's obvious the mic is live and easy to stop. The interim line shows the
// words being recognized live before they're committed to the note.
function showDictationBar() {
  let bar = document.getElementById('dictationBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'dictationBar';
    bar.className = 'dictation-bar';
    bar.setAttribute('role', 'status');
    bar.setAttribute('aria-live', 'polite');
    bar.innerHTML =
      '<span class="dict-dot" aria-hidden="true"></span>' +
      '<span class="dict-status"><span class="dict-label">' + esc(__( 'Listening…', 'noodled' )) + '</span>' +
      '<span class="dict-interim" id="dictInterim"></span></span>' +
      '<button type="button" class="dict-stop" onclick="stopDictation()">' + esc(__( 'Stop', 'noodled' )) + '</button>';
    document.body.appendChild(bar);
  }
  requestAnimationFrame(() => bar.classList.add('show'));
}

function hideDictationBar() {
  const bar = document.getElementById('dictationBar');
  if (!bar) return;
  bar.classList.remove('show');
  const i = document.getElementById('dictInterim');
  if (i) i.textContent = '';
  setTimeout(() => { if (!dictating) bar.remove(); }, 260);
}

function setDictationInterim(text) {
  const i = document.getElementById('dictInterim');
  if (i) i.textContent = text || '';
}

// Insert dictated text at the caret of whichever editor is active.
function insertDictation(text) {
  text = text.trim();
  if (!text) return;
  const chunk = text + ' ';

  const raw = document.getElementById('noteBodyRaw');
  if (raw) {
    const start = raw.selectionStart != null ? raw.selectionStart : raw.value.length;
    const end = raw.selectionEnd != null ? raw.selectionEnd : raw.value.length;
    raw.value = raw.value.slice(0, start) + chunk + raw.value.slice(end);
    const pos = start + chunk.length;
    raw.setSelectionRange(pos, pos);
    raw.focus();
    if (typeof schedSave === 'function') schedSave();
    if (typeof updateWordCount === 'function') updateWordCount();
    return;
  }

  const el = document.getElementById('noteBody');
  if (el) {
    el.focus();
    const sel = window.getSelection();
    let range;
    if (sel.rangeCount && el.contains(sel.anchorNode)) {
      range = sel.getRangeAt(0);
    } else {
      range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
    }
    range.deleteContents();
    const node = document.createTextNode(chunk);
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    if (typeof schedSave === 'function') schedSave();
    if (typeof updateWordCount === 'function') updateWordCount();
    return;
  }

  // Fallback: append to the note body directly. Guard against a late async
  // recognition result arriving after the note was closed/deleted.
  if (!activeNote) return;
  activeNote.body = (activeNote.body || '') + chunk;
  if (typeof saveAndRerender === 'function') saveAndRerender();
}

function toggleVoiceMemo() {
  if (dictating) { stopDictation(); return; }
  if (!activeNote) { showToast(__( 'Select a note first', 'noodled' )); return; }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { showToast(__( 'Dictation is not supported in this browser', 'noodled' )); return; }

  recognition = new SR();
  recognition.lang = navigator.language || 'en-US';
  recognition.continuous = true;
  recognition.interimResults = true;

  // The latest not-yet-finalized words, so a Stop mid-sentence can still commit
  // them before the listening bar closes.
  let pendingInterim = '';

  recognition.onresult = (event) => {
    let finalText = '', interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const r = event.results[i];
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    if (finalText) insertDictation(finalText);
    pendingInterim = interim;
    setDictationInterim(interim);
  };

  recognition.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      dictating = false;
      showToast(__( 'Microphone access denied', 'noodled' ));
    } else if (e.error !== 'no-speech' && e.error !== 'aborted') {
      /* translators: %s is the dictation error code */
      showToast(sprintf( __( 'Dictation error: %s', 'noodled' ), e.error ));
    }
  };

  // continuous mode can still end on a long pause — restart unless the user stopped.
  recognition.onend = () => {
    if (dictating) { try { recognition.start(); return; } catch (_) {} }
    // The user stopped: commit any half-spoken sentence the engine didn't
    // finalize, THEN close the bar — so nothing in flight is lost.
    if (pendingInterim && pendingInterim.trim()) { insertDictation(pendingInterim); pendingInterim = ''; }
    dictating = false;
    setDictateBtn(false);
  };

  try {
    recognition.start();
    dictating = true;
    setDictateBtn(true);
    showToast(__( 'Listening…', 'noodled' ));
  } catch (e) {
    dictating = false;
    showToast(__( 'Could not start dictation', 'noodled' ));
  }
}

function stopDictation() {
  dictating = false;
  // Let recognition.stop() finalize the current phrase and fire onend, which
  // flushes any pending words and then closes the bar. Only close immediately
  // if there's nothing to stop.
  if (recognition) { try { recognition.stop(); } catch (_) { setDictateBtn(false); } }
  else setDictateBtn(false);
}

// ── Audio memos (record + attach + concurrent transcription) ──
let _audioRec = null, _audioChunks = [], _audioStream = null;
async function recordAudioMemo() {
  if (_audioRec && _audioRec.state === 'recording') { stopAudioMemo(); return; }
  if (!activeNote) { showToast(__( 'Select a note first', 'noodled' )); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { showToast(__( 'Audio recording is not supported in this browser', 'noodled' )); return; }
  try { _audioStream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { showToast(__( 'Microphone access denied', 'noodled' )); return; }
  const mime = (window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm')) ? 'audio/webm'
    : (window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/mp4')) ? 'audio/mp4' : '';
  _audioChunks = [];
  try { _audioRec = mime ? new MediaRecorder(_audioStream, { mimeType: mime }) : new MediaRecorder(_audioStream); }
  catch (e) { _audioRec = new MediaRecorder(_audioStream); }
  _audioRec.ondataavailable = e => { if (e.data && e.data.size) _audioChunks.push(e.data); };
  _audioRec.onstop = async () => {
    try { (_audioStream.getTracks() || []).forEach(t => t.stop()); } catch (e) {}
    const type = (_audioRec && _audioRec.mimeType) || mime || 'audio/webm';
    const ext = type.includes('mp4') ? 'm4a' : (type.includes('ogg') ? 'ogg' : 'webm');
    const blob = new Blob(_audioChunks, { type });
    setAudioRecUI(false);
    if (!blob.size) return;
    /* translators: %s: date and time the voice memo was recorded */
    const name = sprintf( __( 'Voice memo %s', 'noodled' ), dateTimeTitle() ) + '.' + ext;
    try { await attachFile(new File([blob], name, { type })); } catch (e) {}
  };
  _audioRec.start();
  setAudioRecUI(true);
  showToast(__( 'Recording…', 'noodled' ));
  // Transcribe live into the note using the existing dictation pipeline.
  if (!dictating) { try { toggleVoiceMemo(); } catch (e) {} }
}
function stopAudioMemo() {
  try { if (_audioRec && _audioRec.state !== 'inactive') _audioRec.stop(); } catch (e) {}
  if (dictating) stopDictation();
}
function setAudioRecUI(on) {
  const btn = document.getElementById('audioBtn');
  if (btn) { btn.classList.toggle('recording', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
}

// ── Bookmark sections / TOC ──
function showTOC() {
  if (!activeNote) return;
  const headings = (activeNote.body || '').split('\n')
    .map((line, i) => {
      const m = line.trim().match(/^(#{1,3})\s+(.+)$/);
      return m ? { level: m[1].length, text: m[2], line: i } : null;
    }).filter(Boolean);
  if (!headings.length) { showToast(__( 'No headings found', 'noodled' )); return; }
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal modal-sm"><h2>${esc(__( 'Table of Contents', 'noodled' ))}</h2>
      <div style="max-height:350px;overflow-y:auto">
        ${headings.map(h => `<div class="toc-item" role="button" tabindex="0" style="padding-left:${(h.level - 1) * 16}px" onclick="jumpToHeading(${h.line});document.getElementById('modalContainer').innerHTML='';">${esc(h.text)}</div>`).join('')}
      </div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button>
      </div>
    </div>
  </div>`;
}

function jumpToHeading(lineIndex) {
  const el = document.getElementById('noteBody');
  if (!el) return;
  const headings = el.querySelectorAll('h1, h2, h3');
  // Count headings in the markdown to match with DOM headings
  let hIdx = 0;
  const lines = (activeNote.body || '').split('\n');
  for (let i = 0; i < lineIndex && i < lines.length; i++) {
    if (/^#{1,3}\s+/.test(lines[i].trim())) hIdx++;
  }
  if (headings[hIdx]) {
    headings[hIdx].scrollIntoView({ behavior: 'smooth', block: 'center' });
    // Brief highlight
    headings[hIdx].style.background = 'var(--accent-glow, rgba(59,130,246,0.2))';
    setTimeout(() => headings[hIdx].style.background = '', 2000);
  }
}

// ── Note sharing via public link ──
async function shareNoteLink(noteId) {
  try {
    const r = await api._fetch('/notes/' + noteId + '/share', { method: 'POST' });
    if (r.error) { showToast(r.error); return; }
    const url = r.url;
    await navigator.clipboard.writeText(url);
    showToast(__( 'Public link copied! Expires in 30 days.', 'noodled' ));
  } catch (e) {
    showToast(__( 'Share failed', 'noodled' ));
  }
}

async function unshareNoteLink(noteId) {
  try {
    const r = await api._fetch('/notes/' + noteId + '/share', { method: 'DELETE' });
    if (r.error) { showToast(r.error); return; }
    showToast(__( 'Public link revoked', 'noodled' ));
  } catch (e) {
    showToast(__( 'Could not revoke link', 'noodled' ));
  }
}

// ── AI assistant (summarize / ask your notes) ──
// All inference is server-proxied: the provider key never reaches the browser,
// and locked notes are never sent (enforced server-side).

function aiModalShell(titleText, innerHtml) {
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal modal-lg">
      <h2>${icon('sparkles')} ${esc(titleText)}</h2>
      <div id="aiModalBody" aria-live="polite">${innerHtml}</div>
      <div style="margin-top:16px;text-align:right"><button class="btn" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button></div>
    </div>
  </div>`;
}

function aiThinkingHtml() {
  return `<p style="color:var(--text-muted)">${esc(__( 'Thinking…', 'noodled' ))}</p>`;
}
function aiErrorHtml(msg) {
  return `<p style="color:var(--red)">${esc(msg)}</p>`;
}
function aiResultHtml(text) {
  return `<div class="rendered-content" style="max-height:55vh;overflow:auto">${renderMarkdown(text)}</div>`;
}

let _aiDigest = null; // { id, markdown } of the summary shown in the popup
async function summarizeNote() {
  if (!activeNote) return;
  const noteId = activeNote.id;
  _aiDigest = null;
  aiModalShell(__( 'Summary', 'noodled' ), aiThinkingHtml());
  try {
    await doSave(); // the server summarizes the stored body, so flush edits first
    const r = await api.ai_summarize(noteId, true);
    const body = document.getElementById('aiModalBody');
    if (!body) return;
    if (r.error) { body.innerHTML = aiErrorHtml(r.error); return; }
    _aiDigest = { id: noteId, markdown: r.markdown || r.text || '' };
    // A code note is one verbatim block: text added on top would turn it into a normal note.
    const isCode = !!(activeNote && activeNote.id === noteId && codeNoteParts(activeNote.body));
    body.innerHTML = aiResultHtml(_aiDigest.markdown)
      + (isCode ? '' : `<div style="margin-top:12px"><button class="btn btn-accent" id="aiAddTop" onclick="addDigestToNote()">${icon('plus')} ${esc(__( 'Add to top of note', 'noodled' ))}</button></div>`);
  } catch (e) {
    const body = document.getElementById('aiModalBody');
    if (body) body.innerHTML = aiErrorHtml(e.message || __( 'AI request failed.', 'noodled' ));
  }
}

// Put the summary from the popup on top of the open note, saved with the
// normal conflict base (a conflict opens the usual dialog).
async function addDigestToNote() {
  const d = _aiDigest;
  if (!d || !activeNote || activeNote.id !== d.id) return;
  const btn = document.getElementById('aiAddTop');
  if (btn) btn.disabled = true;
  try {
    await doSave();
    if (_conflictOpen) return;
    const cb = currentBody();
    const body = cb === null ? (activeNote.body || '') : cb;
    const title = document.getElementById('titleInput')?.value || activeNote.title;
    document.getElementById('modalContainer').innerHTML = '';
    const r = await saveOpenNote(activeNote, title, d.markdown + '\n---\n\n' + body);
    if (r && r.conflict) return;
    if (!r || r.error) { showToast(__( 'Could not add the summary', 'noodled' )); return; }
    _aiDigest = null;
    await loadNotes(); renderContent();
    showToast(__( 'Summary added to the top of the note', 'noodled' ));
  } catch (e) {
    showToast(__( 'Could not add the summary', 'noodled' ));
  } finally {
    if (btn) btn.disabled = false;
  }
}

function askYourNotes() {
  aiModalShell(__( 'Ask your notes', 'noodled' ), `
    <p style="color:var(--text-muted);font-size:13px;margin-top:0">${esc(__( 'Answered only from your notes. Locked notes are never sent.', 'noodled' ))}</p>
    <div style="display:flex;gap:8px;margin:10px 0">
      <input id="aiAskInput" type="text" style="flex:1" placeholder="${escAttr(__( 'e.g. What did I decide about the trip?', 'noodled' ))}" aria-label="${escAttr(__( 'Your question', 'noodled' ))}" onkeydown="if(event.key==='Enter'){event.preventDefault();runAsk();}">
      <button class="btn btn-accent" onclick="runAsk()">${esc(__( 'Ask', 'noodled' ))}</button>
    </div>
    <div id="aiAskAnswer"></div>
  `);
  setTimeout(() => { const i = document.getElementById('aiAskInput'); if (i) i.focus(); }, 50);
}

async function runAsk() {
  const input = document.getElementById('aiAskInput');
  const ansEl = document.getElementById('aiAskAnswer');
  if (!input || !ansEl) return;
  const q = input.value.trim();
  if (!q) { input.focus(); return; }
  ansEl.innerHTML = aiThinkingHtml();
  try {
    const r = await api.ai_ask(q);
    ansEl.innerHTML = r.error ? aiErrorHtml(r.error) : aiResultHtml(r.text) + aiSourcesHtml(r.sources);
  } catch (e) {
    ansEl.innerHTML = aiErrorHtml(e.message || __( 'AI request failed.', 'noodled' ));
  }
}

// The notes that went into the answer's context, each a link to open it.
function aiSourcesHtml(sources) {
  const list = (Array.isArray(sources) ? sources : []).filter(s => s && Number(s.id) > 0);
  if (!list.length) return '';
  return `<div class="ai-sources"><h4>${esc(__( 'Sources', 'noodled' ))}</h4><ul>${list.map(s =>
    `<li><a href="#" onclick="event.preventDefault();document.getElementById('modalContainer').innerHTML='';selectNote(${Number(s.id)})">${icon('file-text')} ${esc(s.title || __( 'Untitled', 'noodled' ))}</a></li>`).join('')}</ul></div>`;
}

// ── Embed media ──
function embedMedia(url) {
  // YouTube
  let m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
  if (m) return `<div class="embed-container" data-url="${escAttr(url)}"><iframe title="${escAttr(__( 'Embedded YouTube video', 'noodled' ))}" src="https://www.youtube.com/embed/${m[1]}" frameborder="0" allowfullscreen style="width:100%;aspect-ratio:16/9;border-radius:8px"></iframe></div>`;
  // Vimeo
  m = url.match(/vimeo\.com\/(\d+)/);
  if (m) return `<div class="embed-container" data-url="${escAttr(url)}"><iframe title="${escAttr(__( 'Embedded Vimeo video', 'noodled' ))}" src="https://player.vimeo.com/video/${m[1]}" frameborder="0" allowfullscreen style="width:100%;aspect-ratio:16/9;border-radius:8px"></iframe></div>`;
  // OpenStreetMap location link (e.g. a location note) → embedded map with a pin,
  // rendered with whichever provider the admin chose in WordPress settings.
  if (/openstreetmap\.org/i.test(url)) {
    const latM = url.match(/[?&#]mlat=(-?\d+(?:\.\d+)?)/i);
    const lonM = url.match(/[?&#]mlon=(-?\d+(?:\.\d+)?)/i);
    if (latM && lonM) return mapEmbedHtml(parseFloat(latM[1]), parseFloat(lonM[1]), url);
  }
  return null;
}

// Build the embedded map for a location note. The note body always stores a
// portable OpenStreetMap link; this just picks how to DISPLAY it based on the
// admin's chosen provider (Mapbox/Google need a key, else falls back to OSM).
function mapEmbedHtml(lat, lng, linkUrl) {
  const cfg = (typeof noodledConfig !== 'undefined' && noodledConfig.map) || {};
  const provider = cfg.provider || 'osm';
  // Tapping the button offers Apple Maps / Google Maps / Waze (see openMapNav).
  const openLink = `<button type="button" class="map-nav-btn" contenteditable="false" onclick="event.preventDefault(); event.stopPropagation(); openMapNav(${lat}, ${lng})"><span aria-hidden="true">&#129517;</span> ${esc(__( 'Directions', 'noodled' ))}</button>`;
  const title = escAttr(__( 'Map location', 'noodled' ));

  if (provider === 'gmaps' && cfg.gmapsKey) {
    const src = `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(cfg.gmapsKey)}&q=${lat},${lng}&zoom=16`;
    return `<div class="embed-container map-embed" data-url="${escAttr(linkUrl)}"><iframe title="${title}" src="${src}" frameborder="0" loading="lazy" allowfullscreen style="width:100%;aspect-ratio:16/10;border-radius:8px"></iframe>${openLink}</div>`;
  }
  if (provider === 'mapbox' && cfg.mapboxToken) {
    const tok = encodeURIComponent(cfg.mapboxToken);
    const src = `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/pin-l+e5484d(${lng},${lat})/${lng},${lat},15,0/640x400@2x?access_token=${tok}`;
    return `<div class="embed-container map-embed" data-url="${escAttr(linkUrl)}"><img class="map-static" src="${src}" alt="${title}" loading="lazy" style="width:100%;border-radius:8px">${openLink}</div>`;
  }
  // Default: OpenStreetMap embed iframe with a marker (no key required).
  const d = 0.008; // ~1 km box around the pin
  const bbox = `${lng - d},${lat - d},${lng + d},${lat + d}`;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
  return `<div class="embed-container map-embed" data-url="${escAttr(linkUrl)}"><iframe title="${title}" src="${src}" frameborder="0" loading="lazy" style="width:100%;aspect-ratio:16/10;border-radius:8px"></iframe>${openLink}</div>`;
}

// Tapping a location-note map's Directions button: choose which app to open the
// coordinates in. Universal deep links so each app opens natively on mobile.
function openMapNav(lat, lng) {
  const apple  = `https://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent('Location')}`;
  const google = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  const waze   = `https://waze.com/ul?ll=${lat}%2C${lng}&navigate=yes`;
  const app = (href, icon, label) =>
    `<a class="map-nav-app" href="${href}" target="_blank" rel="noopener noreferrer" onclick="closeMapNav()"><span class="mn-icon" aria-hidden="true">${icon}</span>${esc(label)}</a>`;
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){closeMapNav();}">
    <div class="modal modal-sm map-nav-modal">
      <h2>${esc(__( 'Open in…', 'noodled' ))}</h2>
      <div class="map-nav-list">
        ${app(apple,  '🍎', __( 'Apple Maps', 'noodled' ))}
        ${app(google, '🗺️', __( 'Google Maps', 'noodled' ))}
        ${app(waze,   '🚗', __( 'Waze', 'noodled' ))}
      </div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="closeMapNav()">${esc(__( 'Cancel', 'noodled' ))}</button>
      </div>
    </div>
  </div>`;
}
function closeMapNav() { const el = document.getElementById('modalContainer'); if (el) el.innerHTML = ''; }

// ── Typewriter mode ──
let typewriterMode = false;

function toggleTypewriter() {
  typewriterMode = !typewriterMode;
  document.body.classList.toggle('typewriter-mode', typewriterMode);
  showToast(typewriterMode ? __( 'Typewriter mode on', 'noodled' ) : __( 'Typewriter mode off', 'noodled' ));
}

// Keep cursor centered in typewriter mode
document.addEventListener('selectionchange', () => {
  if (!typewriterMode) return;
  const sel = window.getSelection();
  if (!sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  const rect = range.getBoundingClientRect();
  if (rect.top === 0 && rect.left === 0) return;
  const body = document.querySelector('.content-body');
  if (!body) return;
  const bodyRect = body.getBoundingClientRect();
  const targetY = bodyRect.top + bodyRect.height / 2;
  const offset = rect.top - targetY;
  if (Math.abs(offset) > 20) {
    body.scrollBy({ top: offset, behavior: 'smooth' });
  }
});

// ── Note statistics dashboard ──
async function showStats() {
  await ensureBodies(); // word counts need the full bodies
  const totalNotes = notes.length;
  const totalWords = notes.reduce((sum, n) => {
    const w = (n.body || '').trim().split(/\s+/).filter(w => w.length > 0).length;
    return sum + w;
  }, 0);
  const nbCounts = {};
  notes.forEach(n => { nbCounts[n.notebook] = (nbCounts[n.notebook] || 0) + 1; });
  const tags = getAllTags();

  // Activity: notes per day (last 14 days)
  const days = {};
  const now = new Date();
  for (let d = 0; d < 14; d++) {
    const date = new Date(now);
    date.setDate(date.getDate() - d);
    const key = date.toISOString().slice(0, 10);
    days[key] = 0;
  }
  notes.forEach(n => {
    const mod = (n.modified || n.created || '').slice(0, 10);
    if (days.hasOwnProperty(mod)) days[mod]++;
  });
  const maxActivity = Math.max(1, ...Object.values(days));
  const heatmap = Object.entries(days).reverse().map(([date, count]) => {
    const pct = Math.round(count / maxActivity * 100);
    const label = date.slice(5);
    /* translators: %1$s is the date, %2$d is the number of notes on that date */
    const hmLabel = escAttr(sprintf( _n( '%1$s: %2$d note', '%1$s: %2$d notes', count, 'noodled' ), date, count ));
    return `<div title="${hmLabel}" aria-label="${hmLabel}" style="width:20px;height:20px;border-radius:3px;background:var(--accent);opacity:${Math.max(0.1, pct / 100)}"></div>`;
  }).join('');

  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal"><h2>${esc(__( 'Statistics', 'noodled' ))}</h2>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
        <div class="stat-card"><div class="stat-num">${totalNotes}</div><div class="stat-label">${esc(__( 'Notes', 'noodled' ))}</div></div>
        <div class="stat-card"><div class="stat-num">${totalWords.toLocaleString()}</div><div class="stat-label">${esc(__( 'Words', 'noodled' ))}</div></div>
        <div class="stat-card"><div class="stat-num">${notebooks.length}</div><div class="stat-label">${esc(__( 'Notebooks', 'noodled' ))}</div></div>
        <div class="stat-card"><div class="stat-num">${tags.length}</div><div class="stat-label">${esc(__( 'Tags', 'noodled' ))}</div></div>
      </div>
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px">${esc(__( 'Notes per notebook', 'noodled' ))}</div>
      ${Object.entries(nbCounts).map(([name, count]) => `<div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0"><span>${esc(name)}</span><span style="color:var(--text-muted)">${count}</span></div>`).join('')}
      <div style="font-size:12px;color:var(--text-muted);margin:12px 0 6px">${esc(__( 'Activity (14 days)', 'noodled' ))}</div>
      <div style="display:flex;gap:3px;flex-wrap:wrap">${heatmap}</div>
      <div class="modal-buttons">
        <button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button>
      </div>
    </div>
  </div>`;
}

// ── Find and replace ──
let findReplaceOpen = false;

function toggleFindReplace() {
  findReplaceOpen = !findReplaceOpen;
  const existing = document.getElementById('findReplaceBar');
  if (existing) { existing.remove(); findReplaceOpen = false; return; }

  const bar = document.createElement('div');
  bar.id = 'findReplaceBar';
  bar.className = 'find-replace-bar';
  bar.innerHTML = `
    <input id="frFind" placeholder="${escAttr(__( 'Find...', 'noodled' ))}" aria-label="${escAttr(__( 'Find text', 'noodled' ))}" oninput="highlightFindsInContent()">
    <input id="frReplace" placeholder="${escAttr(__( 'Replace...', 'noodled' ))}" aria-label="${escAttr(__( 'Replace with', 'noodled' ))}">
    <button class="btn btn-sm" onclick="doReplace(false)">${esc(__( 'Replace', 'noodled' ))}</button>
    <button class="btn btn-sm" onclick="doReplace(true)">${esc(__( 'All', 'noodled' ))}</button>
    <button class="btn btn-sm" onclick="toggleFindReplace()" title="${escAttr(__( 'Close', 'noodled' ))}" aria-label="${escAttr(__( 'Close find and replace', 'noodled' ))}">${icon('x')}</button>
  `;
  const toolbar = document.querySelector('.content-toolbar');
  if (toolbar) toolbar.after(bar);
  document.getElementById('frFind')?.focus();
}

function doReplace(all) {
  const find = document.getElementById('frFind')?.value;
  const replace = document.getElementById('frReplace')?.value;
  if (!find || !activeNote) return;
  const el = document.getElementById('noteBody');
  if (el) activeNote.body = htmlToMarkdown(el);
  if (all) {
    activeNote.body = activeNote.body.split(find).join(replace);
  } else {
    const idx = activeNote.body.indexOf(find);
    if (idx >= 0) activeNote.body = activeNote.body.substring(0, idx) + replace + activeNote.body.substring(idx + find.length);
  }
  renderContent();
  doSave();
  showToast(__( 'Replaced', 'noodled' ));
}

// ── Zen writing mode ──
let zenMode = false;

function toggleZenMode() {
  zenMode = !zenMode;
  document.body.classList.toggle('zen-mode', zenMode);
  showToast(zenMode ? __( 'Zen mode on', 'noodled' ) : __( 'Zen mode off', 'noodled' ));
}

// ── Auto-save indicator ──
function showSaveIndicator(state) {
  if (state === 'saving') { _saving = true; renderSaveState(); }
  else markSaved();
}

// ── Backlinks panel ──
// Resolved server-side (a targeted [[title]] query) so opening a note never
// needs every other note's body on the client.
async function renderBacklinks() {
  if (!activeNote) return;
  const note = activeNote;
  let backlinks = [];
  try { backlinks = await api.get_backlinks(note.title); } catch (e) { return; }
  if (activeNote !== note) return; // user navigated away while we were fetching
  const el = document.getElementById('editorFooter');
  if (!el || !Array.isArray(backlinks) || !backlinks.length) return;
  const links = backlinks
    .filter(n => n.id !== note.id)
    .map(n => `<li><a href="#" class="backlink" onclick="event.preventDefault();selectNote(${n.id})">${esc(n.title)}</a></li>`)
    .join('');
  if (links) {
    el.innerHTML += `<section class="backlinks" aria-label="${escAttr(__( 'Linked from', 'noodled' ))}"><h2 class="backlinks-h">${icon('link')} ${esc(__( 'Linked from', 'noodled' ))}</h2><ul class="backlinks-list">${links}</ul></section>`;
  }
}

// ── Notebook cover image ──
async function setNotebookCover(nbName) {
  const url = await showPrompt(__( 'Notebook Cover', 'noodled' ), __( 'Image URL:', 'noodled' ), (config.nb_covers || {})[nbName] || '');
  if (url === null) return;
  const covers = config.nb_covers || {};
  if (url) covers[nbName] = url;
  else delete covers[nbName];
  config.nb_covers = covers;
  api.set_config('nb_covers', covers).catch(() => {});
  renderNoteList();
}

function getNotebookCover(nbName) {
  return (config.nb_covers || {})[nbName] || '';
}

// ── Attachment gallery + lightbox ──
function isImageAttachment(a) {
  return /^image\//.test(a.mime || '') || /\.(png|jpe?g|gif|webp|bmp|svg|heic|heif)$/i.test(a.filename || a.name || '');
}

function renderAttachmentGallery() {
  document.querySelectorAll('.attachment-gallery').forEach(g => g.remove());
  if (!activeNote) return;
  const atts = activeNote.attachments || [];
  if (!atts.length) return;
  // Render at the TOP of the scrollable note body (before the editor) so photos
  // and files lead the note, and the gallery scrolls with the content.
  const host = document.getElementById('dropZone');
  if (!host) return;
  const images = atts.filter(a => !a._pending && isImageAttachment(a));
  const gallery = document.createElement('div');
  gallery.className = 'attachment-gallery';
  atts.forEach(a => {
    const name = a.filename || a.name;
    const item = document.createElement('div');
    item.className = 'gal-item';
    if (a._pending) {
      // Still uploading — show a spinner tile, no delete / no click.
      item.classList.add('pending');
      const sp = document.createElement('div'); sp.className = 'gal-spinner';
      const label = document.createElement('div'); label.className = 'gf-name'; label.textContent = name;
      item.appendChild(sp); item.appendChild(label);
      gallery.appendChild(item);
      return;
    }
    if (isImageAttachment(a)) {
      const img = document.createElement('img');
      img.className = 'gallery-thumb';
      img.src = a.url; img.alt = a.alt || name; img.loading = 'lazy';
      img.onclick = () => openLightbox(images, images.indexOf(a));
      item.appendChild(img);
    } else {
      // Non-image attachments (incl. HTML) show as an icon tile in the same bar.
      const div = document.createElement('div');
      div.className = 'gallery-file-tile';
      const ext = (name.split('.').pop() || '').toLowerCase();
      const glyph = /^html?$/.test(ext) ? 'globe' : (/^(pdf|docx?|odt|rtf|txt|md|pages)$/.test(ext) ? 'file-text' : 'paperclip');
      const iconEl = document.createElement('div'); iconEl.className = 'gf-icon'; iconEl.innerHTML = icon(glyph, 'ic-lg');
      const label = document.createElement('div'); label.className = 'gf-name'; label.textContent = name;
      div.appendChild(iconEl); div.appendChild(label);
      div.title = name;
      // Open in the same window — mobile users just swipe back to return.
      div.onclick = () => { window.location.href = a.url; };
      item.appendChild(div);
    }
    // Intuitive delete: × on each item (always shown on touch, on hover on desktop).
    const del = document.createElement('button');
    del.className = 'gal-del'; del.type = 'button'; del.title = __( 'Delete', 'noodled' ); del.setAttribute('aria-label', __( 'Delete attachment', 'noodled' )); del.innerHTML = icon('x');
    del.onclick = (e) => { e.stopPropagation(); deleteAttachment(a.id); };
    item.appendChild(del);
    // Drag to reorder (desktop). Touch devices tap to open; DnD doesn't fire.
    item.setAttribute('draggable', 'true');
    item.addEventListener('dragstart', (e) => { _galDragId = a.id; if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'; item.classList.add('gal-dragging'); });
    item.addEventListener('dragend', () => item.classList.remove('gal-dragging'));
    item.addEventListener('dragover', (e) => { e.preventDefault(); item.classList.add('gal-drop'); });
    item.addEventListener('dragleave', () => item.classList.remove('gal-drop'));
    item.addEventListener('drop', (e) => { e.preventDefault(); item.classList.remove('gal-drop'); galReorder(_galDragId, a.id); });
    gallery.appendChild(item);
  });
  host.insertBefore(gallery, host.firstChild);
}

let _galDragId = 0;
function galReorder(fromId, toId) {
  if (!activeNote || !fromId || fromId === toId) return;
  const arr = activeNote.attachments || [];
  const fi = arr.findIndex(x => x.id === fromId), ti = arr.findIndex(x => x.id === toId);
  if (fi < 0 || ti < 0) return;
  const [moved] = arr.splice(fi, 1);
  arr.splice(ti, 0, moved);
  renderAttachmentGallery();
  api.reorder_attachments(activeNote.id, arr.filter(x => !x._pending && x.id).map(x => x.id)).catch(() => {});
}

// Lightbox for image attachments, captioned with stored EXIF.
let _lbImages = [], _lbIndex = 0, _lbPrevFocus = null;
function openLightbox(images, index) {
  if (!images || !images.length) return;
  _lbImages = images; _lbIndex = Math.max(0, index || 0);
  let lb = document.getElementById('noodledLightbox');
  if (!lb) {
    lb = document.createElement('div');
    lb.id = 'noodledLightbox';
    lb.className = 'noodled-lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', __( 'Image viewer', 'noodled' ));
    lb.innerHTML = `
      <button class="lb-close" onclick="closeLightbox()" aria-label="${escAttr(__( 'Close', 'noodled' ))}">${icon('x')}</button>
      <button class="lb-dl" onclick="downloadLightboxImage()" aria-label="${escAttr(__( 'Download', 'noodled' ))}">${icon('download')}</button>
      <button class="lb-del" onclick="deleteLightboxImage()" aria-label="${escAttr(__( 'Delete', 'noodled' ))}">${icon('trash-2')}</button>
      <button class="lb-nav lb-prev" onclick="lightboxStep(-1)" aria-label="${escAttr(__( 'Previous', 'noodled' ))}">&#8249;</button>
      <div class="lb-stage"><img id="lbImg" alt=""><div class="lb-caption" id="lbCaption"></div></div>
      <button class="lb-nav lb-next" onclick="lightboxStep(1)" aria-label="${escAttr(__( 'Next', 'noodled' ))}">&#8250;</button>`;
    lb.onclick = (e) => { if (e.target === lb) closeLightbox(); };
    document.body.appendChild(lb);
    document.addEventListener('keydown', lightboxKey);
    setupLightboxGestures(lb);
  }
  _lbPrevFocus = document.activeElement;
  lb.style.display = 'flex';
  renderLightbox();
  const lbClose = lb.querySelector('.lb-close');
  if (lbClose) { try { lbClose.focus(); } catch (e) {} }
}
function renderLightbox() {
  const a = _lbImages[_lbIndex];
  if (!a) return;
  lbResetZoom();
  const lbImg = document.getElementById('lbImg');
  lbImg.src = a.url;
  lbImg.alt = a.alt || a.filename || a.name || __( 'Attachment image', 'noodled' );
  document.getElementById('lbCaption').innerHTML = lightboxCaption(a) +
    `<div class="lb-alt-row"><input class="lb-alt" id="lbAlt" value="${escAttr(a.alt || '')}" placeholder="${escAttr(__( 'Describe this image (alt text)…', 'noodled' ))}" aria-label="${escAttr(__( 'Image alt text', 'noodled' ))}" onchange="saveLightboxAlt()"></div>`;
  const nav = _lbImages.length > 1;
  document.querySelectorAll('#noodledLightbox .lb-nav').forEach(b => b.style.display = nav ? '' : 'none');
}
function lightboxCaption(a) {
  const parts = ['<strong>' + esc(a.filename || a.name || '') + '</strong>'];
  const e = a.exif;
  if (e) {
    const bits = [];
    if (e.DateTimeOriginal) bits.push(esc(String(e.DateTimeOriginal)));
    if (e.Make || e.Model) bits.push(esc([e.Make, e.Model].filter(Boolean).join(' ')));
    if (e.FNumber) bits.push('f/' + esc(String(evalFrac(e.FNumber))));
    if (e.ExposureTime) bits.push(esc(String(e.ExposureTime)) + 's');
    if (e.ISO) bits.push('ISO ' + esc(String(e.ISO)));
    if (e.FocalLength) bits.push(esc(String(evalFrac(e.FocalLength))) + 'mm');
    if (e.GPSLatitude && e.GPSLongitude) bits.push('<a href="https://maps.google.com/?q=' + e.GPSLatitude + ',' + e.GPSLongitude + '" target="_blank" rel="noopener">' + icon('map-pin') + ' ' + esc(__( 'map', 'noodled' )) + '</a>');
    if (bits.length) parts.push('<span class="lb-exif">' + bits.join(' &middot; ') + '</span>');
  }
  return parts.join('<br>');
}
function evalFrac(v) {
  if (typeof v === 'string' && v.includes('/')) { const p = v.split('/'); return p[1] ? +(parseFloat(p[0]) / parseFloat(p[1])).toFixed(1) : v; }
  return v;
}
function lightboxStep(d) {
  if (!_lbImages.length) return;
  _lbIndex = (_lbIndex + d + _lbImages.length) % _lbImages.length;
  renderLightbox();
}
function closeLightbox() {
  const lb = document.getElementById('noodledLightbox');
  if (lb) lb.style.display = 'none';
  if (_lbPrevFocus) { try { _lbPrevFocus.focus(); } catch (e) {} _lbPrevFocus = null; }
}
function saveLightboxAlt() {
  const a = _lbImages[_lbIndex];
  const inp = document.getElementById('lbAlt');
  if (!a || !inp) return;
  a.alt = inp.value;
  api.set_attachment_alt(a.id, a.alt).catch(() => {});
  document.querySelectorAll('.attachment-gallery .gallery-thumb').forEach(img => { if (img.src === a.url) img.alt = a.alt || a.filename || ''; });
}
function downloadLightboxImage() {
  const a = _lbImages[_lbIndex];
  if (!a || !a.url) return;
  const link = document.createElement('a');
  link.href = a.url; link.download = a.filename || a.name || 'image';
  document.body.appendChild(link); link.click(); link.remove();
}
async function deleteLightboxImage() {
  const a = _lbImages[_lbIndex];
  if (!a) return;
  if (!(await showConfirm(__( 'Delete this image?', 'noodled' ), { danger: true, okLabel: __( 'Delete', 'noodled' ) }))) return;
  try { await api.delete_attachment(a.id); }
  catch (e) { showToast(__( 'Delete failed', 'noodled' )); return; }
  if (activeNote && activeNote.attachments) activeNote.attachments = activeNote.attachments.filter(x => x.id !== a.id);
  _lbImages.splice(_lbIndex, 1);
  renderAttachmentGallery();
  if (!_lbImages.length) { closeLightbox(); showToast(__( 'Deleted', 'noodled' )); return; }
  _lbIndex = _lbIndex % _lbImages.length;
  renderLightbox();
  showToast(__( 'Deleted', 'noodled' ));
}
function lightboxKey(e) {
  const lb = document.getElementById('noodledLightbox');
  if (!lb || lb.style.display === 'none') return;
  if (e.key === 'Escape') { closeLightbox(); return; }
  if (e.key === 'Tab') {
    const f = [...lb.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null || el === document.activeElement);
    if (!f.length) { e.preventDefault(); return; }
    const first = f[0], last = f[f.length - 1];
    if (!lb.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    return;
  }
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if (e.key === 'ArrowLeft') lightboxStep(-1);
  else if (e.key === 'ArrowRight') lightboxStep(1);
}

// ── Remember last note on load ──
function restoreLastNote() {
  const lastId = localStorage.getItem('noodled_last_note');
  if (lastId) {
    const id = parseInt(lastId);
    const found = notes.find(n => n.id === id);
    if (found) selectNote(id);
  }
}

// ── Unsaved changes warning + exit flush ──
let hasUnsavedChanges = false;

window.addEventListener('beforeunload', e => {
  if (hasUnsavedChanges) {
    e.preventDefault();
    e.returnValue = '';
  }
});

// Best-effort save when the page actually goes away: a keepalive fetch survives
// unload (sendBeacon can't carry the nonce header). No base_modified — at unload
// there's nobody left to answer a conflict prompt, so last-write-wins.
window.addEventListener('pagehide', () => {
  if (!hasUnsavedChanges || !activeNote || viewingTrash) return;
  const title = document.getElementById('titleInput')?.value || activeNote.title;
  const body = currentBody();
  if (body === null) return;
  try {
    fetch(api._base + '/notes/' + activeNote.id, {
      method: 'PUT',
      keepalive: true,
      credentials: 'same-origin',
      headers: { 'X-WP-Nonce': api._nonce, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body }),
    });
    hasUnsavedChanges = false;
  } catch (e) {}
});

// Tab switched away (page still alive): run the normal conflict-aware save now
// instead of waiting out the autosave debounce.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && hasUnsavedChanges) { try { doSave(); } catch (e) {} }
});

// ── Auto-sync on interval ──
let autoSyncInterval = null;

function startAutoSync(minutes = 5) {
  if (autoSyncInterval) clearInterval(autoSyncInterval);
  autoSyncInterval = setInterval(async () => {
    try {
      await api._fetch('/sync/pull', { method: 'POST' });
      await loadNotebooks();
      await loadNotes();
    } catch (e) {}
  }, minutes * 60 * 1000);
}

// ── Save queue for error recovery ──
let saveQueue = [];
let saveRetryTimer = null;

async function queuedSave(notebook, noteId, title, body, base) {
  try {
    showSaveIndicator('saving');
    const result = await api.save_note(notebook, noteId, title, body, { base });
    if (result && !result.conflict && !result.error) showSaveIndicator('saved');
    else { _saving = false; _saveFailedId = noteId; renderSaveState(); }
    hasUnsavedChanges = false;
    // This save carried the note's latest full content, so an older queued
    // offline edit of the same note is superseded: replaying it later would
    // send a stale base and raise a false conflict over older text.
    if (result && !result.conflict && !result.error && saveQueue.some(q => q.noteId === noteId)) {
      saveQueue = saveQueue.filter(q => q.noteId !== noteId);
      persistSaveQueue();
    }
    return result;
  } catch (e) {
    // Offline / network error → persist the edit so it survives a reload and
    // flushes on reconnect. Keep only the latest pending edit per note.
    saveQueue = saveQueue.filter(q => q.noteId !== noteId);
    const time = Date.now();
    saveQueue.push({ notebook, noteId, title, body, base, time });
    // Remember the open editor produced this queued edit (see adoptReplayed).
    if (activeNote && activeNote.id === noteId) activeNote._queuedAt = time;
    persistSaveQueue();
    registerFlushSync(); // ask the SW to flush when the device reconnects (#4)
    _saving = false;
    renderSaveState();
    if (!saveRetryTimer) {
      saveRetryTimer = setInterval(retrySaveQueue, 15000);
    }
    return { error: e.message };
  }
}

async function retrySaveQueue() {
  if (!saveQueue.length) {
    clearInterval(saveRetryTimer);
    saveRetryTimer = null;
    updateOfflineBanner();
    return;
  }
  // Pause while a conflict modal is open: resolving it can take time, and
  // processing the next queued item now could raise a second conflict that the
  // single-modal guard would swallow — silently dropping that offline edit.
  if (_conflictOpen) return;
  const item = saveQueue[0];
  try {
    // Conflict-safe replay (decision #3): send the base the edit was made against
    // instead of a blind force, so a note changed elsewhere isn't silently
    // overwritten. (Legacy items with no base just save, as before.)
    // Serialized with the editor's saves, and the new mtime adopted inside that
    // turn, so a save typed meanwhile uses the replay's mtime as its base. An
    // item a newer editor save already superseded is skipped.
    const r = await serialSave(async () => {
      if (!saveQueue.includes(item)) return { skipped: true };
      return adoptReplayed(await api.save_note(item.notebook, item.noteId, item.title, item.body, item.base ? { base: item.base } : {}), item);
    });
    if (r && r.skipped) { retrySaveQueue(); return; }
    if (r && r.conflict && sameContent(r.server, item)) adoptReplayed(r.server, item); // already saved (e.g. by the service worker)
    else if (r && r.conflict) {
      saveQueue = saveQueue.filter(q => q.noteId !== item.noteId);
      persistSaveQueue();
      _saveFailedId = item.noteId;
      try { await selectNote(item.noteId); } catch (e) {}
      showConflict(r.server, { title: item.title, body: item.body });
      return;
    }
    saveQueue = saveQueue.filter(q => q !== item);
    persistSaveQueue();
    showSaveIndicator('saved');
    if (!saveQueue.length) {
      clearInterval(saveRetryTimer);
      saveRetryTimer = null;
    } else {
      retrySaveQueue();
    }
  } catch (e) {}
}
// A queued offline edit was saved (by the retry above or the service worker).
// Take its new mtime, except for an open note whose editor did not produce that
// edit and shows different text (e.g. an older cached body after an offline
// reload): adopting there would let the next save silently overwrite the
// replayed edit, so leave that note's base alone and let the conflict check ask.
function adoptReplayed(r, item) {
  if (!r || r.conflict || r.error) return r;
  if (activeNote && activeNote.id === item.noteId && !(item.time && activeNote._queuedAt === item.time) && currentBody() !== item.body) return r;
  return adoptMtime(r);
}
// Register a one-off Background Sync so the service worker flushes the queue when
// the device reconnects, even with the app closed (#4). Chromium only; on iOS
// (no Background Sync) the in-app 15s retry above is the fallback.
function registerFlushSync() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready
    .then(reg => reg.sync && reg.sync.register('noodled-flush'))
    .catch(() => {});
}

// ── Improved find with highlights ──
function highlightFindsInContent() {
  const q = document.getElementById('frFind')?.value;
  const el = document.getElementById('noteBody');
  if (!q || !el) return;
  // Remove old highlights
  el.querySelectorAll('.find-highlight').forEach(h => {
    h.replaceWith(document.createTextNode(h.textContent));
  });
  el.normalize();
  // Walk text nodes and wrap matches
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const matches = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const idx = node.textContent.toLowerCase().indexOf(q.toLowerCase());
    if (idx >= 0) matches.push({ node, idx, len: q.length });
  }
  let count = 0;
  matches.reverse().forEach(({ node, idx, len }) => {
    const range = document.createRange();
    range.setStart(node, idx);
    range.setEnd(node, idx + len);
    const span = document.createElement('span');
    span.className = 'find-highlight' + (count === 0 ? ' find-highlight-active' : '');
    range.surroundContents(span);
    count++;
  });
  /* translators: %d is the number of matches found */
  showToast(sprintf( _n( '%d match', '%d matches', matches.length, 'noodled' ), matches.length ));
  // Scroll to first match
  const first = el.querySelector('.find-highlight-active');
  if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ── Loading skeletons ──
function showLoadingSkeleton() {
  const nb = document.getElementById('nbList');
  const nl = document.getElementById('noteList');
  if (nb) nb.innerHTML = Array(4).fill('<div class="skeleton skeleton-line"></div>').join('');
  if (nl) renderNoteListSkeleton();
}

// ── Logout ──
async function doLogout() {
  try { await api._fetch('/auth/logout', { method: 'POST' }); } catch (e) {}
  // Wipe offline data so nothing is readable after sign-out (decision #1).
  try { await purgeOfflineCache(); } catch (e) {}
  document.cookie = 'noodled_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  // Also log out of WordPress
  window.location.href = noodledConfig.appUrl || '/';
}

// ── Mobile helpers ──
function toggleSidebar() {
  const nb = document.querySelector('.col-notebooks');
  const ov = document.getElementById('sidebarOverlay');
  const isOpen = nb?.classList.toggle('open');
  ov?.classList.toggle('show', isOpen);
}

function closeSidebar() {
  document.querySelector('.col-notebooks')?.classList.remove('open');
  document.getElementById('sidebarOverlay')?.classList.remove('show');
}

async function closeNote() {
  if (typeof dictating !== 'undefined' && dictating) stopDictation();
  // Mobile back tapped inside the 2s autosave debounce used to drop the edit
  // (activeNote was nulled before doSave ever ran).
  if (!(await discardIfFreshEmpty())) await doSave();
  document.querySelector('.col-content')?.classList.remove('open');
  activeNote = null;
  renderNoteList();
}

// Prevent note selection during scroll on touch devices
let _touchStartY = 0, _touchMoved = false;
document.addEventListener('touchstart', e => { _touchStartY = e.touches[0].clientY; _touchMoved = false; }, { passive: true });
document.addEventListener('touchmove', e => { if (Math.abs(e.touches[0].clientY - _touchStartY) > 10) _touchMoved = true; }, { passive: true });
function handleNoteTap(e, noteId) {
  if (_touchMoved) return;
  selectNote(noteId);
}

// ── Confirm dialog (replaces browser confirm) ──

// Override selectNote for mobile — show content panel
const _origSelectNote = selectNote;
selectNote = async function(noteId) {
  await _origSelectNote(noteId);
  document.querySelector('.col-content')?.classList.add('open');
  closeSidebar();
};

// Override selectNotebook for mobile — close sidebar
const _origSelectNotebook = selectNotebook;
selectNotebook = async function(name) {
  await _origSelectNotebook(name);
  closeSidebar();
};

// ── Swipe right to go back from note view ──
(function() {
  let sx = 0, sy = 0, tracking = false;
  document.addEventListener('touchstart', e => {
    const col = document.querySelector('.col-content.open');
    if (!col) return;
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
    tracking = sx < 40; // Only from left edge
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!tracking) return;
    const dx = e.touches[0].clientX - sx;
    const dy = Math.abs(e.touches[0].clientY - sy);
    if (dx > 80 && dy < 60) {
      tracking = false;
      closeNote();
    }
  }, { passive: true });
})();

/* ============================================================
   POLISH FEATURES
   ============================================================ */

// ── Command palette (⌘/Ctrl-K) ───────────────────────────────
function fuzzyScore(q, text) {
  q = (q || '').toLowerCase(); text = (text || '').toLowerCase();
  if (!q) return 1;
  let ti = 0, score = 0;
  for (let qi = 0; qi < q.length; qi++) {
    let found = -1;
    for (let k = ti; k < text.length; k++) { if (text[k] === q[qi]) { found = k; break; } }
    if (found < 0) return 0;
    score += (found === ti) ? 2 : 1;
    ti = found + 1;
  }
  return score;
}

function showCommandPalette() {
  const el = document.getElementById('modalContainer');
  const owner = !!(noodledConfig.user && noodledConfig.user.owner);
  const cmds = [
    { icon: icon('file-plus'), label: __( 'New note', 'noodled' ), run: () => createNote() },
    { icon: icon('code'), label: __( 'Code note', 'noodled' ), run: () => createCodeNote() },
    { icon: icon('layout-template'), label: __( 'New from template', 'noodled' ), run: () => showTemplates() },
    { icon: icon('paperclip'), label: __( 'Add files', 'noodled' ), run: () => uploadFiles() },
    { icon: icon('search'), label: __( 'Search notes', 'noodled' ), run: () => document.getElementById('searchInput').focus() },
    { icon: icon('book-open'), label: __( 'Daily journal', 'noodled' ), run: () => openDailyJournal() },
    { icon: icon('zap'), label: __( 'Quick capture', 'noodled' ), run: () => toggleQuickCapture() },
    { icon: icon('timer'), label: __( 'Focus timer', 'noodled' ), run: () => showFocusOptions() },
    { icon: icon('tags'), label: __( 'Browse tags', 'noodled' ), run: () => showTagCloud() },
    { icon: icon('scissors'), label: __( 'Web clipper', 'noodled' ), run: () => showWebClipper() },
    { icon: icon('refresh-cw'), label: __( 'Sync now', 'noodled' ), run: () => syncPull() },
    { icon: icon('sun-moon'), label: __( 'Toggle theme', 'noodled' ), run: () => toggleTheme() },
    { icon: icon('download'), label: __( 'Download everything (zip)', 'noodled' ), run: () => exportBackup() },
    { icon: icon('upload'), label: __( 'Import backup', 'noodled' ), run: () => importBackup() },
    { icon: icon('keyboard'), label: __( 'Keyboard shortcuts', 'noodled' ), run: () => showShortcutsHelp() },
  ];
  if (owner) cmds.splice(3, 0, { icon: icon('users'), label: __( 'Manage people', 'noodled' ), run: () => manageUsers() });
  if (activeNote) cmds.push({ icon: icon('history'), label: __( 'Version history', 'noodled' ), run: () => showHistory() });
  if (noodledConfig.aiEnabled) cmds.push({ icon: icon('sparkles'), label: __( 'Ask your notes', 'noodled' ), run: () => askYourNotes() });

  el.innerHTML = `<div class="modal-overlay cmdp-overlay"><div class="cmdp">
    <input id="cmdpInput" placeholder="${escAttr(__( 'Type a command or note…', 'noodled' ))}" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="cmdpList" aria-activedescendant="" aria-label="${escAttr(__( 'Command palette', 'noodled' ))}">
    <div class="cmdp-list" id="cmdpList" role="listbox" aria-label="${escAttr(__( 'Results', 'noodled' ))}"></div></div></div>`;
  const input = el.querySelector('#cmdpInput');
  const list = el.querySelector('#cmdpList');
  let results = [], hi = 0;

  function build() {
    const q = input.value.trim();
    let cm = cmds.map(c => ({ type: 'cmd', item: c, score: q ? fuzzyScore(q, c.label) : 1 })).filter(x => x.score > 0);
    cm.sort((a, b) => b.score - a.score);
    if (!q) {
      // Empty query: recently opened notes first, then every command.
      const byId = id => notes.find(n => n.id === id) || (noteIndex || []).find(n => n.id === id);
      const recent = _recentViewed.filter(id => !activeNote || id !== activeNote.id).map(byId).filter(Boolean).slice(0, 6)
        .map(n => ({ type: 'note', item: n }));
      results = [...recent, ...cm];
    } else {
      // Notes across every notebook (title index), then notebooks, then commands.
      const nm = (noteIndex || notes).map(n => ({ type: 'note', item: n, score: fuzzyScore(q, n.title) }))
        .filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);
      const bm = (notebooks || []).map(nb => ({ type: 'nb', item: nb, score: fuzzyScore(q, nb.label || nb.name) }))
        .filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 4);
      results = [...nm, ...bm, ...cm.slice(0, 8)];
    }
    hi = 0; render();
  }
  function render() {
    list.innerHTML = results.length ? results.map((r, i) => {
      const label = r.type === 'cmd' ? `${r.item.icon || ''} ${esc(r.item.label)}`
        : r.type === 'nb' ? `${icon('notebook')} ${esc(r.item.label || r.item.name)}`
        : `${icon('file-text')} ${esc(r.item.title)}`;
      const sub = r.type === 'note' ? `<span class="cmdp-sub">${esc(r.item.notebook || '')}</span>`
        : r.type === 'nb' ? `<span class="cmdp-sub">${esc(__( 'Notebook', 'noodled' ))}</span>` : '';
      return `<div class="cmdp-i ${i === hi ? 'on' : ''}" data-i="${i}" id="cmdp-opt-${i}" role="option" aria-selected="${i === hi ? 'true' : 'false'}">${label}${sub}</div>`;
    }).join('') : '<div class="cmdp-empty">' + esc(__( 'No matches', 'noodled' )) + '</div>';
    const on = list.querySelector('.cmdp-i.on');
    if (on) on.scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', results.length ? 'cmdp-opt-' + hi : '');
  }
  function run(r) { document.getElementById('modalContainer').innerHTML = ''; if (!r) return; if (r.type === 'cmd') r.item.run(); else if (r.type === 'nb') selectNotebook(r.item.name); else selectNote(r.item.id); }

  input.addEventListener('input', build);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hi + 1, results.length - 1); render(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(hi - 1, 0); render(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(results[hi]); }
  });
  list.addEventListener('mousedown', e => { const it = e.target.closest('.cmdp-i'); if (it) run(results[+it.dataset.i]); });
  build();
  setTimeout(() => input.focus(), 30);
}

// ── Conflict resolution (last-write-wins safety net) ─────────
let _conflictOpen = false;
// The server already holds exactly this title and body (our own unload or
// background save got there first), so there is nothing to choose between.
function sameContent(server, mine) {
  return !!server && !!mine && server.title === mine.title && server.body === mine.body;
}
function showConflict(server, mine) {
  if (!server || _conflictOpen) return;
  if (sameContent(server, mine)) { adoptMtime(server); return; }
  _conflictOpen = true;
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay"><div class="modal">
    <h2>${esc(__( 'This note changed elsewhere', 'noodled' ))}</h2>
    <p style="font-size:13px;color:var(--text-muted);line-height:1.5">${sprintf( /* translators: %s is the note title */ __( 'Another device or tab saved "%s" after you opened it. Which version do you want to keep?', 'noodled' ), '<b>' + esc(server.title || '') + '</b>' )}</p>
    <div style="flex-wrap:wrap" class="modal-buttons">
      <button class="btn btn-sm" id="cfTheirs">${esc(__( 'Load theirs', 'noodled' ))}</button>
      <button class="btn btn-sm" id="cfBoth">${esc(__( 'Keep both', 'noodled' ))}</button>
      <button class="btn btn-sm btn-accent" id="cfMine">${esc(__( 'Keep mine', 'noodled' ))}</button>
    </div></div></div>`;
  el.querySelector('#cfMine').onclick = async () => {
    el.innerHTML = ''; _conflictOpen = false;
    const r = await api.save_note(activeNote.notebook, activeNote.id, mine.title, mine.body, { force: true });
    if (r && !r.error) { _saveFailedId = null; adoptSaved(r); await loadNotes(); renderContent(); showToast(__( 'Kept your version', 'noodled' )); }
  };
  el.querySelector('#cfTheirs').onclick = async () => {
    el.innerHTML = ''; _conflictOpen = false; _saveFailedId = null;
    try { activeNote = await api.get_note(null, server.id); } catch (e) {}
    await loadNotes(); renderContent(); showToast(__( 'Loaded the other version', 'noodled' ));
  };
  // Keep both: save my version as a new note so nothing is lost, then load theirs.
  el.querySelector('#cfBoth').onclick = async () => {
    el.innerHTML = ''; _conflictOpen = false; _saveFailedId = null;
    /* translators: %s: note title; the copy keeps my version when both conflicting versions are kept */
    const copyTitle = sprintf( __( '%s (conflict copy)', 'noodled' ), mine.title || __( 'Untitled', 'noodled' ) );
    try { await api.create_note(activeNote.notebook, copyTitle, mine.body); } catch (e) {}
    try { activeNote = await api.get_note(null, server.id); } catch (e) {}
    await loadNotes(); renderContent(); showToast(__( 'Saved both versions', 'noodled' ));
  };
}

// ── Note-list swipe gestures (left = trash, right = pin) ─────
function setupNoteSwipe() {
  const list = document.getElementById('noteList');
  if (!list || list._swipeBound) return;
  list._swipeBound = true;
  let item = null, id = 0, sx = 0, sy = 0, dx = 0, active = false;
  list.addEventListener('touchstart', e => {
    if (bulkMode) return;
    item = e.target.closest('.note-item'); if (!item) return;
    id = +item.dataset.noteId; sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; active = true;
    item.style.transition = 'none';
  }, { passive: true });
  list.addEventListener('touchmove', e => {
    if (!active || !item) return;
    dx = e.touches[0].clientX - sx;
    const dy = Math.abs(e.touches[0].clientY - sy);
    if (Math.abs(dx) < 8 && dy < 8) return;
    if (dy > Math.abs(dx)) { active = false; item.style.transform = ''; item.classList.remove('swipe-del', 'swipe-pin'); return; }
    item.style.transform = `translateX(${Math.max(-130, Math.min(130, dx))}px)`;
    item.classList.toggle('swipe-del', dx < -45);
    item.classList.toggle('swipe-pin', dx > 45);
  }, { passive: true });
  function end() {
    if (!active || !item) { active = false; return; }
    const el = item, nid = id, d = dx;
    el.style.transition = 'transform .18s ease';
    el.style.transform = '';
    el.classList.remove('swipe-del', 'swipe-pin');
    active = false; item = null;
    if (d < -95) { _touchMoved = true; swipeTrash(nid); }
    else if (d > 95) { _touchMoved = true; swipePin(nid); }
  }
  list.addEventListener('touchend', end);
  list.addEventListener('touchcancel', end);
}
// Pull down at the top of the note list to refresh (reloads notebooks + notes).
function setupPullRefresh() {
  const sc = document.getElementById('noteList');
  const ind = document.getElementById('pullIndicator');
  if (!sc || !ind || sc._pullWired) return;
  sc._pullWired = true;
  let startY = 0, pulling = false, dist = 0, busy = false;
  const reset = () => { ind.classList.remove('show'); ind.textContent = '↓ ' + __( 'Pull to refresh', 'noodled' ); };
  sc.addEventListener('touchstart', (e) => { pulling = sc.scrollTop <= 0 && !busy; startY = e.touches[0].clientY; dist = 0; }, { passive: true });
  sc.addEventListener('touchmove', (e) => {
    if (!pulling) return;
    dist = e.touches[0].clientY - startY;
    if (dist > 8 && sc.scrollTop <= 0) {
      ind.classList.add('show');
      ind.textContent = (dist > 70 ? '↑ ' + __( 'Release to refresh', 'noodled' ) : '↓ ' + __( 'Pull to refresh', 'noodled' ));
      if (dist > 12) e.preventDefault();
    } else if (dist <= 0) { ind.classList.remove('show'); }
  }, { passive: false });
  const end = async () => {
    if (!pulling) return;
    const ready = dist > 70; pulling = false; dist = 0;
    if (!ready) { reset(); return; }
    busy = true;
    ind.classList.add('show'); ind.textContent = '⟳ ' + __( 'Refreshing…', 'noodled' );
    try { await loadNotebooks(); await loadNotes(); } catch (e) {}
    busy = false;
    setTimeout(reset, 300);
  };
  sc.addEventListener('touchend', end);
  sc.addEventListener('touchcancel', end);
}

async function swipeTrash(id) {
  const n = notes.find(x => x.id === id); if (!n) return;
  try { await api.delete_note(n.notebook, id); } catch (e) { showToast(__( 'Delete failed', 'noodled' )); return; }
  if (activeNote && activeNote.id === id) { activeNote = null; renderContent(); document.querySelector('.col-content')?.classList.remove('open'); }
  await loadNotebooks(); await loadNotes(); updateTrashCount();
  showUndoToast(__( 'Note moved to trash', 'noodled' ), () => undoDelete(id));
}
async function swipePin(id) {
  const n = notes.find(x => x.id === id); if (!n) return;
  try { await api.toggle_pin(n.notebook, id); } catch (e) { return; }
  showToast(n.pinned ? __( 'Unpinned', 'noodled' ) : __( 'Pinned', 'noodled' ));
  await loadNotes();
}

// ── Modal accessibility: focus trap, ESC, restore focus ──────
let _lastModalFocus = null;
function setupModalA11y() {
  const mc = document.getElementById('modalContainer');
  if (!mc || mc._a11yBound) return;
  mc._a11yBound = true;
  const obs = new MutationObserver(() => {
    const overlay = mc.querySelector('.modal-overlay');
    if (overlay && !overlay._a11y) {
      overlay._a11y = true;
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      if (!overlay.hasAttribute('aria-label') && !overlay.hasAttribute('aria-labelledby')) {
        const hd = overlay.querySelector('h2, h3');
        if (hd) { if (!hd.id) hd.id = 'modalTitle'; overlay.setAttribute('aria-labelledby', hd.id); }
      }
      _lastModalFocus = document.activeElement;
      const f = overlay.querySelector('input,textarea,button,select,[tabindex]');
      if (f) setTimeout(() => { try { f.focus(); } catch (e) {} }, 30);
    } else if (!overlay && _lastModalFocus) {
      try { _lastModalFocus.focus(); } catch (e) {}
      _lastModalFocus = null;
    }
  });
  obs.observe(mc, { childList: true });
  document.addEventListener('keydown', e => {
    const overlay = mc.querySelector('.modal-overlay');
    if (!overlay) return;
    if (e.key === 'Escape') { mc.innerHTML = ''; _conflictOpen = false; return; }
    if (e.key !== 'Tab') return;
    const f = [...overlay.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}

// ── Lightbox pinch-zoom / pan / swipe ────────────────────────
let _lbZoom = { scale: 1, tx: 0, ty: 0 };
function lbApply() { const img = document.getElementById('lbImg'); if (img) img.style.transform = `translate(${_lbZoom.tx}px,${_lbZoom.ty}px) scale(${_lbZoom.scale})`; }
function lbResetZoom() { _lbZoom = { scale: 1, tx: 0, ty: 0 }; lbApply(); }
function setupLightboxGestures(lb) {
  const stage = lb.querySelector('.lb-stage');
  const img = lb.querySelector('#lbImg');
  if (!stage || !img || stage._gesturesBound) return;
  stage._gesturesBound = true;
  img.style.touchAction = 'none';
  const pts = new Map();
  let startDist = 0, startScale = 1, lastX = 0, lastY = 0, swipeX = 0, panning = false;
  img.addEventListener('dblclick', () => { _lbZoom.scale = _lbZoom.scale > 1 ? 1 : 2; _lbZoom.tx = 0; _lbZoom.ty = 0; lbApply(); });
  stage.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { img.setPointerCapture(e.pointerId); } catch (_) {}
    if (pts.size === 2) { const a = [...pts.values()]; startDist = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); startScale = _lbZoom.scale; }
    else { lastX = e.clientX; lastY = e.clientY; swipeX = e.clientX; panning = _lbZoom.scale > 1; }
  });
  stage.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const a = [...pts.values()]; const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      if (startDist) { _lbZoom.scale = Math.max(1, Math.min(4, startScale * (d / startDist))); lbApply(); }
    } else if (panning) {
      _lbZoom.tx += e.clientX - lastX; _lbZoom.ty += e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; lbApply();
    }
  });
  function up(e) {
    const had2 = pts.size === 2;
    pts.delete(e.pointerId);
    if (!had2 && _lbZoom.scale <= 1) {
      const dx = e.clientX - swipeX;
      if (Math.abs(dx) > 60) lightboxStep(dx < 0 ? 1 : -1);
      _lbZoom.tx = 0; _lbZoom.ty = 0; lbApply();
    }
    if (pts.size < 2) startDist = 0;
    if (pts.size === 0 && _lbZoom.scale <= 1) panning = false;
  }
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', e => { pts.delete(e.pointerId); });
}

// ── Search depth: recent searches dropdown ───────────────────
const RECENT_SEARCH_KEY = 'noodled_recent_searches';
function getRecentSearches() { try { return JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) || '[]'); } catch (e) { return []; } }
function addRecentSearch(q) {
  q = (q || '').trim(); if (q.length < 2) return;
  let r = getRecentSearches().filter(x => x.toLowerCase() !== q.toLowerCase());
  r.unshift(q); r = r.slice(0, 6);
  try { localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(r)); } catch (e) {}
}
function setupSearchRecents() {
  const inp = document.getElementById('searchInput');
  if (!inp || inp._recentsBound) return;
  inp._recentsBound = true;
  const box = inp.closest('.search-box') || inp.parentNode;
  box.style.position = 'relative';
  const dd = document.createElement('div'); dd.className = 'search-recent'; dd.id = 'searchRecent';
  box.appendChild(dd);
  function render() {
    const r = getRecentSearches();
    if (!r.length || inp.value) { dd.classList.remove('show'); return; }
    dd.innerHTML = '<div class="sr-h">' + esc(__( 'Recent searches', 'noodled' )) + '</div>' + r.map(q => `<div class="sr-i" data-q="${escAttr(q)}">${esc(q)}</div>`).join('');
    dd.classList.add('show');
  }
  inp.addEventListener('focus', render);
  inp.addEventListener('input', () => dd.classList.remove('show'));
  inp.addEventListener('blur', () => setTimeout(() => dd.classList.remove('show'), 160));
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') addRecentSearch(inp.value); });
  dd.addEventListener('mousedown', e => {
    const it = e.target.closest('.sr-i'); if (!it) return;
    inp.value = it.dataset.q; filterNotes(); addRecentSearch(it.dataset.q); dd.classList.remove('show');
  });
}

// ── Full backup export / import ──────────────────────────────
function exportBackup() {
  const url = api._base + '/export?_wpnonce=' + encodeURIComponent(api._nonce);
  const a = document.createElement('a');
  a.href = url; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  showToast(__( 'Preparing your backup…', 'noodled' ));
}
function importBackup() {
  let inp = document.getElementById('backupImportInput');
  if (!inp) {
    inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.zip'; inp.id = 'backupImportInput'; inp.style.display = 'none';
    inp.onchange = () => handleBackupImport(inp);
    document.body.appendChild(inp);
  }
  inp.value = ''; inp.click();
}
async function handleBackupImport(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  showToast(__( 'Importing backup…', 'noodled' ));
  const fd = new FormData(); fd.append('file', f);
  try {
    const res = await fetch(api._base + '/import/zip', { method: 'POST', headers: { 'X-WP-Nonce': api._nonce }, credentials: 'same-origin', body: fd }).then(r => r.json());
    /* translators: %s is the error message */
    if (res && res.error) { showToast(sprintf( __( 'Import failed: %s', 'noodled' ), res.error )); return; }
    await loadNotebooks(); await loadNotes();
    const n = (res && res.imported) || 0;
    /* translators: %d is the number of notes imported */
    showToast(sprintf( _n( 'Imported %d note', 'Imported %d notes', n, 'noodled' ), n ));
  } catch (e) { showToast(__( 'Import failed', 'noodled' )); }
}

// ── Wire up the polish features once the DOM is ready ────────
function noodledPolishInit() {
  loadSaveQueue();
  setupModalA11y();
  setupNoteSwipe();
  setupSearchRecents();
  const toast = document.getElementById('toast');
  if (toast) { toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite'); }
  const status = document.getElementById('status');
  if (status) status.setAttribute('aria-live', 'polite');
  window.addEventListener('online', () => setOnline(true));
  window.addEventListener('offline', () => setOnline(false));
  // Editor slash-commands + autocomplete (delegated so they survive rerenders).
  document.addEventListener('keydown', editorSlashKey);
  document.addEventListener('keydown', acNav, true); // capture: handle before the editor's own Enter
  document.addEventListener('input', editorAutocomplete);
  document.addEventListener('keydown', noteNavKey);   // arrow-key note-list navigation
  // Make any element we expose with role=button/menuitem/option operable by
  // keyboard: Enter or Space fires its click (skips native controls).
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
    const t = e.target;
    if (!t || typeof t.matches !== 'function') return;
    if (!t.matches('[role="button"], [role="menuitem"], [role="option"]')) return;
    if (t.matches('a[href], button, input, textarea, select')) return;
    e.preventDefault();
    t.click();
  });
  setupInstallPrompt();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', noodledPolishInit);
else noodledPolishInit();

/* ============================================================
   POLISH FEATURES — ROUND 3
   ============================================================ */

// ── Code blocks: lightweight highlighting + copy button ──────
// UTF-8 safe base64 for stashing block source in a data attribute (round-trip).
function _b64enc(s) { try { return btoa(unescape(encodeURIComponent(s))); } catch (e) { return ''; } }
function _b64dec(s) { try { return decodeURIComponent(escape(atob(s))); } catch (e) { return ''; } }

function codeBlockHtml(lines, lang) {
  const code = lines.join('\n');
  const l = (lang || '').toLowerCase();
  const escSrc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // ```mermaid and ```math render to a diagram / formula (lazy libs); the source
  // is stashed in data-code so editing the note round-trips losslessly.
  if (l === 'mermaid') {
    return `<div class="rich-block mermaid-block" data-code="${_b64enc(code)}" contenteditable="false"><pre class="rich-src">${escSrc(code)}</pre><div class="mermaid-out"></div></div>`;
  }
  if (l === 'math' || l === 'latex' || l === 'katex') {
    return `<div class="rich-block math-block" data-lang="${esc(l)}" data-code="${_b64enc(code)}" contenteditable="false"><pre class="rich-src">${escSrc(code)}</pre><div class="math-out"></div></div>`;
  }
  const label = lang ? `<span class="cb-lang">${esc(lang)}</span>` : '<span class="cb-lang"></span>';
  return `<div class="code-block" data-lang="${esc(lang || '')}"><div class="cb-head" contenteditable="false">${label}`
    + `<button class="cb-copy" type="button" onclick="copyCodeBlock(this)">${esc(__( 'Copy', 'noodled' ))}</button></div>`
    + `<pre><code>${highlightCode(code)}</code></pre></div>`;
}

// Render a [!type] callout (optionally collapsible via [!type]-). Source stashed
// in data-callout for lossless round-trip.
function calloutHtml(type, title, bodyParts, collapsible, src) {
  const enc = _b64enc(src);
  const body = bodyParts.join('<br>');
  const icons = { note: '📝', info: 'ℹ️', tip: '💡', warning: '⚠️', danger: '🛑', success: '✅', question: '❓', quote: '❝', example: '🔎', bug: '🐛' };
  const ic = icons[type] || '📌';
  const titleText = title ? esc(title) : esc(type.charAt(0).toUpperCase() + type.slice(1));
  const head = `<div class="callout-head"><span class="callout-ic" aria-hidden="true">${ic}</span><span class="callout-title">${titleText}</span></div>`;
  const bodyHtml = body ? `<div class="callout-body">${body}</div>` : '';
  if (collapsible) {
    return `<details class="callout callout-${esc(type)}" data-callout="${enc}" contenteditable="false"><summary>${head}</summary>${bodyHtml}</details>`;
  }
  return `<div class="callout callout-${esc(type)}" data-callout="${enc}" contenteditable="false">${head}${bodyHtml}</div>`;
}

// Lazy-load an external lib (scripts + css), once, from a CDN. Fails gracefully
// offline (or on an integrity mismatch), in which case rich blocks keep showing
// their source. Versions are pinned and each file carries a Subresource
// Integrity hash: when bumping a version, update the URL AND its sha384 hash
// together (every file of that lib), or the browser will refuse to load it.
const _libs = {};
// ── PDF text extraction (pdf.js, pinned + SRI, loaded only when needed) ──
// Text only, no OCR. The text is posted to the server for search and never shown.
const PDFJS = {
  lib:    { url: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js', integrity: 'sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e' },
  worker: { url: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js', integrity: 'sha384-SnzOobpRMLXZ52iJvZm/C0fYw0OQemTXzTjIsdsfMcrCtCEe9qgzxTd3RSklO5x2' },
};
const PDF_TEXT_CAP = 500000, PDF_PAGE_CAP = 200;
let _pdfWorkerUrl = null;
async function extractPdfText(blob) {
  await loadLib('pdfjs', [PDFJS.lib]);
  const lib = window.pdfjsLib;
  if (!lib) throw new Error('pdf.js did not load');
  if (!_pdfWorkerUrl) {
    const r = await fetch(PDFJS.worker.url, { integrity: PDFJS.worker.integrity, mode: 'cors', credentials: 'omit' });
    if (!r.ok) throw new Error('pdf.js worker ' + r.status);
    _pdfWorkerUrl = URL.createObjectURL(await r.blob());
  }
  lib.GlobalWorkerOptions.workerSrc = _pdfWorkerUrl;
  // isEvalSupported: false closes the font-code path of CVE-2024-4367 in pdf.js < 4.2.67.
  const doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise;
  try {
    const parts = [];
    let len = 0;
    const pages = Math.min(doc.numPages, PDF_PAGE_CAP);
    for (let i = 1; i <= pages && len < PDF_TEXT_CAP; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      const t = tc.items.map(it => it.str || '').join(' ').replace(/\s+/g, ' ').trim();
      if (t) { parts.push(t); len += t.length + 1; }
      page.cleanup();
    }
    return parts.join('\n').slice(0, PDF_TEXT_CAP);
  } finally {
    doc.destroy();
  }
}

// After an upload: extract and store quietly. Any failure is ignored; the
// upload itself already succeeded and "Make PDFs searchable" can retry later.
function indexPdfInBackground(id, blob) {
  extractPdfText(blob).then(text => api.set_attachment_text(id, text)).catch(() => {});
}

// Backfill: extract every PDF in notes you can edit that has no stored text yet.
let _pdfBackfill = null;
async function makePdfsSearchable() {
  const mc = document.getElementById('modalContainer');
  const run = { cancelled: false };
  if (_pdfBackfill) _pdfBackfill.cancelled = true;
  _pdfBackfill = run;
  mc.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){cancelPdfBackfill();}">
    <div class="modal modal-sm pdf-backfill" role="dialog" aria-modal="true" aria-labelledby="pdfBfTitle">
      <h2 id="pdfBfTitle">${icon('search')} ${esc(__( 'Make PDFs searchable', 'noodled' ))}</h2>
      <p class="pdf-bf-status" id="pdfBfStatus" aria-live="polite">${esc(__( 'Looking for PDFs…', 'noodled' ))}</p>
      <div class="pdf-bf-bar" aria-hidden="true"><span id="pdfBfBar"></span></div>
      <p class="pdf-bf-note">${esc(__( 'Text is read in this browser. Scanned pages without text cannot be searched.', 'noodled' ))}</p>
      <div class="pdf-bf-actions"><button class="btn" id="pdfBfBtn" onclick="stopPdfBackfill()">${esc(__( 'Cancel', 'noodled' ))}</button></div>
    </div>
  </div>`;
  const status = (t) => { const el = document.getElementById('pdfBfStatus'); if (el) el.textContent = t; };
  const bar = (p) => { const el = document.getElementById('pdfBfBar'); if (el) el.style.width = Math.round(p * 100) + '%'; };
  const finish = (t) => {
    status(t); if (_pdfBackfill === run) _pdfBackfill = null;
    const b = document.getElementById('pdfBfBtn');
    if (b) { b.textContent = __( 'Close', 'noodled' ); b.onclick = () => { document.getElementById('modalContainer').innerHTML = ''; }; b.focus(); }
  };
  let list;
  try { list = await api.unindexed_attachments(); } catch (e) { finish(__( 'Could not load the list of PDFs.', 'noodled' )); return; }
  list = Array.isArray(list) ? list : [];
  if (!list.length) { bar(1); finish(__( 'All your PDFs are already searchable.', 'noodled' )); return; }
  let done = 0, failed = 0;
  for (let i = 0; i < list.length; i++) {
    if (run.cancelled || !document.getElementById('pdfBfStatus')) break;
    /* translators: %1$d is the current PDF number, %2$d is the total */
    status(sprintf( __( 'Reading PDF %1$d of %2$d…', 'noodled' ), i + 1, list.length ));
    bar(i / list.length);
    try {
      const r = await fetch(api._base + '/file/' + parseInt(list[i].id, 10), { credentials: 'same-origin', headers: { 'X-WP-Nonce': api._nonce } });
      if (!r.ok) throw new Error('file ' + r.status);
      const text = await extractPdfText(await r.blob());
      if (run.cancelled) break;
      await api.set_attachment_text(list[i].id, text);
      done++;
    } catch (e) { failed++; }
  }
  bar((done + failed) / list.length);
  /* translators: %1$d is the number of PDFs made searchable, %2$d is the number that could not be read */
  const counts = sprintf( __( '%1$d made searchable, %2$d could not be read.', 'noodled' ), done, failed );
  /* translators: %s is the "N made searchable, N could not be read." sentence */
  finish(run.cancelled ? sprintf( __( 'Stopped. %s', 'noodled' ), counts ) : counts);
}
function stopPdfBackfill() {
  if (_pdfBackfill) _pdfBackfill.cancelled = true;
  const el = document.getElementById('pdfBfStatus');
  if (el) el.textContent = __( 'Stopping after this PDF…', 'noodled' );
}
function cancelPdfBackfill() {
  if (_pdfBackfill) _pdfBackfill.cancelled = true;
  document.getElementById('modalContainer').innerHTML = '';
}

function loadLib(key, urls) {
  if (_libs[key]) return _libs[key];
  _libs[key] = (async () => {
    for (const entry of urls) {
      const u = typeof entry === 'string' ? entry : entry.url;
      const sri = typeof entry === 'string' ? '' : entry.integrity;
      await new Promise((res, rej) => {
        let el;
        if (u.endsWith('.css')) { el = document.createElement('link'); el.rel = 'stylesheet'; el.href = u; }
        else { el = document.createElement('script'); el.src = u; }
        if (sri) { el.integrity = sri; el.crossOrigin = 'anonymous'; }
        el.onload = res; el.onerror = (e) => { el.remove(); rej(e); }; document.head.appendChild(el);
      });
    }
  })().catch(e => { delete _libs[key]; throw e; });
  return _libs[key];
}
async function renderRichBlocks(root) {
  root = root || document.getElementById('noteBody');
  if (!root) return;
  const mer = [...root.querySelectorAll('.mermaid-block:not([data-done])')];
  const mat = [...root.querySelectorAll('.math-block:not([data-done])')];
  if (mer.length) {
    try {
      await loadLib('mermaid', [{ url: 'https://cdn.jsdelivr.net/npm/mermaid@10.9.8/dist/mermaid.min.js', integrity: 'sha384-N3QqR/7q+xm3BGX+CBbNI8AUmRRqcsDzToy+0z1NLDI0QmTKW8zvwLvqulJgk3dP' }]);
      if (window.mermaid) {
        const light = document.documentElement.getAttribute('data-theme') === 'light';
        window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: light ? 'default' : 'dark' });
        for (let k = 0; k < mer.length; k++) {
          const el = mer[k]; el.setAttribute('data-done', '1');
          const src = _b64dec(el.getAttribute('data-code') || '');
          try { const r = await window.mermaid.render('mmd' + k + '_' + (root.childElementCount), src); el.querySelector('.mermaid-out').innerHTML = r.svg; el.querySelector('.rich-src').style.display = 'none'; } catch (e) {}
        }
      }
    } catch (e) {}
  }
  if (mat.length) {
    try {
      await loadLib('katex', [
        { url: 'https://cdn.jsdelivr.net/npm/katex@0.16.47/dist/katex.min.css', integrity: 'sha384-nH0MfJ44wi1dd7w6jinlyBgljjS8EJAh2JBoRad8a3VDw2K69vfaaqm4WnR+gXtA' },
        { url: 'https://cdn.jsdelivr.net/npm/katex@0.16.47/dist/katex.min.js', integrity: 'sha384-CwjPRVHTvLiMBFjEoij+QZViMV5rhTOIp7CJzl24JEqpRDA1sJFHVXXLURktbYYp' },
      ]);
      if (window.katex) {
        mat.forEach(el => {
          el.setAttribute('data-done', '1');
          const src = _b64dec(el.getAttribute('data-code') || '');
          try { window.katex.render(src, el.querySelector('.math-out'), { displayMode: true, throwOnError: false }); el.querySelector('.rich-src').style.display = 'none'; } catch (e) {}
        });
      }
    } catch (e) {}
  }
}
function highlightCode(code) {
  const e = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const KW = /^(function|const|let|var|return|if|else|elif|for|while|do|switch|case|break|continue|class|new|this|typeof|instanceof|import|export|from|as|default|async|await|try|catch|finally|throw|extends|super|yield|public|private|protected|static|void|int|string|bool|boolean|float|double|def|lambda|None|True|False|nil|fn|use|pub|mut|match|impl|struct|enum|interface|type|namespace|echo|print|require|require_once|include|foreach|endforeach|endif|endwhile|null|true|false|undefined|in|of|is|not|and|or)$/;
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d[\d_.]*\b)|([A-Za-z_$][\w$]*)/g;
  let out = '', last = 0, m;
  while ((m = re.exec(code))) {
    out += e(code.slice(last, m.index));
    if (m[1]) out += `<span class="tok-com">${e(m[1])}</span>`;
    else if (m[2]) out += `<span class="tok-str">${e(m[2])}</span>`;
    else if (m[3]) out += `<span class="tok-num">${e(m[3])}</span>`;
    else out += KW.test(m[4]) ? `<span class="tok-kw">${e(m[4])}</span>` : e(m[4]);
    last = re.lastIndex;
  }
  out += e(code.slice(last));
  return out;
}
function copyCodeBlock(btn) {
  const block = btn.closest('.code-block');
  const code = block && block.querySelector('code');
  if (!code) return;
  navigator.clipboard.writeText(code.innerText).then(() => {
    btn.textContent = __( 'Copied', 'noodled' ); setTimeout(() => btn.textContent = __( 'Copy', 'noodled' ), 1500);
  }).catch(() => showToast(__( 'Copy failed', 'noodled' )));
}

// ── Wide screens: long notes flow into side-by-side columns ──
// n = min(columns that fit, screens of text); a short note stays one centred measure.
const NOTE_COL_GAP = 56;
let _colRO = null, _colT = 0;
function fitNoteColumns() {
  const nb = document.getElementById('noteBody');
  const body = nb && nb.closest('#colContent > .content-body');
  if (!body) return;
  const p = (config && config.editor_prefs) || {};
  const measure = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--measure')) || 720;
  const fits = Math.floor((body.clientWidth - 40 + NOTE_COL_GAP) / (measure + NOTE_COL_GAP));
  let n = 1;
  const on = p.columns !== false && !p.wide && window.innerWidth > 768 && !readingMode && !typewriterMode
    && !document.querySelector('#splitView.show') && fits >= 2;
  const st = body.scrollTop;
  if (on) {
    // Measure at one column, then set the final count in the same task (nothing paints between).
    body.classList.remove('multicol');
    nb.style.minHeight = '0';
    const h = nb.getBoundingClientRect().height;
    const cs = getComputedStyle(body);
    const used = nb.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - parseFloat(cs.paddingTop);
    const vis = Math.max(200, body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - Math.max(0, used));
    nb.style.minHeight = '';
    n = Math.max(1, Math.min(fits, Math.ceil(h / vis)));
  }
  if (n > 1) {
    body.style.setProperty('--cols-n', n);
    body.style.setProperty('--cols-w', (n * measure + (n - 1) * NOTE_COL_GAP) + 'px');
    body.classList.add('multicol');
  } else {
    body.classList.remove('multicol');
    body.style.removeProperty('--cols-n');
    body.style.removeProperty('--cols-w');
  }
  if (body.scrollTop !== st) body.scrollTop = st;
}
// Re-fit (debounced) when the window, the note area or the note's height changes.
function watchNoteColumns() {
  if (!window.ResizeObserver) return;
  if (!_colRO) _colRO = new ResizeObserver(() => { clearTimeout(_colT); _colT = setTimeout(fitNoteColumns, 300); });
  _colRO.disconnect();
  const nb = document.getElementById('noteBody');
  const body = nb && nb.closest('#colContent > .content-body');
  if (body) { _colRO.observe(body); _colRO.observe(nb); }
}

// ── Note-list keyboard navigation (↑/↓ select, Enter open, Del trash) ──
let _navIndex = -1;
function noteNavKey(e) {
  const tag = e.target.tagName;
  if (e.target.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector('#modalContainer .modal-overlay')) return; // a dialog owns the keys
  if (!filteredNotes.length) return;
  if (_navIndex >= filteredNotes.length) _navIndex = filteredNotes.length - 1;
  const cols = noteListCols();
  if (e.key === 'ArrowDown') { e.preventDefault(); _navIndex = cols > 1 ? navByRow(1) : Math.min((_navIndex < 0 ? -1 : _navIndex) + 1, filteredNotes.length - 1); paintNav(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); _navIndex = cols > 1 ? navByRow(-1) : Math.max((_navIndex < 0 ? 0 : _navIndex) - 1, 0); paintNav(); }
  else if (e.key === 'ArrowRight' && cols > 1) { e.preventDefault(); _navIndex = Math.min((_navIndex < 0 ? -1 : _navIndex) + 1, filteredNotes.length - 1); paintNav(); }
  else if (e.key === 'ArrowLeft' && cols > 1) { e.preventDefault(); _navIndex = Math.max((_navIndex < 0 ? 0 : _navIndex) - 1, 0); paintNav(); }
  else if (e.key === 'Enter' && _navIndex >= 0) { e.preventDefault(); selectNote(filteredNotes[_navIndex].id); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && _navIndex >= 0) { e.preventDefault(); deleteNote(filteredNotes[_navIndex].id); }
}
// Column count of the note list (1 unless the wide-screen grid is on).
function noteListCols() {
  const l = document.getElementById('noteList');
  const t = l ? getComputedStyle(l).gridTemplateColumns : '';
  return t && t !== 'none' ? t.split(' ').length : 1;
}
// Up/Down in the grid: the note one visual row above/below, nearest the same column
// (date headers span the full width, so a plain index jump would drift).
function navByRow(dir) {
  const cur = filteredNotes[_navIndex];
  if (!cur) return 0;
  const items = [...document.querySelectorAll('#noteList .note-item')];
  const me = items.find(el => +el.dataset.noteId === +cur.id);
  if (!me) return _navIndex;
  const r = me.getBoundingClientRect();
  const cand = items.filter(el => { const b = el.getBoundingClientRect(); return dir > 0 ? b.top >= r.bottom - 1 : b.bottom <= r.top + 1; });
  if (!cand.length) return _navIndex;
  const tops = cand.map(el => el.getBoundingClientRect().top);
  const rowTop = dir > 0 ? Math.min(...tops) : Math.max(...tops);
  const row = cand.filter(el => Math.abs(el.getBoundingClientRect().top - rowTop) < 2);
  row.sort((x, y) => Math.abs(x.getBoundingClientRect().left - r.left) - Math.abs(y.getBoundingClientRect().left - r.left));
  const idx = filteredNotes.findIndex(n => +n.id === +row[0].dataset.noteId);
  return idx < 0 ? _navIndex : idx;
}
function paintNav() {
  document.querySelectorAll('.note-item.nav-focus').forEach(el => el.classList.remove('nav-focus'));
  const n = filteredNotes[_navIndex]; if (!n) return;
  const el = document.querySelector(`.note-item[data-note-id="${n.id}"]`);
  if (el) { el.classList.add('nav-focus'); el.scrollIntoView({ block: 'nearest' }); }
}

// ── Editor reading preferences ───────────────────────────────
function applyReadingPrefs() {
  const p = (config && config.editor_prefs) || {};
  const root = document.documentElement;
  root.style.setProperty('--editor-font', (p.size || 16) + 'px');
  root.style.setProperty('--editor-lh', p.lh || 1.7);
  document.body.classList.toggle('editor-serif', !!p.serif);
  document.body.classList.toggle('editor-wide', !!p.wide);
  fitNoteColumns();
}
function showReadingPrefs() {
  const p = (config.editor_prefs = config.editor_prefs || {});
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal modal-sm"><h2>${esc(__( 'Reading preferences', 'noodled' ))}</h2>
      <label style="display:block;font-size:12px;color:var(--text-muted);margin:10px 0 4px">${esc(__( 'Font size', 'noodled' ))}</label>
      <input type="range" id="rpSize" aria-label="${escAttr(__( 'Font size', 'noodled' ))}" min="13" max="22" step="1" value="${p.size || 16}" style="width:100%">
      <label style="display:block;font-size:12px;color:var(--text-muted);margin:10px 0 4px">${esc(__( 'Line height', 'noodled' ))}</label>
      <input type="range" id="rpLh" aria-label="${escAttr(__( 'Line height', 'noodled' ))}" min="1.3" max="2.2" step="0.05" value="${p.lh || 1.7}" style="width:100%">
      <label style="display:flex;align-items:center;gap:8px;margin:14px 0 6px"><input type="checkbox" id="rpSerif" ${p.serif ? 'checked' : ''}> ${esc(__( 'Serif body font', 'noodled' ))}</label>
      <label style="display:flex;align-items:center;gap:8px"><input type="checkbox" id="rpWide" ${p.wide ? 'checked' : ''}> ${esc(__( 'Use the full width', 'noodled' ))}</label>
      <label style="display:flex;align-items:center;gap:8px;margin-top:6px"><input type="checkbox" id="rpColumns" ${p.columns !== false ? 'checked' : ''}> ${esc(__( 'Flow long notes into columns on wide screens', 'noodled' ))}</label>
      <div class="modal-buttons"><button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Done', 'noodled' ))}</button></div>
    </div></div>`;
  const upd = () => {
    p.size = +document.getElementById('rpSize').value;
    p.lh = +document.getElementById('rpLh').value;
    p.serif = document.getElementById('rpSerif').checked;
    p.wide = document.getElementById('rpWide').checked;
    p.columns = document.getElementById('rpColumns').checked;
    applyReadingPrefs();
    clearTimeout(showReadingPrefs._t);
    showReadingPrefs._t = setTimeout(() => api.set_config('editor_prefs', p).catch(() => {}), 400);
  };
  ['rpSize', 'rpLh', 'rpSerif', 'rpWide', 'rpColumns'].forEach(id => document.getElementById(id).addEventListener('input', upd));
}

// ── Tag manager (rename / delete a tag across all notes) ─────
function manageTags() {
  const menu = document.getElementById('appMenu'); if (menu) menu.classList.remove('show');
  const counts = tagCounts();
  const tags = Object.keys(counts).sort();
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this){document.getElementById('modalContainer').innerHTML='';}">
    <div class="modal modal-sm"><h2>${esc(__( 'Manage tags', 'noodled' ))}</h2>
      <div style="max-height:50vh;overflow:auto">${tags.length ? tags.map(t => `
        <div class="mt-row" style="display:flex;align-items:center;gap:8px;padding:7px 2px;border-bottom:1px solid var(--border)">
          <span style="flex:1">#${esc(t)} <span style="color:var(--text-muted);font-size:11px">${counts[t] || 0}</span></span>
          <button class="btn btn-sm" onclick="renameTag('${esc(t)}')">${esc(__( 'Rename', 'noodled' ))}</button>
          <button class="btn btn-sm" style="color:var(--red)" onclick="deleteTag('${esc(t)}')">${esc(__( 'Delete', 'noodled' ))}</button>
        </div>`).join('') : '<p style="color:var(--text-muted);font-size:13px">' + esc(__( 'No tags yet.', 'noodled' )) + '</p>'}</div>
      <div class="modal-buttons"><button class="btn btn-sm" onclick="document.getElementById('modalContainer').innerHTML=''">${esc(__( 'Close', 'noodled' ))}</button></div>
    </div></div>`;
}
function _tagRe(tag) { return new RegExp('(^|\\s)#' + tag.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&') + '(?![\\w-])', 'g'); }
async function _rewriteTag(tag, replacer, doneMsg) {
  // Every note using the tag, in all notebooks (title index), else the loaded list.
  const hits = Array.isArray(noteIndex) ? noteIndex.filter(n => (n.tags || []).includes(tag)) : notes.filter(n => _tagRe(tag).test(n.body || ''));
  if (!hits.length) { showToast(__( 'No notes use that tag', 'noodled' )); return; }
  document.getElementById('modalContainer').innerHTML = '';
  /* translators: %d is the number of notes being updated */
  showToast(sprintf( _n( 'Updating %d note…', 'Updating %d notes…', hits.length, 'noodled' ), hits.length ));
  let ok = 0, skipped = 0;
  for (const n of hits) {
    try {
      // Rewrite the latest copy and send its base, so an edit made elsewhere is never overwritten.
      const fresh = await api.get_note(null, n.id);
      const body = (fresh.body || '').replace(_tagRe(tag), replacer);
      const r = await api.save_note(fresh.notebook, fresh.id, fresh.title, body, { base: fresh.mtime });
      if (r && r.conflict) skipped++; else if (r && !r.error) ok++;
    } catch (e) {}
  }
  await loadNotes();
  if (activeNote && hits.some(h => h.id === activeNote.id)) { try { activeNote = await api.get_note(null, activeNote.id); renderContent(); } catch (e) {} }
  /* translators: %1$d is the number of notes updated, %2$d is the number of notes skipped because they changed elsewhere */
  showToast(skipped ? sprintf( _n( 'Updated %1$d note, skipped %2$d changed elsewhere', 'Updated %1$d notes, skipped %2$d changed elsewhere', ok, 'noodled' ), ok, skipped ) : doneMsg);
}
async function renameTag(tag) {
  /* translators: %s is the tag name */
  const next = (await showPrompt(__( 'Rename tag', 'noodled' ), sprintf( /* translators: %s: tag name */ __( 'New name for #%s', 'noodled' ), tag ), tag) || '').trim().replace(/^#/, '');
  if (!next || next === tag) return;
  const clean = next.replace(/[^\w-]/g, '');
  /* translators: %1$s is the old tag name, %2$s is the new tag name */
  await _rewriteTag(tag, (m, pre) => pre + '#' + clean, sprintf( __( 'Renamed #%1$s → #%2$s', 'noodled' ), tag, clean ));
}
async function deleteTag(tag) {
  /* translators: %s is the tag name */
  if (!(await showConfirm(sprintf( __( 'Remove #%s from all notes? (The notes stay; only the tag is removed.)', 'noodled' ), tag ), { danger: true, okLabel: __( 'Remove', 'noodled' ) }))) return;
  /* translators: %s is the tag name */
  await _rewriteTag(tag, (m, pre) => pre, sprintf( __( 'Removed #%s', 'noodled' ), tag ));
}

// ── Save the current note as a reusable template ─────────────
async function saveAsTemplate() {
  if (!activeNote) { showToast(__( 'Open a note first', 'noodled' )); return; }
  const name = (await showPrompt(__( 'Save as template', 'noodled' ), __( 'Template name:', 'noodled' ), activeNote.title || '') || '').trim();
  if (!name) return;
  const tpls = (config.templates && config.templates.length) ? config.templates.slice() : defaultTemplates.slice();
  tpls.push({ name, body: activeNote.body || '', custom: true });
  config.templates = tpls;
  api.set_config('templates', tpls).catch(() => {});
  showToast(__( 'Template saved', 'noodled' ));
}
function deleteTemplate(i) {
  const tpls = (config.templates && config.templates.length) ? config.templates.slice() : defaultTemplates.slice();
  if (!tpls[i]) return;
  tpls.splice(i, 1);
  config.templates = tpls;
  api.set_config('templates', tpls).catch(() => {});
  showTemplates();
}

// ── PWA install prompt ───────────────────────────────────────
let _deferredInstall = null;
function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    _deferredInstall = e;
    if (localStorage.getItem('noodled_install_dismissed')) return;
    showInstallBanner();
  });
  window.addEventListener('appinstalled', () => { hideInstallBanner(); _deferredInstall = null; });
}
function showInstallBanner() {
  let b = document.getElementById('installBanner');
  if (!b) { b = document.createElement('div'); b.id = 'installBanner'; b.className = 'install-banner'; document.body.appendChild(b); }
  /* translators: %s is the app/brand name */
  b.innerHTML = `<span>${sprintf( __( 'Install %s for quick access & offline notes', 'noodled' ), esc(noodledConfig.brandName || 'noodled') )}</span>
    <button class="btn btn-sm btn-accent" id="installYes">${esc(__( 'Install', 'noodled' ))}</button>
    <button class="btn btn-sm" id="installNo">${esc(__( 'Not now', 'noodled' ))}</button>`;
  b.querySelector('#installYes').onclick = doInstall;
  b.querySelector('#installNo').onclick = () => { localStorage.setItem('noodled_install_dismissed', '1'); hideInstallBanner(); };
  b.classList.add('show');
}
function hideInstallBanner() { const b = document.getElementById('installBanner'); if (b) b.classList.remove('show'); }
async function doInstall() {
  if (!_deferredInstall) return;
  _deferredInstall.prompt();
  try { await _deferredInstall.userChoice; } catch (e) {}
  _deferredInstall = null; hideInstallBanner();
}

/* ── Undo-delete toast ─────────────────────────────────────── */
function showUndoToast(msg, onUndo) {
  let t = document.getElementById('undoToast');
  if (!t) { t = document.createElement('div'); t.id = 'undoToast'; t.className = 'undo-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.innerHTML = `<span class="ut-msg"></span><button type="button" class="ut-btn">${esc(__( 'Undo', 'noodled' ))}</button>`;
  t.querySelector('.ut-msg').textContent = msg;
  let done = false;
  t.querySelector('.ut-btn').onclick = async () => { if (done) return; done = true; t.classList.remove('show'); try { await onUndo(); } catch (e) {} };
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 6000);
}
async function undoDelete(id) {
  try { await api.restore_note(id); } catch (e) { showToast(__( 'Undo failed', 'noodled' )); return; }
  await loadNotebooks(); await loadNotes(); updateTrashCount();
  showToast(__( 'Restored', 'noodled' ));
}

/* ── Recent-note quick switcher (Ctrl-E) ───────────────────── */
function showRecentSwitcher() {
  const ids = _recentViewed.filter(id => !activeNote || id !== activeNote.id);
  const items = ids.map(id => notes.find(n => n.id === id)).filter(Boolean).slice(0, 8);
  if (!items.length) { showToast(__( 'No recent notes yet', 'noodled' )); return; }
  const el = document.getElementById('modalContainer');
  el.innerHTML = `<div class="modal-overlay cmdp-overlay"><div class="cmdp"><div class="cmdp-head">${esc(__( 'Recent notes', 'noodled' ))}</div><div class="cmdp-list" id="rsList">${items.map((n, i) => `<div class="cmdp-i ${i === 0 ? 'on' : ''}" data-id="${n.id}">${icon('file-text')} ${esc(n.title)}<span class="cmdp-sub">${esc(n.notebook || '')}</span></div>`).join('')}</div></div></div>`;
  const list = el.querySelector('#rsList');
  let hi = 0;
  const rows = [...list.querySelectorAll('.cmdp-i')];
  function paint() { rows.forEach((r, i) => r.classList.toggle('on', i === hi)); }
  function go(i) { const r = rows[i]; document.getElementById('modalContainer').innerHTML = ''; if (r) selectNote(+r.dataset.id); }
  list.addEventListener('mousedown', e => { const it = e.target.closest('.cmdp-i'); if (it) go(rows.indexOf(it)); });
  const onKey = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hi + 1, rows.length - 1); paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(hi - 1, 0); paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); document.removeEventListener('keydown', onKey, true); go(hi); }
    else if (e.key === 'Escape') { document.removeEventListener('keydown', onKey, true); }
  };
  document.addEventListener('keydown', onKey, true);
}

/* ── Editor slash commands ─────────────────────────────────── */
function editorSlashKey(e) {
  if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
  const el = document.getElementById('noteBody');
  if (!el || document.activeElement !== el) return;
  const sel = window.getSelection();
  if (!sel.rangeCount) return;
  const r = sel.getRangeAt(0);
  const node = r.startContainer;
  const before = node.nodeType === 3 ? node.textContent.slice(0, r.startOffset) : '';
  if (before.trim() !== '') return; // only at the start of an empty line
  e.preventDefault();
  let rect; try { rect = r.getBoundingClientRect(); } catch (_) {}
  const x = (rect && rect.left) || 120, y = (rect && rect.bottom) || 160;
  openSlashMenu(x, y);
}
function appendBlock(md) {
  const el = document.getElementById('noteBody');
  if (!el || !activeNote) return;
  const body = htmlToMarkdown(el);
  activeNote.body = (body ? body.replace(/\s+$/, '') + '\n\n' : '') + md + '\n';
  saveAndRerender();
}
function openSlashMenu(x, y) {
  const opts = [
    { label: __( 'Heading', 'noodled' ), icon: icon('heading'), run: () => insertHeading() },
    { label: __( 'Checklist', 'noodled' ), icon: icon('list-checks'), run: () => insertChecklistItem() },
    { label: __( 'Bullet list', 'noodled' ), icon: icon('list'), run: () => insertBullet() },
    { label: __( 'Numbered list', 'noodled' ), icon: icon('list-ordered'), run: () => insertNumberedList() },
    { label: __( 'Divider', 'noodled' ), icon: icon('minus'), run: () => appendBlock('---') },
    /* translators: %s is a column header placeholder for a new table */
    { label: __( 'Table', 'noodled' ), icon: icon('table'), run: () => appendBlock(`| ${__( 'Column', 'noodled' )} | ${__( 'Column', 'noodled' )} |\n| --- | --- |\n|  |  |`) },
    { label: __( "Today's date", 'noodled' ), icon: icon('calendar'), run: () => appendBlock(new Date().toLocaleDateString()) },
  ];
  let menu = document.getElementById('slashMenu');
  if (menu) menu.remove();
  menu = document.createElement('div');
  menu.id = 'slashMenu'; menu.className = 'slash-menu';
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-label', __( 'Slash commands', 'noodled' ));
  menu.innerHTML = opts.map((o, i) => `<div class="slash-i ${i === 0 ? 'on' : ''}" data-i="${i}" id="slash-opt-${i}" role="option" aria-selected="${i === 0 ? 'true' : 'false'}"><span class="slash-ic" aria-hidden="true">${o.icon}</span>${o.label}</div>`).join('');
  document.body.appendChild(menu);
  const vw = window.innerWidth, vh = window.innerHeight;
  menu.style.left = Math.min(x, vw - menu.offsetWidth - 12) + 'px';
  menu.style.top = Math.min(y + 6, vh - menu.offsetHeight - 12) + 'px';
  let hi = 0;
  const rows = [...menu.querySelectorAll('.slash-i')];
  const paint = () => rows.forEach((r, i) => { const on = i === hi; r.classList.toggle('on', on); r.setAttribute('aria-selected', on ? 'true' : 'false'); });
  const close = () => { menu.remove(); document.removeEventListener('keydown', onKey, true); };
  const pick = i => { close(); opts[i] && opts[i].run(); };
  const onKey = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hi + 1, rows.length - 1); paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(hi - 1, 0); paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(hi); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key.length === 1 || e.key === 'Backspace') { close(); } // typing dismisses it
  };
  document.addEventListener('keydown', onKey, true);
  menu.addEventListener('mousedown', e => { const it = e.target.closest('.slash-i'); if (it) { e.preventDefault(); pick(+it.dataset.i); } });
}

/* ── Editor [[wikilink]] / #tag autocomplete ───────────────── */
let _acState = null;
function allTags() {
  return Object.keys(tagCounts());
}
function editorAutocomplete() {
  const el = document.getElementById('noteBody');
  if (!el || document.activeElement !== el) { hideAutocomplete(); return; }
  const sel = window.getSelection();
  if (!sel.rangeCount) { hideAutocomplete(); return; }
  const r = sel.getRangeAt(0);
  const node = r.startContainer;
  if (node.nodeType !== 3) { hideAutocomplete(); return; }
  const before = node.textContent.slice(0, r.startOffset);
  let m;
  if ((m = before.match(/\[\[([^\]]*)$/))) {
    const q = m[1].toLowerCase();
    const titles = [...new Set([...notes, ...(noteIndex || [])].map(n => n.title).filter(Boolean))];
    const matches = titles.filter(t => t.toLowerCase().includes(q)).slice(0, 6);
    showAutocomplete('link', m[1], matches, r);
  } else if ((m = before.match(/(?:^|\s)#([a-zA-Z][\w-]*)$/))) {
    const q = m[1].toLowerCase();
    const matches = allTags().filter(t => t.toLowerCase().startsWith(q) && t.toLowerCase() !== q).slice(0, 6);
    showAutocomplete('tag', m[1], matches, r);
  } else { hideAutocomplete(); }
}
function showAutocomplete(type, typed, matches, range) {
  if (!matches.length) { hideAutocomplete(); return; }
  let box = document.getElementById('acBox');
  if (!box) { box = document.createElement('div'); box.id = 'acBox'; box.className = 'ac-box'; box.setAttribute('role', 'listbox'); document.body.appendChild(box); }
  _acState = { type, typed, matches, hi: 0 };
  box.innerHTML = matches.map((mtext, i) => `<div class="ac-i ${i === 0 ? 'on' : ''}" data-i="${i}" id="ac-opt-${i}" role="option" aria-selected="${i === 0 ? 'true' : 'false'}">${type === 'link' ? icon('link') : '#'} ${esc(mtext)}</div>`).join('');
  let rect; try { rect = range.getBoundingClientRect(); } catch (_) {}
  const x = (rect && rect.left) || 120, y = (rect && rect.bottom) || 160;
  box.style.left = Math.min(x, window.innerWidth - box.offsetWidth - 12) + 'px';
  box.style.top = (y + 6) + 'px';
  box.classList.add('show');
  box.onmousedown = e => { const it = e.target.closest('.ac-i'); if (it) { e.preventDefault(); applyAutocomplete(+it.dataset.i); } };
}
function hideAutocomplete() { const box = document.getElementById('acBox'); if (box) box.classList.remove('show'); _acState = null; }
function applyAutocomplete(i) {
  if (!_acState) return;
  const choice = _acState.matches[i != null ? i : _acState.hi];
  if (choice == null) { hideAutocomplete(); return; }
  // Insert the missing suffix so "[[Dish" → "[[Dishwasher]]" / "#dro" → "#drones ".
  const suffix = _acState.type === 'link'
    ? choice.slice(_acState.typed.length) + ']]'
    : choice.slice(_acState.typed.length) + ' ';
  try { document.execCommand('insertText', false, suffix); } catch (_) {}
  hideAutocomplete();
  if (typeof schedSave === 'function') schedSave();
}
// Capture-phase nav so the editor's own Enter handler doesn't fire while the
// autocomplete popup is open.
function acNav(e) {
  if (!_acState) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); _acState.hi = Math.min(_acState.hi + 1, _acState.matches.length - 1); paintAc(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); _acState.hi = Math.max(_acState.hi - 1, 0); paintAc(); }
  else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); applyAutocomplete(_acState.hi); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideAutocomplete(); }
}
function paintAc() {
  const box = document.getElementById('acBox'); if (!box || !_acState) return;
  [...box.querySelectorAll('.ac-i')].forEach((r, i) => { const on = i === _acState.hi; r.classList.toggle('on', on); r.setAttribute('aria-selected', on ? 'true' : 'false'); });
}

/* ── Print / Save as PDF a single note ─────────────────────── */
function printNote() {
  if (!activeNote) { showToast(__( 'Open a note first', 'noodled' )); return; }
  let area = document.getElementById('printArea');
  if (!area) { area = document.createElement('div'); area.id = 'printArea'; document.body.appendChild(area); }
  area.innerHTML = `<h1 class="print-title">${esc(activeNote.title || __( 'Untitled', 'noodled' ))}</h1><div class="print-body">${renderMarkdown(activeNote.body || '')}</div>`;
  window.print();
}

/* ── Download the current note as a .md file ───────────────── */
function downloadNoteMd() {
  if (!activeNote) { showToast(__( 'Open a note first', 'noodled' )); return; }
  const fm = ['---', 'title: ' + (activeNote.title || ''), 'created: ' + (activeNote.created || ''), 'modified: ' + (activeNote.modified || ''), '---', '', activeNote.body || ''].join('\n');
  const blob = new Blob([fm], { type: 'text/markdown' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (activeNote.slug || activeNote.title || 'note').replace(/[^\w.-]+/g, '-') + '.md';
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
