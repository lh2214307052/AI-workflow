import { describe, it, expect, beforeEach } from 'vitest'
import { useAppStore } from './index'

describe('useAppStore', () => {
  beforeEach(() => {
    useAppStore.setState({
      recording: false,
      recognizedText: '',
      editorText: '',
      graph: null,
    })
  })

  it('setEditorText 更新编辑器文本', () => {
    useAppStore.getState().setEditorText('开始')
    expect(useAppStore.getState().editorText).toBe('开始')
  })

  it('loadProject 同时设置文本与图', () => {
    const graph = { nodes: [], edges: [] }
    useAppStore.getState().loadProject('开始\n→ 结束', graph)
    expect(useAppStore.getState().editorText).toBe('开始\n→ 结束')
    expect(useAppStore.getState().graph).toBe(graph)
  })
})
