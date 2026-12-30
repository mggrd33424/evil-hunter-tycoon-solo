import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('ehtDesktop', {
  isDesktop: true,
  readSave: (): Promise<string | null> => ipcRenderer.invoke('save:read'),
  writeSave: (payload: string): Promise<boolean> => ipcRenderer.invoke('save:write', payload),
})
