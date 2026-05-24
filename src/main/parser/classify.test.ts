import { describe, it, expect } from 'vitest'
import { splitLines } from './classify'

describe('splitLines', () => {
  it('每行 trim 后非空保留，空行剔除', () => {
    expect(splitLines('  开始  \n\n用户登录\n   \n结束')).toEqual([
      '开始',
      '用户登录',
      '结束',
    ])
  })

  it('CRLF 换行也按行拆', () => {
    expect(splitLines('A\r\nB\r\nC')).toEqual(['A', 'B', 'C'])
  })

  it('空输入返回空数组', () => {
    expect(splitLines('   \n\n  ')).toEqual([])
  })
})
