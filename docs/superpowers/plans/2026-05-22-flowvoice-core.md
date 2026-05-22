# FlowVoice 核心管线 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个 Electron 桌面应用，用户在结构化编辑器中输入流程描述文本，点击生成后得到可拖拽调整的流程图，并能导出图片、保存/打开项目文件。

**Architecture:** Electron 双进程。主进程负责窗口、解析器、文件 I/O；渲染进程是 React 应用，包含结构化编辑器和 React Flow 画布。两者通过 contextBridge + IPC 通信。解析器设计为可替换的 `FlowParser` 接口，本计划用规则引擎实现。

**Tech Stack:** Electron + electron-vite + React 18 + TypeScript + React Flow 11 + Zustand + CodeMirror 6 + Vitest。

**Scope note:** 本计划（Plan 1）交付完整的"文字 → 流程图"管线。语音输入（麦克风采集 + 阿里云实时语音转写）是独立的 Plan 2，将在本计划验收通过后编写。本计划中的录音按钮以**禁用占位符**形式存在，使界面完整，语音接线留给 Plan 2。规格文档见 `docs/superpowers/specs/2026-05-22-flowchart-voice-design.md`。

**解析器语法约定（本计划锁定）：**
- 每个非空行是一条语句，行首的 `→` 和空白会被剥离。
- `开始` / `结束` 为单例端点节点（多次出现复用同一节点，实现汇合）。
- `[文字]` 为菱形判断节点。
- 其他文字为矩形步骤节点。
- 节点按**标签去重**：相同 `类型::标签` 复用同一节点（支持循环与汇合）。
- 顶层语句按出现顺序用无标签边串成主干。
- 紧跟判断节点的**缩进行** `是: <链>` / `否: <链>` 定义分支；`<链>` 是用 `→` 分隔的若干标签，分支首边带"是/否"标签。
- MVP 不支持判断后的隐式汇合：判断之后的延续应写在 `是:`/`否:` 分支链内。

---

### Task 1: 脚手架搭建

**Files:**
- Create: 整个 electron-vite React-TS 项目骨架（当前目录 `E:\桌面\流程图软件`）
- Create: `vitest.config.ts`
- Modify: `package.json`（添加脚本与依赖）

- [ ] **Step 1: 用 electron-vite 脚手架初始化到当前目录**

Run:
```bash
npm create @quick-start/electron@latest . -- --template react-ts
```
回答提示时：项目名留空/接受默认，不要覆盖已有的 `docs/` 与 `.superpowers/`。脚手架会生成 `src/main/index.ts`、`src/preload/index.ts`、`src/renderer/`、`electron.vite.config.ts`、`tsconfig.*.json`。

- [ ] **Step 2: 安装依赖**

Run:
```bash
npm install
npm install reactflow zustand @uiw/react-codemirror @codemirror/view @codemirror/state html-to-image
npm install -D vitest
```

- [ ] **Step 3: 添加 Vitest 配置**

Create `vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
```

- [ ] **Step 4: 添加 test 脚本**

Modify `package.json`，在 `"scripts"` 中加入：
```json
"test": "vitest run"
```

- [ ] **Step 5: 验证脚手架可运行**

Run: `npm run dev`
Expected: Electron 窗口打开，显示 electron-vite 默认的 React 欢迎页。关闭窗口。

Run: `npm test`
Expected: Vitest 报告 "No test files found"（暂无测试，正常）。

- [ ] **Step 6: 提交**

```bash
git init
git add .
git commit -m "chore: scaffold electron-vite react-ts project"
```

---

### Task 2: 共享类型定义

**Files:**
- Create: `src/shared/types.ts`
- Modify: `electron.vite.config.ts`（添加 `@shared` 别名）
- Modify: `tsconfig.node.json`、`tsconfig.web.json`（添加 paths）

- [ ] **Step 1: 创建共享类型**

Create `src/shared/types.ts`:
```ts
export type NodeType = 'start' | 'end' | 'step' | 'decision'

export interface FlowNode {
  id: string
  type: NodeType
  label: string
  position?: { x: number; y: number }
}

export interface FlowEdge {
  id: string
  source: string
  target: string
  label?: string
}

export interface FlowGraph {
  nodes: FlowNode[]
  edges: FlowEdge[]
}

export interface FlowParser {
  parse(text: string): FlowGraph
}

export interface ProjectFile {
  version: '1.0'
  rawText: string
  graph: FlowGraph
}
```

- [ ] **Step 2: 添加 `@shared` 别名到 electron.vite.config.ts**

Modify `electron.vite.config.ts`，在文件顶部确保有 `import { resolve } from 'path'`，并为 `main`、`preload`、`renderer` 三段都加入 alias。最终 `renderer` 段示例：
```ts
renderer: {
  resolve: {
    alias: {
      '@renderer': resolve('src/renderer/src'),
      '@shared': resolve('src/shared'),
    },
  },
  plugins: [react()],
},
```
`main` 与 `preload` 段各加：
```ts
resolve: { alias: { '@shared': resolve('src/shared') } },
```

