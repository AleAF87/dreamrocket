import { useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { getBuiltInLevelPermissions } from './permissions'

export interface AccessLevelRecord { id: string; level: number; title: string; default_permissions?: Record<string, boolean> }
export const FALLBACK_LEVEL_TITLES: Record<number, string> = { 0: 'Superuser', 1: 'Administrador', 2: 'Gerente', 3: 'Assistente' }
export const FALLBACK_ACCESS_LEVELS: AccessLevelRecord[] = [0, 1, 2, 3].map((level) => ({
  id: `fallback-${level}`,
  level,
  title: FALLBACK_LEVEL_TITLES[level],
}))
export async function getAccessLevels() { return pb.collection('access_levels').getFullList<AccessLevelRecord>({ sort: 'level' }) }
export async function updateAccessLevelTitle(id: string, title: string) {
  if (id.startsWith('fallback-')) {
    throw new Error('A personalização dos níveis será liberada quando a coleção access_levels for criada no PocketBase.')
  }
  return pb.collection('access_levels').update<AccessLevelRecord>(id, { title })
}
export async function updateAccessLevelDefaultPermissions(
  id: string,
  default_permissions: Record<string, boolean>,
) {
  if (id.startsWith('fallback-')) {
    throw new Error('Crie primeiro a coleção access_levels no PocketBase para salvar os padrões por nível.')
  }
  return pb.collection('access_levels').update<AccessLevelRecord>(id, { default_permissions })
}

/**
 * Busca o padrão persistido no PocketBase. Enquanto a coleção ainda não existe,
 * o sistema mantém os dois acessos inicialmente liberados como alternativa local.
 */
export async function getLevelDefaultPermissions(level: number): Promise<Record<string, boolean>> {
  try {
    const record = await pb.collection('access_levels').getFirstListItem<AccessLevelRecord>(`level = ${level}`)
    if (record.default_permissions && typeof record.default_permissions === 'object') {
      return record.default_permissions
    }
  } catch {
    // Compatibilidade durante a implantação da coleção.
  }
  return getBuiltInLevelPermissions(level)
}
export function useAccessLevels(enabled = false) {
  const [levels, setLevels] = useState<AccessLevelRecord[]>(FALLBACK_ACCESS_LEVELS)
  useEffect(() => {
    if (!enabled) {
      setLevels(FALLBACK_ACCESS_LEVELS)
      return
    }
    getAccessLevels().then(setLevels).catch(() => setLevels(FALLBACK_ACCESS_LEVELS))
  }, [enabled])
  const titleFor = (level: number) => levels.find((item) => item.level === level)?.title || FALLBACK_LEVEL_TITLES[level] || `Nível ${level}`
  return { levels, setLevels, titleFor }
}
