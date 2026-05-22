import React from 'react'
import { useReactFlow, type Node, type Edge } from 'reactflow'
import type { FlowGraph, NodeType } from '@shared/types'
import { useAppStore } from '../../store'
import { RecordButton } from './RecordButton'
import { TextPreview } from './TextPreview'
import { StructuredEditor } from './StructuredEditor'

// 把画布实时的 React Flow 节点/边转回 FlowGraph，
// 这样手动连的线和拖动后的位置都能被保存。
function canvasToGraph(nodes: Node[], edges: Edge[]): FlowGraph {
  return {
    nodes: nodes.map((n) => ({
      id: n.id,
      type: (n.data?.variant ?? 'step') as NodeType,
      label: String(n.data?.label ?? ''),
      position: n.position,
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: typeof e.label === 'string' ? e.label : undefined,
    })),
  }
}

export function VoicePanel(): React.JSX.Element {
  const editorText = useAppStore((s) => s.editorText)
  const graph = useAppStore((s) => s.graph)
  const setGraph = useAppStore((s) => s.setGraph)
  const loadProject = useAppStore((s) => s.loadProject)
  const { getNodes, getEdges } = useReactFlow()

  async function handleGenerate(): Promise<void> {
    try {
      const result = await window.api.parse(editorText)
      setGraph(result)
    } catch (err) {
      console.error('生成流程图失败', err)
    }
  }

  async function handleSave(): Promise<void> {
    const snapshot = canvasToGraph(getNodes(), getEdges())
    if (snapshot.nodes.length === 0) return
    try {
      await window.api.saveProject({ version: '1.0', rawText: editorText, graph: snapshot })
    } catch (err) {
      console.error('保存项目失败', err)
    }
  }

  async function handleOpen(): Promise<void> {
    try {
      const project = await window.api.openProject()
      if (project) loadProject(project.rawText, project.graph)
    } catch (err) {
      console.error('打开项目失败', err)
    }
  }

  return (
    <div className="voice-panel">
      <div className="panel-header">
        <span className="app-title">● FlowVoice</span>
        <div className="panel-actions">
          <button onClick={handleOpen}>打开</button>
          <button onClick={handleSave} disabled={!graph}>
            保存
          </button>
        </div>
      </div>
      <RecordButton />
      <TextPreview />
      <StructuredEditor />
      <button
        className="generate-button"
        onClick={handleGenerate}
        disabled={!editorText.trim()}
      >
        ⚡ 生成流程图
      </button>
    </div>
  )
}
