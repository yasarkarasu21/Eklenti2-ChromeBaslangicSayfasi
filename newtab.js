// Tuval v2.2 — Pure Chrome-Native Personal Start Workspace

const STORAGE_KEY = 'tuval_state_v1';
const GEMINI_KEY_STORAGE = 'tuval_gemini_key_v1';
const COLS = 12;
const ROWS = 8;

const SEARCH_ENGINES = {
  google:  { label: 'Google',  url: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}` },
  github:  { label: 'GitHub',  url: (q) => `https://github.com/search?q=${encodeURIComponent(q)}` },
  youtube: { label: 'YouTube', url: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` },
  gemini:  { label: 'Gemini',  url: (q) => `https://gemini.google.com/app?q=${encodeURIComponent(q)}` }
};

const WIDGET_DEFAULTS = {
  search:     { title: 'Arama',             w: 6, h: 1, data: { engine: 'google' } },
  bookmarks:  { title: 'Chrome Yer İmleri', w: 4, h: 4, data: {} },
  shortcuts:  { title: 'Kısayollar',        w: 4, h: 4, data: { items: [] } },
  links:      { title: 'Hızlı Linkler',     w: 4, h: 3, data: { items: [] } },
  macros:     { title: 'Sekme Makroları',   w: 4, h: 3, data: { items: [] } },
  tabs:       { title: 'Açık Sekmeler',     w: 4, h: 4, data: {} },
  recent:     { title: 'Son Kapatılanlar',  w: 4, h: 3, data: {} },
  extensions: { title: 'Chrome Eklentileri', w: 4, h: 3, data: {} },
  history:    { title: 'Son Geçmiş',        w: 4, h: 3, data: {} },
  downloads:  { title: 'Son İndirilenler',  w: 4, h: 3, data: {} },
  gemini:     { title: 'Gemini Sohbet',     w: 4, h: 5, data: { messages: [], model: 'gemini-3.5-flash-lite' } }
};

const VALID_TYPES = new Set(Object.keys(WIDGET_DEFAULTS));

function createDefaultWidgets() {
  return [
    { id: 'w_search',    type: 'search',     title: 'Arama',              col: 4, row: 1, w: 6, h: 1, data: { engine: 'google' } },
    { id: 'w_bookmarks', type: 'bookmarks',  title: 'Chrome Yer İmleri',  col: 1, row: 2, w: 4, h: 4, data: {} },
    { id: 'w_ext',       type: 'extensions', title: 'Chrome Eklentileri', col: 1, row: 6, w: 4, h: 3, data: {} },
    { id: 'w_tabs',      type: 'tabs',       title: 'Açık Sekmeler',      col: 5, row: 2, w: 4, h: 4, data: {} },
    { id: 'w_recent',    type: 'recent',     title: 'Son Kapatılanlar',   col: 5, row: 6, w: 4, h: 3, data: {} },
    { id: 'w_shortcuts', type: 'shortcuts',  title: 'Kısayollar',         col: 9, row: 2, w: 4, h: 4, data: { items: [] } },
    { id: 'w_downloads', type: 'downloads',  title: 'Son İndirilenler',   col: 9, row: 6, w: 4, h: 3, data: {} }
  ];
}

function createDefaultState() {
  return {
    appearance: {
      theme: 'obsidian',
      font: 'sans',
      wallpaper: '',
      wallpaperFit: 'cover',
      wallpaperScale: 40,
      wallpaperPos: 'center center',
      dim: 55,
      blur: 0,
      cardOpacity: 84
    },
    activeWorkspaceId: 'ws_main',
    defaultWorkspaceId: 'ws_main',
    workspaces: [
      { id: 'ws_main', name: 'Ana', widgets: createDefaultWidgets() }
    ]
  };
}

let appState = createDefaultState();
let isEditing = false;

let chromeBookmarks = [];
let bookmarksBarId = '1';
let chromeExtensions = [];
let openTabs = [];
let recentTabs = [];
let chromeHistory = [];
let chromeDownloads = [];
let geminiApiKey = '';
let geminiAvailableModels = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.5-pro',
  'gemini-2.5-pro'
];

let linkModalContext = { mode: 'links', widgetId: null, editIndex: null, bookmarkId: null };
let macroModalContext = { widgetId: null, editIndex: null };

let paletteItems = [];
let paletteIndex = 0;

const els = {};

function cacheDom() {
  const ids = [
    'wallpaperLayer', 'wallpaperDim', 'gridGuide', 'canvas', 'workspaceBar',
    'cornerControls', 'btnOpenPalette', 'btnEnterEdit',
    'editToolbar', 'btnAddWidget', 'btnAppearance', 'btnExitEdit',
    'addModal', 'linkModal', 'linkModalTitle', 'linkTitleInput', 'linkUrlInput', 'btnSaveLink',
    'workspaceModal', 'workspaceNameInput', 'btnSaveWorkspace',
    'macroModal', 'macroNameInput', 'macroUrlsInput', 'btnSaveMacro',
    'paletteModal', 'paletteInput', 'paletteResults',
    'appearanceDrawer', 'btnCloseDrawer',
    'wallpaperUrlInput', 'btnUploadWallpaper', 'btnClearWallpaper', 'wallpaperFileInput',
    'customScaleGroup', 'scaleSlider', 'scaleValue',
    'dimSlider', 'dimValue', 'blurSlider', 'blurValue', 'opacitySlider', 'opacityValue',
    'btnExportLayout', 'btnImportLayout', 'btnResetLayout', 'importLayoutInput',
    'toast'
  ];
  for (const id of ids) els[id] = document.getElementById(id);
}

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2200);
}

function getActiveWorkspace() {
  let ws = appState.workspaces.find((w) => w.id === appState.activeWorkspaceId);
  if (!ws) {
    ws = appState.workspaces[0];
    appState.activeWorkspaceId = ws.id;
  }
  return ws;
}

async function loadState() {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  const raw = stored[STORAGE_KEY];
  if (!raw) {
    appState = createDefaultState();
    await saveState();
    return;
  }

  let workspaces = [];
  if (Array.isArray(raw.workspaces) && raw.workspaces.length > 0) {
    workspaces = raw.workspaces;
  } else if (Array.isArray(raw.widgets)) {
    workspaces = [{ id: 'ws_main', name: 'Ana', widgets: raw.widgets }];
  }

  // Filter out removed non-Chrome widget types cleanly
  let changed = false;
  for (const ws of workspaces) {
    const before = (ws.widgets || []).length;
    ws.widgets = (ws.widgets || []).filter((w) => VALID_TYPES.has(w.type));
    if (ws.widgets.length !== before) changed = true;
  }

  if (workspaces.length === 0 || (workspaces.length === 1 && workspaces[0].widgets.length === 0)) {
    appState = createDefaultState();
    await saveState();
    return;
  }

  const defaultId =
    raw.defaultWorkspaceId && workspaces.some((w) => w.id === raw.defaultWorkspaceId)
      ? raw.defaultWorkspaceId
      : workspaces[0].id;

  appState = {
    appearance: { ...createDefaultState().appearance, ...(raw.appearance || {}) },
    activeWorkspaceId: defaultId,
    defaultWorkspaceId: defaultId,
    workspaces
  };
  if (changed) await saveState();
}

async function saveState() {
  await chrome.storage.local.set({ [STORAGE_KEY]: appState });
}

async function loadGeminiKey() {
  const res = await chrome.storage.local.get(GEMINI_KEY_STORAGE);
  geminiApiKey = typeof res[GEMINI_KEY_STORAGE] === 'string' ? res[GEMINI_KEY_STORAGE].trim() : '';
  if (geminiApiKey) loadGeminiModels().catch(() => {});
}

async function saveGeminiKey(key) {
  geminiApiKey = (key || '').trim();
  await chrome.storage.local.set({ [GEMINI_KEY_STORAGE]: geminiApiKey });
  if (geminiApiKey) await loadGeminiModels();
}