- [ ] **Step 3: 添加 tsconfig paths**

在 `tsconfig.node.json` 与 `tsconfig.web.json` 的 `compilerOptions` 中加入：
```json
"baseUrl": ".",
"paths": { "@shared/*": ["src/shared/*"] }
```

- [ ] **Step 4: 验证类型编译通过**

Run: `npx tsc --noEmit -p tsconfig.node.json`
Expected: 无报错。

- [ ] **Step 5: 提交**

```bash
git add src/shared/types.ts electron.vite.config.ts tsconfig.node.json tsconfig.web.json
git commit -m "feat: add shared FlowGraph types and @shared alias"
```

---

### Task 3: 解析器 — 行分类

**Files:**
- Create: `src/main/parser/classify.ts`
- Test: `src/main/parser/classify.test.ts`

- [ ] **Step 1: 写失败测试**

Create `src/main/parser/classify.test.ts`:
```ts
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
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run src/main/parser/classify.test.ts`
Expected: FAIL，提示 `classify` 模块不存在。

- [ ] **Step 3: 实现 classify.ts**

Create `src/main/parser/classify.ts`:
```ts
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
  return { label: match[1] as '是' | '否', chain }
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run src/main/parser/classify.test.ts`
Expected: PASS，6 个测试全部通过。

- [ ] **Step 5: 提交**

```bash
git add src/main/parser/classify.ts src/main/parser/classify.test.ts
git commit -m "feat: add parser line classification"
```

---

### Task 4: 解析器 — 构建图

**Files:**
- Create: `src/main/parser/build-graph.ts`
- Test: `src/main/parser/build-graph.test.ts`

- [ ] **Step 1: 写失败测试**

Create `src/main/parser/build-graph.test.ts`:
```ts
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
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run src/main/parser/build-graph.test.ts`
Expected: FAIL，提示 `build-graph` 模块不存在。

- [ ] **Step 3: 实现 build-graph.ts**

Create `src/main/parser/build-graph.ts`:
```ts
import type { FlowGraph, FlowNode, FlowEdge } from '@shared/types'
import { splitLines, classifyNode, parseBranch } from './classify'

export function buildGraph(input: string): FlowGraph {
  const lines = splitLines(input)
  const nodes = new Map<string, FlowNode>()
  const edges: FlowEdge[] = []
  let edgeSeq = 0

  function nodeFor(rawText: string): FlowNode {
    const c = classifyNode(rawText)
    const key = `${c.type}::${c.label}`
    const existing = nodes.get(key)
    if (existing) return existing
    const node: FlowNode = { id: `n${nodes.size}`, type: c.type, label: c.label }
    nodes.set(key, node)
    return node
  }

  function addEdge(source: string, target: string, label?: string): void {
    const dup = edges.some(
      (e) => e.source === source && e.target === target && e.label === label,
    )
    if (dup) return
    edges.push({ id: `e${edgeSeq++}`, source, target, label })
  }

  let spinePrev: FlowNode | null = null
  let lastDecision: FlowNode | null = null

  for (const line of lines) {
    const branch = line.indented ? parseBranch(line.text) : null
    if (branch && lastDecision) {
      let prev: FlowNode = lastDecision
      branch.chain.forEach((item, i) => {
        const node = nodeFor(item)
        addEdge(prev.id, node.id, i === 0 ? branch.label : undefined)
        prev = node
      })
      continue
    }
    const node = nodeFor(line.text)
    if (spinePrev) addEdge(spinePrev.id, node.id)
    spinePrev = node
    if (node.type === 'decision') lastDecision = node
  }

  return { nodes: [...nodes.values()], edges }
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run src/main/parser/build-graph.test.ts`
Expected: PASS，3 个测试全部通过。

- [ ] **Step 5: 提交**

```bash
git add src/main/parser/build-graph.ts src/main/parser/build-graph.test.ts
git commit -m "feat: add parser graph builder"
```

---

### Task 5: 解析器 — 自动布局

**Files:**
- Create: `src/main/parser/layout.ts`
- Test: `src/main/parser/layout.test.ts`

- [ ] **Step 1: 写失败测试**

