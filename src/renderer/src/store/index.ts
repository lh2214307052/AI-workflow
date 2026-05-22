import { create } from 'zustand'
import type { FlowGraph } from '@shared/types'

interface AppState {
  recording: boolean
  recognizedText: string
  editorText: string
  graph: FlowGraph | null
  setRecording: (value: boolean) => void
  setRecognizedText: (text: string) => void
  setEditorText: (text: string) => void
  setGraph: (graph: FlowGraph) => void
  loadProject: (rawText: string, graph: FlowGraph) => void
}

export const useAppStore = create<AppState>((set) => ({
  recording: false,
  recognizedText: '',
  editorText: '',
  graph: null,
  setRecording: (value) => set({ recording: value }),
  setRecognizedText: (text) => set({ recognizedText: text }),
  setEditorText: (text) => set({ editorText: text }),
  setGraph: (graph) => set({ graph }),
  loadProject: (rawText, graph) =>
    set({ editorText: rawText, recognizedText: rawText, graph }),
}))
