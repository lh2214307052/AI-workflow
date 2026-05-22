import { dialog } from 'electron'
import { readFile, writeFile } from 'fs/promises'
import type { ProjectFile } from '@shared/types'

const FILTERS = [{ name: 'FlowVoice 项目', extensions: ['flowvoice'] }]

export async function saveProject(project: ProjectFile): Promise<boolean> {
  const result = await dialog.showSaveDialog({
    title: '保存项目',
    defaultPath: 'flowchart.flowvoice',
    filters: FILTERS,
  })
  if (result.canceled || !result.filePath) return false
  await writeFile(result.filePath, JSON.stringify(project, null, 2), 'utf-8')
  return true
}

export async function openProject(): Promise<ProjectFile | null> {
  const result = await dialog.showOpenDialog({
    title: '打开项目',
    filters: FILTERS,
    properties: ['openFile'],
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const content = await readFile(result.filePaths[0], 'utf-8')
  const parsed = JSON.parse(content)
  if (!isProjectFile(parsed)) {
    throw new Error('不是有效的 FlowVoice 项目文件')
  }
  return parsed
}

function isProjectFile(value: unknown): value is ProjectFile {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  const graph = v.graph as Record<string, unknown> | undefined
  return (
    typeof v.rawText === 'string' &&
    typeof graph === 'object' &&
    graph !== null &&
    Array.isArray(graph.nodes) &&
    Array.isArray(graph.edges)
  )
}
