const { app, BrowserWindow, Menu, Tray, ipcMain, screen, powerMonitor, session, nativeImage } = require('electron');
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');

// ---- Things you can change -------------------------------------------------
const SIZES = { Tiny: 121, Small: 165, Medium: 220, Large: 308 };   // size in pixels, rings and sparks included
const SLEEP_AFTER = 3 * 60;      // seconds without mouse or keyboard before it sleeps
const CURIOUS_GAP = 600;         // seconds between reactions to new windows
const FAST_TYPING = 2;           // key presses per second (average of about 10 seconds) that make it excited
const PC_HOT = 85, HOT_FOR = 15; // processor use in %, and for how many seconds, before it gets angry
const MUSIC_FOR = 8;             // seconds of music or video sound before it falls in love
const BREAK_AFTER = 90 * 60;     // seconds of work without a 3 minute break before it gets sad
const SETTLE = 120;              // shortest time between two changes, so it is not nervous
// ----------------------------------------------------------------------------
const MOODS = ['Calm', 'Happy', 'Love', 'Excited', 'Angry', 'Sad', 'Scared', 'Curious', 'Sleepy'];
const DATA = process.env.ORB_PET_DATA || path.join(__dirname, 'data');
fs.mkdirSync(DATA, { recursive: true }); app.setPath('userData', DATA);
const FILE = path.join(DATA, 'settings.json');
let set = { v: 2, size: 'Medium', sound: 'Low', style: 'Droid', x: null, y: null };
try { const old = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (old.v !== 2) { delete old.size; old.v = 2; } Object.assign(set, old); } catch {}
if (!SIZES[set.size]) set.size = 'Medium';
if (!['Off', 'Low', 'Medium', 'High'].includes(set.sound)) set.sound = 'Low';
if (!['Hologram', 'Droid', 'Spaceship'].includes(set.style)) set.style = 'Droid';
const OWN = path.basename(process.execPath) === 'Orb Pet.exe', LOGIN = OWN ? {} : { path: process.execPath, args: [`"${__dirname}"`] };   // how Windows starts it again
const save = () => { try { fs.writeFileSync(FILE, JSON.stringify(set, null, 2)); } catch {} };

let win, tray, watcher, timer, S = SIZES[set.size];
const p = { x: 0, y: 0, vx: 0, vy: 0 }, now = () => Date.now() / 1000;
let mood = 'Calm', until = 0, locked = false, drag = null, over = false, full = null, hidden = false, menuOpen = false;
let yours = false;                                          // true when YOU made it feel this; only then it makes sound
let flying = false, asleep = false, lastCurious = 0, lookAt = null;
let pokes = [], plays = [], stroke = 0, strokeAt = 0, cur = { x: 0, y: 0 }, last = now(), sentAt = 0, sent = '', bx = NaN, by = NaN;

const areas = () => screen.getAllDisplays().map(d => d.workArea);
const has = (a, x, y) => x >= a.x && x < a.x + a.width && y >= a.y && y < a.y + a.height;
const near = (x, y) => areas().map(a => { const q = clamp(a, x, y, 0); return { a, d: Math.hypot(q.x - x, q.y - y) }; }).sort((m, n) => m.d - n.d)[0].a;
// The whole pet, rings included, always stays inside one monitor
function clamp(a, x, y, m = S / 2) { return { x: Math.max(a.x + m, Math.min(a.x + a.width - m, x)), y: Math.max(a.y + m, Math.min(a.y + a.height - m, y)) }; }
let room = null;                                           // the monitor it is on now
const same = (a, b) => a && b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
function hop(a, x, y) { room = a; Object.assign(p, clamp(a, x, y)); if (win) win.webContents.send('state', { warp: true }); }   // breaks apart here, forms again there
function home() {
  const a = screen.getPrimaryDisplay().workArea; room = a; p.x = a.x + a.width - S / 2; p.y = a.y + a.height - S / 2; p.vx = p.vy = 0;
}
const VOLUMES = ['Off', 'Low', 'Medium', 'High'], STYLES = ['Hologram', 'Droid', 'Spaceship'];
function say(secs = 5) { if (win && !win.isDestroyed()) win.webContents.send('state', { wake: secs }); }   // let its movement be heard for a while
function feel(m, secs = 0, loud = yours && m !== mood) { mood = m; until = secs ? now() + secs : 0; push(true); if (loud) say(m === 'Calm' ? 2 : until || locked ? 5 : 3); }
let show = 0;                                                // "Show all": acts out every emotion once
function showAll() { let i = 0; clearInterval(show); locked = true; asleep = false; const next = () => { if (i < MOODS.length) feel(MOODS[i++], 0, true); else { clearInterval(show); locked = false; settle(); } }; next(); show = setInterval(next, 4200); }
function keep() { set.x = p.x; set.y = p.y; save(); }                 // remember this place, also after a restart

