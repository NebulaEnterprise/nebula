const { app, BaseWindow, BrowserWindow, WebContentsView, Menu, Tray, nativeImage, shell, session, desktopCapturer, ipcMain, screen, globalShortcut, dialog, powerMonitor } = require('electron');
const vault = require('./storage-vault');
const { spawn, execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const { resolveLink, pageUrl, DEFAULT_URL } = require('./link');

const BAR = 40;
const ICON = path.join(__dirname, 'build', 'icon.png');

const APP_ID = 'lol.nebulaspace.desktop';

function iconFile() {
  const packed = path.join(process.resourcesPath || '', 'icon.ico');
  try { if (fs.existsSync(packed)) return packed; } catch (_) {}
  const local = path.join(__dirname, 'build', 'icon.ico');
  try { if (fs.existsSync(local)) return local; } catch (_) {}
  return ICON;
}

function iconImage() {
  const files = [ICON, iconFile()];
  for (const file of files) {
    try {
      const image = nativeImage.createFromBuffer(fs.readFileSync(file));
      if (!image.isEmpty()) return image;
    } catch (_) {}
    try {
      const image = nativeImage.createFromPath(file);
      if (!image.isEmpty()) return image;
    } catch (_) {}
  }
  return null;
}

function applyWindowIcon(win) {
  if (!win || (typeof win.isDestroyed === 'function' && win.isDestroyed())) return;
  const image = iconImage();
  if (!image) return;
  try { win.setIcon(image); } catch (_) {}
}

function psQuote(value) {
  return "'" + String(value || '').replace(/'/g, "''") + "'";
}

function ensureTaskbarIcon() {
  if (process.platform !== 'win32') return Promise.resolve();
  const exe = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
  let ico = iconFile();
  try {
    const stable = path.join(app.getPath('userData'), 'icon.ico');
    fs.mkdirSync(path.dirname(stable), { recursive: true });
    if (ico !== stable) fs.copyFileSync(ico, stable);
    ico = stable;
  } catch (_) {}
  const programs = path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Nebula.lnk');
  const stampFile = path.join(app.getPath('userData'), 'taskbar-icon.txt');
  const stamp = [app.getVersion(), exe, ico].join('|');
  try {
    if (fs.readFileSync(stampFile, 'utf8') === stamp) return Promise.resolve();
  } catch (_) {}
  const script = `
$ErrorActionPreference = 'Stop'
$exe = ${psQuote(exe)}
$ico = ${psQuote(ico)}
$lnk = ${psQuote(programs)}
New-Item -ItemType Directory -Force -Path (Split-Path $lnk) | Out-Null
$w = New-Object -ComObject WScript.Shell
$s = $w.CreateShortcut($lnk)
$s.TargetPath = $exe
$s.WorkingDirectory = (Split-Path $exe)
$s.WindowStyle = 1
$s.Description = 'Nebula'
$s.IconLocation = ($ico + ',0')
$s.Save()
$extra = @()
$desktop = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Nebula.lnk'
if (Test-Path -LiteralPath $desktop) { $extra += $desktop }
$pinDir = Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar'
if (Test-Path -LiteralPath $pinDir) {
  foreach ($item in (Get-ChildItem -LiteralPath $pinDir -Filter *.lnk)) {
    $row = $w.CreateShortcut($item.FullName)
    if ($row.TargetPath -like '*Nebula*') { $extra += $item.FullName }
  }
}
foreach ($path in $extra) {
  $row = $w.CreateShortcut($path)
  $row.IconLocation = ($ico + ',0')
  $row.Save()
}
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class NebulaShortcut {
  [StructLayout(LayoutKind.Sequential)]
  struct PropertyKey { public Guid fmtid; public uint pid; }
  [StructLayout(LayoutKind.Explicit)]
  struct PropVariant {
    [FieldOffset(0)] public ushort vt;
    [FieldOffset(8)] public IntPtr pointer;
  }
  [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IPropertyStore {
    void GetCount(out uint c);
    void GetAt(uint i, out PropertyKey k);
    void GetValue(ref PropertyKey k, out PropVariant v);
    void SetValue(ref PropertyKey k, ref PropVariant v);
    void Commit();
  }
  [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
  static extern int SHGetPropertyStoreFromParsingName(string path, IntPtr bc, uint flags, ref Guid iid, out IPropertyStore store);
  [DllImport("shell32.dll")]
  public static extern void SHChangeNotify(int ev, uint flags, IntPtr a, IntPtr b);
  public static void SetAppId(string path, string appId) {
    var iid = new Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99");
    IPropertyStore store;
    int hr = SHGetPropertyStoreFromParsingName(path, IntPtr.Zero, 2, ref iid, out store);
    if (hr != 0) throw new System.ComponentModel.Win32Exception(hr);
    var key = new PropertyKey();
    key.fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3");
    key.pid = 5;
    var value = new PropVariant();
    value.vt = 31;
    value.pointer = Marshal.StringToCoTaskMemUni(appId);
    store.SetValue(ref key, ref value);
    store.Commit();
    Marshal.FreeCoTaskMem(value.pointer);
  }
}
'@
[NebulaShortcut]::SetAppId($lnk, ${psQuote(APP_ID)})
foreach ($path in $extra) {
  if (Test-Path -LiteralPath $path) { [NebulaShortcut]::SetAppId($path, ${psQuote(APP_ID)}) }
}
[NebulaShortcut]::SHChangeNotify(0x08000000, 0x1000, [IntPtr]::Zero, [IntPtr]::Zero)
`;
  return new Promise((resolve) => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script], { windowsHide: true, timeout: 25000 }, (err) => {
      if (!err) {
        try { fs.writeFileSync(stampFile, stamp); } catch (_) {}
      }
      resolve();
    });
  });
}
const GAMES = [
  [/roblox/i, 'Roblox'],
  [/minecraft/i, 'Minecraft'],
  [/fortnite/i, 'Fortnite'],
  [/valorant/i, 'Valorant'],
  [/league of legends|leagueclient/i, 'League of Legends'],
  [/(^|[^a-z])cs2([^a-z]|$)|csgo/i, 'Counter-Strike 2'],
  [/gta5|gta v|gtav/i, 'GTA V'],
  [/r5apex/i, 'Apex Legends'],
  [/overwatch/i, 'Overwatch'],
  [/rocketleague/i, 'Rocket League'],
  [/osu!/i, 'osu!'],
  [/among us|amongus/i, 'Among Us'],
  [/terraria/i, 'Terraria'],
  [/stardew/i, 'Stardew Valley'],
  [/eldenring/i, 'Elden Ring'],
  [/cyberpunk2077/i, 'Cyberpunk 2077'],
  [/baldursgate3|bg3/i, "Baldur's Gate 3"],
  [/helldivers2/i, 'Helldivers 2'],
  [/dota2/i, 'Dota 2'],
  [/wow\.exe|world of warcraft/i, 'World of Warcraft'],
  [/ffxiv/i, 'Final Fantasy XIV'],
  [/genshinimpact/i, 'Genshin Impact'],
  [/destiny2/i, 'Destiny 2'],
  [/rustclient|rust\.exe/i, 'Rust'],
  [/escapefromtarkov/i, 'Escape from Tarkov'],
  [/league of legends/i, 'League of Legends'],
];