async function loadGeminiModels() {
  if (!geminiApiKey) return;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(geminiApiKey)}`
    );
    if (!res.ok) return;
    const data = await res.json();
    const list = (data.models || [])
      .filter((m) =>
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent') &&
        /^models\/gemini-/i.test(m.name) &&
        !/embedding|tts|image|vision|aqa/i.test(m.name)
      )
      .map((m) => m.name.replace(/^models\//, ''))
      .sort((a, b) => b.localeCompare(a));

    if (list.length > 0) {
      geminiAvailableModels = list;
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') renderCanvas();
    }
  } catch (_) {}
}

// === CHROME NATIVE DATA LOADERS ===

async function loadChromeBookmarks() {
  try {
    const tree = await chrome.bookmarks.getTree();
    const list = [];
    const walk = (nodes) => {
      for (const n of nodes) {
        if (n.url) {
          list.push({
            id: n.id,
            parentId: n.parentId,
            index: n.index,
            title: n.title || n.url,
            url: n.url
          });
        }
        if (n.children) walk(n.children);
      }
    };
    const bar = tree?.[0]?.children?.[0];
    if (bar) {
      bookmarksBarId = bar.id;
      if (bar.children) walk(bar.children);
    }
    if (list.length === 0 && tree) walk(tree);
    chromeBookmarks = list;
  } catch (_) {
    chromeBookmarks = [];
  }
}

async function loadChromeExtensions() {
  try {
    const all = await chrome.management.getAll();
    const selfId = chrome.runtime.id;
    chromeExtensions = all
      .filter((e) => e.type === 'extension' && e.id !== selfId)
      .sort((a, b) => Number(b.enabled) - Number(a.enabled) || a.name.localeCompare(b.name, 'tr'));
  } catch (_) {
    chromeExtensions = [];
  }
}

async function loadOpenTabs() {
  try {
    const tabs = await chrome.tabs.query({ currentWindow: true });
    openTabs = tabs.filter((t) => t.url && !t.url.startsWith('chrome://newtab'));
  } catch (_) {
    openTabs = [];
  }
}

async function loadRecentTabs() {
  try {
    if (!chrome.sessions?.getRecentlyClosed) return;
    const sessions = await chrome.sessions.getRecentlyClosed({ maxResults: 15 });
    const list = [];
    for (const s of sessions) {
      if (s.tab && s.tab.url) {
        list.push({ sessionId: s.tab.sessionId, title: s.tab.title || s.tab.url, url: s.tab.url });
      } else if (s.window && s.window.tabs?.length) {
        const first = s.window.tabs[0];
        list.push({
          sessionId: s.window.sessionId,
          title: `${first.title || 'Pencere'} (+${s.window.tabs.length - 1})`,
          url: first.url || ''
        });
      }
    }
    recentTabs = list;
  } catch (_) {
    recentTabs = [];
  }
}

async function loadChromeHistory() {
  try {
    if (!chrome.history?.search) return;
    const items = await chrome.history.search({ text: '', maxResults: 25, startTime: Date.now() - 7 * 86400000 });
    chromeHistory = items.filter((h) => h.url && !h.url.startsWith('chrome-extension://'));
  } catch (_) {
    chromeHistory = [];
  }
}

async function loadChromeDownloads() {
  try {
    if (!chrome.downloads?.search) return;
    const items = await chrome.downloads.search({ limit: 15, orderBy: ['-startTime'] });
    chromeDownloads = items.filter((d) => d.filename);
  } catch (_) {
    chromeDownloads = [];
  }
}

function navigateToUrl(url, newTab = false) {
  if (!url) return;
  if (/^(chrome|edge|file|chrome-extension):\/\//i.test(url)) {
    if (newTab) chrome.tabs.create({ url });
    else chrome.tabs.update({ url });
    return;
  }
  if (newTab) chrome.tabs.create({ url });
  else window.location.href = url;
}

function getFaviconUrl(pageUrl) {
  try {
    const u = new URL(chrome.runtime.getURL('/_favicon/'));
    u.searchParams.set('pageUrl', pageUrl);
    u.searchParams.set('size', '32');
    return u.toString();
  } catch (_) {
    return '';
  }
}

function getExtIconUrl(ext) {
  if (!ext.icons || ext.icons.length === 0) return '';
  const sorted = [...ext.icons].sort((a, b) => b.size - a.size);
  const ideal = sorted.find((i) => i.size >= 24 && i.size <= 64) || sorted[0];
  return ideal ? ideal.url : '';
}

function buildGridGuide() {
  els.gridGuide.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (let i = 0; i < COLS * ROWS; i++) {
    const cell = document.createElement('div');
    cell.className = 'grid-cell-dot';
    frag.appendChild(cell);
  }
  els.gridGuide.appendChild(frag);
}

function applyAppearance() {
  const a = appState.appearance;
  document.documentElement.setAttribute('data-theme', a.theme || 'obsidian');
  document.documentElement.setAttribute('data-font', a.font || 'sans');
  document.documentElement.style.setProperty('--card-alpha', (a.cardOpacity / 100).toFixed(2));

  const fit = a.wallpaperFit || 'cover';
  const scale = a.wallpaperScale || 40;

  if (a.wallpaper) {
    els.wallpaperLayer.style.backgroundImage = `url("${a.wallpaper}")`;
    els.wallpaperLayer.style.backgroundSize = fit === 'custom' ? `${scale}% auto` : fit;
    els.wallpaperLayer.style.backgroundPosition = a.wallpaperPos || 'center center';
    els.wallpaperLayer.style.filter = a.blur > 0 ? `blur(${a.blur}px)` : 'none';
    els.wallpaperLayer.style.transform = a.blur > 0 ? 'scale(1.06)' : 'none';
    els.wallpaperDim.style.opacity = String((a.dim || 0) / 100);
  } else {
    els.wallpaperLayer.style.backgroundImage = 'none';
    els.wallpaperLayer.style.transform = 'none';
    els.wallpaperDim.style.opacity = '0';
  }

  document.querySelectorAll('.theme-chip').forEach((b) => b.classList.toggle('active', b.dataset.themePick === a.theme));
  document.querySelectorAll('.font-chip').forEach((b) => b.classList.toggle('active', b.dataset.fontPick === a.font));
  document.querySelectorAll('.fit-chip').forEach((b) => b.classList.toggle('active', b.dataset.fitPick === fit));
  document.querySelectorAll('.pos-chip').forEach((b) => b.classList.toggle('active', b.dataset.posPick === (a.wallpaperPos || 'center center')));
  els.customScaleGroup.classList.toggle('hidden', fit !== 'custom');
  els.scaleSlider.value = scale;
  els.scaleValue.textContent = `${scale}%`;
  els.dimSlider.value = a.dim;
  els.dimValue.textContent = `${a.dim}%`;
  els.blurSlider.value = a.blur;
  els.blurValue.textContent = `${a.blur}px`;
  els.opacitySlider.value = a.cardOpacity;
  els.opacityValue.textContent = `${a.cardOpacity}%`;
  if (!a.wallpaper.startsWith('data:')) els.wallpaperUrlInput.value = a.wallpaper || '';
}

function setEditMode(enabled) {
  isEditing = enabled;
  document.body.classList.toggle('editing', enabled);
  els.gridGuide.classList.toggle('hidden', !enabled);
  els.editToolbar.classList.toggle('hidden', !enabled);
  els.cornerControls.classList.toggle('hidden', enabled);
  if (!enabled) els.appearanceDrawer.classList.add('hidden');
}

let openWsContextMenu = null;

function closeWsContextMenu() {
  if (openWsContextMenu) {
    openWsContextMenu.remove();
    openWsContextMenu = null;
  }
}

async function renameWorkspace(ws) {
  const next = prompt('Masaüstü adı:', ws.name);
  if (!next || !next.trim()) return;
  ws.name = next.trim().slice(0, 22);
  await saveState();
  renderWorkspaces();
  showToast(`Masaüstü adı "${ws.name}" oldu.`);
}

function showWsContextMenu(e, ws) {
  e.preventDefault();
  closeWsContextMenu();

  const menu = document.createElement('div');
  menu.className = 'ws-context-menu';

  const isDef = appState.defaultWorkspaceId === ws.id;

  const mkItem = (label, cls, fn) => {
    const b = document.createElement('button');
    b.className = `ws-ctx-item${cls ? ' ' + cls : ''}`;
    b.textContent = label;
    b.addEventListener('click', async () => {
      closeWsContextMenu();
      await fn();
    });
    menu.appendChild(b);
  };

  if (!isDef) {
    mkItem('Varsayılan Masaüstü Yap', '', async () => {
      appState.defaultWorkspaceId = ws.id;
      await saveState();
      renderWorkspaces();
      showToast(`"${ws.name}" varsayılan masaüstü yapıldı.`);
    });
  } else {
    mkItem('✓ Varsayılan Masaüstü', '', () => {});
  }

  mkItem('Adını Değiştir', '', () => renameWorkspace(ws));

  if (appState.workspaces.length > 1) {
    mkItem('Sil', 'danger', async () => {
      if (!confirm(`"${ws.name}" masaüstü silinsin mi?`)) return;
      appState.workspaces = appState.workspaces.filter((item) => item.id !== ws.id);
      if (appState.activeWorkspaceId === ws.id) appState.activeWorkspaceId = appState.workspaces[0].id;
      if (appState.defaultWorkspaceId === ws.id) appState.defaultWorkspaceId = appState.workspaces[0].id;
      await saveState();
      renderWorkspaces();
      renderCanvas();
    });
  }

  document.body.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  const left = Math.min(window.innerWidth - rect.width - 10, Math.max(10, e.clientX));
  const top = Math.max(10, e.clientY - rect.height - 6);
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
  openWsContextMenu = menu;
}

function renderWorkspaces() {
  const bar = els.workspaceBar;
  bar.innerHTML = '';

  appState.workspaces.forEach((ws) => {
    const isDef = appState.defaultWorkspaceId === ws.id;
    const btn = document.createElement('button');
    btn.className = `ws-btn${ws.id === appState.activeWorkspaceId ? ' active' : ''}`;
    btn.title = `${ws.name}${isDef ? ' (Varsayılan)' : ''} · Ad değiştirmek için çift tıkla, menü için sağ tıkla`;

    if (isDef) {
      const dot = document.createElement('span');
      dot.className = 'ws-default-dot';
      btn.appendChild(dot);
    }

    const lbl = document.createElement('span');
    lbl.textContent = ws.name;
    btn.appendChild(lbl);

    btn.addEventListener('click', async () => {
      appState.activeWorkspaceId = ws.id;
      await saveState();
      renderWorkspaces();
      renderCanvas();
    });

    btn.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      renameWorkspace(ws);
    });

    btn.addEventListener('contextmenu', (e) => showWsContextMenu(e, ws));

    bar.appendChild(btn);
  });

  const addBtn = document.createElement('button');
  addBtn.className = 'ws-btn';
  addBtn.textContent = '+';
  addBtn.title = 'Yeni masaüstü ekle';
  addBtn.addEventListener('click', () => {
    els.workspaceNameInput.value = '';
    els.workspaceModal.classList.remove('hidden');
    setTimeout(() => els.workspaceNameInput.focus(), 30);
  });
  bar.appendChild(addBtn);
}

// === CROSS-WIDGET LINK DRAG & DROP + IN-WIDGET REORDER ===

const LINK_MIME = 'application/x-tuval-link';
let activeLinkDrag = null;

function makeLinkDraggable(el, linkObj, meta = null) {
  el.draggable = true;
  el.addEventListener('dragstart', (e) => {
    if (isEditing) {
      e.preventDefault();
      return;
    }
    activeLinkDrag = meta ? { ...meta } : null;
    e.dataTransfer.effectAllowed = 'copyMove';
    if (linkObj && linkObj.url) {
      e.dataTransfer.setData(LINK_MIME, JSON.stringify({
        title: linkObj.title || linkObj.url,
        url: linkObj.url
      }));
      e.dataTransfer.setData('text/uri-list', linkObj.url);
      e.dataTransfer.setData('text/plain', linkObj.url);
    } else {
      e.dataTransfer.setData('text/plain', meta?.sourceWidgetId || 'reorder');
    }
  });
  el.addEventListener('dragend', () => {
    activeLinkDrag = null;
    document.querySelectorAll('.reorder-over').forEach((n) => n.classList.remove('reorder-over'));
  });
}

function makeReorderDropTarget(tileEl, widgetId, onReorder) {
  tileEl.addEventListener('dragover', (e) => {
    if (isEditing) return;
    if (activeLinkDrag && activeLinkDrag.sourceWidgetId === widgetId) {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'move';
      tileEl.classList.add('reorder-over');
    }
  });
  tileEl.addEventListener('dragleave', () => {
    tileEl.classList.remove('reorder-over');
  });
  tileEl.addEventListener('drop', async (e) => {
    tileEl.classList.remove('reorder-over');
    if (isEditing) return;
    if (activeLinkDrag && activeLinkDrag.sourceWidgetId === widgetId) {
      e.preventDefault();
      e.stopPropagation();
      const dragInfo = activeLinkDrag;
      activeLinkDrag = null;
      await onReorder(dragInfo);
    }
  });
}

function parseDroppedLink(dataTransfer) {
  if (!dataTransfer) return null;
  const raw = dataTransfer.getData(LINK_MIME);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.url) return parsed;
    } catch (_) {}
  }
  const uri = (dataTransfer.getData('text/uri-list') || dataTransfer.getData('text/plain') || '').trim();
  if (/^https?:\/\//i.test(uri)) {
    return { title: uri.replace(/^https?:\/\/(www\.)?/, '').split('/')[0], url: uri };
  }
  return null;
}

function makeLinkDropTarget(targetEl, onDropLink, ignoreWidgetId = null) {
  targetEl.addEventListener('dragover', (e) => {
    if (isEditing) return;
    if (ignoreWidgetId && activeLinkDrag && activeLinkDrag.sourceWidgetId === ignoreWidgetId) return;
    if (
      e.dataTransfer.types.includes(LINK_MIME) ||
      e.dataTransfer.types.includes('text/uri-list')
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      targetEl.classList.add('link-drop-over');
    }
  });
  targetEl.addEventListener('dragleave', (e) => {
    if (!targetEl.contains(e.relatedTarget)) {
      targetEl.classList.remove('link-drop-over');
    }
  });
  targetEl.addEventListener('drop', async (e) => {
    targetEl.classList.remove('link-drop-over');
    if (isEditing) return;
    if (ignoreWidgetId && activeLinkDrag && activeLinkDrag.sourceWidgetId === ignoreWidgetId) return;
    const link = parseDroppedLink(e.dataTransfer);
    if (!link) return;
    e.preventDefault();
    e.stopPropagation();
    await onDropLink(link);
  });
}

// Grid Placement & Drag/Resize
function findFreeSlot(w, h) {
  const widgets = getActiveWorkspace().widgets;
  const occupied = Array.from({ length: ROWS + 1 }, () => Array(COLS + 1).fill(false));
  for (const item of widgets) {
    for (let r = item.row; r < Math.min(ROWS + 1, item.row + item.h); r++) {
      for (let c = item.col; c < Math.min(COLS + 1, item.col + item.w); c++) occupied[r][c] = true;
    }
  }
  for (let r = 1; r <= ROWS - h + 1; r++) {
    for (let c = 1; c <= COLS - w + 1; c++) {
      let fits = true;
      for (let rr = r; rr < r + h && fits; rr++) {
        for (let cc = c; cc < c + w && fits; cc++) if (occupied[rr][cc]) fits = false;
      }
      if (fits) return { col: c, row: r };
    }
  }
  return { col: 1, row: 1 };
}

function clientToCell(clientX, clientY) {
  const rect = els.canvas.getBoundingClientRect();
  const style = getComputedStyle(els.canvas);
  const padL = parseFloat(style.paddingLeft) || 0;
  const padT = parseFloat(style.paddingTop) || 0;
  const padR = parseFloat(style.paddingRight) || 0;
  const padB = parseFloat(style.paddingBottom) || 0;
  const innerW = rect.width - padL - padR;
  const innerH = rect.height - padT - padB;
  const relX = Math.max(0, Math.min(innerW - 1, clientX - rect.left - padL));
  const relY = Math.max(0, Math.min(innerH - 1, clientY - rect.top - padT));
  return {
    col: Math.max(1, Math.min(COLS, Math.floor((relX / innerW) * COLS) + 1)),
    row: Math.max(1, Math.min(ROWS, Math.floor((relY / innerH) * ROWS) + 1))
  };
}

function attachGridInteraction(widgetEl, widgetObj) {
  widgetEl.addEventListener('pointerdown', (e) => {
    if (!isEditing) return;
    if (e.target.closest('.resize-handle, .w-delete, input, textarea, select, button')) return;
    e.preventDefault();
    const startCell = clientToCell(e.clientX, e.clientY);
    const offsetCol = startCell.col - widgetObj.col;
    const offsetRow = startCell.row - widgetObj.row;
    let targetCol = widgetObj.col;
    let targetRow = widgetObj.row;

    const ghost = document.createElement('div');
    ghost.className = 'snap-ghost';
    ghost.style.gridColumn = `${targetCol} / span ${widgetObj.w}`;
    ghost.style.gridRow = `${targetRow} / span ${widgetObj.h}`;
    els.canvas.appendChild(ghost);
    widgetEl.classList.add('dragging-active');

    const onMove = (ev) => {
      const cell = clientToCell(ev.clientX, ev.clientY);
      targetCol = Math.max(1, Math.min(COLS - widgetObj.w + 1, cell.col - offsetCol));
      targetRow = Math.max(1, Math.min(ROWS - widgetObj.h + 1, cell.row - offsetRow));
      ghost.style.gridColumn = `${targetCol} / span ${widgetObj.w}`;
      ghost.style.gridRow = `${targetRow} / span ${widgetObj.h}`;
    };

    const onUp = async () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      ghost.remove();
      widgetEl.classList.remove('dragging-active');
      if (targetCol !== widgetObj.col || targetRow !== widgetObj.row) {
        widgetObj.col = targetCol;
        widgetObj.row = targetRow;
        widgetEl.style.gridColumn = `${widgetObj.col} / span ${widgetObj.w}`;
        widgetEl.style.gridRow = `${widgetObj.row} / span ${widgetObj.h}`;
        await saveState();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });

  const handle = widgetEl.querySelector('.resize-handle');
  if (handle) {
    handle.addEventListener('pointerdown', (e) => {
      if (!isEditing) return;
      e.preventDefault();
      e.stopPropagation();
      let targetW = widgetObj.w;
      let targetH = widgetObj.h;

      const ghost = document.createElement('div');
      ghost.className = 'snap-ghost';
      ghost.style.gridColumn = `${widgetObj.col} / span ${targetW}`;
      ghost.style.gridRow = `${widgetObj.row} / span ${targetH}`;
      els.canvas.appendChild(ghost);

      const onMove = (ev) => {
        const cell = clientToCell(ev.clientX, ev.clientY);
        targetW = Math.max(2, Math.min(COLS - widgetObj.col + 1, cell.col - widgetObj.col + 1));
        targetH = Math.max(1, Math.min(ROWS - widgetObj.row + 1, cell.row - widgetObj.row + 1));
        ghost.style.gridColumn = `${widgetObj.col} / span ${targetW}`;
        ghost.style.gridRow = `${widgetObj.row} / span ${targetH}`;
      };

      const onUp = async () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        ghost.remove();
        if (targetW !== widgetObj.w || targetH !== widgetObj.h) {
          widgetObj.w = targetW;
          widgetObj.h = targetH;
          widgetEl.style.gridColumn = `${widgetObj.col} / span ${widgetObj.w}`;
          widgetEl.style.gridRow = `${widgetObj.row} / span ${widgetObj.h}`;
          await saveState();
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }
}

function createWidgetHeader(w, rightNodes = []) {
  const head = document.createElement('div');
  head.className = 'widget-head';

  const titleInput = document.createElement('input');
  titleInput.className = 'widget-title';
  titleInput.value = w.title || '';
  titleInput.addEventListener('change', async () => {
    w.title = titleInput.value.trim() || WIDGET_DEFAULTS[w.type]?.title || 'Alan';
    titleInput.value = w.title;
    await saveState();
  });
  head.appendChild(titleInput);

  if (rightNodes.length > 0) {
    const acts = document.createElement('div');
    acts.className = 'widget-head-actions';
    for (const node of rightNodes) acts.appendChild(node);
    head.appendChild(acts);
  }
  return head;
}

function renderCanvas() {
  const ws = getActiveWorkspace();
  els.canvas.innerHTML = '';

  for (const w of ws.widgets) {
    const el = document.createElement('section');
    el.className = 'widget';
    el.dataset.id = w.id;
    el.dataset.type = w.type;
    el.style.gridColumn = `${w.col} / span ${w.w}`;
    el.style.gridRow = `${w.row} / span ${w.h}`;

    const delBtn = document.createElement('button');
    delBtn.className = 'w-delete';
    delBtn.textContent = '✕';
    delBtn.title = 'Alanı kaldır';
    delBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      ws.widgets = ws.widgets.filter((item) => item.id !== w.id);
      await saveState();
      renderCanvas();
    });
    el.appendChild(delBtn);

    if (w.type === 'search') renderSearchWidget(el, w);
    else if (w.type === 'bookmarks') renderBookmarksWidget(el, w);
    else if (w.type === 'shortcuts') renderShortcutsWidget(el, w);
    else if (w.type === 'links') renderLinksWidget(el, w);
    else if (w.type === 'macros') renderMacrosWidget(el, w);
    else if (w.type === 'tabs') renderOpenTabsWidget(el, w);
    else if (w.type === 'recent') renderRecentWidget(el, w);
    else if (w.type === 'extensions') renderExtensionsWidget(el, w);
    else if (w.type === 'history') renderHistoryWidget(el, w);
    else if (w.type === 'downloads') renderDownloadsWidget(el, w);
    else if (w.type === 'gemini') renderGeminiWidget(el, w);

    const resize = document.createElement('div');
    resize.className = 'resize-handle';
    el.appendChild(resize);

    attachGridInteraction(el, w);
    els.canvas.appendChild(el);
  }
}

// 1. Search Widget
function renderSearchWidget(el, w) {
  const inner = document.createElement('div');
  inner.className = 'search-widget-inner';

  const select = document.createElement('select');
  select.className = 'engine-select';
  for (const [key, cfg] of Object.entries(SEARCH_ENGINES)) {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = cfg.label;
    if ((w.data?.engine || 'google') === key) opt.selected = true;
    select.appendChild(opt);
  }
  select.addEventListener('change', async () => {
    w.data = { ...(w.data || {}), engine: select.value };
    await saveState();
  });

  const input = document.createElement('input');
  input.className = 'search-widget-input';
  input.type = 'text';
  input.placeholder = 'Ara veya URL yaz...';
  input.autocomplete = 'off';
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const q = input.value.trim();
      if (!q) return;
      if (/^(https?|chrome|edge):\/\//i.test(q)) navigateToUrl(q);
      else if (/^[\w-]+\.[a-z]{2,}(\/.*)?$/i.test(q) && !q.includes(' ')) navigateToUrl('https://' + q);
      else navigateToUrl((SEARCH_ENGINES[select.value] || SEARCH_ENGINES.google).url(q));
    }
  });

  inner.appendChild(select);
  inner.appendChild(input);
  el.appendChild(inner);
}

function createLayoutToggleBtn(w, defaultMode) {
  if (!w.data) w.data = {};
  const mode = w.data.layout || defaultMode;
  const btn = document.createElement('button');
  btn.className = 'w-btn';
  btn.textContent = mode === 'list' ? 'Kutucuk' : 'Liste';
  btn.title = mode === 'list' ? 'Kutucuk görünümüne geç' : 'Liste görünümüne geç';
  btn.addEventListener('click', async () => {
    w.data.layout = (w.data.layout || defaultMode) === 'list' ? 'grid' : 'list';
    await saveState();
    renderCanvas();
  });
  return btn;
}

// 2. Chrome Bookmarks Widget
function renderBookmarksWidget(el, w) {
  if (!w.data) w.data = {};
  const layout = w.data.layout || 'grid';
  const layoutBtn = createLayoutToggleBtn(w, 'grid');

  const addBtn = document.createElement('button');
  addBtn.className = 'w-btn';
  addBtn.textContent = '+ Yer İmi';
  addBtn.addEventListener('click', () => openLinkModal('bookmark', w.id));

  el.appendChild(createWidgetHeader(w, [layoutBtn, addBtn]));

  const body = document.createElement('div');
  body.className = 'widget-body';

  const filter = document.createElement('input');
  filter.className = 'w-filter';
  filter.type = 'text';
  filter.placeholder = 'Yer imlerinde ara...';
  body.appendChild(filter);

  const grid = document.createElement('div');
  grid.className = `links-grid${layout === 'list' ? ' view-list' : ''}`;
  body.appendChild(grid);

  const draw = () => {
    const q = filter.value.trim().toLocaleLowerCase('tr');
    const items = q
      ? chromeBookmarks.filter((b) => `${b.title} ${b.url}`.toLocaleLowerCase('tr').includes(q))
      : chromeBookmarks;

    grid.innerHTML = '';
    if (items.length === 0) {
      grid.innerHTML = '<div style="color:var(--text-3);font-size:12px;">Yer imi bulunamadı.</div>';
      return;
    }

    for (const bm of items) {
      const a = document.createElement('a');
      a.className = 'link-tile';
      a.href = bm.url;
      a.title = `${bm.title}\n${bm.url}`;

      const ico = document.createElement('img');
      ico.className = 'link-favicon';
      ico.src = getFaviconUrl(bm.url);
      ico.alt = '';
      ico.loading = 'lazy';

      const lbl = document.createElement('span');
      lbl.className = 'link-label';
      lbl.textContent = bm.title;

      const editBtn = document.createElement('button');
      editBtn.className = 'link-edit';
      editBtn.textContent = '✎';
      editBtn.title = 'Yer imini düzenle';
      editBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openLinkModal('bookmark', w.id, { bookmarkId: bm.id, title: bm.title, url: bm.url });
      });

      const rem = document.createElement('button');
      rem.className = 'link-remove';
      rem.textContent = '✕';
      rem.title = 'Yer imini sil';
      rem.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          await chrome.bookmarks.remove(bm.id);
          await loadChromeBookmarks();
          draw();
          showToast('Yer imi silindi.');
        } catch (_) {}
      });

      a.appendChild(ico);
      a.appendChild(lbl);
      a.appendChild(editBtn);
      a.appendChild(rem);
      makeLinkDraggable(a, { title: bm.title, url: bm.url }, {
        sourceWidgetId: w.id,
        bookmarkId: bm.id,
        parentId: bm.parentId,
        index: bm.index
      });
      makeReorderDropTarget(a, w.id, async (drag) => {
        if (!drag.bookmarkId || drag.bookmarkId === bm.id) return;
        try {
          const targetIdx = drag.parentId === bm.parentId && drag.index < bm.index
            ? bm.index + 1
            : bm.index;
          await chrome.bookmarks.move(drag.bookmarkId, { parentId: bm.parentId, index: targetIdx });
          await loadChromeBookmarks();
          draw();
        } catch (_) {}
      });
      grid.appendChild(a);
    }
  };

  filter.addEventListener('input', draw);
  draw();
  el.appendChild(body);

  makeLinkDropTarget(el, async (link) => {
    if (chromeBookmarks.some((b) => b.url === link.url)) {
      showToast('Bu yer imi zaten mevcut.');
      return;
    }
    try {
      await chrome.bookmarks.create({ parentId: bookmarksBarId, title: link.title, url: link.url });
      await loadChromeBookmarks();
      draw();
      showToast(`"${link.title}" yer imlerine eklendi.`);
    } catch (_) {}
  }, w.id);
}

// 3. Shortcuts Icon Grid Widget
function renderShortcutsWidget(el, w) {
  if (!w.data) w.data = { items: [] };
  if (!Array.isArray(w.data.items)) w.data.items = [];
  const layout = w.data.layout || 'grid';
  const layoutBtn = createLayoutToggleBtn(w, 'grid');

  const addBtn = document.createElement('button');
  addBtn.className = 'w-btn';
  addBtn.textContent = '+ Kısayol';
  addBtn.addEventListener('click', () => openLinkModal('shortcuts', w.id));

  el.appendChild(createWidgetHeader(w, [layoutBtn, addBtn]));

  const body = document.createElement('div');
  body.className = 'widget-body';

  if (w.data.items.length === 0) {
    body.innerHTML = '<div style="color:var(--text-3);font-size:12px;">"+ Kısayol" ile sık kullandığın siteleri ekle.</div>';
  } else {
    const grid = document.createElement('div');
    grid.className = `shortcuts-grid${layout === 'list' ? ' view-list' : ''}`;
    w.data.items.forEach((item, idx) => {
      const a = document.createElement('a');
      a.className = 'shortcut-tile';
      a.href = item.url;
      a.title = `${item.title}\n${item.url}`;

      const box = document.createElement('div');
      box.className = 'shortcut-ico-box';
      const ico = document.createElement('img');
      ico.src = getFaviconUrl(item.url);
      ico.alt = '';
      box.appendChild(ico);

      const lbl = document.createElement('span');
      lbl.className = 'shortcut-name';
      lbl.textContent = item.title;

      const editBtn = document.createElement('button');
      editBtn.className = 'shortcut-edit';
      editBtn.textContent = '✎';
      editBtn.title = 'Kısayolu düzenle';
      editBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openLinkModal('shortcuts', w.id, { editIndex: idx, title: item.title, url: item.url });
      });

      const del = document.createElement('button');
      del.className = 'shortcut-del';
      del.textContent = '✕';
      del.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        w.data.items.splice(idx, 1);
        await saveState();
        renderCanvas();
      });

      a.appendChild(box);
      a.appendChild(lbl);
      a.appendChild(editBtn);
      a.appendChild(del);
      makeLinkDraggable(a, item, { sourceWidgetId: w.id, sourceIndex: idx });
      makeReorderDropTarget(a, w.id, async (drag) => {
        if (drag.sourceIndex === undefined || drag.sourceIndex === idx) return;
        const [moved] = w.data.items.splice(drag.sourceIndex, 1);
        w.data.items.splice(idx, 0, moved);
        await saveState();
        renderCanvas();
      });
      grid.appendChild(a);
    });
    body.appendChild(grid);
  }
  el.appendChild(body);

  makeLinkDropTarget(el, async (link) => {
    if (w.data.items.some((i) => i.url === link.url)) {
      showToast('Bu kısayol zaten ekli.');
      return;
    }
    w.data.items.push({ title: link.title, url: link.url });
    await saveState();
    renderCanvas();
    showToast(`"${link.title}" kısayollara eklendi.`);
  }, w.id);
}

// 4. Custom Links Widget
function renderLinksWidget(el, w) {
  if (!w.data) w.data = { items: [] };
  if (!Array.isArray(w.data.items)) w.data.items = [];
  const layout = w.data.layout || 'grid';
  const layoutBtn = createLayoutToggleBtn(w, 'grid');

  const addBtn = document.createElement('button');
  addBtn.className = 'w-btn';
  addBtn.textContent = '+ Ekle';
  addBtn.addEventListener('click', () => openLinkModal('links', w.id));

  el.appendChild(createWidgetHeader(w, [layoutBtn, addBtn]));

  const body = document.createElement('div');
  body.className = 'widget-body';

  if (w.data.items.length === 0) {
    body.innerHTML = '<div style="color:var(--text-3);font-size:12px;">"+ Ekle" ile link ekle.</div>';
  } else {
    const grid = document.createElement('div');
    grid.className = `links-grid${layout === 'list' ? ' view-list' : ''}`;
    w.data.items.forEach((item, idx) => {
      const a = document.createElement('a');
      a.className = 'link-tile';
      a.href = item.url;
      a.title = `${item.title}\n${item.url}`;

      const ico = document.createElement('img');
      ico.className = 'link-favicon';
      ico.src = getFaviconUrl(item.url);
      ico.alt = '';

      const lbl = document.createElement('span');
      lbl.className = 'link-label';
      lbl.textContent = item.title;

      const editBtn = document.createElement('button');
      editBtn.className = 'link-edit';
      editBtn.textContent = '✎';
      editBtn.title = 'Linki düzenle';
      editBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openLinkModal('links', w.id, { editIndex: idx, title: item.title, url: item.url });
      });

      const rem = document.createElement('button');
      rem.className = 'link-remove';
      rem.textContent = '✕';
      rem.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        w.data.items.splice(idx, 1);
        await saveState();
        renderCanvas();
      });

      a.appendChild(ico);
      a.appendChild(lbl);
      a.appendChild(editBtn);
      a.appendChild(rem);
      makeLinkDraggable(a, item, { sourceWidgetId: w.id, sourceIndex: idx });
      makeReorderDropTarget(a, w.id, async (drag) => {
        if (drag.sourceIndex === undefined || drag.sourceIndex === idx) return;
        const [moved] = w.data.items.splice(drag.sourceIndex, 1);
        w.data.items.splice(idx, 0, moved);
        await saveState();
        renderCanvas();
      });
      grid.appendChild(a);
    });
    body.appendChild(grid);
  }
  el.appendChild(body);

  makeLinkDropTarget(el, async (link) => {
    if (w.data.items.some((i) => i.url === link.url)) {
      showToast('Bu link zaten ekli.');
      return;
    }
    w.data.items.push({ title: link.title, url: link.url });
    await saveState();
    renderCanvas();
    showToast(`"${link.title}" eklendi.`);
  }, w.id);
}

// 5. Tab Macros (Multi-URL Launcher) Widget
function renderMacrosWidget(el, w) {
  if (!w.data) w.data = { items: [] };
  if (!Array.isArray(w.data.items)) w.data.items = [];

  const addBtn = document.createElement('button');
  addBtn.className = 'w-btn';
  addBtn.textContent = '+ Makro';
  addBtn.addEventListener('click', () => {
    macroModalContext = { widgetId: w.id, editIndex: null };
    els.macroNameInput.value = '';
    els.macroUrlsInput.value = '';
    els.macroModal.classList.remove('hidden');
    setTimeout(() => els.macroNameInput.focus(), 30);
  });

  el.appendChild(createWidgetHeader(w, [addBtn]));

  const body = document.createElement('div');
  body.className = 'widget-body';

  if (w.data.items.length === 0) {
    body.innerHTML = '<div style="color:var(--text-3);font-size:12px;">"+ Makro" ile tek tıkla açılacak sekme grupları oluştur.</div>';
  } else {
    const list = document.createElement('div');
    list.className = 'macro-list';

    w.data.items.forEach((m, idx) => {
      const row = document.createElement('div');
      row.className = 'macro-row';
      row.title = (m.urls || []).join('\n');

      const info = document.createElement('div');
      info.className = 'macro-info';
      const nameDiv = document.createElement('div');
      nameDiv.className = 'macro-name';
      nameDiv.textContent = m.name;
      const cntDiv = document.createElement('div');
      cntDiv.className = 'macro-count';
      cntDiv.textContent = `${(m.urls || []).length} sekme aç`;
      info.appendChild(nameDiv);
      info.appendChild(cntDiv);

      const acts = document.createElement('div');
      acts.className = 'macro-actions';

      const editBtn = document.createElement('button');
      editBtn.className = 'macro-del';
      editBtn.textContent = '✎';
      editBtn.title = 'Makroyu düzenle';
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        macroModalContext = { widgetId: w.id, editIndex: idx };
        els.macroNameInput.value = m.name || '';
        els.macroUrlsInput.value = (m.urls || []).join('\n');
        els.macroModal.classList.remove('hidden');
        setTimeout(() => els.macroNameInput.focus(), 30);
      });

      const del = document.createElement('button');
      del.className = 'macro-del';
      del.textContent = '✕';
      del.addEventListener('click', async (e) => {
        e.stopPropagation();
        w.data.items.splice(idx, 1);
        await saveState();
        renderCanvas();
      });

      acts.appendChild(editBtn);
      acts.appendChild(del);

      row.appendChild(info);
      row.appendChild(acts);

      row.addEventListener('click', () => {
        for (const u of m.urls || []) chrome.tabs.create({ url: u, active: false });
        showToast(`"${m.name}" (${m.urls.length} sekme) açıldı.`);
      });

      makeLinkDraggable(row, null, { sourceWidgetId: w.id, sourceIndex: idx });
      makeReorderDropTarget(row, w.id, async (drag) => {
        if (drag.sourceIndex === undefined || drag.sourceIndex === idx) return;
        const [moved] = w.data.items.splice(drag.sourceIndex, 1);
        w.data.items.splice(idx, 0, moved);
        await saveState();
        renderCanvas();
      });

      makeLinkDropTarget(row, async (link) => {
        if (!Array.isArray(m.urls)) m.urls = [];
        if (!m.urls.includes(link.url)) {
          m.urls.push(link.url);
          await saveState();
          renderCanvas();
          showToast(`"${m.name}" makrosuna eklendi.`);
        }
      }, w.id);

      list.appendChild(row);
    });
    body.appendChild(list);
  }
  el.appendChild(body);
}



// 6. Open Chrome Tabs Widget (Jump, Close, Deduplicate)
function renderOpenTabsWidget(el, w) {
  if (!w.data) w.data = {};
  const layout = w.data.layout || 'list';
  const layoutBtn = createLayoutToggleBtn(w, 'list');

  const dedupBtn = document.createElement('button');
  dedupBtn.className = 'w-btn';
  dedupBtn.textContent = 'Kopyaları Kapat';
  dedupBtn.title = 'Aynı URL açık olan fazla sekmeleri kapat';
  dedupBtn.addEventListener('click', async () => {
    const seen = new Set();
    const toClose = [];
    for (const t of openTabs) {
      if (seen.has(t.url)) toClose.push(t.id);
      else seen.add(t.url);
    }
    if (toClose.length === 0) {
      showToast('Kopya sekme yok.');
      return;
    }
    await chrome.tabs.remove(toClose);
    await loadOpenTabs();
    renderCanvas();
    showToast(`${toClose.length} kopya sekme kapatıldı.`);
  });

  el.appendChild(createWidgetHeader(w, [layoutBtn, dedupBtn]));

  const body = document.createElement('div');
  body.className = 'widget-body';

  const filter = document.createElement('input');
  filter.className = 'w-filter';
  filter.type = 'text';
  filter.placeholder = `Açık sekmelerde ara (${openTabs.length})...`;
  body.appendChild(filter);

  const list = document.createElement('div');
  list.className = `ext-list${layout === 'grid' ? ' view-grid' : ''}`;
  body.appendChild(list);

  const draw = () => {
    const q = filter.value.trim().toLocaleLowerCase('tr');
    const items = q
      ? openTabs.filter((t) => `${t.title} ${t.url}`.toLocaleLowerCase('tr').includes(q))
      : openTabs;

    list.innerHTML = '';
    if (items.length === 0) {
      list.innerHTML = '<div style="color:var(--text-3);font-size:12px;">Açık başka sekme yok.</div>';
      return;
    }

    for (const tab of items) {
      const row = document.createElement('div');
      row.className = 'ext-row-item';
      row.title = `${tab.title}\n${tab.url}`;

      const ico = document.createElement('img');
      ico.className = 'ext-ico';
      ico.src = getFaviconUrl(tab.url);
      ico.alt = '';
      row.appendChild(ico);

      const name = document.createElement('span');
      name.className = 'ext-name-txt';
      name.textContent = tab.title || tab.url;
      row.appendChild(name);

      const closeBtn = document.createElement('button');
      closeBtn.className = 'macro-del';
      closeBtn.style.opacity = '0.6';
      closeBtn.textContent = '✕';
      closeBtn.title = 'Sekmeyi kapat';
      closeBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await chrome.tabs.remove(tab.id);
        await loadOpenTabs();
        draw();
      });
      row.appendChild(closeBtn);

      row.addEventListener('click', () => {
        chrome.tabs.update(tab.id, { active: true });
      });

      makeLinkDraggable(row, { title: tab.title || tab.url, url: tab.url });
      list.appendChild(row);
    }
  };

  filter.addEventListener('input', draw);
  draw();
  el.appendChild(body);
}

// 7. Recently Closed Tabs Widget
function renderRecentWidget(el, w) {
  if (!w.data) w.data = {};
  const layout = w.data.layout || 'list';
  const layoutBtn = createLayoutToggleBtn(w, 'list');

  const refBtn = document.createElement('button');
  refBtn.className = 'w-btn';
  refBtn.textContent = 'Yenile';
  refBtn.addEventListener('click', async () => {
    await loadRecentTabs();
    renderCanvas();
  });

  el.appendChild(createWidgetHeader(w, [layoutBtn, refBtn]));

  const body = document.createElement('div');
  body.className = 'widget-body';

  if (recentTabs.length === 0) {
    body.innerHTML = '<div style="color:var(--text-3);font-size:12px;">Son kapatılan sekme yok.</div>';
  } else {
    const list = document.createElement('div');
    list.className = `ext-list${layout === 'grid' ? ' view-grid' : ''}`;
    for (const tab of recentTabs) {
      const row = document.createElement('div');
      row.className = 'ext-row-item';
      row.title = tab.url;

      if (tab.url) {
        const ico = document.createElement('img');
        ico.className = 'ext-ico';
        ico.src = getFaviconUrl(tab.url);
        ico.alt = '';
        row.appendChild(ico);
      }

      const name = document.createElement('span');
      name.className = 'ext-name-txt';
      name.textContent = tab.title;
      row.appendChild(name);

      row.addEventListener('click', () => {
        chrome.sessions.restore(tab.sessionId).catch(() => {
          if (tab.url) chrome.tabs.create({ url: tab.url });
        });
      });

      if (tab.url) makeLinkDraggable(row, { title: tab.title, url: tab.url });
      list.appendChild(row);
    }
    body.appendChild(list);
  }
  el.appendChild(body);
}



// 8. Chrome Extensions Widget
function renderExtensionsWidget(el, w) {
  const manageBtn = document.createElement('button');
  manageBtn.className = 'w-btn';
  manageBtn.textContent = 'Yönet';
  manageBtn.addEventListener('click', () => chrome.tabs.create({ url: 'chrome://extensions' }));

  el.appendChild(createWidgetHeader(w, [manageBtn]));

  const body = document.createElement('div');
  body.className = 'widget-body';

  const filter = document.createElement('input');
  filter.className = 'w-filter';
  filter.type = 'text';
  filter.placeholder = 'Eklenti ara...';
  body.appendChild(filter);

  const list = document.createElement('div');
  list.className = 'ext-list';
  body.appendChild(list);

  const draw = () => {
    const q = filter.value.trim().toLocaleLowerCase('tr');
    const items = q
      ? chromeExtensions.filter((e) => `${e.name} ${e.shortName || ''}`.toLocaleLowerCase('tr').includes(q))
      : chromeExtensions;

    list.innerHTML = '';
    if (items.length === 0) {
      list.innerHTML = '<div style="color:var(--text-3);font-size:12px;">Eklenti bulunamadı.</div>';
      return;
    }

    for (const ext of items) {
      const row = document.createElement('div');
      row.className = `ext-row-item${ext.enabled ? '' : ' off'}`;
      row.title = ext.optionsUrl ? `${ext.name} (Ayarlar için tıkla)` : ext.name;

      const icoUrl = getExtIconUrl(ext);
      if (icoUrl) {
        const ico = document.createElement('img');
        ico.className = 'ext-ico';
        ico.src = icoUrl;
        ico.alt = '';
        row.appendChild(ico);
      }

      const name = document.createElement('span');
      name.className = 'ext-name-txt';
      name.textContent = ext.shortName || ext.name;
      row.appendChild(name);

      const sw = document.createElement('div');
      sw.className = `mini-sw${ext.enabled ? ' on' : ''}`;
      sw.addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
          await chrome.management.setEnabled(ext.id, !ext.enabled);
          ext.enabled = !ext.enabled;
          draw();
        } catch (_) {
          showToast('Bu eklenti değiştirilemedi.');
        }
      });
      row.appendChild(sw);

      row.addEventListener('click', async () => {
        if (!ext.enabled) {
          try {
            await chrome.management.setEnabled(ext.id, true);
            ext.enabled = true;
            draw();
          } catch (_) {}
        } else if (ext.optionsUrl) {
          chrome.tabs.create({ url: ext.optionsUrl });
        } else {
          chrome.tabs.create({ url: `chrome://extensions/?id=${ext.id}` });
        }
      });

      list.appendChild(row);
    }
  };

  filter.addEventListener('input', draw);
  draw();
  el.appendChild(body);
}

