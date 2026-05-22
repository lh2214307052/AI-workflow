import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { FlowGraph, ProjectFile } from '@shared/types'

const api = {
  parse: (text: string): Promise<FlowGraph> => ipcRenderer.invoke('parse', text),
  exportImage: (format: 'png' | 'svg', dataUrl: string): Promise<boolean> =>
    ipcRenderer.invoke('export', format, dataUrl),
  saveProject: (project: ProjectFile): Promise<boolean> =>
    ipcRenderer.invoke('project:save', project),
  openProject: (): Promise<ProjectFile | null> => ipcRenderer.invoke('project:open'),
}

export type Api = typeof api

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
