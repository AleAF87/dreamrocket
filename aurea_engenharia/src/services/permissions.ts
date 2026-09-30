export const SUPERUSER_EMAIL = 'alexandre.af@live.com'

export type AppModuleKey =
  | 'dashboard'
  | 'clientes'
  | 'empresas'
  | 'servicos'
  | 'niveis'
  | 'usuarios'
  | 'permissoes'
  | 'leads'
  | 'visitas'
  | 'pt_pts'
  | 'legislacao'

export interface ModuleConfig {
  key: AppModuleKey
  label: string
  path: string
  description: string
  defaultLevel1: boolean
  defaultLevel2: boolean
  defaultLevel3: boolean
  superuserOnly?: boolean
}

export const APP_MODULES: ModuleConfig[] = [
  {
    key: 'dashboard',
    label: 'Painel Geral',
    path: '/admin',
    description: 'Visão panorâmica, atalhos operacionais e resumo de métricas do sistema.',
    defaultLevel1: false,
    defaultLevel2: false,
    defaultLevel3: false,
  },
  {
    key: 'clientes',
    label: 'Gestão de Clientes',
    path: '/admin/clientes',
    description: 'Cadastro de pessoas físicas solicitantes, responsáveis legais e vínculos.',
    defaultLevel1: false,
    defaultLevel2: false,
    defaultLevel3: false,
  },
  {
    key: 'empresas',
    label: 'Gestão de Empresas',
    path: '/admin/empresas',
    description: 'Cadastro de pessoas jurídicas, edificações/imóveis e vínculos com solicitantes.',
    defaultLevel1: false,
    defaultLevel2: false,
    defaultLevel3: false,
  },
  {
    key: 'servicos',
    label: 'Serviços & Alvarás CBMESP',
    path: '/admin/servicos',
    description: 'Processos de AVCB, CLCB, vistorias, segurança contra incêndio e histórico.',
    defaultLevel1: false,
    defaultLevel2: false,
    defaultLevel3: false,
  },
  {
    key: 'leads',
    label: 'Solicitações (Leads)',
    path: '/admin/leads',
    description: 'Atendimento a contatos vindos do site público e formulários.',
    defaultLevel1: false,
    defaultLevel2: false,
    defaultLevel3: false,
  },
  {
    key: 'visitas',
    label: 'Registro de Visitas',
    path: '/admin/visitas',
    description: 'Monitoramento de tráfego, telemetria de IP, dispositivos e conversões.',
    defaultLevel1: false,
    defaultLevel2: false,
    defaultLevel3: false,
  },
  {
    key: 'niveis',
    label: 'Gestão de Níveis',
    path: '/admin/niveis',
    description: 'Controle de hierarquia de acesso (Níveis 1, 2 e 3).',
    defaultLevel1: false,
    defaultLevel2: false,
    defaultLevel3: false,
  },
  {
    key: 'usuarios',
    label: 'Cadastro de Usuários',
    path: '/admin/usuarios',
    description: 'Criação, edição e controle de contas de acesso à área restrita.',
    defaultLevel1: false,
    defaultLevel2: false,
    defaultLevel3: false,
  },
  {
    key: 'permissoes',
    label: 'Permissões por Página',
    path: '/admin/permissoes',
    description: 'Controle granular de acesso a cada página por usuário (Exclusivo Superuser).',
    defaultLevel1: false,
    defaultLevel2: false,
    defaultLevel3: false,
    superuserOnly: true,
  },
  {
    key: 'pt_pts',
    label: 'Pré-enquadramento PT / PTS',
    path: '/admin/pt-pts',
    description: 'Triagem técnica inicial de Projeto Técnico e Projeto Técnico Simplificado.',
    defaultLevel1: true,
    defaultLevel2: true,
    defaultLevel3: true,
  },
  {
    key: 'legislacao',
    label: 'Legislação CBPMESP',
    path: '/admin/legislacao',
    description: 'Acesso à página oficial de legislação e documentos do CBPMESP.',
    defaultLevel1: true,
    defaultLevel2: true,
    defaultLevel3: true,
  },
]

/** Padrão local usado somente antes de a coleção access_levels estar disponível. */
export function getBuiltInLevelPermissions(level: number): Record<string, boolean> {
  const defaults: Record<string, boolean> = {}
  for (const module of APP_MODULES) {
    if (module.superuserOnly) continue
    defaults[module.key] = level === 1
      ? module.defaultLevel1
      : level === 2
        ? module.defaultLevel2
        : module.defaultLevel3
  }
  return defaults
}

export function checkIsSuperuser(email?: string, isSuperuserFlag?: boolean): boolean {
  if (!email) return false
  if (email.trim().toLowerCase() === SUPERUSER_EMAIL.toLowerCase()) return true
  return Boolean(isSuperuserFlag)
}

/**
 * Avalia se determinado usuário tem permissão para acessar um módulo ou página.
 * - Superuser: sempre tem acesso total a tudo.
 * - Módulos com superuserOnly: apenas o superuser tem acesso.
 * - Se houver configuração explícita no objeto "permissions" do usuário (true ou false), ela prevalece.
 * - Caso contrário, usa os padrões definidos pelo Nível do usuário (1, 2 ou 3).
 */
export function hasModuleAccess(
  moduleKey: AppModuleKey,
  user: {
    email?: string
    is_superuser?: boolean
    access_level?: number
    permissions?: Record<string, boolean> | null
  } | null,
): boolean {
  if (!user) return false

  const isSuper = checkIsSuperuser(user.email, user.is_superuser)
  if (isSuper) return true

  const moduleDef = APP_MODULES.find((m) => m.key === moduleKey)
  if (!moduleDef) return false
  if (moduleDef.superuserOnly) return false

  // Se o usuário possui sobreposição explícita no JSON de permissões
  if (user.permissions && typeof user.permissions[moduleKey] === 'boolean') {
    return user.permissions[moduleKey]
  }

  // Padrão pelo nível
  const level = user.access_level ?? 1
  if (level === 1) return moduleDef.defaultLevel1
  if (level === 2) return moduleDef.defaultLevel2
  return moduleDef.defaultLevel3
}

/**
 * Retorna as permissões ativas resolvidas para um usuário
 */
export function resolveUserPermissions(
  user: {
    email?: string
    is_superuser?: boolean
    access_level?: number
    permissions?: Record<string, boolean> | null
  } | null,
): Record<AppModuleKey, boolean> {
  const result: Record<string, boolean> = {}

  for (const mod of APP_MODULES) {
    result[mod.key] = hasModuleAccess(mod.key, user)
  }

  return result as Record<AppModuleKey, boolean>
}
