export type NodeType = 'start' | 'end' | 'step' | 'decision'

export interface FlowNode {
  id: string
  type: NodeType
  label: string
  position?: { x: number; y: number }
}

export interface FlowEdge {
  id: string
  source: string
  target: string
  label?: string
}

export interface FlowGraph {
  nodes: FlowNode[]
  edges: FlowEdge[]
}

export interface FlowParser {
  parse(text: string): FlowGraph
}

export interface ProjectFile {
  version: '1.0'
  rawText: string
  graph: FlowGraph
}