function settingsPath() {
  try { return path.join(app.getPath('userData'), 'desktop-settings.json'); }
  catch (_) { return ''; }
}

function readSettings() {
  const defaults = {
    startWithWindows: false,
    startInTray: false,
    closeToTray: true,
    hardwareAcceleration: true,
    showPlaying: false,
    slideNotifications: true,
    gameOverlay: true,
    overlayCorner: 'top-left',
    overlayHideAlone: false,
    overlaySpeaking: true,
    overlayCompact: false,
    overlayScale: 1,
    overlayColor: '#a855f7',
  };
  try {
    const file = settingsPath();
    if (!file || !fs.existsSync(file)) return defaults;
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    const next = { ...defaults, ...(saved && typeof saved === 'object' ? saved : {}) };
    if (!['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(next.overlayCorner)) next.overlayCorner = 'top-left';
    const scale = Number(next.overlayScale);
    next.overlayScale = Number.isFinite(scale) ? Math.min(1.25, Math.max(0.5, Math.round(scale * 20) / 20)) : (next.overlayCompact ? 0.75 : 1);
    if (!/^#[0-9a-fA-F]{6}$/.test(String(next.overlayColor || ''))) next.overlayColor = '#a855f7';
    else next.overlayColor = String(next.overlayColor).toLowerCase();
    return next;
  } catch (_) {
    return defaults;
  }
}

const settings = readSettings();
if (!settings.hardwareAcceleration) app.disableHardwareAcceleration();

try {
  app.commandLine.appendSwitch('disable-background-timer-throttling');
  app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
  app.commandLine.appendSwitch('disable-renderer-backgrounding');
  app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion,IntensiveWakeUpThrottling');
} catch (_) {}

app.setName('Nebula');
app.setAppUserModelId(APP_ID);

let mainWindow = null;
let contentView = null;
let tray = null;
let quitting = false;
let playTimer = null;
let barHeight = BAR;
let pickerWindow = null;
let loadedScript = '';
let pendingUpdate = false;
let bootTimer = null;
let bootTries = 0;
let recovering = false;
let watchdog = null;
let blankSince = 0;
let loadingSince = 0;
let recoverAt = 0;
let picking = null;
let link = { url: DEFAULT_URL, server: '', config: '' };
let linkCheckedAt = 0;
let hiddenAt = 0;
let asleep = false;
let waking = false;
let checking = false;
let hungAt = 0;
let lastPulse = 0;
let lastFresh = 0;
const PING_MS = 1500;
const PULSE_STALE_MS = 10000;
const HUNG_MS = 12000;
const FRESH_GAP = 30000;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();

function isPictureLink(url) {
  try {
    return new URL(url).pathname.startsWith('/preview/');
  } catch (_) {
    return false;
  }
}

function hostName(value) {
  return String(value || '').replace(/^www\./, '').toLowerCase();
}

function isSiteUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    const allowed = new Set(['nebulaapp.space', 'nebulaspace.lol', 'nebulaenterprise.github.io']);
    try { allowed.add(hostName(new URL(link.url).hostname)); } catch (_) {}
    return allowed.has(hostName(parsed.hostname));
  } catch (_) {
    return false;
  }
}

async function refreshLink(force) {
  if (!force && Date.now() - linkCheckedAt < 60000) return false;
  linkCheckedAt = Date.now();
  const before = link.url + '|' + link.server;
  try {
    link = await resolveLink(app.getPath('userData'));
  } catch (_) {}
  return before !== link.url + '|' + link.server;
}

function page() {
  return contentView && contentView.webContents;
}

function layout() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const { width, height } = mainWindow.getContentBounds();
  if (contentView) contentView.setBounds({ x: 0, y: 0, width, height });
}

function sendChromeState() {
  const contents = page();
  if (!contents || contents.isDestroyed() || !mainWindow) return;
  contents.send('win-state', mainWindow.isMaximized());
  contents.send('win-full', !!mainWindow.isFullScreen());
}

async function inCall() {
  const contents = page();
  if (!contents || contents.isDestroyed()) return false;
  try {
    return await contents.executeJavaScript(`(() => {
      if (document.querySelector('.in-call, .call-board, .call-stage, .call-controls')) return true;
      for (const video of document.querySelectorAll('video')) {
        if (video.srcObject) return true;
      }
      return false;
    })()`, false);
  } catch (_) {
    return false;
  }
}

async function currentScript() {
  const contents = page();
  if (!contents || contents.isDestroyed()) return '';
  try {
    return await contents.executeJavaScript(`(() => {
      const el = document.querySelector('script[src*="/assets/index-"]');
      return el ? el.getAttribute('src') || '' : '';
    })()`, false);
  } catch (_) {
    return '';
  }
}