// 9. Chrome History Widget
function renderHistoryWidget(el, w) {
  if (!w.data) w.data = {};
  const layout = w.data.layout || 'list';
  const layoutBtn = createLayoutToggleBtn(w, 'list');

  const allBtn = document.createElement('button');
  allBtn.className = 'w-btn';
  allBtn.textContent = 'Tümü';
  allBtn.addEventListener('click', () => chrome.tabs.create({ url: 'chrome://history' }));

  el.appendChild(createWidgetHeader(w, [layoutBtn, allBtn]));

  const body = document.createElement('div');
  body.className = 'widget-body';

  const filter = document.createElement('input');
  filter.className = 'w-filter';
  filter.type = 'text';
  filter.placeholder = 'Geçmişte ara...';
  body.appendChild(filter);

  const list = document.createElement('div');
  list.className = `ext-list${layout === 'grid' ? ' view-grid' : ''}`;
  body.appendChild(list);

  const draw = (items) => {
    list.innerHTML = '';
    if (items.length === 0) {
      list.innerHTML = '<div style="color:var(--text-3);font-size:12px;">Kayıt bulunamadı.</div>';
      return;
    }
    for (const h of items) {
      const a = document.createElement('a');
      a.className = 'ext-row-item';
      a.style.textDecoration = 'none';
      a.style.color = 'inherit';
      a.href = h.url;
      a.title = `${h.title || h.url}\n${h.url}`;

      const ico = document.createElement('img');
      ico.className = 'ext-ico';
      ico.src = getFaviconUrl(h.url);
      ico.alt = '';
      a.appendChild(ico);

      const name = document.createElement('span');
      name.className = 'ext-name-txt';
      name.textContent = h.title || h.url;
      a.appendChild(name);

      makeLinkDraggable(a, { title: h.title || h.url, url: h.url });
      list.appendChild(a);
    }
  };

  let timer = null;
  filter.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const q = filter.value.trim();
      if (!q) {
        draw(chromeHistory);
      } else {
        const res = await chrome.history.search({ text: q, maxResults: 20 });
        draw(res.filter((h) => h.url));
      }
    }, 180);
  });

  draw(chromeHistory);
  el.appendChild(body);
}

