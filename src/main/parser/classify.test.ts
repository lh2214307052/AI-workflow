import { describe, it, expect } from 'vitest'
import { splitLines, classifyNode, parseBranch } from './classify'

describe('splitLines', () => {
  it('剥离行首 → 与空白，丢弃空行', () => {
    const result = splitLines('开始\n→ 用户登录\n\n  是: 进入首页')
    expect(result).toEqual([
      { indented: false, text: '开始', raw: '开始' },
      { indented: false, text: '用户登录', raw: '→ 用户登录' },
      { indented: true, text: '是: 进入首页', raw: '  是: 进入首页' },
    ])
  })
})

describe('classifyNode', () => {
  it('识别端点、判断、步骤', () => {
    expect(classifyNode('开始')).toEqual({ type: 'start', label: '开始' })
    expect(classifyNode('结束')).toEqual({ type: 'end', label: '结束' })
    expect(classifyNode('[密码正确?]')).toEqual({ type: 'decision', label: '密码正确?' })
    expect(classifyNode('验证密码')).toEqual({ type: 'step', label: '验证密码' })
  })
})

describe('parseBranch', () => {
  it('解析是/否分支与链', () => {
    expect(parseBranch('是: 进入首页')).toEqual({ label: '是', chain: ['进入首页'] })
    expect(parseBranch('否: 提示错误 → 返回登录')).toEqual({
      label: '否',
      chain: ['提示错误', '返回登录'],
    })
  })
  it('非分支行返回 null', () => {
    expect(parseBranch('验证密码')).toBeNull()
  })
  it('链为空的退化分支返回 null', () => {
    expect(parseBranch('是: →')).toBeNull()
    expect(parseBranch('否:   ')).toBeNull()
  })
})