async function remoteScript() {
  const response = await fetch(link.url + (link.url.includes('?') ? '&' : '?') + 'desktop=' + Date.now(), { cache: 'no-store' });
  if (!response.ok) return '';
  const html = await response.text();
  const match = html.match(/assets\/index-[A-Za-z0-9_-]+\.js/);
  return match ? match[0] : '';
}

function scriptName(value) {
  const match = String(value || '').match(/index-[A-Za-z0-9_-]+\.js/);
  return match ? match[0] : '';
}

async function maybeUpdate() {
  /* A live window is left alone. Blank windows are recovered by the watchdog.
     Site updates go through reload-site from the page after the new files exist. */
}

function showError() {
  const contents = page();
  if (!contents || contents.isDestroyed()) return;
  contents.loadFile(path.join(__dirname, 'error.html'));
}

function clearBootTimer() {
  if (bootTimer) clearTimeout(bootTimer);
  bootTimer = null;
}

async function appMounted() {
  const contents = page();
  if (!contents || contents.isDestroyed()) return false;
  try {
    return await contents.executeJavaScript(`(() => {
      return !!(document.querySelector('.shell, .home, .auth, .guide, .boot'));
    })()`, false);
  } catch (_) {
    return false;
  }
}

async function openFresh(force) {
  const contents = page();
  if (!contents || contents.isDestroyed()) return;
  if (!force && Date.now() - lastFresh < FRESH_GAP && recovering) return;
  lastFresh = Date.now();
  recovering = true;
  recoverAt = Date.now();
  blankSince = 0;
  if (bootTries >= 2) {
    try { await contents.session.clearCache(); } catch (_) {}
  }
  const url = new URL(pageUrl(link));
  url.searchParams.set('boot', String(Date.now()));
  contents.loadURL(url.toString());
}

function watchBoot() {
  clearBootTimer();
  const contents = page();
  if (!contents || contents.isDestroyed() || !isSiteUrl(contents.getURL())) return;
  const started = contents.getURL();
  bootTimer = setTimeout(async () => {
    const current = page();
    if (!current || current.isDestroyed() || current.getURL() !== started) return;
    if (await appMounted()) {
      bootTries = 0;
      recovering = false;
      blankSince = 0;
      return;
    }
    recoverBlank().catch(() => {});
  }, 8000);
}

function pulseFresh() {
  return lastPulse && Date.now() - lastPulse < PULSE_STALE_MS;
}

async function recoverBlank() {
  const contents = page();
  if (!contents || contents.isDestroyed() || quitting) return;
  if (recovering && Date.now() - recoverAt < FRESH_GAP) return;
  bootTries += 1;
  if (bootTries > 4) {
    bootTries = 0;
    recovering = false;
    showError();
    return;
  }
  if (hungAt && Date.now() - hungAt > HUNG_MS && bootTries >= 2) {
    hungAt = 0;
    try {
      contents.forcefullyCrashRenderer();
      return;
    } catch (_) {}
  }
  await openFresh();
}

async function recoverIfBlank() {
  if (checking || waking || quitting) return;
  const contents = page();
  if (!contents || contents.isDestroyed()) return;
  if (windowAway()) return;
  const url = contents.getURL();
  if (!url || url.startsWith('file:') || !isSiteUrl(url)) return;
  checking = true;
  try {
    if (pulseFresh() || await pingRenderer() || await appMounted()) {
      bootTries = 0;
      blankSince = 0;
      recovering = false;
      hungAt = 0;
      lastPulse = Date.now();
      return;
    }
    if (typeof contents.isLoading === 'function' && contents.isLoading()) {
      if (loadingSince && Date.now() - loadingSince > 20000) {
        loadingSince = Date.now();
        await recoverBlank();
      }
      return;
    }
    if (hungAt && Date.now() - hungAt < HUNG_MS) return;
    if (!blankSince) blankSince = Date.now();
    if (Date.now() - blankSince < 8000) return;
    blankSince = Date.now();
    await recoverBlank();
  } finally {
    checking = false;
  }
}

function windowAway() {
  return !mainWindow || mainWindow.isDestroyed() || !mainWindow.isVisible() || mainWindow.isMinimized();
}

function markAway() {
  if (!hiddenAt) hiddenAt = Date.now();
}

function pingRenderer() {
  return new Promise((resolve) => {
    const contents = page();
    if (!contents || contents.isDestroyed()) {
      resolve(false);
      return;
    }
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(!!ok);
    };
    const timer = setTimeout(() => finish(false), PING_MS);
    contents.executeJavaScript('1+1', false).then((value) => finish(value === 2)).catch(() => finish(false));
  });
}

function nudgeRenderer(reason) {
  const contents = page();
  if (!contents || contents.isDestroyed()) return;
  try { contents.send('desktop-wake', reason || 'show'); } catch (_) {}
}

async function wakeRenderer(reason) {
  if (waking || quitting) return;
  const contents = page();
  if (!contents || contents.isDestroyed()) return;
  hiddenAt = 0;
  waking = true;
  try {
    asleep = false;
    const hung = reason === 'unresponsive' && hungAt && Date.now() - hungAt > HUNG_MS;
    if (!hung) {
      const alive = pulseFresh() || await pingRenderer() || await appMounted();
      if (alive) {
        hungAt = 0;
        lastPulse = Date.now();
        nudgeRenderer(reason);
        return;
      }
    }
    if (!hungAt && await inCall()) {
      nudgeRenderer(reason);
      return;
    }
    if (Date.now() - lastFresh < FRESH_GAP) {
      nudgeRenderer(reason);
      return;
    }
    bootTries = 0;
    recovering = false;
    blankSince = 0;
    await openFresh();
  } finally {
    waking = false;
  }
}

function startWatchdog() {
  if (watchdog) clearInterval(watchdog);
  watchdog = setInterval(() => {
    if (windowAway()) return;
    recoverIfBlank().catch(() => {});
  }, 5000);
}

function openSite() {
  const contents = page();
  if (!contents || contents.isDestroyed()) return;
  contents.loadURL(pageUrl(link));
}

