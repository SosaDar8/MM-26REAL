import { app, BrowserWindow } from 'electron';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    title: "March Madness '26 Definitive Edition",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true
    },
    autoHideMenuBar: true
  });

  // Resolve path correctly whether running unpacked or inside asar archive
  const indexPath = path.join(app.getAppPath(), 'dist', 'index.html');

  if (!fs.existsSync(indexPath)) {
    console.error("ERROR: dist/index.html not found at:", indexPath);
  }

  // Load via file URL protocol to ensure ES modules and relative asset paths resolve correctly
  mainWindow.loadURL(pathToFileURL(indexPath).toString()).catch(err => {
    console.error("Failed to load index.html URL:", err);
  });

  if (!app.isPackaged && process.env.ELECTRON_DEBUG === '1') {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
