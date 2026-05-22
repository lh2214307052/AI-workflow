import type { FlowGraph, FlowNode, FlowEdge } from '@shared/types'
import { splitLines, classifyNode, parseBranch } from './classify'

export function buildGraph(input: string): FlowGraph {
  const lines = splitLines(input)
  const nodes = new Map<string, FlowNode>()
  const edges: FlowEdge[] = []
  let edgeSeq = 0

  function nodeFor(rawText: string): FlowNode {
    const c = classifyNode(rawText)
    const key = `${c.type}::${c.label}`
    const existing = nodes.get(key)
    if (existing) return existing
    const node: FlowNode = { id: `n${nodes.size}`, type: c.type, label: c.label }
    nodes.set(key, node)
    return node
  }

  function addEdge(source: string, target: string, label?: string): void {
    const dup = edges.some(
      (e) => e.source === source && e.target === target && e.label === label,
    )
    if (dup) return
    edges.push({ id: `e${edgeSeq++}`, source, target, label })
  }

  let spinePrev: FlowNode | null = null
  let lastDecision: FlowNode | null = null

  for (const line of lines) {
    const branch = line.indented ? parseBranch(line.text) : null
    if (branch && lastDecision) {
      let prev: FlowNode = lastDecision
      branch.chain.forEach((item, i) => {
        const node = nodeFor(item)
        addEdge(prev.id, node.id, i === 0 ? branch.label : undefined)
        prev = node
      })
      // 语法不支持判断后的隐式汇合：分支处理完后清空主干指针，
      // 后续主干节点另起一段，而非从判断节点错误地多连一条边。
      spinePrev = null
      continue
    }
    // 缩进行只有 是:/否: 分支一种合法形态；走到这里说明它是畸形输入，丢弃。
    if (line.indented) continue
    const node = nodeFor(line.text)
    if (spinePrev) addEdge(spinePrev.id, node.id)
    spinePrev = node
    if (node.type === 'decision') lastDecision = node
  }

  return { nodes: [...nodes.values()], edges }
}
