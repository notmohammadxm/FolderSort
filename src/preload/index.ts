import { contextBridge, ipcRenderer } from 'electron'

const api = {
  chooseFolder: () => ipcRenderer.invoke('folder:choose'),
  scanFolder: () => ipcRenderer.invoke('folder:scan'),
  generatePlan: (description: string) => ipcRenderer.invoke('ai:generate-plan', description),
  applyPlan: (planId: string) => ipcRenderer.invoke('plan:apply', planId),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings: { baseUrl: string; model: string; apiKey?: string; clearApiKey?: boolean }) =>
    ipcRenderer.invoke('settings:save', settings),
  testConnection: () => ipcRenderer.invoke('settings:test'),
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:maximize'),
  close: () => ipcRenderer.invoke('window:close')
}

contextBridge.exposeInMainWorld('folderSort', api)
