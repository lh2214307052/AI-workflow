import React from 'react'

export function RecordButton(): React.JSX.Element {
  return (
    <div className="record-section">
      <button className="record-button" disabled title="语音输入将在后续版本提供">
        🎙️
      </button>
      <div className="record-hint">语音输入（即将推出）</div>
    </div>
  )
}
