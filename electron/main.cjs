const { app, BrowserWindow } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

let activeServer = null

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
  const iconPath = path.join(__dirname, '..', 'assets', 'icon.png')
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    autoHideMenuBar: true,
    backgroundColor: '#E9E2CE',
    icon: iconPath,
    title: 'Desktop Management — Spatial Room Workspace',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  })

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
