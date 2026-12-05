const { app, BrowserWindow, Menu, shell, dialog, ipcMain, session, net } = require('electron');
const path = require('path');
const fs = require('fs');

let autoUpdater = null;
try { autoUpdater = require('electron-updater').autoUpdater; } catch (e) {}
const pkg = require('./package.json');
const pub = (pkg.build && pkg.build.publish && pkg.build.publish[0]) || {};
const configured = !!pub.owner && !/VOTRE/i.test(pub.owner);
const relUrl = `https://github.com/${pub.owner}/${pub.repo}/releases/latest`;
// Mise à jour automatique : Windows (version installée) et Linux AppImage. Sinon : page de téléchargement.
const canAuto = !!autoUpdater && (process.platform === 'win32' ? !process.env.PORTABLE_EXECUTABLE_FILE
  : process.platform === 'linux' ? !!process.env.APPIMAGE : false);
let busy = false;

if (!app.requestSingleInstanceLock()) app.quit();

let win;
const ext = (u) => /^(https?:|mailto:)/.test(u);

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 720, minHeight: 520,
    backgroundColor: '#f5f5f5',
    title: 'Plume',
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true
    }
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (ext(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) { e.preventDefault(); if (ext(url)) shell.openExternal(url); }
  });
  win.webContents.on('context-menu', (e, p) => {
    const t = [];
    if (p.misspelledWord) {
      p.dictionarySuggestions.slice(0, 5).forEach((s) =>
        t.push({ label: s, click: () => win.webContents.replaceMisspelling(s) }));
      if (t.length) t.push({ type: 'separator' });
      t.push({ label: 'Ajouter au dictionnaire', click: () => win.webContents.session.addWordToSpellCheckerDictionary(p.misspelledWord) });
      t.push({ type: 'separator' });
    }
    if (p.isEditable) {
      t.push({ role: 'cut', label: 'Couper' }, { role: 'copy', label: 'Copier' },
             { role: 'paste', label: 'Coller' }, { role: 'selectAll', label: 'Tout sélectionner' });
    } else if (p.selectionText) {
      t.push({ role: 'copy', label: 'Copier' });
    }
    if (t.length) Menu.buildFromTemplate(t).popup({ window: win });
  });
}

ipcMain.handle('export-pdf', async (event, name) => {
  const w = BrowserWindow.fromWebContents(event.sender);
  const safe = String(name || 'Document').replace(/[\\/:*?"<>|]+/g, '_');
  const { canceled, filePath } = await dialog.showSaveDialog(w, {
    defaultPath: safe + '.pdf',
    filters: [{ name: 'Document PDF', extensions: ['pdf'] }]
  });
  if (canceled || !filePath) return { ok: false };
  const data = await w.webContents.printToPDF({ printBackground: true, pageSize: 'A4' });
  fs.writeFileSync(filePath, data);
  return { ok: true, filePath };
});

function newer(a, b) {
  const p = (v) => String(v).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return true; if ((x[i] || 0) < (y[i] || 0)) return false; }
  return false;
}
function say(o) { return dialog.showMessageBox(win, Object.assign({ type: 'info', title: 'Plume' }, o)); }
function upToDate() { return say({ message: 'Plume est à jour.', detail: 'Vous utilisez la dernière version (' + app.getVersion() + ').' }); }

async function autoCheck(manual) {
  autoUpdater.autoDownload = false;
  const r = await autoUpdater.checkForUpdates();
  const v = r && r.updateInfo && r.updateInfo.version;
  if (!v || !newer(v, app.getVersion())) { if (manual) await upToDate(); return; }
  const a = await say({
    message: `Une mise à jour de Plume est disponible (version ${v})`,
    detail: `Vous utilisez la version ${app.getVersion()}. Voulez-vous la télécharger et l’installer maintenant ?`,
    buttons: ['Installer la mise à jour', 'Plus tard'], defaultId: 0, cancelId: 1
  });
  if (a.response !== 0) return;
  await autoUpdater.downloadUpdate();
  win.setProgressBar(-1); win.webContents.send('update-progress', -1);
  const b = await say({
    message: 'La mise à jour est prête',
    detail: 'Plume va redémarrer pour terminer l’installation. Vos documents sont enregistrés automatiquement.',
    buttons: ['Redémarrer et installer', 'Plus tard'], defaultId: 0, cancelId: 1
  });
  if (b.response === 0) autoUpdater.quitAndInstall();
}

async function manualCheck(manual) {
  const res = await net.fetch(`https://api.github.com/repos/${pub.owner}/${pub.repo}/releases/latest`,
    { headers: { 'User-Agent': 'Plume', Accept: 'application/vnd.github+json' } });
  if (res.status === 404) { if (manual) await upToDate(); return; }
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const v = String((await res.json()).tag_name || '').replace(/^v/, '');
  if (!v || !newer(v, app.getVersion())) { if (manual) await upToDate(); return; }
  const a = await say({
    message: `Une mise à jour de Plume est disponible (version ${v})`,
    detail: `Vous utilisez la version ${app.getVersion()}. Voulez-vous ouvrir la page de téléchargement ?`,
    buttons: ['Télécharger la mise à jour', 'Plus tard'], defaultId: 0, cancelId: 1
  });
  if (a.response === 0) shell.openExternal(relUrl);
}

async function checkUpdates(manual) {
  if (busy || !win) return;
  if (!configured) {
    if (manual) await say({ message: 'Les mises à jour ne sont pas encore configurées.', detail: 'Indiquez votre compte GitHub dans package.json (voir LISEZ-MOI.md).' });
    return;
  }
  if (!app.isPackaged && !manual) return;
  busy = true;
  try { if (canAuto) await autoCheck(manual); else await manualCheck(manual); }
  catch (e) { if (manual) await say({ type: 'warning', message: 'Impossible de vérifier les mises à jour.', detail: 'Vérifiez votre connexion Internet, puis réessayez.' }); }
  finally { busy = false; }
}
ipcMain.handle('check-updates', () => checkUpdates(true));

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  app.setAppUserModelId('fr.plume.app');
  try {
    const l = session.defaultSession.availableSpellCheckerLanguages.filter((x) => x === 'fr' || x === 'fr-FR');
    if (l.length) session.defaultSession.setSpellCheckerLanguages(l);
  } catch (e) {}
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { role: 'editMenu', label: 'Édition' },
    { role: 'viewMenu', label: 'Affichage' },
    { role: 'windowMenu', label: 'Fenêtre' },
    { label: 'Aide', submenu: [
      { label: 'Rechercher les mises à jour…', click: () => checkUpdates(true) },
      { label: 'À propos de Plume', click: () => say({ message: 'Plume', detail: 'Version ' + app.getVersion() }) }
    ] }
  ]));
  if (autoUpdater) autoUpdater.on('download-progress', (p) => {
    if (win) { win.setProgressBar(p.percent / 100); win.webContents.send('update-progress', Math.round(p.percent)); }
  });
  createWindow();
  win.webContents.once('did-finish-load', () => setTimeout(() => checkUpdates(false), 4000));
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
