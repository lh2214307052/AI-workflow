// 把多行文本拆成节点标签：每行 trim 后非空算一个节点，丢弃空行。
// DSL 语法（开始/结束/[判断]/是:/否:）已废弃——节点类型与连线全部由用户在画布上手动指定。
export function splitLines(input: string): string[] {
  return input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}