function poke() {
  yours = true; why = 'you clicked it';
  clearInterval(show);
  locked = false; const t = now();
  pokes = pokes.filter(x => t - x < 2.5); pokes.push(t); plays = plays.filter(x => t - x < 60); plays.push(t);
  if (pokes.length > 3) { plays = []; feel('Angry', 5); }
  else if (mood === 'Angry' && until > t) feel('Angry', 4);
  else if (plays.length >= 6) { plays = []; feel('Excited', 7); }
  else feel('Happy', 4);
  win.webContents.send('state', { wave: true });
}
function press() { if (menuOpen) return; drag = { ox: p.x - cur.x, oy: p.y - cur.y, sx: cur.x, sy: cur.y, far: 0, trail: [] }; p.vx = p.vy = 0; flying = false; }
function release() {
  if (!drag) return; const d = drag; drag = null;
  if (d.far < 6) return poke();
  const t = now(), tr = d.trail.filter(q => t - q.t < 0.12);
  if (tr.length > 1) { const a = tr[0], b = tr[tr.length - 1], dt = Math.max(0.016, b.t - a.t); p.vx = (b.x - a.x) / dt; p.vy = (b.y - a.y) / dt; }
  const v = Math.hypot(p.vx, p.vy); if (v > 3200) { p.vx *= 3200 / v; p.vy *= 3200 / v; }
  if (v > 900) { flying = true; locked = false; yours = true; why = 'you threw it'; feel('Scared', 5); } else p.vx = p.vy = 0;   // put down: stays exactly there
  keep();
}

