import React from 'react'
import { useAppStore } from '../../store'

export function TextPreview(): React.JSX.Element {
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
