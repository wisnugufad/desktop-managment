const { app, BrowserWindow, nativeImage } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const APP_ID = 'com.spatialroom.desktopmanagement'

if (process.platform === 'win32') {
  app.setAppUserModelId(APP_ID)
}

let activeServer = null

function resolveAppIcon() {
  const iconFileName = process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  const candidates = [
    path.join(process.resourcesPath || '', 'app.asar.unpacked', 'assets', iconFileName),
    path.join(__dirname, '..', 'assets', iconFileName),
    path.join(process.resourcesPath || '', 'app.asar.unpacked', 'assets', 'icon.png'),
    path.join(__dirname, '..', 'assets', 'icon.png')
  ]

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      const img = nativeImage.createFromPath(candidate)
      if (!img.isEmpty()) {
        return { path: candidate, image: img }
      }
    }
  }
  return { path: path.join(__dirname, '..', 'assets', iconFileName), image: null }
}

async function bootEmbeddedVaultServer() {
  const serverModulePath = path.join(__dirname, '..', 'server', 'standaloneServer.js')
  const { startStandaloneServer } = await import(pathToFileURL(serverModulePath).href)
  const userDataDir = app.getPath('userData')
  // Use port 0 so OS assigns an available free localhost port automatically
  const started = await startStandaloneServer({
    port: 0,
    host: '127.0.0.1',
    defaultVaultDir: userDataDir
  })
  activeServer = started.server
  return started.url
}

async function createWindow() {
  const resolvedIcon = resolveAppIcon()

  if (process.platform === 'darwin' && app.dock && resolvedIcon.image) {
    app.dock.setIcon(resolvedIcon.image)
  }

  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    autoHideMenuBar: true,
    backgroundColor: '#E9E2CE',
    icon: resolvedIcon.image || resolvedIcon.path,
    title: 'Desktop Management — Spatial Room Workspace',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  if (resolvedIcon.image && typeof win.setIcon === 'function') {
    win.setIcon(resolvedIcon.image)
  }

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    const localServerUrl = await bootEmbeddedVaultServer()
    win.loadURL(localServerUrl)
  }
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (activeServer) {
    try {
      activeServer.close()
    } catch {
      // Ignore
    }
  }
  if (process.platform !== 'darwin') app.quit()
})
