import { ReactNode, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  Building2,
  Crown,
  FileSpreadsheet,
  Flame,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Moon,
  Scale,
  Shield,
  Sun,
  User,
  UserCog,
  Users,
  UserPlus,
} from 'lucide-react'
import { getCurrentUser, logout } from '@/services/auth'
import { hasModuleAccess, checkIsSuperuser, AppModuleKey } from '@/services/permissions'
import { AureaLogo } from '@/components/AureaLogo'
import { useAccessLevels } from '@/services/accessLevels'

interface AdminLayoutProps {
  children: ReactNode
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const user = getCurrentUser()
  const location = useLocation()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/admin/login')
  }

  const accessLevel = user?.access_level ?? 1
  const isSuper = checkIsSuperuser(user?.email, user?.is_superuser)
  const { titleFor } = useAccessLevels(true)
  const adminHome = isSuper ? '/admin' : '/admin/pt-pts'
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('aurea-admin-theme') === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
    try {
      localStorage.setItem('aurea-admin-theme', nextTheme)
    } catch {
      // O tema continua funcionando mesmo se o armazenamento local estiver indisponível.
    }
  }

  const navItems: {
    key: AppModuleKey
    label: string
    path: string
    icon: any
    highlight?: boolean
  }[] = [
    {
      key: 'dashboard',
      label: 'Painel Geral',
      path: '/admin',
      icon: LayoutDashboard,
    },
    {
      key: 'clientes',
      label: 'Clientes',
      path: '/admin/clientes',
      icon: Users,
    },
    {
      key: 'empresas',
      label: 'Empresas',
      path: '/admin/empresas',
      icon: Building2,
    },
    {
      key: 'servicos',
      label: 'Alvarás CBMESP',
      path: '/admin/servicos',
      icon: Flame,
    },
    {
      key: 'leads',
      label: 'Solicitações (Leads)',
      path: '/admin/leads',
      icon: FileSpreadsheet,
    },
    {
      key: 'visitas',
      label: 'Registro de Visitas',
      path: '/admin/visitas',
      icon: Activity,
    },
    {
      key: 'niveis',
      label: 'Gestão de Níveis',
      path: '/admin/niveis',
      icon: UserCog,
    },
    {
      key: 'usuarios',
      label: 'Cadastro de Usuários',
      path: '/admin/usuarios',
      icon: UserPlus,
    },
    {
      key: 'permissoes',
      label: 'Permissões por Página',
      path: '/admin/permissoes',
      icon: KeyRound,
      highlight: true,
    },
    {
      key: 'pt_pts',
      label: 'Pré-enquadramento PT / PTS',
      path: '/admin/pt-pts',
      icon: FileSpreadsheet,
    },
    {
      key: 'pt_pts',
      label: 'Cadastros PT / PTS',
      path: '/admin/pt-pts/cadastros',
      icon: ListChecks,
    },
    {
      key: 'legislacao',
      label: 'Legislação CBPMESP',
      path: '/admin/legislacao',
      icon: Scale,
    },
  ]

  // Filtra itens com base no acesso do usuário
  const visibleNavItems = navItems.filter((item) => {
    if (item.key === 'permissoes') {
      return isSuper
    }
    return hasModuleAccess(item.key, user)
  })

  return (
    <div className={`admin-shell min-h-screen bg-[#070b10] text-slate-100 flex flex-col selection:bg-[#c2996b] selection:text-[#070b10] ${theme === 'light' ? 'admin-light' : 'admin-dark'}`}>
      {/* Barra Superior Dark Luxury */}
      <header className="border-b border-[#c2996b]/20 bg-[#041935] backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#dfba8f] transition"
              title="Voltar ao site público"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ver Site</span>
            </Link>
            <div className="h-4 w-px bg-slate-800" />
            <Link
              to={adminHome}
              className="flex items-center gap-2.5 group"
              title="Painel Administrativo"
            >
              <AureaLogo
                variant="card"
                height={38}
                className="py-1 px-2.5 !rounded-md"
                alt="AUREA Engenharia Consultiva"
              />
              <span className="hidden md:inline-block text-[9px] px-2 py-0.5 rounded bg-[#151e2a] border border-[#c2996b]/30 text-[#dfba8f] font-medium uppercase tracking-widest">
                Gestão Integrada
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2.5 bg-[#151e2a] px-3 py-1.5 rounded-sm border border-slate-800">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold ${
                  isSuper
                    ? 'bg-amber-500/20 text-[#dfba8f] border border-amber-500/40'
                    : 'bg-[#c2996b]/20 text-[#dfba8f]'
                }`}
              >
                {isSuper ? (
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  user?.name?.[0]?.toUpperCase() || <User className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="text-left text-xs">
                <div className="font-medium text-white truncate max-w-[150px]">
                  {user?.name || user?.email}
                </div>
                <div className="text-[10px] flex items-center gap-1 font-medium">
                  {isSuper ? (
                    <span className="text-amber-400 flex items-center gap-1">
                      <Crown className="w-2.5 h-2.5" /> {titleFor(0)} · Nível 0
                    </span>
                  ) : (
                    <span className="text-[#c2996b] flex items-center gap-1">
                      <Shield className="w-2.5 h-2.5" /> {titleFor(accessLevel)} · Nível {accessLevel}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="theme-toggle inline-flex items-center justify-center w-9 h-9 rounded-sm border border-slate-700/80 text-slate-300 hover:text-[#dfba8f] hover:border-[#c2996b]/60 transition cursor-pointer"
              title={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
              aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-sm transition border border-transparent hover:border-rose-500/20 cursor-pointer"
              title="Encerrar sessão"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Subnavegação de Ferramentas / Módulos com Rolagem Suave */}
      <nav className="border-b border-slate-800/80 bg-[#0a0f16]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex overflow-x-auto gap-1.5 py-2 no-scrollbar">
          {visibleNavItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-sm whitespace-nowrap transition border ${
                  isActive
                    ? item.highlight
                      ? 'bg-amber-950/40 text-amber-300 border-amber-500/50 shadow-sm'
                      : 'bg-[#151e2a] text-[#dfba8f] border-[#c2996b]/40 shadow-sm'
                    : item.highlight
                      ? 'text-amber-400/80 hover:text-amber-300 hover:bg-amber-950/30 border-amber-500/20'
                      : 'text-slate-400 hover:text-white hover:bg-[#111923] border-transparent'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    isActive
                      ? item.highlight
                        ? 'text-amber-400'
                        : 'text-[#c2996b]'
                      : item.highlight
                        ? 'text-amber-400/80'
                        : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
                {item.highlight && (
                  <span className="text-[9px] uppercase px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold tracking-wider">
                    Super
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Conteúdo da Página */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>

      {/* Rodapé Admin */}
      <footer className="border-t border-slate-900 bg-[#05080c] text-[11px] text-slate-500 py-4 text-center px-4">
        AUREA ENGENHARIA CONSULTIVA — Painel de Gestão e Regularização CBMESP.
        <div className="mt-1 text-slate-600">© 2026 AUREA Engenharia Consultiva · Versão 1.0.0 · Desenvolvido por DreamRocket Tech 2026</div>
      </footer>
    </div>
  )
}