function createWindow() {
  mainWindow = new BaseWindow({
    width: 1280,
    height: 840,
    minWidth: 940,
    minHeight: 640,
    title: 'Nebula',
    backgroundColor: '#14081f',
    icon: iconImage() || iconFile(),
    frame: false,
    thickFrame: true,
    roundedCorners: true,
    darkTheme: true,
    autoHideMenuBar: true,
    show: false,
  });
  applyWindowIcon(mainWindow);

  const shared = {
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
  };
  contentView = new WebContentsView({
    webPreferences: { ...shared, preload: path.join(__dirname, 'preload.js'), spellcheck: true, backgroundThrottling: false },
  });
  mainWindow.contentView.addChildView(contentView);
  try { contentView.webContents.setBackgroundThrottling(false); } catch (_) {}

  const contents = contentView.webContents;
  contents.setWindowOpenHandler(({ url }) => {
    if (!url || url === 'about:blank' || url.startsWith('blob:') || url.startsWith('data:')) return { action: 'deny' };
    if (isPictureLink(url) || !isSiteUrl(url)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });
  const stopHistory = (event, cmd) => {
    if (cmd === 'browser-backward' || cmd === 'browser-forward') event.preventDefault();
  };
  contents.on('app-command', stopHistory);
  mainWindow.on('app-command', stopHistory);
  contents.on('will-navigate', (event, url) => {
    if (url.startsWith('file:')) {
      event.preventDefault();
      return;
    }
    if (isPictureLink(url) || !isSiteUrl(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });
  contents.on('did-start-loading', () => { loadingSince = Date.now(); });
  contents.on('did-stop-loading', () => { loadingSince = 0; });
  contents.on('did-fail-load', (_event, code, _desc, _url, isMainFrame) => {
    if (!isMainFrame || code === -3) return;
    clearBootTimer();
    recoverBlank().catch(() => showError());
  });
  contents.on('unresponsive', () => {
    if (!isSiteUrl(contents.getURL())) return;
    if (!hungAt) hungAt = Date.now();
    if (windowAway()) asleep = true;
  });
  contents.on('responsive', () => {
    hungAt = 0;
  });
  contents.on('render-process-gone', () => {
    if (!mainWindow || mainWindow.isDestroyed() || quitting) return;
    recovering = false;
    recoverBlank().catch(() => showError());
  });
  contents.on('did-finish-load', async () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const stayHidden = process.argv.includes('--hidden') && settings.startInTray;
    if (!mainWindow.isVisible() && !stayHidden) mainWindow.show();
    if (!isSiteUrl(contents.getURL())) {
      clearBootTimer();
      return;
    }
    loadedScript = await currentScript();
    lastPulse = Date.now();
    hungAt = 0;
    if (mainWindow.isFocused()) contents.focus();
    sendChromeState();
    watchBoot();
    if (pulseFresh() || await appMounted()) {
      bootTries = 0;
      recovering = false;
      blankSince = 0;
    }
  });
  mainWindow.on('show', () => {
    watchBoot();
    recoverIfBlank().catch(() => {});
    applyPendingUpdate();
  });
  mainWindow.on('hide', () => {
    markAway();
  });
  mainWindow.on('minimize', () => {
    markAway();
  });
  mainWindow.on('restore', () => {
    wakeRenderer('restore').catch(() => {});
    applyPendingUpdate();
  });
  mainWindow.on('focus', () => {
    applyPendingUpdate();
  });

  mainWindow.on('resize', layout);
  mainWindow.on('maximize', sendChromeState);
  mainWindow.on('unmaximize', sendChromeState);
  mainWindow.on('enter-full-screen', () => { barHeight = 0; sendChromeState(); });
  mainWindow.on('leave-full-screen', () => { barHeight = BAR; sendChromeState(); });
  mainWindow.on('close', (event) => {
    if (quitting || !settings.closeToTray) return;
    event.preventDefault();
    mainWindow.hide();
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
    contentView = null;
  });

  layout();
  startWatchdog();
  contents.loadFile(path.join(__dirname, 'splash.html')).then(async () => {
    await refreshLink(true);
    openSite();
  }).catch(openSite);
}

function buildMenu() {
  const view = [
    {
      label: 'Reload',
      accelerator: 'CmdOrCtrl+R',
      click: () => { bootTries = 0; recovering = false; openFresh(true).catch(() => {}); },
    },
    { type: 'separator' },
    { role: 'resetZoom' },
    { role: 'zoomIn' },
    { role: 'zoomOut' },
    { type: 'separator' },
    {
      label: 'Toggle Full Screen',
      accelerator: 'F11',
      click: () => { if (mainWindow) mainWindow.setFullScreen(!mainWindow.isFullScreen()); },
    },
  ];
  if (!app.isPackaged) view.push({ type: 'separator' }, { role: 'toggleDevTools' });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: 'Nebula',
      submenu: [
        { label: 'About Nebula', click: () => shell.openExternal(link.url) },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    { label: 'View', submenu: view },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'close' },
      ],
    },
  ]));
}