function step() {
  if (!win || win.isDestroyed()) return;
  const t = now(), dt = Math.min(0.05, t - last); last = t; const c = module.exports.cursor(), moved = Math.hypot(c.x - cur.x, c.y - cur.y); cur = c;
  if (hidden) return;
  // held, thrown or resting
  if (drag) {
    const x = c.x + drag.ox, y = c.y + drag.oy, a = near(c.x, c.y); drag.far = Math.max(drag.far, Math.hypot(c.x - drag.sx, c.y - drag.sy));
    if (!same(a, room)) hop(a, x, y); else Object.assign(p, clamp(room, x, y));
    drag.trail.push({ x: c.x, y: c.y, t }); if (drag.trail.length > 30) drag.trail.shift();
  } else {
    if (!room || !areas().some(a => same(a, room))) room = near(p.x, p.y);          // monitors changed
    if (flying) { const k = Math.exp(-dt * 1.7); p.vx *= k; p.vy *= k; if (Math.hypot(p.vx, p.vy) < 4) { p.vx = p.vy = 0; flying = false; keep(); } }
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, q = clamp(room, nx, ny), hx = Math.abs(q.x - nx) > 0.01, hy = Math.abs(q.y - ny) > 0.01;
    if ((hx || hy) && Math.hypot(p.vx, p.vy) > 60) {
      const ox = hx ? nx + Math.sign(p.vx) * (S / 2 + 30) : nx, oy = hy ? ny + Math.sign(p.vy) * (S / 2 + 30) : ny, b = areas().find(a => !same(a, room) && has(a, ox, oy));
      if (b) hop(b, ox, oy);                                // thrown at the other monitor: carry on over there
      else { p.x = q.x; p.y = q.y; if (hx) p.vx *= -0.72; if (hy) p.vy *= -0.72; if (Math.hypot(p.vx, p.vy) > 300) win.webContents.send('state', { wave: true }); }
    } else { p.x = q.x; p.y = q.y; if (hx) p.vx = 0; if (hy) p.vy = 0; }
  }
  // only the orb itself catches the mouse
  const d = Math.hypot(c.x - p.x, c.y - p.y), on = !!drag || d < S * 0.29;
  if (on !== over) { over = on; win.setIgnoreMouseEvents(!on); }
  if (!drag && d < S * 0.6) {                                      // stroking it back and forth
    if (t - strokeAt > 0.6) stroke = 0; if (moved > 0) { stroke += moved; strokeAt = t; }
    if (stroke > S * 2.6) { stroke = 0; if (!locked && mood !== 'Angry') { yours = true; why = 'you stroked it'; feel('Love', 6); } }
  }
  place(); think(t); push();
}
function place() {
  const x = Math.round(p.x - S / 2), y = Math.round(p.y - S / 2);
  if (x !== bx || y !== by) { bx = x; by = y; win.setBounds({ x, y, width: S, height: S }); }
}
let thinkAt = 0;
function think(t) {
  if (t - thinkAt < 0.25) return; thinkAt = t;
  if (until && t > until) { lookAt = null; if (locked) until = 0; else settle(); }
  if (locked) return;
  const idle = module.exports.idle();
  if (!asleep && idle > SLEEP_AFTER && !drag && !pc.music) { asleep = true; yours = false; why = 'nobody is here'; feel('Sleepy'); }
  else if (asleep && idle < 5) { asleep = false; yours = false; why = 'you are back'; if (mood === 'Sleepy') feel('Happy', 4); }
  if (!asleep && !until && !drag) { const [m, , urgent] = want(); if (m !== mood && (urgent || pc.sec - pc.changed >= pc.settle)) settle(); }
}
// ---- What you do on the PC decides how it feels. One report arrives every second.
const pc = { settle: SETTLE, sec: 0, changed: -99, typing: 0, busy: 0, sound: 0, music: false, fast: false, work: false, hot: 0, hotFor: 0, frozen: 0, wasOnline: false, offline: 0, since: 0, rest: 0 };
let why = 'it just started';
function activity(keys, mouse, cpu, sound, frozen, online) {
  const lim = (v, a) => Math.max(0, Math.min(a, v)), used = keys > 0 || mouse > 0; pc.sec++;
  pc.typing += (Math.min(keys, 12) - pc.typing) * 0.1; pc.fast = pc.typing > (pc.fast ? FAST_TYPING * 0.6 : FAST_TYPING);
  pc.busy += ((used ? 1 : 0) - pc.busy) / 45; pc.work = pc.busy > (pc.work ? 0.3 : 0.5);
  pc.sound = lim(pc.sound + (sound ? 1 : -1), MUSIC_FOR); pc.music = pc.sound > (pc.music ? 0 : MUSIC_FOR - 1);
  pc.hot = lim(pc.hot + (cpu >= PC_HOT ? 1 : -1), HOT_FOR); pc.hotFor = pc.hot === HOT_FOR || (pc.hotFor && pc.hot) ? pc.hotFor + 1 : 0;
  pc.frozen = frozen ? pc.frozen + 1 : 0;
  if (online) { pc.wasOnline = true; pc.offline = 0; } else if (pc.wasOnline) pc.offline++;
  pc.rest = used ? 0 : pc.rest + 1; pc.since = pc.rest >= 180 ? 0 : pc.since + 1;
}
function want() {                                            // first match wins: [emotion, reason, change at once]
  const over = pc.since - BREAK_AFTER;
  if (pc.frozen >= 3) return ['Scared', 'a program is frozen', true];
  if (pc.offline >= 4 && pc.offline < 20) return ['Scared', 'the internet is gone', true];
  if (pc.hotFor && pc.hotFor < 120) return ['Angry', 'the PC is overloaded', true];
  if (over >= 0 && over % 1200 < 120) return ['Sad', 'you need a break'];
  if (pc.fast) return ['Excited', 'you are typing fast'];
  if (pc.music) return ['Love', 'music or video is playing'];
  return ['Calm', pc.work ? 'you are working' : 'all is quiet'];
}
function settle() { const [m, reason] = want(); why = reason; yours = false; pc.changed = pc.sec; feel(m); }
function hand() {                                            // how fast it is moving, also while you drag it
  if (!drag) return [p.vx, p.vy]; const t = now(), tr = drag.trail.filter(k => t - k.t < 0.1); if (tr.length < 2) return [0, 0];
  const a = tr[0], b = tr[tr.length - 1], d = Math.max(0.016, b.t - a.t); return [(b.x - a.x) / d, (b.y - a.y) / d];
}
function push(force) {
  if (!win || win.isDestroyed()) return; const t = now(); if (!force && t - sentAt < 0.033) return;
  const l = lookAt || cur, q = v => Math.round(Math.max(-1, Math.min(1, v)) * 50) / 50;
  const s = { mood, look: [q((l.x - p.x) / 500), q((l.y - p.y) / 500)], v: hand().map(k => q(k / 1500)), held: !!drag, hidden, stay: until > 0 && yours, audio: { v: set.sound, s: set.style }, busy: !!drag || Math.hypot(p.vx, p.vy) > 2 };
  const k = JSON.stringify(s); if (k === sent && !force) return; sent = k; sentAt = t; win.webContents.send('state', s);
}
function hide(h) { if (h === hidden) return; hidden = h; if (h) { drag = null; win.hide(); } else { win.showInactive(); win.setAlwaysOnTop(true, 'screen-saver'); } push(true); }
function checkFull() {
  if (!full) return hide(false);
  const a = screen.screenToDipPoint({ x: full[0], y: full[1] }), b = screen.screenToDipPoint({ x: full[2], y: full[3] });
  hide(p.x >= a.x && p.x < b.x && p.y >= a.y && p.y < b.y);
}
function heard(line) {
  const w = line.trim().split(/\s+/), n = w.slice(1).map(Number);
  if (w[0] === 'F') { full = n.length === 4 ? n : null; checkFull(); }
  if (w[0] === 'A' && n.length === 6) activity(...n);
  if (w[0] === 'N' && n.length === 4 && !locked && !drag && !hidden && !asleep && !until && ['Calm', 'Happy', 'Love', 'Excited', 'Sleepy'].includes(mood) && now() - lastCurious > CURIOUS_GAP) {
    lastCurious = now(); yours = false; why = 'a window opened'; lookAt = screen.screenToDipPoint({ x: Math.round((n[0] + n[2]) / 2), y: Math.round((n[1] + n[3]) / 2) }); feel('Curious', 5);
  }
}
function menu() {
  return Menu.buildFromTemplate([
    { label: locked ? `${mood}: you picked it` : `${mood}: ${why}`, enabled: false }, { type: 'separator' },
    { label: 'Emotion', submenu: [{ label: 'By itself', type: 'radio', checked: !locked, click: () => { clearInterval(show); locked = false; asleep = false; settle(); } }, { label: 'Show all', click: showAll }, { type: 'separator' },
      ...MOODS.map(m => ({ label: m, type: 'radio', checked: locked && mood === m, click: () => { clearInterval(show); locked = true; feel(m, 0, true); } }))] },
    { label: 'Size', submenu: Object.keys(SIZES).map(k => ({ label: k, type: 'radio', checked: set.size === k, click: () => resize(k) })) },
    { label: 'Sound', submenu: [...STYLES.map(k => ({ label: k, type: 'radio', checked: set.style === k, click: () => { set.style = k; save(); push(true); say(); } })), { type: 'separator' },
      ...VOLUMES.map(k => ({ label: k, type: 'radio', checked: set.sound === k, click: () => { set.sound = k; save(); push(true); say(); } }))] },
    { label: 'Come to the corner', click: () => { home(); keep(); checkFull(); } },
    { type: 'separator' },
    { label: 'Start with Windows', type: 'checkbox', checked: app.getLoginItemSettings(LOGIN).openAtLogin, click: i => app.setLoginItemSettings({ ...LOGIN, openAtLogin: i.checked }) },
    { label: 'Close', click: () => app.quit() },
  ]);
}
function restore() {                                         // back to the place you chose
  if (set.x === null) home(); else { room = near(set.x, set.y); Object.assign(p, clamp(room, set.x, set.y)); }
  p.vx = p.vy = 0; flying = false;
}
function resize(k) { set.size = k; S = SIZES[k]; Object.assign(p, clamp(room, p.x, p.y)); save(); bx = NaN; place(); win.webContents.reload(); }
function popup() {
  menuOpen = true; drag = null; win.setFocusable(true); win.focus();
  menu().popup({ window: win, callback: () => { menuOpen = false; if (win.isDestroyed()) return; win.setFocusable(false); win.setSkipTaskbar(true); win.setAlwaysOnTop(true, 'screen-saver'); } });
}
function listen() {
  if (process.env.ORB_PET_NOWATCH) return;                   // for tests
  const exe = path.join(__dirname, 'watcher.exe'); if (!fs.existsSync(exe)) return;
  watcher = spawn(exe, [String(process.pid)], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] }); let buf = '';
  watcher.on('error', () => {}); watcher.stdin.on('error', () => {});
  watcher.stdout.on('data', d => { buf += d; const l = buf.split('\n'); buf = l.pop(); l.forEach(heard); });
}
module.exports = { cursor: () => screen.getCursorScreenPoint(), idle: () => powerMonitor.getSystemIdleTime(), press, release, heard, feel, resize, menu,
  state: () => ({ mood, locked, over, hidden, asleep, x: p.x, y: p.y, vx: p.vx, vy: p.vy, S }), win: () => win, pc, want, why: () => why, tune: o => { if (o.at) { p.x = o.at.x; p.y = o.at.y; p.vx = p.vy = 0; room = near(p.x, p.y); } } };