Create `src/main/parser/layout.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { layoutGraph } from './layout'
import type { FlowGraph } from '@shared/types'

describe('layoutGraph', () => {
  it('为每个节点分配 position', () => {
    const graph: FlowGraph = {
      nodes: [
        { id: 'n0', type: 'start', label: '开始' },
        { id: 'n1', type: 'step', label: '登录' },
        { id: 'n2', type: 'end', label: '结束' },
      ],
      edges: [
        { id: 'e0', source: 'n0', target: 'n1' },
        { id: 'e1', source: 'n1', target: 'n2' },
      ],
    }
    const result = layoutGraph(graph)
    expect(result.nodes.every((n) => n.position !== undefined)).toBe(true)
  })

  it('按层级递增 y 坐标', () => {
    const graph: FlowGraph = {
      nodes: [
        { id: 'n0', type: 'start', label: '开始' },
        { id: 'n1', type: 'step', label: '登录' },
      ],
      edges: [{ id: 'e0', source: 'n0', target: 'n1' }],
    }
    const result = layoutGraph(graph)
    const start = result.nodes.find((n) => n.id === 'n0')!
    const next = result.nodes.find((n) => n.id === 'n1')!
    expect(next.position!.y).toBeGreaterThan(start.position!.y)
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run src/main/parser/layout.test.ts`
Expected: FAIL，提示 `layout` 模块不存在。

- [ ] **Step 3: 实现 layout.ts**

Create `src/main/parser/layout.ts`:
```ts
import type { FlowGraph } from '@shared/types'

const X_GAP = 220
const Y_GAP = 120

export function layoutGraph(graph: FlowGraph): FlowGraph {
  const level = new Map<string, number>()
  const adj = new Map<string, string[]>()
  for (const n of graph.nodes) adj.set(n.id, [])
  for (const e of graph.edges) adj.get(e.source)?.push(e.target)

  const hasIncoming = new Set(graph.edges.map((e) => e.target))
  const roots = graph.nodes.filter((n) => !hasIncoming.has(n.id))

  const queue: string[] = []
  for (const r of roots) {
    level.set(r.id, 0)
    queue.push(r.id)
  }
  while (queue.length > 0) {
    const id = queue.shift()!
    const lv = level.get(id)!
    for (const next of adj.get(id) ?? []) {
      if (lv + 1 > (level.get(next) ?? -1)) {
        level.set(next, lv + 1)
        queue.push(next)
      }
    }
  }
  for (const n of graph.nodes) if (!level.has(n.id)) level.set(n.id, 0)

  const byLevel = new Map<number, string[]>()
  for (const n of graph.nodes) {
    const lv = level.get(n.id)!
    if (!byLevel.has(lv)) byLevel.set(lv, [])
    byLevel.get(lv)!.push(n.id)
  }

  const positioned = graph.nodes.map((n) => {
    const lv = level.get(n.id)!
    const row = byLevel.get(lv)!
    const idx = row.indexOf(n.id)
    return {
      ...n,
      position: {
        x: (idx - (row.length - 1) / 2) * X_GAP,
        y: lv * Y_GAP,
      },
    }
  })

  return { nodes: positioned, edges: graph.edges }
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run src/main/parser/layout.test.ts`
Expected: PASS，2 个测试全部通过。

- [ ] **Step 5: 提交**

```bash
git add src/main/parser/layout.ts src/main/parser/layout.test.ts
git commit -m "feat: add parser auto-layout"
```

---

### Task 6: 解析器 — 组装 RuleEngineParser

**Files:**
- Create: `src/main/parser/rule-engine.ts`
- Create: `src/main/parser/index.ts`
- Test: `src/main/parser/rule-engine.test.ts`

- [ ] **Step 1: 写失败测试**

Create `src/main/parser/rule-engine.test.ts`:
```ts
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
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run src/main/parser/rule-engine.test.ts`
Expected: FAIL，提示 `rule-engine` 模块不存在。

- [ ] **Step 3: 实现 rule-engine.ts 与 index.ts**

Create `src/main/parser/rule-engine.ts`:
```ts
import type { FlowParser, FlowGraph } from '@shared/types'
import { buildGraph } from './build-graph'
import { layoutGraph } from './layout'

export class RuleEngineParser implements FlowParser {
  parse(text: string): FlowGraph {
    return layoutGraph(buildGraph(text))
  }
}
```

Create `src/main/parser/index.ts`:
```ts
import type { FlowParser } from '@shared/types'
import { RuleEngineParser } from './rule-engine'

// 当前激活的解析器实现。Plan 2 之后接入 AI 时，
// 只需替换为实现同一 FlowParser 接口的新类。
export const parser: FlowParser = new RuleEngineParser()
```

- [ ] **Step 4: 运行全部解析器测试确认通过**

Run: `npm test`
Expected: PASS，所有解析器测试（classify / build-graph / layout / rule-engine）全部通过。

- [ ] **Step 5: 提交**

```bash
git add src/main/parser/rule-engine.ts src/main/parser/index.ts src/main/parser/rule-engine.test.ts
git commit -m "feat: assemble RuleEngineParser"
```

---

### Task 7: 主进程 — 窗口配置与 parse IPC

**Files:**
- Modify: `src/main/index.ts`

- [ ] **Step 1: 修改主进程入口**