function chooseSource(sources) {
  if (pickerWindow && !pickerWindow.isDestroyed()) pickerWindow.close();
  return new Promise((resolve) => {
    picking = resolve;
    pickerWindow = new BrowserWindow({
      width: 720,
      height: 540,
      parent: mainWindow || undefined,
      modal: !!mainWindow,
      frame: false,
      resizable: false,
      title: 'Share your screen',
      backgroundColor: '#121318',
      icon: iconImage() || iconFile(),
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    applyWindowIcon(pickerWindow);
    const finish = (id) => {
      if (!picking) return;
      const done = picking;
      picking = null;
      done(id || null);
    };
    pickerWindow.on('closed', () => {
      pickerWindow = null;
      finish(null);
    });
    ipcMain.removeAllListeners('source-chosen');
    ipcMain.removeAllListeners('source-cancel');
    ipcMain.on('source-chosen', (_event, id) => {
      finish(id);
      if (pickerWindow && !pickerWindow.isDestroyed()) pickerWindow.close();
    });
    ipcMain.on('source-cancel', () => {
      finish(null);
      if (pickerWindow && !pickerWindow.isDestroyed()) pickerWindow.close();
    });
    pickerWindow.loadFile(path.join(__dirname, 'picker.html'));
    pickerWindow.webContents.on('did-finish-load', () => {
      if (!pickerWindow || pickerWindow.isDestroyed()) return;
      pickerWindow.webContents.send('sources', sources.map((source) => ({
        id: source.id,
        name: source.name,
        thumb: source.thumbnail && !source.thumbnail.isEmpty() ? source.thumbnail.toDataURL() : '',
      })));
    });
  });
}

function chromeBins() {
  if (process.platform === 'win32') {
    const local = process.env.LOCALAPPDATA || '';
    return [
      path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    ];
  }
  if (process.platform === 'darwin') return ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'];
}

function openInChrome(file) {
  for (const bin of chromeBins()) {
    if (!fs.existsSync(bin)) continue;
    try {
      const child = spawn(bin, [file], { detached: true, stdio: 'ignore', windowsHide: true });
      child.unref();
      return true;
    } catch (_) {}
  }
  return false;
}

ipcMain.handle('open-image', async (_event, payload) => {
  const type = String(payload && payload.type || '');
  const ext = type === 'image/png' ? '.png' : type === 'image/gif' ? '.gif' : type === 'image/webp' ? '.webp' : '.jpg';
  const bytes = payload && payload.bytes;
  const data = Buffer.from(bytes || []);
  if (!data.length || data.length > 25 * 1024 * 1024) return false;
  const file = path.join(app.getPath('temp'), 'nebula-' + Date.now().toString(36) + ext);
  fs.writeFileSync(file, data);
  if (openInChrome(file)) return true;
  const opened = await shell.openPath(file);
  return !opened;
});

function windowIdle() {
  return windowAway() || !mainWindow || mainWindow.isDestroyed() || !mainWindow.isFocused();
}

async function reloadFromPage(force) {
  if (!force && windowIdle()) {
    pendingUpdate = true;
    return;
  }
  bootTries = 0;
  recovering = false;
  blankSince = 0;
  pendingUpdate = false;
  await refreshLink(true);
  await openFresh(true);
}

function applyPendingUpdate() {
  if (!pendingUpdate) return;
  if (windowIdle()) return;
  reloadFromPage(true).catch(() => {});
}

ipcMain.on('renderer-pulse', () => {
  lastPulse = Date.now();
  hungAt = 0;
});
let flashing = false;
function flashTaskbar() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isFocused()) return;
  if (flashing) return;
  flashing = true;
  try {
    mainWindow.flashFrame(true);
    mainWindow.once('focus', () => {
      flashing = false;
      try { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.flashFrame(false); } catch (_) {}
    });
  } catch (_) {
    flashing = false;
  }
}

ipcMain.on('retry', () => { reloadFromPage(true).catch(() => {}); });
ipcMain.on('reload-site', () => {
  if (windowIdle()) {
    pendingUpdate = true;
    return;
  }
  reloadFromPage(true).catch(() => {});
});
ipcMain.on('taskbar-attention', () => { flashTaskbar(); });
ipcMain.on('win-min', () => { if (mainWindow) mainWindow.minimize(); });
ipcMain.on('win-max', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on('win-close', () => { if (mainWindow) mainWindow.close(); });

function writeSettings() {
  const file = settingsPath();
  if (!file) return;
  try { fs.writeFileSync(file, JSON.stringify(settings)); } catch (_) {}
}

function applyLogin() {
  try {
    const hidden = !!(settings.startWithWindows && settings.startInTray);
    app.setLoginItemSettings({
      openAtLogin: !!settings.startWithWindows,
      openAsHidden: hidden,
      args: hidden ? ['--hidden'] : [],
    });
  } catch (_) {}
}

function showMain() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow();
    return;
  }
  try { mainWindow.setSkipTaskbar(false); } catch (_) {}
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  try { mainWindow.moveTop(); } catch (_) {}
  try { mainWindow.moveTop(); } catch (_) {}
  mainWindow.focus();
  wakeRenderer('show').catch(() => {});
}

function ensureTray() {
  const want = !!(settings.closeToTray || settings.startInTray);
  if (!want) {
    if (tray) {
      tray.destroy();
      tray = null;
    }
    return;
  }
  if (tray) return;
  let image = nativeImage.createFromPath(iconFile());
  if (image.isEmpty()) image = nativeImage.createFromPath(ICON);
  image = image.resize({ width: 16, height: 16 });
  tray = new Tray(image);
  tray.setToolTip('Nebula');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Nebula', click: showMain },
    { type: 'separator' },
    { label: 'Quit Nebula', click: () => { quitting = true; app.quit(); } },
  ]));
  tray.on('click', showMain);
}

function listProcesses() {
  return new Promise((resolve) => {
    const done = (err, stdout) => resolve(err ? '' : String(stdout || ''));
    if (process.platform === 'win32') {
      execFile('tasklist', ['/FO', 'CSV', '/NH'], { windowsHide: true, timeout: 8000, maxBuffer: 4 * 1024 * 1024 }, done);
      return;
    }
    execFile('ps', ['-ax', '-o', 'comm='], { timeout: 8000, maxBuffer: 4 * 1024 * 1024 }, done);
  });
}

function gameFromProcesses(text) {
  const lines = String(text || '').split(/\r?\n/);
  for (const line of lines) {
    const cell = line.split(',')[0].replace(/^"|"$/g, '').trim();
    const base = cell.split(/[\\/]/).pop() || cell;
    if (!base || /nebula|electron|chrome|code|cursor/i.test(base)) continue;
    for (const [pattern, label] of GAMES) {
      if (pattern.test(base)) return label;
    }
  }
  return '';
}

function pushPlaying(name) {
  const contents = page();
  if (!contents || contents.isDestroyed()) return;
  contents.send('playing', name || '');
}

async function scanPlaying() {
  if (!settings.showPlaying) {
    pushPlaying('');
    return '';
  }
  const name = gameFromProcesses(await listProcesses());
  pushPlaying(name);
  return name;
}

