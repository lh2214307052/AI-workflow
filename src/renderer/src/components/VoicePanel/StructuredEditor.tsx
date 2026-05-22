import React from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { useAppStore } from '../../store'

export function StructuredEditor(): React.JSX.Element {
  const editorText = useAppStore((s) => s.editorText)
  const setEditorText = useAppStore((s) => s.setEditorText)

  return (
    <div className="structured-editor">
      <div className="panel-label">结构化编辑（可手动修改）</div>
      <CodeMirror
        value={editorText}
        height="180px"
        theme="dark"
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