打开脚手架生成的 `src/main/index.ts`。它已包含 `createWindow()` 与 `app.whenReady()`。做两处修改：

(a) 在 `createWindow` 内的 `new BrowserWindow({...})` 选项中，把宽高设为 `width: 1100, height: 680`，并设 `title: 'FlowVoice'`。

(b) 在文件中 import 解析器并注册 IPC handler。在文件顶部 import 区加入：
```ts
import { ipcMain } from 'electron'
import { parser } from './parser'
```
（若 `ipcMain` 已从 `electron` 解构导入，合并即可。）

在 `app.whenReady().then(() => { ... })` 回调内、`createWindow()` 调用之前，加入：
```ts
ipcMain.handle('parse', (_event, text: string) => {
  return parser.parse(text)
})
```

- [ ] **Step 2: 验证主进程启动无误**

Run: `npm run dev`
Expected: Electron 窗口打开，标题为 FlowVoice，尺寸约 1100×680。终端无报错。关闭窗口。

- [ ] **Step 3: 提交**

```bash
git add src/main/index.ts
git commit -m "feat: configure main window and register parse IPC handler"
```

---

### Task 8: 预加载 — 类型化 API 接口

**Files:**
- Modify: `src/preload/index.ts`
- Modify: `src/preload/index.d.ts`

- [ ] **Step 1: 改写 preload 暴露的 API**

替换 `src/preload/index.ts` 内容为：
```ts
import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { FlowGraph, ProjectFile } from '@shared/types'

const api = {
  parse: (text: string): Promise<FlowGraph> => ipcRenderer.invoke('parse', text),
  exportImage: (format: 'png' | 'svg', dataUrl: string): Promise<boolean> =>
    ipcRenderer.invoke('export', format, dataUrl),
  saveProject: (project: ProjectFile): Promise<boolean> =>
    ipcRenderer.invoke('project:save', project),
  openProject: (): Promise<ProjectFile | null> => ipcRenderer.invoke('project:open'),
}

export type Api = typeof api

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
```

- [ ] **Step 2: 更新 preload 类型声明**

替换 `src/preload/index.d.ts` 内容为：
```ts
import type { ElectronAPI } from '@electron-toolkit/preload'
import type { Api } from './index'

declare global {
  interface Window {
    electron: ElectronAPI
    api: Api
  }
}
```

- [ ] **Step 3: 验证编译通过**

Run: `npm run dev`
Expected: 窗口正常打开，终端无 TypeScript 报错。关闭窗口。

- [ ] **Step 4: 提交**

```bash
git add src/preload/index.ts src/preload/index.d.ts
git commit -m "feat: expose typed api surface via contextBridge"
```

---

### Task 9: Zustand 状态管理

**Files:**
- Create: `src/renderer/src/store/index.ts`
- Test: `src/renderer/src/store/store.test.ts`

- [ ] **Step 1: 写失败测试**

Create `src/renderer/src/store/store.test.ts`:
```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { useAppStore } from './index'

describe('useAppStore', () => {
  beforeEach(() => {
    useAppStore.setState({
      recording: false,
      recognizedText: '',
      editorText: '',
      graph: null,
    })
  })

  it('setEditorText 更新编辑器文本', () => {
    useAppStore.getState().setEditorText('开始')
    expect(useAppStore.getState().editorText).toBe('开始')
  })

  it('loadProject 同时设置文本与图', () => {
    const graph = { nodes: [], edges: [] }
    useAppStore.getState().loadProject('开始\n→ 结束', graph)
    expect(useAppStore.getState().editorText).toBe('开始\n→ 结束')
    expect(useAppStore.getState().graph).toBe(graph)
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run src/renderer/src/store/store.test.ts`
Expected: FAIL，提示 store 模块不存在。

- [ ] **Step 3: 实现 store**

Create `src/renderer/src/store/index.ts`:
```ts
import { create } from 'zustand'
import type { FlowGraph } from '@shared/types'

interface AppState {
  recording: boolean
  recognizedText: string
  editorText: string
  graph: FlowGraph | null
  setRecording: (value: boolean) => void
  setRecognizedText: (text: string) => void
  setEditorText: (text: string) => void
  setGraph: (graph: FlowGraph) => void
  loadProject: (rawText: string, graph: FlowGraph) => void
}

export const useAppStore = create<AppState>((set) => ({
  recording: false,
  recognizedText: '',
  editorText: '',
  graph: null,
  setRecording: (value) => set({ recording: value }),
  setRecognizedText: (text) => set({ recognizedText: text }),
  setEditorText: (text) => set({ editorText: text }),
  setGraph: (graph) => set({ graph }),
  loadProject: (rawText, graph) =>
    set({ editorText: rawText, recognizedText: rawText, graph }),
}))
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run src/renderer/src/store/store.test.ts`
Expected: PASS，2 个测试通过。

- [ ] **Step 5: 提交**

