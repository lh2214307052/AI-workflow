import React from 'react'
import { VoicePanel } from './components/VoicePanel'
import { FlowCanvas } from './components/FlowCanvas'
import './assets/app.css'

function App(): React.JSX.Element {
  return (
    <div className="app-shell">
      <VoicePanel />
      <FlowCanvas />
    </div>
  )
}

export default App