if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(() => {
  session.defaultSession.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !/^(file|data|blob|devtools):/.test(d.url) }));   // never uses the internet
  restore();
  if (OWN && !set.startAsked) { app.setLoginItemSettings({ openAtLogin: true }); set.startAsked = true; save(); }   // comes back after a restart; can be turned off in the menu
  win = new BrowserWindow({ width: S, height: S, x: Math.round(p.x - S / 2), y: Math.round(p.y - S / 2), transparent: true, frame: false, resizable: false, movable: false, hasShadow: false,
    skipTaskbar: true, focusable: false, alwaysOnTop: true, fullscreenable: false, maximizable: false, minimizable: false, show: false, title: 'Orb Pet',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' } });
  win.setAlwaysOnTop(true, 'screen-saver'); win.setIgnoreMouseEvents(true); win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault());
  ipcMain.on('pet', (e, m) => { if (e.sender !== win.webContents) return; if (m === 'ready') { if (!hidden) win.showInactive(); push(true); } if (m === 'down') press(); if (m === 'up') release(); if (m === 'menu') popup(); });
  win.loadFile(path.join(__dirname, 'index.html')); win.on('closed', () => { win = null; app.quit(); });
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16 })); tray.setToolTip('Orb Pet');
  tray.on('click', () => tray.popUpContextMenu(menu())); tray.on('right-click', () => tray.popUpContextMenu(menu()));
  for (const e of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(e, () => { if (!drag) restore(); });   // a monitor that wakes up late
  listen(); timer = setInterval(step, 16); feel('Calm');
});
app.on('window-all-closed', () => app.quit());
app.on('quit', () => { clearInterval(timer); if (!drag && win === null) save(); if (watcher) watcher.kill(); });
