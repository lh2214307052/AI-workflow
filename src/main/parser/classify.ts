import type { NodeType } from '@shared/types'

export interface ParsedLine {
  indented: boolean
  text: string
  raw: string
}

export function splitLines(input: string): ParsedLine[] {
  return input
    .split(/\r?\n/)
    .map((raw): ParsedLine => {
      const indented = /^\s/.test(raw) && raw.trim().length > 0
      const text = raw.trim().replace(/^→\s*/, '').trim()
      return { indented, text, raw }
    })
    .filter((line) => line.text.length > 0)
}

export interface Classification {
  type: NodeType
  label: string
}

export function classifyNode(text: string): Classification {
  if (text === '开始') return { type: 'start', label: '开始' }
  if (text === '结束') return { type: 'end', label: '结束' }
  const decision = text.match(/^\[(.+?)\]$/)
  if (decision) return { type: 'decision', label: decision[1].trim() }
  return { type: 'step', label: text }
}

const BRANCH_RE = /^(是|否)\s*[:：]\s*(.+)$/

export interface Branch {
  label: '是' | '否'
  chain: string[]
}

export function parseBranch(text: string): Branch | null {
  const match = text.match(BRANCH_RE)
  if (!match) return null
  const chain = match[2]
    .split('→')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
  if (chain.length === 0) return null
  return { label: match[1] as '是' | '否', chain }
}
