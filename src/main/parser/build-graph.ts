import { randomUUID } from 'node:crypto'
import type { FlowGraph } from '@shared/types'
import { splitLines } from './classify'

// 把文本转成「一行一个 step 节点 + 零条边」的图。
// 节点位置统一给 (0, i*Y_GAP) 的相对坐标，由调用方再叠加画布偏移。
// 用 UUID 保证多次追加的 id 全局唯一，永远不和画布上已有节点冲突。
const Y_GAP = 100

export function buildGraph(input: string): FlowGraph {
  const labels = splitLines(input)
  return {
    nodes: labels.map((label, i) => ({
      id: randomUUID(),
      type: 'step',
      label,
      position: { x: 0, y: i * Y_GAP },
    })),
    edges: [],
  }
}
