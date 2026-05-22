# FlowVoice — 语音流程图工具 设计规格

**日期**: 2026-05-22  
**状态**: 已确认

---

## 背景与目标

用户希望通过语音描述业务流程，工具自动将语音转化为可视化流程图，并支持在生成后手动调整。核心价值在于降低绘制流程图的门槛——不需要鼠标拖拽，说出来即可成图。

---

## 方案选型

采用**引导式结构输入**方案：语音转文字后，用户在结构化编辑器中确认/修改，点击"生成"触发流程图渲染。解析器设计为可替换接口，MVP 阶段用规则引擎实现，后期无缝接入 AI。

---

## 系统架构

Electron 双进程结构：

```
Electron Main Process (Node.js)
├── 云语音 API 调用（阿里云实时语音转写，WebSocket）
├── FlowParser 解析器（规则引擎 / 未来替换为 AI）
├── 文件 I/O（.flowvoice 项目文件、PNG/SVG 导出）
└── IPC Handler

Electron Renderer Process (React + Vite)
├── VoicePanel — 录音控件 + 识别文字预览 + 结构化编辑器
└── FlowCanvas — React Flow 画布（节点拖拽、缩放）
```

**关键决定**：云 API 调用和解析器均在 Main Process，API Key 不暴露给渲染层，同时避免 CORS 问题。

---

## 解析器模块

### 接口定义

```typescript
interface FlowParser {
  parse(text: string): FlowGraph
}

interface FlowGraph {
  nodes: FlowNode[]
  edges: FlowEdge[]
}

interface FlowNode {
  id: string
  type: 'start' | 'end' | 'step' | 'decision'
  label: string
  position?: { x: number; y: number }
}

interface FlowEdge {
  id: string
  source: string
  target: string
  label?: string  // "是" / "否"
}
```

### MVP 规则引擎语法

| 输入模式 | 生成节点类型 |
|---------|------------|
| `开始` | 椭圆端点（start）|
| `结束` | 椭圆端点（end）|
| `→ 步骤名` | 矩形流程节点（step）|
| `[问题?]` | 菱形判断节点（decision）|
| `是: xxx` | 判断节点的"是"分支边 |
| `否: xxx` | 判断节点的"否"分支边 |

节点自动布局采用自顶向下排列，分支节点横向展开。

### AI 扩展点

后期只需新建 `ai-parser.ts` 实现 `FlowParser` 接口，传入自由文本调用 Claude API，返回 `FlowGraph`。主进程通过配置项切换实现，UI 层零改动。

---

## 完整数据流

```
1. 用户按下录音键
2. Renderer IPC → Main：开始录音
3. Main 建立 WebSocket 连接阿里云语音 API
4. 实时语音数据流 → 云端返回识别文字
5. Main IPC → Renderer：更新识别文字
6. 渲染层显示文字预览（可实时更新）
7. 用户在结构化编辑器确认/修改文字
8. 用户点击"生成流程图"
9. Renderer IPC → Main：传入结构化文本
10. Main 调用 FlowParser.parse() → 返回 FlowGraph
11. Main IPC → Renderer：返回 FlowGraph JSON
12. React Flow 渲染节点和连线
13. 用户可拖拽调整节点位置
14. 用户点击"导出" → Main 导出 PNG/SVG
```

---

## 界面布局

**左侧面板（300px 固定宽度）**：
- 录音按钮（大圆形，PTT 模式：按住说话，松开发送）
- 识别结果预览区（只读，实时更新）
- 结构化编辑器（CodeMirror 6，自定义语法高亮）
- 语法提示条（`→` 流向 / `[问题?]` 判断 / `是:/否:` 分支）
- "生成流程图"按钮

**右侧画布（弹性宽度）**：
- 工具栏：缩放比例 / 自动布局 / 导出按钮
- React Flow 画布（深色背景，点阵网格）
- 自定义节点：start/end 椭圆、step 矩形、decision 菱形

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 桌面壳 | Electron 28+ |
| 前端构建 | Vite 5 + React 18 + TypeScript |
| 流程图画布 | React Flow 11 |
| 状态管理 | Zustand |
| 结构化编辑器 | CodeMirror 6 |
| 语音 API | 阿里云实时语音转写（WebSocket） |
| IPC 桥 | Electron contextBridge + ipcMain/ipcRenderer |
| 导出 | SVG 序列化 + html2canvas（PNG）|
| 解析器 | 纯 TypeScript，无外部依赖 |

---

## 项目目录结构

```
src/
├── main/
│   ├── index.ts          # 主进程入口，窗口创建，IPC 注册
│   ├── speech.ts         # 阿里云语音 API 封装
│   ├── export.ts         # PNG/SVG 导出
│   └── parser/
│       ├── types.ts      # FlowParser 接口 + FlowGraph 类型
│       ├── rule-engine.ts # MVP 规则引擎实现
│       └── index.ts      # 导出当前激活的解析器
├── renderer/
│   ├── components/
│   │   ├── VoicePanel/
│   │   │   ├── index.tsx
│   │   │   ├── RecordButton.tsx
│   │   │   ├── TextPreview.tsx
│   │   │   └── StructuredEditor.tsx
│   │   └── FlowCanvas/
│   │       ├── index.tsx
│   │       ├── nodes/    # 自定义 React Flow 节点组件
│   │       └── Toolbar.tsx
│   ├── store/
│   │   └── index.ts      # Zustand store（录音状态、编辑器文本、FlowGraph）
│   └── App.tsx
├── preload.ts            # contextBridge 暴露安全 API
└── shared/
    └── types.ts          # 主/渲染进程共享类型
```

---

## 项目文件格式

`.flowvoice` 文件（JSON）：

```json
{
  "version": "1.0",
  "rawText": "用户登录 → 验证密码 → ...",
  "graph": { "nodes": [...], "edges": [...] }
}
```

---

## 验证方案

1. **解析器单元测试**：对各种结构化文本输入验证输出的 `FlowGraph` 结构是否正确
2. **IPC 集成测试**：从录音触发到 FlowGraph 返回的端到端流程走通
3. **UI 验收**：启动 Electron 应用，录入一段语音，确认生成的流程图节点类型和连线与输入一致
4. **导出验收**：导出 PNG 和 SVG，确认文件可正常打开