function armPlaying() {
  if (playTimer) clearInterval(playTimer);
  playTimer = null;
  if (!settings.showPlaying) {
    pushPlaying('');
    return;
  }
  scanPlaying();
  playTimer = setInterval(scanPlaying, 20000);
}

let overlayWin = null;
let overlayGame = '';
let overlayInteractive = false;
let overlayPreview = false;
let overlayHidden = false;
let overlayPayload = null;
let overlayScan = null;

function overlayWanted() {
  if (!settings.gameOverlay || overlayHidden) return false;
  if (!overlayGame && !overlayPreview) return false;
  if (settings.overlayHideAlone && !overlayPreview && !(overlayPayload && overlayPayload.inVoice)) return false;
  return true;
}

function overlayColor() {
  const value = String(settings.overlayColor || '');
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : '#a855f7';
}

function overlayScale() {
  const n = Number(settings.overlayScale);
  if (!Number.isFinite(n)) return settings.overlayCompact ? 0.75 : 1;
  return Math.min(1.25, Math.max(0.5, Math.round(n * 20) / 20));
}

function overlayMetrics() {
  const data = cleanOverlay(overlayPayload);
  const scale = overlayScale();
  const rows = data.inVoice ? data.people.length : 0;
  const baseW = 320;
  const baseH = rows ? 28 + rows * 68 : 78;
  return {
    width: Math.max(120, Math.round(baseW * scale)),
    height: Math.max(48, Math.round(baseH * scale)),
    scale,
  };
}

function placeOverlay() {
  if (!overlayWin || overlayWin.isDestroyed()) return;
  const box = overlayMetrics();
  let area = { x: 0, y: 0, width: 1280, height: 720 };
  try { area = screen.getPrimaryDisplay().bounds; } catch (_) {}
  const margin = 28;
  const corner = ['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(settings.overlayCorner) ? settings.overlayCorner : 'top-left';
  const x = corner.endsWith('right') ? area.x + area.width - box.width - margin : area.x + margin;
  const y = corner.startsWith('bottom') ? area.y + area.height - box.height - margin : area.y + margin;
  try { overlayWin.setBounds({ x: Math.round(x), y: Math.round(y), width: box.width, height: box.height }); } catch (_) {}
}

function cleanOverlay(payload) {
  const src = payload && typeof payload === 'object' ? payload : {};
  const people = Array.isArray(src.people) ? src.people.slice(0, 8).map((person) => {
    const avatar = String(person && person.avatar || '');
    return {
      name: String((person && person.name) || 'Someone').slice(0, 32),
      speaking: !!(person && person.speaking),
      muted: !!(person && person.muted),
      deafened: !!(person && person.deafened),
      color: /^#[0-9a-fA-F]{3,8}$/.test(String(person && person.color || '')) ? String(person.color) : '#7c4dff',
      avatar: /^https?:\/\//i.test(avatar) ? avatar.slice(0, 500) : '',
    };
  }) : [];
  return {
    game: String(overlayGame || '').slice(0, 40),
    inVoice: !!src.inVoice,
    people,
    compact: !!settings.overlayCompact,
    scale: overlayScale(),
    color: overlayColor(),
    showSpeaking: settings.overlaySpeaking !== false,
  };
}

function pushOverlay() {
  if (!overlayWin || overlayWin.isDestroyed()) return;
  try { overlayWin.webContents.send('overlay-data', cleanOverlay(overlayPayload)); } catch (_) {}
}

function setOverlayInteractive(on) {
  overlayInteractive = !!on;
  if (!overlayInteractive && !overlayGame) overlayPreview = false;
  if (overlayWin && !overlayWin.isDestroyed()) {
    try { overlayWin.setIgnoreMouseEvents(!overlayInteractive, { forward: true }); } catch (_) {}
  }
  refreshOverlay();
}

function createOverlay() {
  const box = overlayMetrics();
  overlayWin = new BrowserWindow({
    width: box.width,
    height: box.height,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    focusable: false,
    show: false,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'overlay-preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  try { overlayWin.setAlwaysOnTop(true, 'screen-saver'); } catch (_) {}
  try { overlayWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true }); } catch (_) {}
  try { overlayWin.setIgnoreMouseEvents(true, { forward: true }); } catch (_) {}
  overlayWin.on('closed', () => { overlayWin = null; });
  overlayWin.loadFile(path.join(__dirname, 'overlay.html')).then(() => pushOverlay()).catch(() => {});
  placeOverlay();
}

function refreshOverlay() {
  if (!overlayWanted()) {
    if (overlayWin && !overlayWin.isDestroyed() && overlayWin.isVisible()) overlayWin.hide();
    return;
  }
  if (!overlayWin || overlayWin.isDestroyed()) createOverlay();
  placeOverlay();
  pushOverlay();
  if (overlayWin && !overlayWin.isDestroyed() && !overlayWin.isVisible()) {
    try { overlayWin.showInactive(); } catch (_) {}
  }
}

function armOverlayScan() {
  if (overlayScan) clearInterval(overlayScan);
  overlayScan = null;
  if (!settings.gameOverlay) {
    overlayGame = '';
    overlayPreview = false;
    refreshOverlay();
    return;
  }
  const tick = async () => {
    let name = '';
    try { name = gameFromProcesses(await listProcesses()); } catch (_) {}
    if (name === overlayGame) return;
    if (name && !overlayGame) overlayHidden = false;
    overlayGame = name;
    refreshOverlay();
  };
  tick();
  overlayScan = setInterval(tick, 4000);
}

function bindOverlayKey() {
  try { globalShortcut.unregister('Shift+F1'); } catch (_) {}
  if (!settings.gameOverlay) return;
  try {
    globalShortcut.register('Shift+F1', () => {
      if (overlayWin && !overlayWin.isDestroyed() && overlayWin.isVisible()) {
        overlayHidden = true;
        overlayPreview = false;
        overlayWin.hide();
        return;
      }
      overlayHidden = false;
      if (!overlayGame) overlayPreview = true;
      refreshOverlay();
    });
  } catch (_) {}
}

const SETTING_KEYS = new Set(['startWithWindows', 'startInTray', 'closeToTray', 'hardwareAcceleration', 'showPlaying', 'slideNotifications', 'gameOverlay', 'overlayCorner', 'overlayHideAlone', 'overlaySpeaking', 'overlayCompact', 'overlayScale', 'overlayColor']);
const TOAST_W = 344;
const TOAST_H = 96;
const toastWins = [];
const toastData = new Map();
const toastGo = new Map();

function noticeGo(payload) {
  const go = payload && payload.go;
  if (!go || typeof go !== 'object') return null;
  const kind = go.kind === 'dm' || go.kind === 'group' || go.kind === 'thread' || go.kind === 'channel' ? go.kind : '';
  if (!kind) return null;
  const cut = (value) => String(value || '').replace(/[^\w:.-]/g, '').slice(0, 80);
  return {
    kind,
    userId: cut(go.userId),
    groupId: cut(go.groupId),
    threadId: cut(go.threadId),
    channelId: cut(go.channelId),
    serverId: cut(go.serverId),
    messageId: cut(go.messageId),
  };
}

function toastArea() {
  const bounds = mainWindow && !mainWindow.isDestroyed() ? mainWindow.getBounds() : null;
  const display = bounds ? screen.getDisplayMatching(bounds) : screen.getPrimaryDisplay();
  return display.workArea;
}

function layoutToasts() {
  let area;
  try { area = toastArea(); } catch (_) { return; }
  let y = area.y + area.height - 12;
  for (let i = toastWins.length - 1; i >= 0; i -= 1) {
    const win = toastWins[i];
    if (!win || win.isDestroyed()) {
      toastWins.splice(i, 1);
      continue;
    }
    y -= TOAST_H;
    try {
      win.setBounds({ x: area.x + area.width - TOAST_W - 12, y, width: TOAST_W, height: TOAST_H });
    } catch (_) {
      toastWins.splice(i, 1);
    }
    y -= 8;
  }
}

function closeToast(win) {
  if (!win) return;
  const idx = toastWins.indexOf(win);
  if (idx >= 0) toastWins.splice(idx, 1);
  try {
    if (!win.isDestroyed()) {
      const id = win.webContents.id;
      toastData.delete(id);
      toastGo.delete(id);
      win.close();
    }
  } catch (_) {}
  layoutToasts();
}

function showSlide(payload) {
  while (toastWins.length >= 4) closeToast(toastWins[0]);
  let win;
  try {
    win = new BrowserWindow({
      width: TOAST_W,
      height: TOAST_H,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      focusable: false,
      show: false,
      hasShadow: false,
      backgroundColor: '#00000000',
      icon: iconImage() || iconFile(),
      webPreferences: {
        preload: path.join(__dirname, 'toast-preload.js'),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
      },
    });
  } catch (_) {
    return false;
  }
  applyWindowIcon(win);
  let contentsId = 0;
  try { contentsId = win.webContents.id; } catch (_) {}
  try { win.setAlwaysOnTop(true, 'floating'); } catch (_) {}
  try { win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true }); } catch (_) {}
  toastWins.push(win);
  if (contentsId) {
    toastData.set(contentsId, {
      title: String((payload && payload.title) || 'Nebula').slice(0, 80),
      body: String((payload && payload.body) || 'New message').slice(0, 180),
    });
    const go = noticeGo(payload);
    if (go) toastGo.set(contentsId, go);
  }
  let shown = false;
  const reveal = () => {
    if (shown || win.isDestroyed()) return;
    shown = true;
    layoutToasts();
    try { win.showInactive(); } catch (_) {}
  };
  win.once('ready-to-show', reveal);
  try { win.webContents.once('did-finish-load', () => setTimeout(reveal, 30)); } catch (_) {}
  setTimeout(reveal, 400);
  win.on('closed', () => {
    if (contentsId) {
      toastData.delete(contentsId);
      toastGo.delete(contentsId);
    }
    const idx = toastWins.indexOf(win);
    if (idx >= 0) toastWins.splice(idx, 1);
    layoutToasts();
    applyWindowIcon(mainWindow);
  });
  win.loadFile(path.join(__dirname, 'toast.html')).catch(() => closeToast(win));
  return true;
}