// 10. Chrome Downloads Widget
function renderDownloadsWidget(el, w) {
  const allBtn = document.createElement('button');
  allBtn.className = 'w-btn';
  allBtn.textContent = 'Tümü';
  allBtn.addEventListener('click', () => chrome.tabs.create({ url: 'chrome://downloads' }));

  el.appendChild(createWidgetHeader(w, [allBtn]));

  const body = document.createElement('div');
  body.className = 'widget-body';

  if (chromeDownloads.length === 0) {
    body.innerHTML = '<div style="color:var(--text-3);font-size:12px;">Son indirilen dosya yok.</div>';
  } else {
    const list = document.createElement('div');
    list.className = 'ext-list';

    for (const d of chromeDownloads) {
      const fileName = d.filename.split(/[/\\]/).pop() || d.filename;
      const row = document.createElement('div');
      row.className = 'ext-row-item';
      row.title = d.filename;

      const name = document.createElement('span');
      name.className = 'ext-name-txt';
      name.textContent = fileName;
      row.appendChild(name);

      const showBtn = document.createElement('button');
      showBtn.className = 'w-btn';
      showBtn.textContent = 'Klasör';
      showBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        chrome.downloads.show(d.id);
      });
      row.appendChild(showBtn);

      row.addEventListener('click', () => {
        if (d.state === 'complete') chrome.downloads.open(d.id);
        else chrome.downloads.show(d.id);
      });

      list.appendChild(row);
    }
    body.appendChild(list);
  }
  el.appendChild(body);
}

