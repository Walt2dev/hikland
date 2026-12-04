'use strict';

const { app, BrowserWindow, Menu, dialog, session, shell } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { startServer } = require('./server');

const APP_NAME = 'Hikland';
const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
const userDataDir = path.join(appData, APP_NAME);
const savesDir = path.join(userDataDir, 'saves');
const downloadsDir = path.join(userDataDir, 'downloads');
const logsDir = path.join(userDataDir, 'logs');

fs.mkdirSync(userDataDir, { recursive: true });
fs.mkdirSync(savesDir, { recursive: true });
fs.mkdirSync(downloadsDir, { recursive: true });
fs.mkdirSync(logsDir, { recursive: true });

app.setName(APP_NAME);
app.setPath('userData', userDataDir);
try {
  app.setPath('sessionData', userDataDir);
} catch (err) {
  // Electron antiguo: sessionData no existe, userData es suficiente.
}

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let mainWindow = null;
let httpServer = null;
let gameOrigin = '';
const smokeTest = process.argv.includes('--smoke-test');

function log(...args) {
  const line = new Date().toISOString() + ' ' + args.map((value) => {
    if (value instanceof Error) return value.stack || value.message;
    if (typeof value === 'string') return value;
    try {
      return JSON.stringify(value);
    } catch (err) {
      return String(value);
    }
  }).join(' ');
  try {
    fs.appendFileSync(path.join(logsDir, 'main.log'), line + '\n', 'utf8');
  } catch (err) {
    // Sin log no se interrumpe el juego.
  }
}

process.on('uncaughtException', (err) => log('uncaughtException', err));
process.on('unhandledRejection', (err) => log('unhandledRejection', err));

function safeFilename(name) {
  return String(name || 'hikland.hik')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 180) || 'hikland.hik';
}

function uniquePath(dir, filename) {
  const ext = path.extname(filename);
  const base = path.basename(filename, ext);
  let candidate = path.join(dir, filename);
  let n = 1;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, base + ' (' + n + ')' + ext);
    n += 1;
  }
  return candidate;
}

function configureDownloads() {
  session.defaultSession.on('will-download', (event, item) => {
    const filename = safeFilename(item.getFilename());
    const ext = path.extname(filename).toLowerCase();
    const dir = ext === '.hik' ? savesDir : downloadsDir;
    const target = uniquePath(dir, filename);
    item.setSavePath(target);
    item.once('done', (downloadEvent, state) => {
      log('download', state, target);
    });
  });
}

function openFolder(target) {
  fs.mkdirSync(target, { recursive: true });
  shell.openPath(target).catch((err) => log('openPath', err));
}

function createMenu() {
  const template = [
    {
      label: 'Juego',
      submenu: [
        {
          label: 'Recargar',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            if (mainWindow) mainWindow.webContents.reload();
          }
        },
        {
          label: 'Pantalla completa',
          accelerator: 'F11',
          click: () => {
            if (mainWindow) mainWindow.setFullScreen(!mainWindow.isFullScreen());
          }
        },
        { type: 'separator' },
        {
          label: 'Abrir carpeta de partidas',
          click: () => openFolder(savesDir)
        },
        {
          label: 'Abrir carpeta de datos',
          click: () => openFolder(path.join(userDataDir, 'data'))
        },
        {
          label: 'Abrir carpeta de descargas',
          click: () => openFolder(downloadsDir)
        },
        { type: 'separator' },
        { role: 'quit', label: 'Salir' }
      ]
    },
    {
      label: 'Ayuda',
      submenu: [
        {
          label: 'Sitio web',
          click: () => shell.openExternal('https://hikland.xyz')
        },
        {
          label: 'Repositorio en GitHub',
          click: () => shell.openExternal('https://github.com/Walt2dev/hikland')
        },
        { type: 'separator' },
        {
          label: 'Acerca de Hikland',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'Acerca de Hikland',
              message: 'Hikland ' + app.getVersion(),
              detail:
                'Juego de aventura y mundo abierto.\n\n' +
                'Partidas y datos: ' + userDataDir + '\n\n' +
                'Hecho con Three.js y Electron.'
            });
          }
        }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    show: false,
    backgroundColor: '#080B12',
    autoHideMenuBar: true,
    title: 'Hikland',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?:|mailto:)/i.test(url)) {
      shell.openExternal(url).catch((err) => log('openExternal', err));
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(gameOrigin)) return;
    event.preventDefault();
    if (/^(https?:|mailto:)/i.test(url)) {
      shell.openExternal(url).catch((err) => log('openExternal', err));
    }
  });

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    log('did-fail-load', errorCode, errorDescription, validatedURL, isMainFrame);
  });

  mainWindow.webContents.on('render-process-gone', (event, details) => {
    log('render-process-gone', details);
  });

  mainWindow.webContents.on('console-message', (event, levelOrDetails, message, line, sourceId) => {
    const details = levelOrDetails && typeof levelOrDetails === 'object'
      ? levelOrDetails
      : { level: levelOrDetails, message, lineNumber: line, sourceId };
    const level = String(details.level);
    if (level === 'error' || level === 'warning' || level === '2' || level === '3') {
      log('console', level, details.message || '', (details.sourceId || '') + ':' + (details.lineNumber || 0));
    }
  });

  if (smokeTest) {
    mainWindow.webContents.once('did-finish-load', async () => {
      const title = await mainWindow.webContents.executeJavaScript('document.title').catch((err) => 'ERROR: ' + err.message);
      log('smoke-test', title);
      setTimeout(() => app.quit(), 1500);
    });
  }

  mainWindow.loadURL(gameOrigin + 'launcher.html').catch((err) => log('loadURL', err));
}

async function bootstrap() {
  try {
    const gameRoot = app.getAppPath();
    const dataRoot = path.join(userDataDir, 'data');
    const started = await startServer({ gameRoot, dataRoot });
    httpServer = started.server;
    gameOrigin = 'http://127.0.0.1:' + started.port + '/';
    log('server', gameOrigin, 'gameRoot=' + gameRoot, 'dataRoot=' + dataRoot);
    configureDownloads();
    createMenu();
    createWindow();
  } catch (err) {
    log('bootstrap', err);
    dialog.showErrorBox('No se pudo iniciar Hikland', String(err && err.stack ? err.stack : err));
    app.quit();
  }
}

const gotInstanceLock = app.requestSingleInstanceLock();
if (!gotInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('before-quit', () => {
    if (httpServer) {
      httpServer.close();
      httpServer = null;
    }
  });

  app.whenReady().then(bootstrap);
}
