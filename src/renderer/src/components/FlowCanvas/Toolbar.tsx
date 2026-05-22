import React from 'react'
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

export function Toolbar(): React.JSX.Element {
  return (
    <div className="canvas-toolbar">
      <button onClick={() => exportCanvas('png')}>导出 PNG</button>
      <button onClick={() => exportCanvas('svg')}>导出 SVG</button>
    </div>
  )
}
