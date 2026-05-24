import { create } from 'zustand'

// 设计：画布（React Flow）是节点/连线的唯一真相。store 只持有：
// - UI 输入状态（语音、文本编辑器）
// - 跨组件共享的选择状态（哪个节点被选中）
// 节点的新增/连线/拖动/类型修改全部走 useReactFlow API 直接操作画布。
interface AppState {
  recording: boolean
  recognizedText: string
  editorText: string
  selectedNodeId: string | null
  selectedEdgeId: string | null
  setRecording: (value: boolean) => void
  setRecognizedText: (text: string) => void
  setEditorText: (text: string) => void
  setSelectedNodeId: (id: string | null) => void
  setSelectedEdgeId: (id: string | null) => void
}

export const useAppStore = create<AppState>((set) => ({
  recording: false,
  recognizedText: '',
  editorText: '',
  selectedNodeId: null,
  selectedEdgeId: null,
  setRecording: (value) => set({ recording: value }),
  setRecognizedText: (text) => set({ recognizedText: text }),
  setEditorText: (text) => set({ editorText: text }),
  setSelectedNodeId: (id) => set({ selectedNodeId: id }),
  setSelectedEdgeId: (id) => set({ selectedEdgeId: id }),
}))
