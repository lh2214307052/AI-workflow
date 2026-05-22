import { describe, it, expect } from 'vitest'
import { layoutGraph } from './layout'
import type { FlowGraph } from '@shared/types'

describe('layoutGraph', () => {
  it('为每个节点分配 position', () => {
    const graph: FlowGraph = {
      nodes: [
        { id: 'n0', type: 'start', label: '开始' },
        { id: 'n1', type: 'step', label: '登录' },
        { id: 'n2', type: 'end', label: '结束' },
      ],
      edges: [
        { id: 'e0', source: 'n0', target: 'n1' },
        { id: 'e1', source: 'n1', target: 'n2' },
      ],
    }
    const result = layoutGraph(graph)
    expect(result.nodes.every((n) => n.position !== undefined)).toBe(true)
  })

  it('按层级递增 y 坐标', () => {
    const graph: FlowGraph = {
      nodes: [
        { id: 'n0', type: 'start', label: '开始' },
        { id: 'n1', type: 'step', label: '登录' },
      ],
      edges: [{ id: 'e0', source: 'n0', target: 'n1' }],
    }
    const result = layoutGraph(graph)
    const start = result.nodes.find((n) => n.id === 'n0')!
    const next = result.nodes.find((n) => n.id === 'n1')!
    expect(next.position!.y).toBeGreaterThan(start.position!.y)
  })
})
