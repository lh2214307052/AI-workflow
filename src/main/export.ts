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
  if (comma === -1) throw new Error('无效的 data URL：缺少分隔符')
  const payload = dataUrl.slice(comma + 1)
  if (format === 'png') {
    await writeFile(result.filePath, Buffer.from(payload, 'base64'))
  } else {
    await writeFile(result.filePath, decodeURIComponent(payload), 'utf-8')
  }
  return true
}
