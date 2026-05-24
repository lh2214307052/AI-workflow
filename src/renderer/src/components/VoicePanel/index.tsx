import React from 'react'
import { useReactFlow, useNodes, type Node } from 'reactflow'
import { useAppStore } from '../../store'
import { toReactFlowNode, fromReactFlow } from '../../lib/graph-mapping'
import { RecordButton } from './RecordButton'
import { TextPreview } from './TextPreview'
import { StructuredEditor } from './StructuredEditor'
import { NodeProperties } from './NodeProperties'
import { EdgeProperties } from './EdgeProperties'

// 新节点起步位置：放在已有节点右侧空白。NODE_WIDTH 保守估 150（默认 step 节点宽度）。
const NODE_WIDTH = 150
const COLUMN_GAP = 80

function computeAppendOffset(existing: Node[]): { x: number; y: number } {
  if (existing.length === 0) return { x: 0, y: 0 }
  const maxRight = existing.reduce((m, n) => Math.max(m, n.position.x + NODE_WIDTH), 0)
  return { x: maxRight + COLUMN_GAP, y: 0 }
}

export function VoicePanel(): React.JSX.Element {
  const editorText = useAppStore((s) => s.editorText)
  const setEditorText = useAppStore((s) => s.setEditorText)
  const { getNodes, getEdges, addNodes, setNodes, setEdges } = useReactFlow()
  const liveNodes = useNodes()
  const selectedNodeId = useAppStore((s) => s.selectedNodeId)
  const selectedEdgeId = useAppStore((s) => s.selectedEdgeId)
  const nothingSelected = !selectedNodeId && !selectedEdgeId

  async function handleAppend(): Promise<void> {
    try {
      const parsed = await window.api.parse(editorText)
      if (parsed.nodes.length === 0) return
      const offset = computeAppendOffset(getNodes())
      const newNodes = parsed.nodes.map((n) =>
        toReactFlowNode({
          ...n,
          position: {
            x: (n.position?.x ?? 0) + offset.x,
            y: (n.position?.y ?? 0) + offset.y,
          },
        }),
      )
      addNodes(newNodes)
    } catch (err) {
      console.error('追加节点失败', err)
    }
  }

  async function handleSave(): Promise<void> {
    const snapshot = fromReactFlow(getNodes(), getEdges())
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
      if (!project) return
      setEditorText(project.rawText)
      // 打开项目走「整体替换」语义：直接覆盖画布。这和「追加节点」不同。
      setNodes(project.graph.nodes.map(toReactFlowNode))
      setEdges(
        project.graph.edges.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.label,
        })),
      )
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
          <button onClick={handleSave} disabled={liveNodes.length === 0}>
            保存
          </button>
        </div>
      </div>
      <RecordButton />
      <TextPreview />
      <StructuredEditor />
      <button
        className="generate-button"
        onClick={handleAppend}
        disabled={!editorText.trim()}
      >
        + 追加节点
      </button>
      <NodeProperties />
      <EdgeProperties />
      {nothingSelected && (
        <div className="node-properties node-properties--empty">
          <div className="panel-label">属性</div>
          <div className="empty-hint">点击画布上的节点或连线以编辑</div>
        </div>
      )}
    </div>
  )
}
