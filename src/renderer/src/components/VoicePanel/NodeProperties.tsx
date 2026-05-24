import React from 'react'
import { useReactFlow, useNodes } from 'reactflow'
import type { NodeType } from '@shared/types'
import type { NodeData } from '../../lib/graph-mapping'
import { useAppStore } from '../../store'

const TYPE_OPTIONS: { value: NodeType; label: string }[] = [
  { value: 'step', label: '步骤（方块）' },
  { value: 'start', label: '开始（圆角）' },
  { value: 'end', label: '结束（圆角）' },
  { value: 'decision', label: '判断（菱形）' },
]

// start/end 共用同一个 React Flow nodeTypes 键，其它类型直接对应。
function variantToNodeType(variant: NodeType): string {
  return variant === 'start' || variant === 'end' ? 'startend' : variant
}

export function NodeProperties(): React.JSX.Element | null {
  const selectedId = useAppStore((s) => s.selectedNodeId)
  const setSelectedNodeId = useAppStore((s) => s.setSelectedNodeId)
  const { setNodes, setEdges } = useReactFlow()
  const nodes = useNodes<NodeData>()
  const selected = nodes.find((n) => n.id === selectedId)

  // 空选/选中的是连线时不渲染——VoicePanel 会显示统一的空提示或 EdgeProperties。
  if (!selected) return null

  const variant = (selected.data?.variant ?? 'step') as NodeType
  const label = String(selected.data?.label ?? '')

  function updateVariant(next: NodeType): void {
    setNodes((prev) =>
      prev.map((n) =>
        n.id === selectedId
          ? { ...n, type: variantToNodeType(next), data: { ...n.data, variant: next } }
          : n,
      ),
    )
  }

  function updateLabel(next: string): void {
    setNodes((prev) =>
      prev.map((n) =>
        n.id === selectedId ? { ...n, data: { ...n.data, label: next } } : n,
      ),
    )
  }

  function deleteSelected(): void {
    setNodes((prev) => prev.filter((n) => n.id !== selectedId))
    setEdges((prev) =>
      prev.filter((e) => e.source !== selectedId && e.target !== selectedId),
    )
    setSelectedNodeId(null)
  }

  return (
    <div className="node-properties">
      <div className="panel-label">节点属性</div>
      <label className="prop-row">
        <span>类型</span>
        <select value={variant} onChange={(e) => updateVariant(e.target.value as NodeType)}>
          {TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      <label className="prop-row">
        <span>文字</span>
        <input type="text" value={label} onChange={(e) => updateLabel(e.target.value)} />
      </label>
      <button className="delete-button" onClick={deleteSelected}>
        删除节点
      </button>
    </div>
  )
}