function toastFromEvent(event) {
  try { return BrowserWindow.fromWebContents(event.sender); } catch (_) { return null; }
}

ipcMain.handle('toast-data', (event) => {
  try { return toastData.get(event.sender.id) || { title: 'Nebula', body: '' }; } catch (_) { return { title: 'Nebula', body: '' }; }
});
ipcMain.on('toast-open', (event) => {
  const win = toastFromEvent(event);
  let go = null;
  try { go = toastGo.get(event.sender.id) || null; } catch (_) {}
  showMain();
  const contents = page();
  if (go && contents && !contents.isDestroyed()) {
    try { contents.send('toast-go', go); } catch (_) {}
  }
  if (win) closeToast(win);
});
ipcMain.on('toast-dismiss', (event) => {
  const win = toastFromEvent(event);
  if (win) closeToast(win);
});
ipcMain.handle('slide-notice', (_event, payload) => {
  const preview = !!(payload && payload.preview);
  if (!preview && !settings.slideNotifications) return false;
  return showSlide(payload || {}) !== false;
});

ipcMain.handle('desktop-version', () => app.getVersion());
ipcMain.handle('desktop-settings', () => ({ ...settings }));
ipcMain.handle('desktop-setting', (_event, payload) => {
  const key = payload && payload.key;
  if (!SETTING_KEYS.has(key)) return { ...settings };
  if (key === 'overlayCorner') {
    const corner = String(payload.value || '');
    if (!['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(corner)) return { ...settings };
    settings.overlayCorner = corner;
  } else if (key === 'overlayScale') {
    const n = Number(payload.value);
    if (!Number.isFinite(n)) return { ...settings };
    settings.overlayScale = Math.min(1.25, Math.max(0.5, Math.round(n * 20) / 20));
  } else if (key === 'overlayColor') {
    const value = String(payload.value || '').trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(value)) return { ...settings };
    settings.overlayColor = value.toLowerCase();
  } else {
    settings[key] = !!payload.value;
  }
  writeSettings();
  if (key === 'startWithWindows' || key === 'startInTray') applyLogin();
  if (key === 'closeToTray' || key === 'startInTray') ensureTray();
  if (key === 'showPlaying') armPlaying();
  if (key === 'gameOverlay' || key === 'overlayHideAlone' || key === 'overlaySpeaking' || key === 'overlayCompact' || key === 'overlayCorner' || key === 'overlayScale' || key === 'overlayColor') {
    if (key === 'gameOverlay') {
      if (settings.gameOverlay) overlayHidden = false;
      armOverlayScan();
      bindOverlayKey();
    }
    refreshOverlay();
  }
  return { ...settings };
});
ipcMain.handle('desktop-playing', () => scanPlaying());
ipcMain.on('overlay-state', (_event, payload) => {
  overlayPayload = payload && typeof payload === 'object' ? payload : null;
  refreshOverlay();
});
ipcMain.on('overlay-action', (_event, name) => {
  const action = String(name || '');
  if (action === 'hide') {
    overlayHidden = true;
    overlayPreview = false;
    if (overlayWin && !overlayWin.isDestroyed()) overlayWin.hide();
    return;
  }
  const contents = page();
  if (!contents || contents.isDestroyed()) return;
  if (action === 'mute' || action === 'deafen' || action === 'leave') contents.send('overlay-action', action);
});
ipcMain.on('overlay-send', (_event, text) => {
  const body = String(text || '').trim().slice(0, 2000);
  const contents = page();
  if (!body || !contents || contents.isDestroyed()) return;
  contents.send('overlay-send', body);
});
ipcMain.on('overlay-hit', (_event, on) => {
  if (!overlayWin || overlayWin.isDestroyed()) return;
  try { overlayWin.setIgnoreMouseEvents(!on, { forward: true }); } catch (_) {}
});
ipcMain.handle('overlay-preview', () => {
  overlayHidden = false;
  overlayPreview = true;
  refreshOverlay();
  return true;
});

function vaultData() {
  return app.getPath('userData');
}

ipcMain.handle('storage-status', () => vault.status(vaultData()));
ipcMain.handle('storage-create', (_event, password) => vault.create(vaultData(), password));
ipcMain.handle('storage-unlock', (_event, password) => vault.unlock(vaultData(), password));
ipcMain.handle('storage-lock', () => vault.lock());
ipcMain.handle('storage-list', () => vault.list());
ipcMain.handle('storage-save', (_event, payload) => {
  const name = payload && payload.name;
  const mime = payload && payload.mime;
  const bytes = payload && payload.bytes;
  return vault.saveBytes(vaultData(), name, mime, bytes);
});
ipcMain.handle('storage-read', (_event, id) => vault.read(String(id || '')));
ipcMain.handle('storage-rename', (_event, id, title) => vault.rename(String(id || ''), title));
ipcMain.handle('storage-delete', (_event, id) => vault.remove(String(id || '')));
ipcMain.handle('storage-stop', () => vault.stop());
ipcMain.handle('storage-upload', async () => {
  const picked = await dialog.showOpenDialog({
    title: 'Add media to Storage',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Photos and videos', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'avif', 'mp4', 'm4v', 'webm', 'mov', 'mkv', 'avi'] },
      { name: 'All files', extensions: ['*'] },
    ],
  });
  if (picked.canceled || !picked.filePaths.length) return { ok: true, added: 0, cancelled: true };
  let added = 0;
  let failed = 0;
  let lastError = '';
  for (const file of picked.filePaths) {
    const saved = await vault.savePath(vaultData(), file);
    if (saved && saved.ok) added += 1;
    else {
      failed += 1;
      lastError = (saved && saved.error) || lastError;
    }
  }
  if (!added) return { ok: false, error: lastError || 'No media was added.', added: 0, failed };
  return { ok: true, added, failed };
});

