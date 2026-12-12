export {}

declare global {
  interface Window {
    folderSort: {
      chooseFolder: () => Promise<null | { path: string; folderName: string; fileCount: number; folderCount: number }>
      scanFolder: () => Promise<{
        folderName: string
        entries: Array<{ path: string; type: 'file' | 'folder'; size: number; extension: string }>
        fileCount: number
        folderCount: number
        truncated: boolean
      }>
      generatePlan: (description: string) => Promise<{
        planId: string
        summary: string
        folders: string[]
        moves: Array<{ source: string; destinationFolder: string; destination: string }>
        scannedFiles: number
        scannedFolders: number
        truncated: boolean
      }>
      applyPlan: (planId: string) => Promise<{ moved: number; foldersCreated: number; failed: string[]; message: string }>
      getSettings: () => Promise<{ baseUrl: string; model: string; hasApiKey: boolean; secureStorageAvailable: boolean }>
      saveSettings: (settings: { baseUrl: string; model: string; apiKey?: string; clearApiKey?: boolean }) => Promise<{ saved: boolean; hasApiKey: boolean; secureStorageAvailable: boolean }>
      testConnection: () => Promise<{ success: boolean; response: string; model: string }>
      minimize: () => Promise<void>
      toggleMaximize: () => Promise<void>
      close: () => Promise<void>
    }
  }
}
