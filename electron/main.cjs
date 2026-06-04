const { app, BrowserWindow, ipcMain, shell, globalShortcut } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    resizable: true,
    maximizable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false,
      devTools: !app.isPackaged,
    },
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0a0a0f',
      symbolColor: '#94a3b8',
      height: 38
    },
    backgroundColor: '#0a0a0f',
    icon: path.join(__dirname, '../public/icon.png'),
  });

  const isDev = !app.isPackaged;
  const startUrl = isDev ? 'http://localhost:5173' : `file://${path.join(__dirname, '../dist/index.html')}`;

  mainWindow.loadURL(startUrl);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Block context menu for inspecting element in production
  if (!isDev) {
    mainWindow.webContents.on('context-menu', (e) => {
      e.preventDefault();
    });
  }
}

app.whenReady().then(() => {
  createWindow();
  
  // Register shortcuts to block DevTools in production
  if (app.isPackaged) {
    globalShortcut.register('CommandOrControl+Shift+I', () => { return false; });
    globalShortcut.register('F12', () => { return false; });
    globalShortcut.register('CommandOrControl+Shift+C', () => { return false; });
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
  
  // Start the internal API server only in production
  // In development, it is handled by concurrently
  if (app.isPackaged) {
    try {
      require(path.join(__dirname, '../server/index.js'));
      console.log('Internal API Server started.');
    } catch (err) {
      console.error('Failed to start internal API Server:', err);
    }
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.on('window-control', (event, action) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;
  if (action === 'minimize') win.minimize();
  if (action === 'maximize') {
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
  }
  if (action === 'close') win.close();
});

ipcMain.on('window-mode', (event, mode) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;
  
  if (mode === 'mobile') {
    if (win.isMaximized()) win.unmaximize();
    win.setResizable(true); 
    win.setMinimumSize(350, 600);
    win.setMaximumSize(650, 1200);
    win.setSize(500, 950);
    win.setMaximizable(false);
    win.center();
  } else if (mode === 'desktop') {
    win.setResizable(true);
    win.setMinimumSize(800, 600);
    win.setMaximumSize(9999, 9999);
    // Remove win.maximize() so they can resize it manually
    win.setSize(1200, 800);
    win.setMaximizable(true);
    win.center();
  }
});