app.on('second-instance', () => {
  showMain();
});

if (gotLock) {
  app.whenReady().then(() => {
    const allowed = new Set([
      'media',
      'mediaKeySystem',
      'notifications',
      'display-capture',
      'audioCapture',
      'videoCapture',
      'fullscreen',
      'pointerLock',
      'clipboard-sanitized-write',
      'clipboard-read',
      'publickey-credentials-create',
      'publickey-credentials-get',
    ]);
    session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) => {
      callback(allowed.has(permission));
    });
    session.defaultSession.setPermissionCheckHandler((_contents, permission) => allowed.has(permission));
    session.defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
      try {
        const sources = await desktopCapturer.getSources({
          types: ['screen', 'window'],
          thumbnailSize: { width: 320, height: 180 },
          fetchWindowIcons: true,
        });
        const id = await chooseSource(sources);
        const source = sources.find((row) => row.id === id);
        if (!source) {
          callback(null);
          return;
        }
        callback(request && request.audioRequested ? { video: source, audio: 'loopback' } : { video: source });
      } catch (_) {
        callback(null);
      }
    });

    buildMenu();
    applyLogin();
    ensureTray();
    ensureTaskbarIcon().then(() => {
      if (!mainWindow) createWindow();
    });
    armPlaying();
    armOverlayScan();
    bindOverlayKey();
    try {
      powerMonitor.on('resume', () => {
        wakeRenderer('resume').catch(() => {});
      });
      powerMonitor.on('unlock-screen', () => {
        wakeRenderer('unlock').catch(() => {});
      });
    } catch (_) {}
  });
}

app.on('before-quit', () => {
  quitting = true;
  try { vault.clearSession(); } catch (_) {}
  try { globalShortcut.unregisterAll(); } catch (_) {}
});
app.on('window-all-closed', () => {
  if (mainWindow && !mainWindow.isDestroyed()) return;
  if (quitting || !settings.closeToTray) {
    if (process.platform !== 'darwin') app.quit();
  }
});

app.on('activate', () => {
  showMain();
});
