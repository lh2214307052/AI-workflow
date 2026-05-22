import { describe, it, expect } from 'vitest'
import { buildGraph } from './build-graph'

describe('buildGraph', () => {
  it('主干顺序连边', () => {
    const g = buildGraph('开始\n→ 登录\n→ 结束')
    expect(g.nodes.map((n) => n.label)).toEqual(['开始', '登录', '结束'])
    expect(g.edges).toHaveLength(2)
    expect(g.edges[0]).toMatchObject({ source: g.nodes[0].id, target: g.nodes[1].id })
  })

  it('判断节点的是/否分支带标签', () => {
    const text = '开始\n→ [密码正确?]\n  是: 进入首页\n  否: 提示错误 → 结束'
    const g = buildGraph(text)
    const decision = g.nodes.find((n) => n.type === 'decision')!
    const yes = g.edges.find((e) => e.label === '是')!
    const no = g.edges.find((e) => e.label === '否')!
    expect(yes.source).toBe(decision.id)
    expect(no.source).toBe(decision.id)
    expect(g.nodes.some((n) => n.label === '提示错误')).toBe(true)
  })

  it('相同标签节点去重', () => {
    const g = buildGraph('开始\n→ 结束\n→ 结束')
    expect(g.nodes.filter((n) => n.type === 'end')).toHaveLength(1)
  })
})
