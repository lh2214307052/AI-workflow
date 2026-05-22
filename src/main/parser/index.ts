import type { FlowParser } from '@shared/types'
import { RuleEngineParser } from './rule-engine'

// 当前激活的解析器实现。Plan 2 之后接入 AI 时，
// 只需替换为实现同一 FlowParser 接口的新类。
export const parser: FlowParser = new RuleEngineParser()
