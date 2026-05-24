import { describe, it, expect } from 'vitest'
import { buildGraph } from './build-graph'

describe('buildGraph', () => {
  it('每行一个 step 节点，零条边', () => {
    const g = buildGraph('A\nB\nC')
    expect(g.nodes.map((n) => n.label)).toEqual(['A', 'B', 'C'])
    expect(g.nodes.every((n) => n.type === 'step')).toBe(true)
    expect(g.edges).toEqual([])
  })

  it('节点 y 坐标按出现顺序递增', () => {
    const g = buildGraph('A\nB\nC')
    expect(g.nodes[0].position!.y).toBeLessThan(g.nodes[1].position!.y)
    expect(g.nodes[1].position!.y).toBeLessThan(g.nodes[2].position!.y)
  })

  it('同名行不去重——反复追加会生成多个同名节点', () => {
    const g = buildGraph('检查\n检查\n检查')
    expect(g.nodes).toHaveLength(3)
    expect(new Set(g.nodes.map((n) => n.id)).size).toBe(3)
  })

  it('多次调用 id 互不冲突', () => {
    const g1 = buildGraph('A\nB')
    const g2 = buildGraph('A\nB')
    const ids = [...g1.nodes, ...g2.nodes].map((n) => n.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('忽略空行与首尾空白', () => {
    const g = buildGraph('  A  \n\n  B\n   ')
    expect(g.nodes.map((n) => n.label)).toEqual(['A', 'B'])
  })
})
