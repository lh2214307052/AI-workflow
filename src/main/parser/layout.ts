import type { FlowGraph } from '@shared/types'

const X_GAP = 220
const Y_GAP = 120

export function layoutGraph(graph: FlowGraph): FlowGraph {
  const level = new Map<string, number>()
  const adj = new Map<string, string[]>()
  for (const n of graph.nodes) adj.set(n.id, [])
  for (const e of graph.edges) adj.get(e.source)?.push(e.target)

  const hasIncoming = new Set(graph.edges.map((e) => e.target))
  const roots = graph.nodes.filter((n) => !hasIncoming.has(n.id))

  const queue: string[] = []
  for (const r of roots) {
    level.set(r.id, 0)
    queue.push(r.id)
  }
  // 层级上限：N 个节点的简单路径最多 N-1 条边，所以层级不会超过 N-1。
  // 若节点按标签去重形成了根可达的环，该上限能终止 BFS，避免主进程死循环。
  const maxLevel = graph.nodes.length - 1
  while (queue.length > 0) {
    const id = queue.shift()!
    const lv = level.get(id)!
    for (const next of adj.get(id) ?? []) {
      const newLv = lv + 1
      if (newLv > (level.get(next) ?? -1) && newLv <= maxLevel) {
        level.set(next, newLv)
        queue.push(next)
      }
    }
  }
  for (const n of graph.nodes) if (!level.has(n.id)) level.set(n.id, 0)

  const byLevel = new Map<number, string[]>()
  for (const n of graph.nodes) {
    const lv = level.get(n.id)!
    if (!byLevel.has(lv)) byLevel.set(lv, [])
    byLevel.get(lv)!.push(n.id)
  }

  const positioned = graph.nodes.map((n) => {
    const lv = level.get(n.id)!
    const row = byLevel.get(lv)!
    const idx = row.indexOf(n.id)
    return {
      ...n,
      position: {
        x: (idx - (row.length - 1) / 2) * X_GAP,
        y: lv * Y_GAP,
      },
    }
  })

  return { nodes: positioned, edges: graph.edges }
}
