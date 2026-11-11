import { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { getCurrentUser, isAuthenticated } from '@/services/auth'
import { AppModuleKey, hasModuleAccess, checkIsSuperuser } from '@/services/permissions'
import { ShieldAlert, Crown } from 'lucide-react'

interface ProtectedRouteProps {
  children: ReactNode
  requiredLevel?: number
  moduleKey?: AppModuleKey
  superuserOnly?: boolean
}

export function ProtectedRoute({
  children,
  requiredLevel,
  moduleKey,
  superuserOnly,
}: ProtectedRouteProps) {
  const location = useLocation()
  const authenticated = isAuthenticated()
  const user = getCurrentUser()

  if (!authenticated || !user) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />
  }

  // Usuário inativo tem sessão encerrada
  if (user.active === false && !checkIsSuperuser(user.email, user.is_superuser)) {
    return <Navigate to="/admin/login" state={{ from: location, deactivated: true }} replace />
  }

  const isSuper = checkIsSuperuser(user.email, user.is_superuser)
  const adminHome = isSuper ? '/admin' : '/admin/pt-pts'

  // Superuser tem passagem livre e irrestrita para todas as telas
  if (isSuper) {
    return <>{children}</>
  }

  // Rota exclusiva para superuser
  if (superuserOnly) {
    return (
      <div className="min-h-screen bg-[#070b10] text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#0d1117] border border-amber-500/30 p-8 rounded-sm text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 text-[#dfba8f] mx-auto flex items-center justify-center border border-amber-500/30">
            <Crown className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-medium text-white">Acesso Exclusivo Superuser</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Esta página de gerenciamento de permissões é restrita unicamente ao Superusuário do
            sistema (<strong>alexandre.af@live.com</strong>).
          </p>
          <div className="pt-2">
            <a
              href={adminHome}
              className="inline-block px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-[#151e2a] hover:bg-[#1f2b3b] text-[#dfba8f] border border-[#c2996b]/30 rounded-sm transition"
            >
              Voltar ao Painel Geral
            </a>
          </div>
        </div>
      </div>
    )
  }

  // Verificação de permissão específica por módulo/página
  if (moduleKey && !hasModuleAccess(moduleKey, user)) {
    return (
      <div className="min-h-screen bg-[#070b10] text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#0d1117] border border-rose-500/30 p-8 rounded-sm text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-400 mx-auto flex items-center justify-center border border-rose-500/30">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-medium text-white">Acesso Não Liberado</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Seu usuário não possui permissão ativa para acessar o módulo{' '}
            <strong>{moduleKey}</strong>. Solicite liberação ao Superuser ou Administrador.
          </p>
          <div className="pt-2">
            <a
              href={adminHome}
              className="inline-block px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-[#151e2a] hover:bg-[#1f2b3b] text-[#dfba8f] border border-[#c2996b]/30 rounded-sm transition"
            >
              Voltar ao Painel Geral
            </a>
          </div>
        </div>
      </div>
    )
  }

  // Compatibilidade com verificação legada de nível se fornecida
  const userLevel = user.access_level ?? 1
  if (requiredLevel && userLevel > requiredLevel) {
    return (
      <div className="min-h-screen bg-[#070b10] text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#0d1117] border border-amber-500/30 p-8 rounded-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-400 mx-auto flex items-center justify-center border border-amber-500/30">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-medium text-white">
            Acesso Restrito ao Nível {requiredLevel}
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Seu perfil atual possui <strong>Nível de Acesso {userLevel}</strong>. Esta ferramenta
            exclusiva está disponível apenas para o Nível {requiredLevel} ou conforme permissão
            concedida pelo Superuser.
          </p>
          <div className="pt-2">
            <a
              href={adminHome}
              className="inline-block px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-[#151e2a] hover:bg-[#1f2b3b] text-[#dfba8f] border border-[#c2996b]/30 rounded-sm transition"
            >
              Voltar ao Painel Geral
            </a>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
