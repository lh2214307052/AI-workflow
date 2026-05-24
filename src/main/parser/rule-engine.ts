import type { FlowParser, FlowGraph } from '@shared/types'
import { buildGraph } from './build-graph'

export class RuleEngineParser implements FlowParser {
  parse(text: string): FlowGraph {
    return buildGraph(text)
  }
}
