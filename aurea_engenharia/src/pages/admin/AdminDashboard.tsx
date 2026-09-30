import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle,
  Crown,
  FileCheck,
  FileSpreadsheet,
  Flame,
  KeyRound,
  Shield,
  TrendingUp,
  User,
  UserCog,
  Users,
  UserPlus,
} from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { getCurrentUser } from '@/services/auth'
import { getLeads } from '@/services/leads'
import { getVisits } from '@/services/visits'
import { getUsers } from '@/services/users'
import { getClients } from '@/services/clients'
import { getCompanies } from '@/services/companies'
import { getAlvaras } from '@/services/alvaras'
import { checkIsSuperuser, hasModuleAccess } from '@/services/permissions'

export function AdminDashboard() {
  const user = getCurrentUser()
  const accessLevel = user?.access_level ?? 1
  const isSuper = checkIsSuperuser(user?.email, user?.is_superuser)

  const [leadCount, setLeadCount] = useState<number | null>(null)
  const [visitCount, setVisitCount] = useState<number | null>(null)
  const [userCount, setUserCount] = useState<number | null>(null)
  const [clientCount, setClientCount] = useState<number | null>(null)
  const [companyCount, setCompanyCount] = useState<number | null>(null)
  const [alvaraCount, setAlvaraCount] = useState<number | null>(null)
  const [activeAlvaras, setActiveAlvaras] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadMetrics() {
      try {
        const [leads, visits, usersRes, clientsRes, companiesRes, alvarasRes] =
          await Promise.allSettled([
            getLeads(),
            getVisits(1, 1),
            getUsers(1, 1),
            getClients(1, 1),
            getCompanies(1, 1),
            getAlvaras(1, 100),
          ])

        if (leads.status === 'fulfilled') {
          setLeadCount(leads.value.totalItems)
        }
        if (visits.status === 'fulfilled') {
          setVisitCount(visits.value.totalItems)
        }
        if (usersRes.status === 'fulfilled') {
          setUserCount(usersRes.value.totalItems)
        }
        if (clientsRes.status === 'fulfilled') {
          setClientCount(clientsRes.value.totalItems)
        }
        if (companiesRes.status === 'fulfilled') {
          setCompanyCount(companiesRes.value.totalItems)
        }
        if (alvarasRes.status === 'fulfilled') {
          setAlvaraCount(alvarasRes.value.totalItems)
          const inProgress = alvarasRes.value.items.filter(
            (a) => !['Alvará emitido', 'Recusado / Indeferido'].includes(a.status),
          ).length
          setActiveAlvaras(inProgress)
        }
      } catch (err) {
        console.error('Erro ao carregar métricas:', err)
      } finally {
        setLoading(false)
      }
    }

    loadMetrics()
  }, [])

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Banner de Boas-vindas Luxury */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#0d1117] via-[#151e2a] to-[#0d1117] border border-[#c2996b]/30 p-6 sm:p-8 rounded-sm">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#c2996b]/15 text-[#dfba8f] text-xs font-semibold tracking-wider uppercase mb-2 border border-[#c2996b]/30">
                {isSuper ? (
                  <span className="flex items-center gap-1 text-amber-300">
                    <Crown className="w-3.5 h-3.5" /> Superuser Master
                  </span>
                ) : (
                  <span>Área Restrita Aurea Engenharia</span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-light text-white tracking-tight">
                Olá,{' '}
                <span className="font-semibold text-[#dfba8f]">
                  {user?.name || user?.email?.split('@')[0]}
                </span>
              </h1>
              <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
                Sistema Integrado de Gestão Técnica para Regularização AVCB / CLCB junto ao Corpo de
                Bombeiros do Estado de São Paulo.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div className="bg-[#070b10]/80 border border-slate-800 p-3 rounded-sm flex items-center gap-3 min-w-[200px]">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    isSuper
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                      : 'bg-[#c2996b]/20 text-[#dfba8f]'
                  }`}
                >
                  {isSuper ? <Crown className="w-5 h-5" /> : <Shield className="w-4 h-4" />}
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                    Privilégio de Acesso
                  </div>
                  <div className="text-xs font-medium text-white">
                    {isSuper ? 'Superusuário Global' : `Nível ${accessLevel} Administrador`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Métricas Principais do Sistema */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#c2996b]" />
            <span>Indicadores Operacionais em Tempo Real</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card Clientes */}
            <Link
              to="/admin/clientes"
              className="bg-[#0d1117] border border-slate-800 hover:border-[#c2996b]/60 p-5 rounded-sm transition group flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Clientes Solicitantes
                </span>
                <div className="p-2 rounded bg-[#151e2a] text-[#dfba8f] group-hover:scale-110 transition-transform">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-2xl font-light text-white">
                  {loading ? '...' : (clientCount ?? 0)}
                </div>
                <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                  <span>Pessoas físicas cadastradas</span>
                  <ArrowRight className="w-3 h-3 text-[#c2996b] group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>

            {/* Card Empresas */}
            <Link
              to="/admin/empresas"
              className="bg-[#0d1117] border border-slate-800 hover:border-[#c2996b]/60 p-5 rounded-sm transition group flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Empresas & Edificações
                </span>
                <div className="p-2 rounded bg-[#151e2a] text-[#dfba8f] group-hover:scale-110 transition-transform">
                  <Building2 className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-2xl font-light text-white">
                  {loading ? '...' : (companyCount ?? 0)}
                </div>
                <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                  <span>PJs e imóveis vinculados</span>
                  <ArrowRight className="w-3 h-3 text-[#c2996b] group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>

            {/* Card Alvarás CBMESP */}
            <Link
              to="/admin/servicos"
              className="bg-[#0d1117] border border-amber-500/30 hover:border-amber-500/80 p-5 rounded-sm transition group flex flex-col justify-between bg-gradient-to-b from-amber-950/10 to-transparent"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-300 uppercase tracking-wider">
                  Processos CBMESP
                </span>
                <div className="p-2 rounded bg-amber-500/20 text-amber-400 group-hover:scale-110 transition-transform">
                  <Flame className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-2xl font-light text-white">
                  {loading ? '...' : (alvaraCount ?? 0)}
                </div>
                <div className="text-[11px] text-amber-400/80 mt-1 flex items-center gap-1">
                  <span>{activeAlvaras ?? 0} em andamento / análise</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>

            {/* Card Leads */}
            <Link
              to="/admin/leads"
              className="bg-[#0d1117] border border-slate-800 hover:border-[#c2996b]/60 p-5 rounded-sm transition group flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Solicitações (Leads)
                </span>
                <div className="p-2 rounded bg-[#151e2a] text-[#dfba8f] group-hover:scale-110 transition-transform">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-2xl font-light text-white">
                  {loading ? '...' : (leadCount ?? 0)}
                </div>
                <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                  <span>Contatos do site público</span>
                  <ArrowRight className="w-3 h-3 text-[#c2996b] group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Grade de Acesso Rápido aos Módulos */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" />
            <span>Módulos de Gestão & Ferramentas Disponíveis</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Módulo Clientes */}
            {hasModuleAccess('clientes', user) && (
              <Link
                to="/admin/clientes"
                className="bg-[#0d1117] border border-slate-800 hover:border-[#c2996b]/50 p-5 rounded-sm transition space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white font-medium text-sm">
                    <Users className="w-4 h-4 text-[#c2996b]" />
                    <span>Cadastro de Clientes</span>
                  </div>
                  <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-[#151e2a] text-[#dfba8f] border border-[#c2996b]/30">
                    Pessoa Física
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Cadastro de solicitantes, CPF validado, contatos WhatsApp, endereço e histórico de
                  empresas e processos vinculados.
                </p>
              </Link>
            )}

            {/* Módulo Empresas */}
            {hasModuleAccess('empresas', user) && (
              <Link
                to="/admin/empresas"
                className="bg-[#0d1117] border border-slate-800 hover:border-[#c2996b]/50 p-5 rounded-sm transition space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white font-medium text-sm">
                    <Building2 className="w-4 h-4 text-[#c2996b]" />
                    <span>Cadastro de Empresas</span>
                  </div>
                  <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-[#151e2a] text-[#dfba8f] border border-[#c2996b]/30">
                    Pessoa Jurídica
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Razão Social, CNPJ com validação, inscrição estadual, responsável legal e endereço
                  da edificação/imóvel a regularizar.
                </p>
              </Link>
            )}

            {/* Módulo Alvarás */}
            {hasModuleAccess('servicos', user) && (
              <Link
                to="/admin/servicos"
                className="bg-[#0d1117] border border-amber-500/30 hover:border-amber-500/70 p-5 rounded-sm transition space-y-2 group bg-gradient-to-br from-amber-950/15 to-transparent"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white font-medium text-sm">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <span>Serviços & Alvarás CBMESP</span>
                  </div>
                  <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                    AVCB / CLCB
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Processos CBMESP completos: protocolos, vistorias, medidas contra incêndio,
                  ART/CREA, valores e linha do tempo de andamento.
                </p>
              </Link>
            )}

            {/* Módulo Leads */}
            {hasModuleAccess('leads', user) && (
              <Link
                to="/admin/leads"
                className="bg-[#0d1117] border border-slate-800 hover:border-[#c2996b]/50 p-5 rounded-sm transition space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white font-medium text-sm">
                    <FileSpreadsheet className="w-4 h-4 text-[#c2996b]" />
                    <span>Solicitações (Leads)</span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Gerenciamento e atendimento de contatos enviados pelos formulários do site.
                </p>
              </Link>
            )}

            {/* Módulo Visitas */}
            {hasModuleAccess('visitas', user) && (
              <Link
                to="/admin/visitas"
                className="bg-[#0d1117] border border-slate-800 hover:border-[#c2996b]/50 p-5 rounded-sm transition space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white font-medium text-sm">
                    <Activity className="w-4 h-4 text-[#c2996b]" />
                    <span>Registro de Visitas</span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Telemetria em tempo real, localização de acessos, dispositivos e taxa de
                  conversão.
                </p>
              </Link>
            )}

            {/* Módulo Cadastro de Usuários */}
            {hasModuleAccess('usuarios', user) && (
              <Link
                to="/admin/usuarios"
                className="bg-[#0d1117] border border-slate-800 hover:border-[#c2996b]/50 p-5 rounded-sm transition space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white font-medium text-sm">
                    <UserPlus className="w-4 h-4 text-[#c2996b]" />
                    <span>Cadastro de Usuários</span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Criação e edição de colaboradores, senhas, e-mails institucionais e níveis de
                  acesso.
                </p>
              </Link>
            )}

            {/* Módulo Gestão de Níveis */}
            {hasModuleAccess('niveis', user) && (
              <Link
                to="/admin/niveis"
                className="bg-[#0d1117] border border-slate-800 hover:border-[#c2996b]/50 p-5 rounded-sm transition space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white font-medium text-sm">
                    <UserCog className="w-4 h-4 text-[#c2996b]" />
                    <span>Gestão de Níveis</span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Hierarquia de cargos técnicos (Nível 1 Admin, Nível 2 Consultor, Nível 3 Auditor).
                </p>
              </Link>
            )}

            {/* Módulo Superuser: Permissões por Página */}
            {isSuper && (
              <Link
                to="/admin/permissoes"
                className="bg-[#0d1117] border border-amber-500/40 hover:border-amber-400 p-5 rounded-sm transition space-y-2 group bg-gradient-to-br from-amber-950/20 to-transparent"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-amber-300 font-medium text-sm">
                    <KeyRound className="w-4 h-4 text-amber-400" />
                    <span>Permissões por Página</span>
                  </div>
                  <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40 flex items-center gap-1">
                    <Crown className="w-3 h-3" /> Exclusivo Superuser
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Painel de autorização granular: marque e desmarque exatamente quais páginas cada
                  usuário pode acessar no sistema.
                </p>
              </Link>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
