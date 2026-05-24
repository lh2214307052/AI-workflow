import { describe, it, expect, beforeEach } from 'vitest'
import { useAppStore } from './index'

describe('useAppStore', () => {
  beforeEach(() => {
    useAppStore.setState({
      recording: false,
      recognizedText: '',
      editorText: '',
      selectedNodeId: null,
      selectedEdgeId: null,
    })
  })

  it('setEditorText 更新编辑器文本', () => {
    useAppStore.getState().setEditorText('开始')
    expect(useAppStore.getState().editorText).toBe('开始')
  })

  it('setSelectedNodeId 更新当前选中节点', () => {
    useAppStore.getState().setSelectedNodeId('node-123')
    expect(useAppStore.getState().selectedNodeId).toBe('node-123')
    useAppStore.getState().setSelectedNodeId(null)
    expect(useAppStore.getState().selectedNodeId).toBeNull()
  })

  it('setSelectedEdgeId 更新当前选中连线', () => {
    useAppStore.getState().setSelectedEdgeId('edge-456')
    expect(useAppStore.getState().selectedEdgeId).toBe('edge-456')
    useAppStore.getState().setSelectedEdgeId(null)
    expect(useAppStore.getState().selectedEdgeId).toBeNull()
  })
})