```bash
git add src/renderer/src/store/index.ts src/renderer/src/store/store.test.ts
git commit -m "feat: add Zustand app store"
```

---

### Task 10: 结构化编辑器组件

**Files:**
- Create: `src/renderer/src/components/VoicePanel/StructuredEditor.tsx`

- [ ] **Step 1: 实现 StructuredEditor 组件**

Create `src/renderer/src/components/VoicePanel/StructuredEditor.tsx`:
```tsx
import CodeMirror from '@uiw/react-codemirror'
import { useAppStore } from '../../store'

export function StructuredEditor(): JSX.Element {
  const editorText = useAppStore((s) => s.editorText)
  const setEditorText = useAppStore((s) => s.setEditorText)

  return (
    <div className="structured-editor">
      <div className="panel-label">结构化编辑（可手动修改）</div>
      <CodeMirror
        value={editorText}
        height="180px"
        onChange={setEditorText}
        basicSetup={{ lineNumbers: true, foldGutter: false, highlightActiveLine: true }}
      />
      <div className="syntax-hint">
        <code>→</code> 流向 · <code>[问题?]</code> 判断 · <code>是:/否:</code> 分支 ·{' '}
        <code>开始/结束</code> 端点
      </div>
    </div>
  )
}
```
（MVP 简化：CodeMirror 仅启用行号，不做自定义中文语法着色；语法提示条已提供输入指引。自定义着色可在后续迭代加入。）

- [ ] **Step 2: 验证组件编译通过**

Run: `npx tsc --noEmit -p tsconfig.web.json`
Expected: 无报错。

- [ ] **Step 3: 提交**

```bash
git add src/renderer/src/components/VoicePanel/StructuredEditor.tsx
git commit -m "feat: add structured editor component"
```

---

### Task 11: 流程图画布与自定义节点

**Files:**
- Create: `src/renderer/src/components/FlowCanvas/nodes.tsx`
- Create: `src/renderer/src/components/FlowCanvas/index.tsx`

- [ ] **Step 1: 实现自定义节点组件**

Create `src/renderer/src/components/FlowCanvas/nodes.tsx`:
```tsx
import { Handle, Position, type NodeProps } from 'reactflow'

interface NodeData {
  label: string
  variant: 'start' | 'end' | 'step' | 'decision'
}

export function StartEndNode({ data }: NodeProps<NodeData>): JSX.Element {
  return (
    <div className={`fv-node fv-${data.variant}`}>
      <Handle type="target" position={Position.Top} />
      <span>{data.label}</span>
      <Handle type="source" position={Position.Bottom} />
    </div>
  )
}

export function StepNode({ data }: NodeProps<NodeData>): JSX.Element {
  return (
    <div className="fv-node fv-step">
      <Handle type="target" position={Position.Top} />
      <span>{data.label}</span>
      <Handle type="source" position={Position.Bottom} />
    </div>
  )
}

export function DecisionNode({ data }: NodeProps<NodeData>): JSX.Element {
  return (
    <div className="fv-node fv-decision">
      <Handle type="target" position={Position.Top} />
      <div className="fv-diamond-inner">{data.label}</div>
      <Handle type="source" position={Position.Bottom} />
      <Handle type="source" position={Position.Right} id="right" />
    </div>
  )
}
```

- [ ] **Step 2: 实现 FlowCanvas 组件**

Create `src/renderer/src/components/FlowCanvas/index.tsx`:
```tsx
import { useEffect } from 'react'
import ReactFlow, {
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from 'reactflow'
import 'reactflow/dist/style.css'
import type { FlowGraph } from '@shared/types'
import { useAppStore } from '../../store'
import { StartEndNode, StepNode, DecisionNode } from './nodes'

const nodeTypes = { startend: StartEndNode, step: StepNode, decision: DecisionNode }

function toReactFlow(graph: FlowGraph | null): { nodes: Node[]; edges: Edge[] } {
  if (!graph) return { nodes: [], edges: [] }
  const nodes: Node[] = graph.nodes.map((n) => ({
    id: n.id,
    position: n.position ?? { x: 0, y: 0 },
    type: n.type === 'start' || n.type === 'end' ? 'startend' : n.type,
    data: { label: n.label, variant: n.type },
  }))
  const edges: Edge[] = graph.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
  }))
  return { nodes, edges }
}

export function FlowCanvas(): JSX.Element {
  const graph = useAppStore((s) => s.graph)
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])

  useEffect(() => {
    const rf = toReactFlow(graph)
    setNodes(rf.nodes)
    setEdges(rf.edges)
  }, [graph, setNodes, setEdges])

  return (
    <div className="flow-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  )
}
```

- [ ] **Step 3: 验证组件编译通过**

Run: `npx tsc --noEmit -p tsconfig.web.json`
Expected: 无报错。

- [ ] **Step 4: 提交**

