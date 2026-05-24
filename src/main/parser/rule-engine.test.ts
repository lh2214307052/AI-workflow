import { describe, it, expect } from 'vitest'
import { RuleEngineParser } from './rule-engine'

describe('RuleEngineParser', () => {
  it('端到端：文本 → 仅节点（无边）', () => {
    const parser = new RuleEngineParser()
    const graph = parser.parse('开始\n用户登录\n结束')
    expect(graph.nodes).toHaveLength(3)
    expect(graph.nodes.every((n) => n.type === 'step')).toBe(true)
    expect(graph.nodes.every((n) => n.position !== undefined)).toBe(true)
    expect(graph.edges).toEqual([])
  })
})
