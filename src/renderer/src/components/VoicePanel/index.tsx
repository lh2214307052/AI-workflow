import React from 'react'
import { useAppStore } from '../../store'
import { RecordButton } from './RecordButton'
import { TextPreview } from './TextPreview'
import { StructuredEditor } from './StructuredEditor'

export function VoicePanel(): React.JSX.Element {
  const editorText = useAppStore((s) => s.editorText)
  const graph = useAppStore((s) => s.graph)
  const setGraph = useAppStore((s) => s.setGraph)
  const loadProject = useAppStore((s) => s.loadProject)

  async function handleGenerate(): Promise<void> {
    try {
      const result = await window.api.parse(editorText)
      setGraph(result)
    } catch (err) {
      console.error('生成流程图失败', err)
    }
  }

  async function handleSave(): Promise<void> {
    if (!graph) return
    try {
      await window.api.saveProject({ version: '1.0', rawText: editorText, graph })
    } catch (err) {
      console.error('保存项目失败', err)
    }
  }

  async function handleOpen(): Promise<void> {
    try {
      const project = await window.api.openProject()
      if (project) loadProject(project.rawText, project.graph)
    } catch (err) {
      console.error('打开项目失败', err)
    }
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
      <button
        className="generate-button"
        onClick={handleGenerate}
        disabled={!editorText.trim()}
      >
        ⚡ 生成流程图
      </button>
    </div>
  )
}