```bash
git add src/renderer/src/components/FlowCanvas/
git commit -m "feat: add React Flow canvas with custom nodes"
```

---

### Task 12: 应用布局与端到端接线

**Files:**
- Create: `src/renderer/src/components/VoicePanel/RecordButton.tsx`
- Create: `src/renderer/src/components/VoicePanel/TextPreview.tsx`
- Create: `src/renderer/src/components/VoicePanel/index.tsx`
- Modify: `src/renderer/src/App.tsx`
- Modify: `src/renderer/src/assets/`（替换主样式文件，见下）

- [ ] **Step 1: 实现录音按钮占位符**

Create `src/renderer/src/components/VoicePanel/RecordButton.tsx`:
```tsx
export function RecordButton(): JSX.Element {
  return (
    <div className="record-section">
      <button className="record-button" disabled title="语音输入将在后续版本提供">
        🎙️
      </button>
      <div className="record-hint">语音输入（即将推出）</div>
    </div>
  )
}
```

- [ ] **Step 2: 实现识别结果预览组件**

Create `src/renderer/src/components/VoicePanel/TextPreview.tsx`:
```tsx
import { useAppStore } from '../../store'

export function TextPreview(): JSX.Element {
  const recognizedText = useAppStore((s) => s.recognizedText)
  return (
    <div className="text-preview">
      <div className="panel-label">识别结果</div>
      <div className="preview-box">
        {recognizedText || <span className="preview-empty">（语音识别结果将显示在此）</span>}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: 实现 VoicePanel 容器并接线生成/打开/保存**

Create `src/renderer/src/components/VoicePanel/index.tsx`:
```tsx
import { useAppStore } from '../../store'
import { RecordButton } from './RecordButton'
import { TextPreview } from './TextPreview'
import { StructuredEditor } from './StructuredEditor'

export function VoicePanel(): JSX.Element {
  const editorText = useAppStore((s) => s.editorText)
  const graph = useAppStore((s) => s.graph)
  const setGraph = useAppStore((s) => s.setGraph)
  const loadProject = useAppStore((s) => s.loadProject)

  async function handleGenerate(): Promise<void> {
    const result = await window.api.parse(editorText)
    setGraph(result)
  }

  async function handleSave(): Promise<void> {
    if (!graph) return
    await window.api.saveProject({ version: '1.0', rawText: editorText, graph })
  }

  async function handleOpen(): Promise<void> {
    const project = await window.api.openProject()
    if (project) loadProject(project.rawText, project.graph)
  }

  return (
    <div className="voice-panel">
      <div className="panel-header">
        <span className="app-title">● FlowVoice</span>
        <div className="panel-actions">
          <button onClick={handleOpen}>打开</button>
          <button onClick={handleSave} disabled={!graph}>
            保存
          </button>
        </div>
      </div>
      <RecordButton />
      <TextPreview />
      <StructuredEditor />
      <button className="generate-button" onClick={handleGenerate}>
        ⚡ 生成流程图
      </button>
    </div>
  )
}
```

- [ ] **Step 4: 改写 App.tsx**

替换 `src/renderer/src/App.tsx` 内容为：
```tsx
import { VoicePanel } from './components/VoicePanel'
import { FlowCanvas } from './components/FlowCanvas'
import './assets/app.css'

function App(): JSX.Element {
  return (
    <div className="app-shell">
      <VoicePanel />
      <FlowCanvas />
    </div>
  )
}

export default App
```

- [ ] **Step 5: 创建样式文件**

Create `src/renderer/src/assets/app.css`:
```css
* { box-sizing: border-box; margin: 0; padding: 0; }
body, #root { height: 100vh; font-family: system-ui, sans-serif; }

.app-shell { display: flex; height: 100vh; }

