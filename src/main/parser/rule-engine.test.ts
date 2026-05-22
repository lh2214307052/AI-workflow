import { describe, it, expect } from 'vitest'
import { RuleEngineParser } from './rule-engine'

describe('RuleEngineParser', () => {
  it('端到端解析含布局', () => {
    const parser = new RuleEngineParser()
    const text = '开始\n→ 用户登录\n→ 验证密码\n→ [密码正确?]\n  是: 进入首页 → 结束\n  否: 提示错误 → 返回登录'
    const graph = parser.parse(text)
    expect(graph.nodes.length).toBeGreaterThan(0)
    expect(graph.nodes.every((n) => n.position !== undefined)).toBe(true)
    expect(graph.nodes.some((n) => n.type === 'decision')).toBe(true)
    expect(graph.edges.some((e) => e.label === '是')).toBe(true)
  })
})
