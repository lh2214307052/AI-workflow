import type { Node, Edge } from 'reactflow'
import type { FlowGraph, FlowNode, FlowEdge, NodeType } from '@shared/types'

// 画布节点 data 字段的统一类型：label 显示文字，variant 是用户语义类型。
// React Flow 的 nodeTypes 键由 variant 派生（start/end → startend）。
export interface NodeData {
  label: string
  variant: NodeType
}

// 把存储/解析层的 FlowNode 映射成 React Flow 的 Node。
// type 字段用画布注册的 nodeTypes 键（start/end 合并为 startend），
// data.variant 保留原始类型，供节点属性面板读取/修改。
export function toReactFlowNode(n: FlowNode): Node {
  return {
    id: n.id,
    position: n.position ?? { x: 0, y: 0 },
    type: n.type === 'start' || n.type === 'end' ? 'startend' : n.type,
    data: { label: n.label, variant: n.type },
  }
}

export function toReactFlowEdge(e: FlowEdge): Edge {
  return { id: e.id, source: e.source, target: e.target, label: e.label }
}

export function toReactFlow(graph: FlowGraph): { nodes: Node[]; edges: Edge[] } {
  return {
    nodes: graph.nodes.map(toReactFlowNode),
    edges: graph.edges.map(toReactFlowEdge),
  }
}

// 反向：把画布实时状态打包成可存储的 FlowGraph。
// 节点类型从 data.variant 读，因为画布的 type 已经把 start/end 合并成 startend。
export function fromReactFlow(nodes: Node[], edges: Edge[]): FlowGraph {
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
