import React, { useCallback, useEffect } from 'react'
import ReactFlow, {
  Background,
  Controls,
  addEdge,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type Connection,
} from 'reactflow'
import 'reactflow/dist/style.css'
import type { FlowGraph } from '@shared/types'
import { useAppStore } from '../../store'
import { StartEndNode, StepNode, DecisionNode } from './nodes'
import { Toolbar } from './Toolbar'

const nodeTypes = { startend: StartEndNode, step: StepNode, decision: DecisionNode }

function toReactFlow(graph: FlowGraph | null): { nodes: Node[]; edges: Edge[] } {
  if (!graph) return { nodes: [], edges: [] }
  const nodes: Node[] = graph.nodes.map((n) => ({
    id: n.id,
    position: n.position ?? { x: 0, y: 0 },
    type: n.type === 'start' || n.type === 'end' ? 'startend' : n.type,
    data: { label: n.label, variant: n.type },
  }))
  const edges: Edge[] = graph.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
  }))
  return { nodes, edges }
}

export function FlowCanvas(): React.JSX.Element {
  const graph = useAppStore((s) => s.graph)
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])

  useEffect(() => {
    const rf = toReactFlow(graph)
    setNodes(rf.nodes)
    setEdges(rf.edges)
  }, [graph, setNodes, setEdges])

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges],
  )

  return (
    <div className="flow-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        fitView
      >
        <Toolbar />
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  )
}
