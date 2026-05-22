import React from 'react'
import { toPng, toSvg } from 'html-to-image'
import { Panel, useReactFlow, getRectOfNodes, getTransformForBounds } from 'reactflow'

const EXPORT_BG = '#ffffff'
const PADDING = 40

// 截图时排除连接桩和网格点，得到干净的导出图。
function exportFilter(node: HTMLElement): boolean {
  const cls = node?.classList
  if (!cls) return true
  return !cls.contains('react-flow__handle') && !cls.contains('react-flow__background')
}

export function Toolbar(): React.JSX.Element {
  const { getNodes } = useReactFlow()

  async function exportCanvas(format: 'png' | 'svg'): Promise<void> {
    const viewport = document.querySelector<HTMLElement>('.react-flow__viewport')
    const nodes = getNodes()
    if (!viewport || nodes.length === 0) return
    try {
      // 按完整图的边界算出明确的导出尺寸与变换——不传明确尺寸时
      // React Flow 的连线 SVG 层会塌缩为 0，导致导出图缺连线。
      const bounds = getRectOfNodes(nodes)
      const width = Math.ceil(bounds.width + PADDING * 2)
      const height = Math.ceil(bounds.height + PADDING * 2)
      const [tx, ty, scale] = getTransformForBounds(bounds, width, height, 0.5, 2)
      const options = {
        backgroundColor: EXPORT_BG,
        width,
        height,
        filter: exportFilter,
        style: {
          width: `${width}px`,
          height: `${height}px`,
          transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
        },
      }
      const dataUrl =
        format === 'png'
          ? await toPng(viewport, options)
          : await toSvg(viewport, options)
      await window.api.exportImage(format, dataUrl)
    } catch (err) {
      console.error('导出失败', err)
    }
  }

  return (
    <Panel position="top-right" className="canvas-toolbar">
      <button onClick={() => exportCanvas('png')}>导出 PNG</button>
      <button onClick={() => exportCanvas('svg')}>导出 SVG</button>
    </Panel>
  )
}
