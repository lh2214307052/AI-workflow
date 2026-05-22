import React from 'react'
import { Handle, Position, type NodeProps } from 'reactflow'

interface NodeData {
  label: string
  variant: 'start' | 'end' | 'step' | 'decision'
}

export function StartEndNode({ data }: NodeProps<NodeData>): React.JSX.Element {
  return (
    <div className={`fv-node fv-${data.variant}`}>
      <Handle type="target" position={Position.Top} />
      <span>{data.label}</span>
      <Handle type="source" position={Position.Bottom} />
    </div>
  )
}

export function StepNode({ data }: NodeProps<NodeData>): React.JSX.Element {
  return (
    <div className="fv-node fv-step">
      <Handle type="target" position={Position.Top} />
      <span>{data.label}</span>
      <Handle type="source" position={Position.Bottom} />
    </div>
  )
}

export function DecisionNode({ data }: NodeProps<NodeData>): React.JSX.Element {
  return (
    <div className="fv-node fv-decision">
      <Handle type="target" position={Position.Top} />
      <div className="fv-diamond-inner">{data.label}</div>
      <Handle type="source" position={Position.Bottom} />
      <Handle type="source" position={Position.Right} id="right" />
    </div>
  )
}