// 11. Gemini Chat Widget (Direct Official Gemini API — BYOK)
function formatChatTextSafe(raw) {
  const esc = String(raw || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  return esc
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

async function callGeminiApi(messages, modelName) {
  const model = modelName || 'gemini-3.5-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`;
  const contents = messages.slice(-12).map((m) => ({
    role: m.role === 'model' ? 'model' : 'user',
    parts: [{ text: m.text }]
  }));

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents })
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `HTTP ${res.status}`);
  }
  const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
  return reply || 'Yanıt alınamadı.';
}

function renderGeminiWidget(el, w) {
  if (!w.data) w.data = { messages: [], model: 'gemini-3.5-flash-lite' };
  if (!Array.isArray(w.data.messages)) w.data.messages = [];
  if (!w.data.model) w.data.model = geminiAvailableModels[0] || 'gemini-3.5-flash-lite';

  const modelSelect = document.createElement('select');
  modelSelect.className = 'gem-model-select';
  modelSelect.title = 'Gemini sürümünü seç';
  const models = geminiAvailableModels.includes(w.data.model)
    ? geminiAvailableModels
    : [w.data.model, ...geminiAvailableModels];
  for (const m of models) {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = m.replace(/^gemini-/i, '');
    if (m === w.data.model) opt.selected = true;
    modelSelect.appendChild(opt);
  }
  modelSelect.addEventListener('change', async () => {
    w.data.model = modelSelect.value;
    await saveState();
    showToast(`Model: ${w.data.model}`);
  });

  const clearBtn = document.createElement('button');
  clearBtn.className = 'w-btn';
  clearBtn.textContent = 'Temizle';
  clearBtn.addEventListener('click', async () => {
    w.data.messages = [];
    await saveState();
    renderCanvas();
  });

  const keyBtn = document.createElement('button');
  keyBtn.className = 'w-btn';
  keyBtn.textContent = 'API';
  keyBtn.title = 'Gemini API anahtarını ayarla / değiştir';
  keyBtn.addEventListener('click', async () => {
    const next = prompt(
      'Google AI Studio Gemini API anahtarını yapıştır (kaldırmak için boş bırak):',
      geminiApiKey
    );
    if (next === null) return;
    await saveGeminiKey(next);
    renderCanvas();
    showToast(geminiApiKey ? 'Gemini API anahtarı kaydedildi.' : 'API anahtarı kaldırıldı.');
  });

  const headerNodes = geminiApiKey ? [modelSelect, clearBtn, keyBtn] : [keyBtn];
  el.appendChild(createWidgetHeader(w, headerNodes));

  const body = document.createElement('div');
  body.className = 'widget-body';

  if (!geminiApiKey) {
    const setup = document.createElement('div');
    setup.className = 'gem-setup';
    setup.innerHTML = `
      <p>Doğrudan buradan Gemini ile sohbet etmek için ücretsiz Google AI Studio API anahtarını gir (sadece tarayıcında saklanır):</p>
      <p><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Ücretsiz API Anahtarı Al (aistudio.google.com) ↗</a></p>
    `;

    const row = document.createElement('div');
    row.className = 'gem-setup-row';

    const inp = document.createElement('input');
    inp.className = 'text-input';
    inp.type = 'password';
    inp.placeholder = 'AIza...';

    const saveBtn = document.createElement('button');
    saveBtn.className = 'tb-btn primary';
    saveBtn.textContent = 'Kaydet';
    saveBtn.addEventListener('click', async () => {
      if (!inp.value.trim()) return;
      await saveGeminiKey(inp.value.trim());
      renderCanvas();
      showToast('Gemini bağlandı!');
    });

    row.appendChild(inp);
    row.appendChild(saveBtn);
    setup.appendChild(row);

    const webBtn = document.createElement('button');
    webBtn.className = 'tb-btn';
    webBtn.textContent = 'Veya gemini.google.com\'u Aç ↗';
    webBtn.addEventListener('click', () => chrome.tabs.create({ url: 'https://gemini.google.com/app' }));
    setup.appendChild(webBtn);

    body.appendChild(setup);
    el.appendChild(body);
    return;
  }

  const wrap = document.createElement('div');
  wrap.className = 'gem-wrap';

  const msgBox = document.createElement('div');
  msgBox.className = 'gem-messages';

  const drawMessages = (loading = false) => {
    msgBox.innerHTML = '';
    if (w.data.messages.length === 0 && !loading) {
      msgBox.innerHTML = '<div class="gem-empty">Gemini hazır. Aşağıdan bir şey sor.</div>';
      return;
    }
    for (const m of w.data.messages) {
      const div = document.createElement('div');
      div.className = `gem-msg ${m.role === 'model' ? 'model' : 'user'}`;
      div.innerHTML = formatChatTextSafe(m.text);
      msgBox.appendChild(div);
    }
    if (loading) {
      const div = document.createElement('div');
      div.className = 'gem-msg model';
      div.textContent = 'Düşünüyor...';
      msgBox.appendChild(div);
    }
    msgBox.scrollTop = msgBox.scrollHeight;
  };

  const inputRow = document.createElement('div');
  inputRow.className = 'gem-input-row';

  const ta = document.createElement('textarea');
  ta.className = 'gem-input';
  ta.rows = 1;
  ta.placeholder = 'Gemini\'ye sor... (Enter gönder)';

  const sendBtn = document.createElement('button');
  sendBtn.className = 'gem-send';
  sendBtn.textContent = 'Gönder';

  const send = async () => {
    const text = ta.value.trim();
    if (!text || sendBtn.disabled) return;
    ta.value = '';
    w.data.messages.push({ role: 'user', text });
    if (w.data.messages.length > 24) w.data.messages = w.data.messages.slice(-24);
    await saveState();

    sendBtn.disabled = true;
    drawMessages(true);

    try {
      const reply = await callGeminiApi(w.data.messages, w.data.model);
      w.data.messages.push({ role: 'model', text: reply });
      if (w.data.messages.length > 24) w.data.messages = w.data.messages.slice(-24);
      await saveState();
    } catch (err) {
      w.data.messages.push({ role: 'model', text: `Hata: ${err.message}` });
    } finally {
      sendBtn.disabled = false;
      drawMessages(false);
      ta.focus();
    }
  };

  sendBtn.addEventListener('click', send);
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });

  inputRow.appendChild(ta);
  inputRow.appendChild(sendBtn);
  wrap.appendChild(msgBox);
  wrap.appendChild(inputRow);
  body.appendChild(wrap);
  el.appendChild(body);
  drawMessages(false);
}

