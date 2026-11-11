import pb from '@/lib/pocketbase/client'
import { checkIsSuperuser } from './permissions'

export interface UserRecord {
  id: string
  email: string
  name?: string
  avatar?: string
  access_level: number
  is_superuser?: boolean
  active?: boolean
  permissions?: Record<string, boolean>
  verified?: boolean
  created: string
  updated: string
}

export interface UserListResult {
  items: UserRecord[]
  totalItems: number
  page: number
  perPage: number
  totalPages: number
}

export interface CreateUserData {
  email: string
  password?: string
  name: string
  access_level: number
  is_superuser?: boolean
  active?: boolean
  permissions?: Record<string, boolean>
}

function extractField(record: any, field: string): any {
  if (!record) return undefined
  if (typeof record.get === 'function') {
    try {
      const val = record.get(field)
      if (val !== undefined) return val
    } catch {
      // Fallback para acesso por propriedade de objeto
    }
  }
  return record[field]
}

export function mapUserRecord(record: any, fallbackLevel?: number): UserRecord {
  const email = extractField(record, 'email') || ''
  const isSuper = checkIsSuperuser(email, Boolean(extractField(record, 'is_superuser')))

  let permissions = extractField(record, 'permissions')
  if (typeof permissions === 'string') {
    try {
      permissions = JSON.parse(permissions)
    } catch {
      permissions = {}
    }
  }

  const activeRaw = extractField(record, 'active')
  // Se for explicitamente booleano, usa ele. Se for nulo/indefinido, padrão ativo (true)
  const isActive = activeRaw === undefined || activeRaw === null ? true : Boolean(activeRaw)

  return {
    id: record?.id || extractField(record, 'id') || '',
    email,
    name: extractField(record, 'name') || '',
    avatar: extractField(record, 'avatar') || '',
    access_level: isSuper ? 0 : (Number(extractField(record, 'access_level')) || fallbackLevel || 1),
    is_superuser: isSuper,
    active: isActive,
    permissions: permissions && typeof permissions === 'object' ? permissions : {},
    verified: Boolean(extractField(record, 'verified')),
    created: extractField(record, 'created') || '',
    updated: extractField(record, 'updated') || '',
  }
}

/**
 * Busca a lista de usuários cadastrados
 */
export async function getUsers(page = 1, perPage = 50): Promise<UserListResult> {
  const result = await pb.collection('users').getList(page, perPage, {
    sort: '-created',
  })

  return {
    items: result.items.map((r) => mapUserRecord(r)),
    totalItems: result.totalItems,
    page: result.page,
    perPage: result.perPage,
    totalPages: result.totalPages,
  }
}

/**
 * Atualiza o nível de acesso (access_level: 1, 2 ou 3) de um usuário
 */
export async function updateUserAccessLevel(
  userId: string,
  newLevel: number,
  isSuperuserFlag?: boolean,
): Promise<UserRecord> {
  if (![0, 1, 2, 3].includes(newLevel)) {
    throw new Error('Nível de acesso inválido. Deve estar entre 0 e 3.')
  }

  const payload: Record<string, any> = {
    access_level: newLevel,
  }

  if (typeof isSuperuserFlag === 'boolean') {
    payload.is_superuser = isSuperuserFlag
  }

  const updated = await pb.collection('users').update(userId, payload)

  if (pb.authStore.record && pb.authStore.record.id === userId) {
    pb.authStore.save(pb.authStore.token, updated)
  }

  return mapUserRecord(updated, newLevel)
}

/**
 * Atualiza permissões por página do usuário
 */
export async function updateUserPermissions(
  userId: string,
  permissions: Record<string, boolean>,
): Promise<UserRecord> {
  const updated = await pb.collection('users').update(userId, {
    permissions,
  })

  if (pb.authStore.record && pb.authStore.record.id === userId) {
    pb.authStore.save(pb.authStore.token, updated)
  }

  return mapUserRecord(updated)
}

/**
 * Criação de novo usuário
 */
export async function createUser(data: CreateUserData): Promise<UserRecord> {
  const payload: any = {
    email: data.email.trim(),
    name: data.name.trim(),
    access_level: data.access_level,
    password: data.password || 'Skip@Pass123',
    passwordConfirm: data.password || 'Skip@Pass123',
    active: data.active !== undefined ? Boolean(data.active) : true,
  }

  if (data.is_superuser) payload.is_superuser = true
  if (data.permissions && Object.keys(data.permissions).length > 0) payload.permissions = data.permissions

  try {
    const created = await pb.collection('users').create(payload)
    return mapUserRecord(created)
  } catch (error: any) {
    const fields = error?.response?.data
    const details = fields && typeof fields === 'object'
      ? Object.values(fields).map((field: any) => field?.message).filter(Boolean).join(' ')
      : ''
    throw new Error(details || error?.response?.message || error?.message || 'Não foi possível criar o usuário.')
  }
}

/**
 * Atualiza dados básicos do usuário (nome, senha, status, nível, permissões)
 */
export async function updateUserData(
  userId: string,
  data: {
    name?: string
    access_level?: number
    is_superuser?: boolean
    active?: boolean
    password?: string
    passwordConfirm?: string
    permissions?: Record<string, boolean>
    verified?: boolean
  },
): Promise<UserRecord> {
  const updated = await pb.collection('users').update(userId, data)

  if (pb.authStore.record && pb.authStore.record.id === userId) {
    pb.authStore.save(pb.authStore.token, updated)
  }

  return mapUserRecord(updated)
}

/**
 * Alterna status ativo/inativo de um usuário
 */
export async function toggleUserActive(userId: string, active: boolean): Promise<UserRecord> {
  const updated = await pb.collection('users').update(userId, { active })

  if (pb.authStore.record && pb.authStore.record.id === userId) {
    pb.authStore.save(pb.authStore.token, updated)
  }

  return mapUserRecord(updated)
}

/**
 * Exclui usuário
 */
export async function deleteUser(userId: string): Promise<boolean> {
  return await pb.collection('users').delete(userId)
}
