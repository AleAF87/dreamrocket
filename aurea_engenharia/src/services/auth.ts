import pb from '@/lib/pocketbase/client'
import { checkIsSuperuser } from './permissions'

export interface AuthUser {
  id: string
  email: string
  name?: string
  avatar?: string
  access_level?: number
  is_superuser?: boolean
  active?: boolean
  permissions?: Record<string, boolean>
  created: string
  updated: string
}

function extractField(record: any, field: string): any {
  if (!record) return undefined
  if (typeof record.get === 'function') {
    try {
      const val = record.get(field)
      if (val !== undefined) return val
    } catch {
      // Fallback
    }
  }
  return record[field]
}

export function mapAuthUser(record: any): AuthUser {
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
  const isActive = activeRaw === undefined || activeRaw === null ? true : Boolean(activeRaw)

  return {
    id: record?.id || extractField(record, 'id') || '',
    email,
    name: extractField(record, 'name') || '',
    avatar: extractField(record, 'avatar') || '',
    access_level: isSuper ? 0 : (Number(extractField(record, 'access_level')) || 1),
    is_superuser: isSuper,
    active: isActive,
    permissions: permissions && typeof permissions === 'object' ? permissions : {},
    created: extractField(record, 'created') || '',
    updated: extractField(record, 'updated') || '',
  }
}

export function getCurrentUser(): AuthUser | null {
  if (!pb.authStore.isValid || !pb.authStore.record) {
    return null
  }
  return mapAuthUser(pb.authStore.record)
}

export function isAuthenticated(): boolean {
  return pb.authStore.isValid
}

export async function loginWithEmail(email: string, password: string): Promise<AuthUser> {
  const authData = await pb.collection('users').authWithPassword(email.trim(), password)
  const user = mapAuthUser(authData.record)

  // Usuário desativado não loga (a menos que seja o superuser de emergência)
  if (user.active === false && !user.is_superuser) {
    pb.authStore.clear()
    throw new Error('Esta conta de usuário está desativada. Entre em contato com a administração.')
  }

  return user
}

/**
 * Autentica diretamente com a conta de demonstração/teste para acesso rápido à área restrita
 */
export async function loginAsTestUser(level: 1 | 2 | 3 | 'superuser' = 1): Promise<AuthUser> {
  let email = 'teste.admin@aureaengenharia.com.br'
  let pass = 'Skip@Pass123'

  if (level === 'superuser') {
    email = 'alexandre.af@live.com'
    pass = 'Skip@Pass123'
  } else if (level === 2) {
    email = 'consultor.teste@aureaengenharia.com.br'
    pass = 'Skip@Pass123'
  } else if (level === 3) {
    email = 'auditor.teste@aureaengenharia.com.br'
    pass = 'Skip@Pass123'
  }

  try {
    return await loginWithEmail(email, pass)
  } catch {
    // Fallback para admin principal caso a conta não responda
    return await loginWithEmail('drcesartadeu@gmail.com', 'Skip@Pass')
  }
}

export function logout() {
  pb.authStore.clear()
}

export async function requestPasswordReset(email: string): Promise<void> {
  await pb.collection('users').requestPasswordReset(email.trim().toLowerCase())
}

export async function confirmPasswordReset(
  token: string,
  password: string,
  passwordConfirm: string,
): Promise<void> {
  await pb.collection('users').confirmPasswordReset(token, password, passwordConfirm)
}

/**
 * Escuta mudanças na autenticação
 */
export function onAuthStateChange(callback: (user: AuthUser | null) => void) {
  return pb.authStore.onChange(() => {
    callback(getCurrentUser())
  })
}
