import { dialog } from 'electron'
import { writeFile } from 'fs/promises'

export async function exportImage(format: 'png' | 'svg', dataUrl: string): Promise<boolean> {
  const result = await dialog.showSaveDialog({
    title: '导出流程图',
    defaultPath: `flowchart.${format}`,
    filters: [{ name: format.toUpperCase(), extensions: [format] }],
  })
  if (result.canceled || !result.filePath) return false

  const comma = dataUrl.indexOf(',')
  const payload = dataUrl.slice(comma + 1)
  if (format === 'png') {
    await writeFile(result.filePath, Buffer.from(payload, 'base64'))
  } else {
    await writeFile(result.filePath, decodeURIComponent(payload), 'utf-8')
  }
  return true
}
