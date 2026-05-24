import React from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { useAppStore } from '../../store'

export function StructuredEditor(): React.JSX.Element {
  const editorText = useAppStore((s) => s.editorText)
  const setEditorText = useAppStore((s) => s.setEditorText)

  return (
    <div className="structured-editor">
      <div className="panel-label">节点录入（每行一个节点）</div>
      <CodeMirror
        value={editorText}
        height="180px"
        theme="dark"
        onChange={setEditorText}
        basicSetup={{ lineNumbers: true, foldGutter: false, highlightActiveLine: true }}
      />
      <div className="syntax-hint">
        每行 = 一个节点。点「追加节点」后默认全为方块，类型与连线在画布上手动调整。
      </div>
    </div>
  )
}
