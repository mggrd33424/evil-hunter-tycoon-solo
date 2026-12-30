import { app, BrowserWindow, ipcMain } from 'electron'
import * as fs from 'node:fs'
import * as path from 'node:path'

const isDev = !app.isPackaged
const SAVE_FILENAME = 'evil-hunter-tycoon-solo-save.json'

function getSavePath(): string {
  return path.join(app.getPath('userData'), SAVE_FILENAME)
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 700,
    title: '이블헌터 타이쿤 : SOLO EDITION',
    backgroundColor: '#1a1410',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (isDev) {
    win.loadURL('http://127.0.0.1:5174')
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

ipcMain.handle('save:read', () => {
  try {
    const file = getSavePath()
    if (!fs.existsSync(file)) return null
    return fs.readFileSync(file, 'utf-8')
  } catch {
    return null
  }
})

ipcMain.handle('save:write', (_event, payload: string) => {
  try {
    const file = getSavePath()
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, payload, 'utf-8')
    return true
  } catch {
    return false
  }
})

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
