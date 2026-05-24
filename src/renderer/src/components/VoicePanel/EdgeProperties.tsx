import React from 'react'
import { useReactFlow, useEdges } from 'reactflow'
import { useAppStore } from '../../store'

export function EdgeProperties(): React.JSX.Element | null {
  const selectedId = useAppStore((s) => s.selectedEdgeId)
  const setSelectedEdgeId = useAppStore((s) => s.setSelectedEdgeId)
  const { setEdges } = useReactFlow()
  const edges = useEdges()
  const selected = edges.find((e) => e.id === selectedId)

  if (!selected) return null

  const label = typeof selected.label === 'string' ? selected.label : ''

  function updateLabel(next: string): void {
    // 空字符串清除 label：React Flow 在 label 为 '' 时不渲染条件标签。
    setEdges((prev) =>
      prev.map((e) =>
        e.id === selectedId ? { ...e, label: next.length > 0 ? next : undefined } : e,
      ),
    )
  }

  function deleteSelected(): void {
    setEdges((prev) => prev.filter((e) => e.id !== selectedId))
    setSelectedEdgeId(null)
  }

  return (
    <div className="node-properties">
      <div className="panel-label">连线属性</div>
      <label className="prop-row">
        <span>条件</span>
        <input
          type="text"
          value={label}
          placeholder="如「是」「否」「合格」（留空则不显示）"
          onChange={(e) => updateLabel(e.target.value)}
        />
      </label>
      <button className="delete-button" onClick={deleteSelected}>
        删除连线
      </button>
    </div>
  )
}