// Link / Shortcut / Bookmark Modal (Add & Edit)
function openLinkModal(mode, widgetId, existing = null) {
  linkModalContext = {
    mode,
    widgetId,
    editIndex: existing?.editIndex ?? null,
    bookmarkId: existing?.bookmarkId ?? null
  };
  const isEdit = existing !== null;
  els.linkModalTitle.textContent =
    mode === 'bookmark'
      ? (isEdit ? 'Yer İmini Düzenle' : 'Chrome Yer İmi Ekle')
      : mode === 'shortcuts'
        ? (isEdit ? 'Kısayolu Düzenle' : 'Kısayol Ekle')
        : (isEdit ? 'Linki Düzenle' : 'Link Ekle');
  els.linkTitleInput.value = existing?.title || '';
  els.linkUrlInput.value = existing?.url || '';
  els.linkModal.classList.remove('hidden');
  setTimeout(() => els.linkTitleInput.focus(), 30);
}

async function saveLinkFromModal() {
  const title = els.linkTitleInput.value.trim();
  let url = els.linkUrlInput.value.trim();
  if (!url) {
    els.linkUrlInput.focus();
    return;
  }
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  const finalTitle = title || url.replace(/^https?:\/\//, '');

  if (linkModalContext.mode === 'bookmark') {
    try {
      if (linkModalContext.bookmarkId) {
        await chrome.bookmarks.update(linkModalContext.bookmarkId, { title: finalTitle, url });
        showToast('Yer imi güncellendi.');
      } else {
        await chrome.bookmarks.create({ parentId: bookmarksBarId, title: finalTitle, url });
        showToast('Chrome yer imlerine eklendi.');
      }
      await loadChromeBookmarks();
      renderCanvas();
    } catch (_) {
      showToast('Yer imi kaydedilemedi.');
    }
  } else {
    const w = getActiveWorkspace().widgets.find((item) => item.id === linkModalContext.widgetId);
    if (w) {
      if (!w.data) w.data = { items: [] };
      if (linkModalContext.editIndex !== null && w.data.items[linkModalContext.editIndex]) {
        w.data.items[linkModalContext.editIndex] = { title: finalTitle, url };
        showToast('Güncellendi.');
      } else {
        w.data.items.push({ title: finalTitle, url });
      }
      await saveState();
      renderCanvas();
    }
  }
  els.linkModal.classList.add('hidden');
}

// Spotlight Command Palette (Ctrl+K)
function openPalette() {
  els.paletteInput.value = '';
  paletteIndex = 0;
  els.paletteModal.classList.remove('hidden');
  renderPaletteResults('');
  setTimeout(() => els.paletteInput.focus(), 20);
}

function buildPalettePool() {
  const pool = [];
  for (const tab of openTabs) {
    pool.push({
      title: tab.title || tab.url,
      sub: tab.url,
      kind: 'Açık Sekme',
      icon: getFaviconUrl(tab.url),
      run: () => chrome.tabs.update(tab.id, { active: true })
    });
  }
  for (const bm of chromeBookmarks) {
    pool.push({
      title: bm.title,
      sub: bm.url,
      kind: 'Yer İmi',
      icon: getFaviconUrl(bm.url),
      run: () => navigateToUrl(bm.url)
    });
  }
  for (const ws of appState.workspaces) {
    for (const w of ws.widgets) {
      if ((w.type === 'links' || w.type === 'shortcuts') && Array.isArray(w.data?.items)) {
        for (const item of w.data.items) {
          pool.push({
            title: item.title,
            sub: item.url,
            kind: w.type === 'shortcuts' ? 'Kısayol' : 'Link',
            icon: getFaviconUrl(item.url),
            run: () => navigateToUrl(item.url)
          });
        }
      }
    }
  }
  for (const ext of chromeExtensions) {
    pool.push({
      title: ext.shortName || ext.name,
      sub: ext.enabled ? 'Aktif' : 'Pasif',
      kind: ext.enabled ? 'Eklenti (Açık)' : 'Eklenti (Kapalı)',
      icon: getExtIconUrl(ext),
      run: async () => {
        try {
          await chrome.management.setEnabled(ext.id, !ext.enabled);
          await loadChromeExtensions();
          renderCanvas();
          showToast(`${ext.shortName || ext.name} ${ext.enabled ? 'kapatıldı' : 'açıldı'}.`);
        } catch (_) {}
      }
    });
  }
  for (const h of chromeHistory) {
    pool.push({
      title: h.title || h.url,
      sub: h.url,
      kind: 'Geçmiş',
      icon: getFaviconUrl(h.url),
      run: () => navigateToUrl(h.url)
    });
  }
  return pool;
}

function renderPaletteResults(query) {
  const q = query.trim().toLocaleLowerCase('tr');
  const pool = buildPalettePool();
  paletteItems = (q
    ? pool.filter((p) => `${p.title} ${p.sub} ${p.kind}`.toLocaleLowerCase('tr').includes(q))
    : pool
  ).slice(0, 12);

  if (paletteIndex >= paletteItems.length) paletteIndex = 0;

  const box = els.paletteResults;
  box.innerHTML = '';

  if (paletteItems.length === 0) {
    box.innerHTML = '<div class="palette-empty">Sonuç bulunamadı</div>';
    return;
  }

  paletteItems.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = `palette-item${idx === paletteIndex ? ' selected' : ''}`;
    if (item.icon) {
      const img = document.createElement('img');
      img.src = item.icon;
      img.alt = '';
      row.appendChild(img);
    }
    const title = document.createElement('span');
    title.className = 'palette-item-title';
    title.textContent = item.title;
    row.appendChild(title);

    const kind = document.createElement('span');
    kind.className = 'palette-item-kind';
    kind.textContent = item.kind;
    row.appendChild(kind);

    row.addEventListener('click', () => {
      els.paletteModal.classList.add('hidden');
      item.run();
    });
    box.appendChild(row);
  });
}

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1920;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function bindEvents() {
  els.btnEnterEdit.addEventListener('click', () => setEditMode(true));
  els.btnExitEdit.addEventListener('click', () => setEditMode(false));
  els.btnOpenPalette.addEventListener('click', openPalette);

  els.btnAddWidget.addEventListener('click', () => els.addModal.classList.remove('hidden'));
  els.btnAppearance.addEventListener('click', () => els.appearanceDrawer.classList.toggle('hidden'));
  els.btnCloseDrawer.addEventListener('click', () => els.appearanceDrawer.classList.add('hidden'));

  document.querySelectorAll('.pick-card').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const type = btn.dataset.type;
      const def = WIDGET_DEFAULTS[type];
      if (!def) return;
      const pos = findFreeSlot(def.w, def.h);
      getActiveWorkspace().widgets.push({
        id: 'w_' + Date.now().toString(36),
        type,
        title: def.title,
        col: pos.col,
        row: pos.row,
        w: def.w,
        h: def.h,
        data: structuredClone(def.data)
      });
      await saveState();
      els.addModal.classList.add('hidden');
      renderCanvas();
      showToast(`${def.title} eklendi.`);
    });
  });

  els.btnSaveWorkspace.addEventListener('click', async () => {
    const name = els.workspaceNameInput.value.trim();
    if (!name) return;
    const id = 'ws_' + Date.now().toString(36);
    appState.workspaces.push({ id, name, widgets: [] });
    appState.activeWorkspaceId = id;
    await saveState();
    els.workspaceModal.classList.add('hidden');
    renderWorkspaces();
    renderCanvas();
    setEditMode(true);
    showToast(`"${name}" oluşturuldu.`);
  });
  els.workspaceNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') els.btnSaveWorkspace.click();
  });

  els.btnSaveMacro.addEventListener('click', async () => {
    const name = els.macroNameInput.value.trim();
    const urls = els.macroUrlsInput.value
      .split('\n')
      .map((u) => u.trim())
      .filter(Boolean)
      .map((u) => (/^https?:\/\//i.test(u) ? u : 'https://' + u));
    if (!name || urls.length === 0) {
      showToast('Makro adı ve en az bir URL gir.');
      return;
    }
    const w = getActiveWorkspace().widgets.find((item) => item.id === macroModalContext.widgetId);
    if (w) {
      if (!w.data) w.data = { items: [] };
      if (macroModalContext.editIndex !== null && w.data.items[macroModalContext.editIndex]) {
        w.data.items[macroModalContext.editIndex] = { name, urls };
        showToast(`"${name}" güncellendi.`);
      } else {
        w.data.items.push({ name, urls });
        showToast(`"${name}" makrosu eklendi.`);
      }
      await saveState();
      renderCanvas();
    }
    els.macroModal.classList.add('hidden');
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.close)?.classList.add('hidden');
    });
  });

  [els.addModal, els.linkModal, els.workspaceModal, els.macroModal, els.paletteModal].forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });

  els.btnSaveLink.addEventListener('click', saveLinkFromModal);
  els.linkUrlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveLinkFromModal();
  });

  els.paletteInput.addEventListener('input', () => {
    paletteIndex = 0;
    renderPaletteResults(els.paletteInput.value);
  });
  els.paletteInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && paletteItems.length > 0) {
      e.preventDefault();
      paletteIndex = (paletteIndex + 1) % paletteItems.length;
      renderPaletteResults(els.paletteInput.value);
    } else if (e.key === 'ArrowUp' && paletteItems.length > 0) {
      e.preventDefault();
      paletteIndex = paletteIndex <= 0 ? paletteItems.length - 1 : paletteIndex - 1;
      renderPaletteResults(els.paletteInput.value);
    } else if (e.key === 'Enter' && paletteItems[paletteIndex]) {
      e.preventDefault();
      const target = paletteItems[paletteIndex];
      els.paletteModal.classList.add('hidden');
      target.run();
    }
  });

  // Appearance
  document.querySelectorAll('.theme-chip').forEach((btn) => {
    btn.addEventListener('click', async () => {
      appState.appearance.theme = btn.dataset.themePick;
      applyAppearance();
      await saveState();
    });
  });

  document.querySelectorAll('.font-chip').forEach((btn) => {
    btn.addEventListener('click', async () => {
      appState.appearance.font = btn.dataset.fontPick;
      applyAppearance();
      await saveState();
    });
  });

  document.querySelectorAll('.fit-chip').forEach((btn) => {
    btn.addEventListener('click', async () => {
      appState.appearance.wallpaperFit = btn.dataset.fitPick;
      applyAppearance();
      await saveState();
    });
  });

  document.querySelectorAll('.pos-chip').forEach((btn) => {
    btn.addEventListener('click', async () => {
      appState.appearance.wallpaperPos = btn.dataset.posPick;
      applyAppearance();
      await saveState();
    });
  });

  els.wallpaperUrlInput.addEventListener('change', async () => {
    appState.appearance.wallpaper = els.wallpaperUrlInput.value.trim();
    applyAppearance();
    await saveState();
  });

  els.btnUploadWallpaper.addEventListener('click', () => {
    els.wallpaperFileInput.value = '';
    els.wallpaperFileInput.click();
  });

  els.wallpaperFileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      appState.appearance.wallpaper = await compressImageFile(file);
      applyAppearance();
      await saveState();
      showToast('Arka plan güncellendi.');
    } catch (_) {
      showToast('Görsel yüklenemedi.');
    }
  });

  els.btnClearWallpaper.addEventListener('click', async () => {
    appState.appearance.wallpaper = '';
    els.wallpaperUrlInput.value = '';
    applyAppearance();
    await saveState();
  });

  els.scaleSlider.addEventListener('input', () => {
    appState.appearance.wallpaperScale = Number(els.scaleSlider.value);
    applyAppearance();
  });
  els.scaleSlider.addEventListener('change', saveState);

  els.dimSlider.addEventListener('input', () => {
    appState.appearance.dim = Number(els.dimSlider.value);
    applyAppearance();
  });
  els.dimSlider.addEventListener('change', saveState);

  els.blurSlider.addEventListener('input', () => {
    appState.appearance.blur = Number(els.blurSlider.value);
    applyAppearance();
  });
  els.blurSlider.addEventListener('change', saveState);

  els.opacitySlider.addEventListener('input', () => {
    appState.appearance.cardOpacity = Number(els.opacitySlider.value);
    applyAppearance();
  });
  els.opacitySlider.addEventListener('change', saveState);

  els.btnExportLayout.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tuval-duzen-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Düzen indirildi.');
  });

  els.btnImportLayout.addEventListener('click', () => {
    els.importLayoutInput.value = '';
    els.importLayoutInput.click();
  });

  els.importLayoutInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (Array.isArray(parsed.workspaces) && parsed.workspaces.length > 0) {
        appState = {
          appearance: { ...createDefaultState().appearance, ...(parsed.appearance || {}) },
          activeWorkspaceId: parsed.activeWorkspaceId || parsed.workspaces[0].id,
          workspaces: parsed.workspaces
        };
        await saveState();
        applyAppearance();
        renderWorkspaces();
        renderCanvas();
        showToast('Düzen içe aktarıldı.');
      }
    } catch (_) {
      showToast('Geçersiz dosya.');
    }
  });

  els.btnResetLayout.addEventListener('click', async () => {
    if (!confirm('Tüm çalışma alanları varsayılan düzene sıfırlansın mı?')) return;
    appState = createDefaultState();
    await saveState();
    applyAppearance();
    renderWorkspaces();
    renderCanvas();
    showToast('Varsayılan düzene dönüldü.');
  });

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (a) {
      const href = a.getAttribute('href') || '';
      if (/^(chrome|edge|file|chrome-extension):\/\//i.test(href)) {
        e.preventDefault();
        navigateToUrl(href, e.ctrlKey || e.metaKey);
      }
    }
    if (openWsContextMenu && !openWsContextMenu.contains(e.target)) {
      closeWsContextMenu();
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (els.paletteModal.classList.contains('hidden')) openPalette();
      else els.paletteModal.classList.add('hidden');
      return;
    }

    const tag = document.activeElement?.tagName;
    if (e.key === 'Escape') {
      if (!els.paletteModal.classList.contains('hidden')) els.paletteModal.classList.add('hidden');
      else if (!els.addModal.classList.contains('hidden')) els.addModal.classList.add('hidden');
      else if (!els.linkModal.classList.contains('hidden')) els.linkModal.classList.add('hidden');
      else if (!els.workspaceModal.classList.contains('hidden')) els.workspaceModal.classList.add('hidden');
      else if (!els.macroModal.classList.contains('hidden')) els.macroModal.classList.add('hidden');
      else if (!els.appearanceDrawer.classList.contains('hidden')) els.appearanceDrawer.classList.add('hidden');
      else if (isEditing) setEditMode(false);
    } else if (e.key.toLowerCase() === 'e' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
      setEditMode(!isEditing);
    }
  });

  // Live Chrome sync (skip re-render if user is actively typing inside an input)
  const safeRerender = () => {
    const tag = document.activeElement?.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') renderCanvas();
  };
  if (chrome.management) {
    const syncExt = async () => { await loadChromeExtensions(); safeRerender(); };
    chrome.management.onEnabled.addListener(syncExt);
    chrome.management.onDisabled.addListener(syncExt);
  }
  if (chrome.tabs) {
    const syncTabs = async () => { await loadOpenTabs(); safeRerender(); };
    chrome.tabs.onCreated.addListener(syncTabs);
    chrome.tabs.onRemoved.addListener(syncTabs);
  }
}

async function init() {
  cacheDom();
  buildGridGuide();
  bindEvents();
  await Promise.all([
    loadState(),
    loadGeminiKey(),
    loadChromeBookmarks(),
    loadChromeExtensions(),
    loadOpenTabs(),
    loadRecentTabs(),
    loadChromeHistory(),
    loadChromeDownloads()
  ]);
  applyAppearance();
  renderWorkspaces();
  renderCanvas();
}

init();
