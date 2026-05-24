import React, { useCallback } from 'react'
import ReactFlow, {
  Background,
  Controls,
  addEdge,
  useNodesState,
  useEdgesState,
  type Connection,
  type OnSelectionChangeParams,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { useAppStore } from '../../store'
import { StartEndNode, StepNode, DecisionNode } from './nodes'
import { Toolbar } from './Toolbar'

const nodeTypes = { startend: StartEndNode, step: StepNode, decision: DecisionNode }

export function FlowCanvas(): React.JSX.Element {
  const [nodes, , onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const setSelectedNodeId = useAppStore((s) => s.setSelectedNodeId)
  const setSelectedEdgeId = useAppStore((s) => s.setSelectedEdgeId)

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges],
  )

  // 单选语义：节点/连线各取第一个写入 store，空选清空。属性面板据此切换显示。
  const onSelectionChange = useCallback(
    ({ nodes: selNodes, edges: selEdges }: OnSelectionChangeParams) => {
      setSelectedNodeId(selNodes.length > 0 ? selNodes[0].id : null)
      setSelectedEdgeId(selEdges.length > 0 ? selEdges[0].id : null)
    },
    [setSelectedNodeId, setSelectedEdgeId],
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
        onSelectionChange={onSelectionChange}
        fitView
      >
        <Toolbar />
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  )
}