.voice-panel {
  width: 320px; flex-shrink: 0;
  border-right: 2px solid #2a2a35;
  background: #1a1a22; color: #e0e0e8;
  display: flex; flex-direction: column;
}
.panel-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 14px; border-bottom: 1px solid #2a2a35;
}
.app-title { color: #818cf8; font-weight: 600; }
.panel-actions button, .generate-button {
  background: #6366f1; color: #fff; border: none;
  padding: 6px 12px; margin-left: 6px; border-radius: 6px; cursor: pointer;
}
.panel-actions button:disabled { opacity: 0.4; cursor: not-allowed; }

.record-section { text-align: center; padding: 16px; border-bottom: 1px solid #2a2a35; }
.record-button {
  width: 64px; height: 64px; border-radius: 50%;
  background: #3a3a45; color: #fff; font-size: 24px; border: none;
  cursor: not-allowed; opacity: 0.6;
}
.record-hint { margin-top: 6px; font-size: 12px; color: #888; }

.panel-label { font-size: 11px; text-transform: uppercase; color: #888; margin-bottom: 6px; }
.text-preview, .structured-editor { padding: 12px; border-bottom: 1px solid #2a2a35; }
.preview-box {
  background: #12121a; border: 1px solid #2a2a35; border-radius: 6px;
  padding: 8px; min-height: 56px; font-size: 13px; line-height: 1.6;
}
.preview-empty { color: #666; }
.syntax-hint {
  margin-top: 8px; font-size: 11px; color: #999;
  background: #12121a; border: 1px solid #2a2a35; border-radius: 6px; padding: 8px;
}
.syntax-hint code { color: #818cf8; }

.generate-button {
  margin: 12px; padding: 10px; font-weight: 600; font-size: 14px;
  border-radius: 8px; margin-top: auto;
}

.flow-canvas { flex: 1; }

.fv-node {
  padding: 8px 14px; font-size: 13px; color: #c7d2fe;
  border: 1.5px solid #6366f1; background: #1e1b4b; border-radius: 6px;
  text-align: center; min-width: 90px;
}
.fv-start, .fv-end { border-radius: 20px; }
.fv-start { border-color: #6ee7b7; color: #6ee7b7; background: #064e3b; }
.fv-end { border-color: #f87171; color: #f87171; background: #450a0a; }
.fv-decision {
  border-color: #fbbf24; color: #fde68a; background: #451a03;
  transform: rotate(45deg); width: 80px; height: 80px;
  display: flex; align-items: center; justify-content: center;
}
.fv-diamond-inner { transform: rotate(-45deg); font-size: 12px; }
```

- [ ] **Step 6: 端到端验证**

Run: `npm run dev`
操作：在结构化编辑器中输入：
```
开始
→ 用户登录
→ 验证密码
→ [密码正确?]
  是: 进入首页 → 结束
  否: 提示错误 → 返回登录
```
点击"生成流程图"。
Expected: 右侧画布出现流程图——绿色椭圆"开始"、矩形步骤、黄色菱形"密码正确?"、带"是/否"标签的分支边、红色椭圆"结束"。节点可用鼠标拖拽。关闭窗口。

- [ ] **Step 7: 提交**

```bash
git add src/renderer/src/components/VoicePanel/ src/renderer/src/App.tsx src/renderer/src/assets/app.css
git commit -m "feat: assemble app layout and wire generate flow end-to-end"
```

---

### Task 13: 导出 PNG / SVG

**Files:**
- Create: `src/main/export.ts`
- Modify: `src/main/index.ts`（注册 export IPC）
- Create: `src/renderer/src/components/FlowCanvas/Toolbar.tsx`
- Modify: `src/renderer/src/components/FlowCanvas/index.tsx`（嵌入 Toolbar）

- [ ] **Step 1: 实现主进程导出处理**

Create `src/main/export.ts`:
```ts
import { dialog } from 'electron'
import { writeFile } from 'fs/promises'

export async function exportImage(format: 'png' | 'svg', dataUrl: string): Promise<boolean> {
  const result = await dialog.showSaveDialog({
    title: '导出流程图',
    defaultPath: `flowchart.${format}`,
    filters: [{ name: format.toUpperCase(), extensions: [format] }],
  })
  if (result.canceled || !result.filePath) return false

  const comma = dataUrl.indexOf(',')
  const payload = dataUrl.slice(comma + 1)
  if (format === 'png') {
    await writeFile(result.filePath, Buffer.from(payload, 'base64'))
  } else {
    await writeFile(result.filePath, decodeURIComponent(payload), 'utf-8')
  }
  return true
}
```

- [ ] **Step 2: 注册 export IPC**

Modify `src/main/index.ts`：在顶部 import 区加入 `import { exportImage } from './export'`。在已注册 `parse` handler 的相同位置加入：
```ts
ipcMain.handle('export', (_event, format: 'png' | 'svg', dataUrl: string) => {
  return exportImage(format, dataUrl)
})
```

- [ ] **Step 3: 实现画布工具栏**

Create `src/renderer/src/components/FlowCanvas/Toolbar.tsx`:
```tsx
import { toPng, toSvg } from 'html-to-image'

async function exportCanvas(format: 'png' | 'svg'): Promise<void> {
  const viewport = document.querySelector<HTMLElement>('.react-flow__viewport')
  if (!viewport) return
  const dataUrl =
    format === 'png'
      ? await toPng(viewport, { backgroundColor: '#0f0f14' })
      : await toSvg(viewport)
  await window.api.exportImage(format, dataUrl)
}

export function Toolbar(): JSX.Element {
  return (
    <div className="canvas-toolbar">
      <button onClick={() => exportCanvas('png')}>导出 PNG</button>
      <button onClick={() => exportCanvas('svg')}>导出 SVG</button>
    </div>
  )
}
```

- [ ] **Step 4: 把 Toolbar 嵌入 FlowCanvas**

Modify `src/renderer/src/components/FlowCanvas/index.tsx`：在顶部加入 `import { Toolbar } from './Toolbar'`，并把返回的 JSX 改为在 `<div className="flow-canvas">` 内、`<ReactFlow>` 之前渲染 `<Toolbar />`：
```tsx
return (
  <div className="flow-canvas">
    <Toolbar />
    <ReactFlow ...>
      ...
    </ReactFlow>
  </div>
)
```
并在 `src/renderer/src/assets/app.css` 末尾追加：
```css
.canvas-toolbar {
  position: absolute; z-index: 10; top: 10px; right: 10px;
  display: flex; gap: 6px;
}
.canvas-toolbar button {
  background: #2a2a35; color: #e0e0e8; border: 1px solid #3a3a45;
  padding: 5px 10px; border-radius: 6px; cursor: pointer; font-size: 12px;
}
.flow-canvas { flex: 1; position: relative; }
```
（注意：`.flow-canvas` 规则会覆盖 Task 12 中的旧定义，新增 `position: relative` 让工具栏绝对定位。）

- [ ] **Step 5: 验证导出**

Run: `npm run dev`
操作：生成一张流程图后，点击"导出 PNG"，在保存对话框选择路径保存。打开保存的 PNG，确认是流程图截图。再测试"导出 SVG"。
Expected: PNG 与 SVG 文件均能正常生成并打开。关闭窗口。

- [ ] **Step 6: 提交**

```bash
git add src/main/export.ts src/main/index.ts src/renderer/src/components/FlowCanvas/ src/renderer/src/assets/app.css
git commit -m "feat: add PNG/SVG export"
```

---

### Task 14: 项目保存 / 打开

**Files:**
- Create: `src/main/project-file.ts`
- Modify: `src/main/index.ts`（注册 project:save / project:open IPC）

- [ ] **Step 1: 实现项目文件读写**

Create `src/main/project-file.ts`:
```ts
import { dialog } from 'electron'
import { readFile, writeFile } from 'fs/promises'
import type { ProjectFile } from '@shared/types'

const FILTERS = [{ name: 'FlowVoice 项目', extensions: ['flowvoice'] }]

export async function saveProject(project: ProjectFile): Promise<boolean> {
  const result = await dialog.showSaveDialog({
    title: '保存项目',
    defaultPath: 'flowchart.flowvoice',
    filters: FILTERS,
  })
  if (result.canceled || !result.filePath) return false
  await writeFile(result.filePath, JSON.stringify(project, null, 2), 'utf-8')
  return true
}

export async function openProject(): Promise<ProjectFile | null> {
  const result = await dialog.showOpenDialog({
    title: '打开项目',
    filters: FILTERS,
    properties: ['openFile'],
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const content = await readFile(result.filePaths[0], 'utf-8')
  return JSON.parse(content) as ProjectFile
}
```

- [ ] **Step 2: 注册 project IPC**

Modify `src/main/index.ts`：顶部 import 区加入 `import { saveProject, openProject } from './project-file'`。在 IPC 注册区加入：
```ts
ipcMain.handle('project:save', (_event, project) => saveProject(project))
ipcMain.handle('project:open', () => openProject())
```

- [ ] **Step 3: 验证保存与打开**

Run: `npm run dev`
操作：生成一张流程图 → 点击"保存" → 选择路径保存为 `.flowvoice` 文件。关闭并重启应用（`npm run dev`）→ 点击"打开" → 选择刚保存的文件。
Expected: 编辑器文本与画布流程图恢复为保存时的状态。关闭窗口。

- [ ] **Step 4: 运行全部测试**

Run: `npm test`
Expected: PASS，所有解析器与 store 测试通过。

- [ ] **Step 5: 提交**

```bash
git add src/main/project-file.ts src/main/index.ts
git commit -m "feat: add project file save/open"
```

---

## 验证（整体）

1. **单元测试**：`npm test` — 解析器（classify / build-graph / layout / rule-engine）与 store 测试全部通过。
2. **端到端手动验收**：`npm run dev` 启动应用，在结构化编辑器输入多分支流程文本，点击"生成流程图"，确认画布节点类型（端点/步骤/判断）、连线方向、是/否分支标签均正确，节点可拖拽。
3. **导出验收**：导出 PNG 与 SVG，确认文件可正常打开且内容为流程图。
4. **持久化验收**：保存 `.flowvoice` 文件 → 重启应用 → 打开，确认文本与图恢复。

## 后续（Plan 2 预告）

语音输入集成将作为独立计划编写，包含：渲染层麦克风采集（`getUserMedia` + PCM16 降采样）、阿里云实时语音转写封装（`SpeechRecognizer` 接口 + WebSocket）、录音 IPC 与 RecordButton 接线、识别结果实时回填编辑器。前置条件：阿里云智能语音交互账号与 AccessKey / AppKey。
