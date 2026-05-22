import type { FlowParser, FlowGraph } from '@shared/types'
import { buildGraph } from './build-graph'
import { layoutGraph } from './layout'

export class RuleEngineParser implements FlowParser {
  parse(text: string): FlowGraph {
    return layoutGraph(buildGraph(text))
  }
}
