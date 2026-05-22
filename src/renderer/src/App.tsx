import React from 'react'
import { ReactFlowProvider } from 'reactflow'
import { VoicePanel } from './components/VoicePanel'
import { FlowCanvas } from './components/FlowCanvas'
import './assets/app.css'

function App(): React.JSX.Element {
  // ReactFlowProvider 让左侧面板的「保存」也能通过 useReactFlow 读取
  // 画布的实时状态（含手动连线与拖动后的位置）。
  return (
    <ReactFlowProvider>
      <div className="app-shell">
        <VoicePanel />
        <FlowCanvas />
      </div>
    </ReactFlowProvider>
  )
}

export default App
