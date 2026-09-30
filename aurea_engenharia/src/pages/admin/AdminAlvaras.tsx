import { FormEvent, useEffect, useState } from 'react'
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  FileCheck,
  FileSpreadsheet,
  Flame,
  Info,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import {
  getAlvaras,
  createAlvara,
  updateAlvara,
  deleteAlvara,
  CBMESP_SAFETY_MEASURES,
  type AlvaraRecord,
  type AlvaraPayload,
  type TimelineLogItem,
} from '@/services/alvaras'
import { getAllCompanies, type CompanyRecord } from '@/services/companies'
import { getAllClients, type ClientRecord } from '@/services/clients'
import { getCurrentUser } from '@/services/auth'
import { formatCurrency, formatCPF, formatCNPJ } from '@/lib/formatters'
import { useToast } from '@/hooks/use-toast'

const SERVICE_TYPES = [
  'Novo Alvará (AVCB)',
  'Certificado de Licença (CLCB)',
  'Renovação de Alvará',
  'Retificação / Adequação',
  'Análise Técnica de Projeto (FAT)',
  'Vistoria de Regularização',
]

const STATUS_LIST = [
  'Em elaboração',
  'Protocolado',
  'Em análise',
  'Pendência técnica',
  'Aprovado',
  'Alvará emitido',
  'Recusado / Indeferido',
]

const RISK_LEVELS = ['Baixo Risco', 'Médio Risco', 'Alto Risco']

const PAYMENT_METHODS = [
  'Boleto Bancário',
  'PIX',
  'Cartão de Crédito',
  'Transferência TED',
  'Faturado',
]

const PAYMENT_STATUSES = ['Pendente', 'Entrada Paga', 'Pago Integralmente', 'Cancelado']

export function AdminAlvaras() {
  const { toast } = useToast()
  const currentUser = getCurrentUser()

  const [alvaras, setAlvaras] = useState<AlvaraRecord[]>([])
  const [companies, setCompanies] = useState<CompanyRecord[]>([])
  const [clients, setClients] = useState<ClientRecord[]>([])
  const [loading, setLoading] = useState(true)

  // Filtros
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('todos')
  const [typeFilter, setTypeFilter] = useState('todos')
  const [companyFilter, setCompanyFilter] = useState('')

  // Modais
  const [modalOpen, setModalOpen] = useState(false)
  const [editingAlvara, setEditingAlvara] = useState<AlvaraRecord | null>(null)
  const [saving, setSaving] = useState(false)

  // Modal de visualização completa do processo
  const [viewAlvara, setViewAlvara] = useState<AlvaraRecord | null>(null)

  // Modal de adição de histórico de andamento
  const [timelineModalOpen, setTimelineModalOpen] = useState(false)
  const [timelineStatus, setTimelineStatus] = useState('Em análise')
  const [timelineDescription, setTimelineDescription] = useState('')
  const [savingTimeline, setSavingTimeline] = useState(false)

  // Modal de exclusão
  const [alvaraToDelete, setAlvaraToDelete] = useState<AlvaraRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Estado do formulário
  const [formData, setFormData] = useState<AlvaraPayload>({
    process_number: '',
    license_number: '',
    service_type: 'Novo Alvará (AVCB)',
    status: 'Em elaboração',
    entry_date: '',
    issue_date: '',
    expiration_date: '',
    inspection_number: '',
    company_id: '',
    client_id: '',
    building_address: '',
    cbo_code: '',
    risk_level: 'Médio Risco',
    built_area: 0,
    fire_load: '',
    fixed_population: 0,
    variable_population: 0,
    safety_measures: [],
    tech_responsible_name: 'Eng. César Tadeu da Silva',
    tech_responsible_crea: 'CREA-SP 5061928371',
    service_value: 0,
    payment_method: 'Boleto Bancário',
    payment_status: 'Pendente',
    notes: '',
    timeline_logs: [],
  })

  const loadData = async () => {
    setLoading(true)
    try {
      const [alvarasRes, companiesRes, clientsRes] = await Promise.all([
        getAlvaras(1, 100, {
          search: searchTerm,
          status: statusFilter,
          serviceType: typeFilter,
          companyId: companyFilter || undefined,
        }),
        getAllCompanies(),
        getAllClients(),
      ])
      setAlvaras(alvarasRes.items)
      setCompanies(companiesRes)
      setClients(clientsRes)
    } catch (err) {
      console.error('Erro ao carregar serviços/alvarás:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao carregar dados',
        description: 'Não foi possível buscar a lista de serviços de alvará.',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData()
    }, 300)
    return () => clearTimeout(timer)
  }, [searchTerm, statusFilter, typeFilter, companyFilter])

  const handleOpenCreate = () => {
    setEditingAlvara(null)
    const initialCompany = companies[0]
    const initialClient = clients[0]

    setFormData({
      process_number: '',
      license_number: '',
      service_type: 'Novo Alvará (AVCB)',
      status: 'Em elaboração',
      entry_date: new Date().toISOString().split('T')[0],
      issue_date: '',
      expiration_date: '',
      inspection_number: '',
      company_id: initialCompany?.id || '',
      client_id: initialCompany?.legal_rep_id || initialClient?.id || '',
      building_address:
        initialCompany?.diff_building_address && initialCompany.building_street
          ? `${initialCompany.building_street}, ${initialCompany.building_number || ''} - ${initialCompany.building_city || ''}`
          : initialCompany?.fiscal_street
            ? `${initialCompany.fiscal_street}, ${initialCompany.fiscal_number || ''} - ${initialCompany.fiscal_city || ''}`
            : '',
      cbo_code: 'D-1 (Escritórios / Serviços)',
      risk_level: 'Médio Risco',
      built_area: 0,
      fire_load: '300 MJ/m²',
      fixed_population: 0,
      variable_population: 0,
      safety_measures: [
        'Extintores de Incêndio',
        'Iluminação de Emergência',
        'Sinalização de Emergência',
      ],
      tech_responsible_name: 'Eng. César Tadeu da Silva',
      tech_responsible_crea: 'CREA-SP 5061928371',
      service_value: 0,
      payment_method: 'Boleto Bancário',
      payment_status: 'Pendente',
      notes: '',
      timeline_logs: [
        {
          date: new Date().toISOString(),
          status: 'Em elaboração',
          description: 'Abertura de cadastro do processo no sistema da Aurea Engenharia.',
          author: currentUser?.name || 'Engenharia',
        },
      ],
    })
    setModalOpen(true)
  }

  const handleOpenEdit = (alvara: AlvaraRecord) => {
    setEditingAlvara(alvara)
    setFormData({
      process_number: alvara.process_number || '',
      license_number: alvara.license_number || '',
      service_type: alvara.service_type,
      status: alvara.status,
      entry_date: alvara.entry_date ? alvara.entry_date.split('T')[0] : '',
      issue_date: alvara.issue_date ? alvara.issue_date.split('T')[0] : '',
      expiration_date: alvara.expiration_date ? alvara.expiration_date.split('T')[0] : '',
      inspection_number: alvara.inspection_number || '',
      company_id: alvara.company_id,
      client_id: alvara.client_id,
      building_address: alvara.building_address || '',
      cbo_code: alvara.cbo_code || '',
      risk_level: alvara.risk_level || 'Médio Risco',
      built_area: alvara.built_area || 0,
      fire_load: alvara.fire_load || '',
      fixed_population: alvara.fixed_population || 0,
      variable_population: alvara.variable_population || 0,
      safety_measures: alvara.safety_measures || [],
      tech_responsible_name: alvara.tech_responsible_name || '',
      tech_responsible_crea: alvara.tech_responsible_crea || '',
      service_value: alvara.service_value || 0,
      payment_method: alvara.payment_method || 'Boleto Bancário',
      payment_status: alvara.payment_status || 'Pendente',
      notes: alvara.notes || '',
      timeline_logs: alvara.timeline_logs || [],
    })
    setModalOpen(true)
  }

  const handleCompanyChange = (companyId: string) => {
    const comp = companies.find((c) => c.id === companyId)
    let autoClient = formData.client_id
    if (comp?.legal_rep_id) {
      autoClient = comp.legal_rep_id
    }

    let autoAddress = formData.building_address
    if (comp) {
      if (comp.diff_building_address && comp.building_street) {
        autoAddress = `${comp.building_street}, ${comp.building_number || ''} - ${comp.building_neighborhood || ''}, ${comp.building_city || ''}`
      } else if (comp.fiscal_street) {
        autoAddress = `${comp.fiscal_street}, ${comp.fiscal_number || ''} - ${comp.fiscal_neighborhood || ''}, ${comp.fiscal_city || ''}`
      }
    }

    setFormData({
      ...formData,
      company_id: companyId,
      client_id: autoClient,
      building_address: autoAddress,
    })
  }

  const handleToggleSafetyMeasure = (measure: string) => {
    const current = formData.safety_measures || []
    if (current.includes(measure)) {
      setFormData({
        ...formData,
        safety_measures: current.filter((m) => m !== measure),
      })
    } else {
      setFormData({
        ...formData,
        safety_measures: [...current, measure],
      })
    }
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()

    if (!formData.company_id) {
      toast({
        variant: 'destructive',
        title: 'Empresa obrigatória',
        description: 'Vincule uma empresa ao processo.',
      })
      return
    }

    if (!formData.client_id) {
      toast({
        variant: 'destructive',
        title: 'Solicitante obrigatório',
        description: 'Vincule um cliente solicitante ao processo.',
      })
      return
    }

    setSaving(true)
    try {
      if (editingAlvara) {
        const updated = await updateAlvara(editingAlvara.id, formData)
        setAlvaras((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
        toast({
          title: 'Serviço atualizado!',
          description: `Processo de ${updated.service_type} salvo com sucesso.`,
        })
      } else {
        const created = await createAlvara(formData)
        setAlvaras((prev) => [created, ...prev])
        toast({
          title: 'Serviço cadastrado!',
          description: `Novo processo de ${created.service_type} registrado.`,
        })
      }
      setModalOpen(false)
    } catch (err: any) {
      console.error('Erro ao salvar alvará:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar alvará',
        description: err?.message || 'Falha ao salvar no banco PocketBase.',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!alvaraToDelete) return
    setDeleting(true)
    try {
      await deleteAlvara(alvaraToDelete.id)
      setAlvaras((prev) => prev.filter((a) => a.id !== alvaraToDelete.id))
      toast({
        title: 'Processo excluído',
        description: 'O serviço de alvará foi removido.',
      })
      setAlvaraToDelete(null)
    } catch (err) {
      console.error('Erro ao excluir alvará:', err)
      toast({
        variant: 'destructive',
        title: 'Falha na exclusão',
        description: 'Não foi possível excluir o serviço.',
      })
    } finally {
      setDeleting(false)
    }
  }

  const handleAddTimelineLog = async () => {
    if (!viewAlvara || !timelineDescription.trim()) return
    setSavingTimeline(true)

    const newLogItem: TimelineLogItem = {
      date: new Date().toISOString(),
      status: timelineStatus,
      description: timelineDescription.trim(),
      author: currentUser?.name || 'Engenharia',
    }

    const updatedLogs = [newLogItem, ...(viewAlvara.timeline_logs || [])]

    try {
      const updated = await updateAlvara(viewAlvara.id, {
        status: timelineStatus,
        timeline_logs: updatedLogs,
      })

      setViewAlvara(updated)
      setAlvaras((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
      setTimelineDescription('')
      setTimelineModalOpen(false)
      toast({
        title: 'Histórico atualizado',
        description: 'Nova etapa do processo registrada com sucesso.',
      })
    } catch (err) {
      console.error('Erro ao adicionar histórico:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao registrar histórico',
        description: 'Não foi possível atualizar o histórico de andamento.',
      })
    } finally {
      setSavingTimeline(false)
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#c2996b] uppercase tracking-widest">
              <Flame className="w-4 h-4 text-amber-400" />
              <span>Corpo de Bombeiros SP (CBMESP)</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-light text-white tracking-tight mt-1">
              Serviços & Alvarás do Corpo de Bombeiros (AVCB / CLCB)
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Cadastro completo de processos técnicos: protocolos, vistorias, medidas de segurança,
              vínculos com empresa e solicitante, responsável técnico CREA e linha do tempo de
              andamento.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-[#151e2a] hover:bg-[#1f2b3b] border border-slate-700/80 rounded-sm transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Atualizar</span>
            </button>

            <button
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0d1117] bg-gradient-to-r from-[#dfba8f] to-[#c2996b] hover:brightness-110 active:scale-[0.99] transition rounded-sm shadow-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Processo</span>
            </button>
          </div>
        </div>

        {/* Filtros e Busca */}
        <div className="bg-[#0d1117] border border-slate-800 p-4 rounded-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar processo, alvará, endereço..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
            />
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
            >
              <option value="todos">Todos os Status</option>
              {STATUS_LIST.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
            >
              <option value="todos">Todos os Tipos de Serviço</option>
              {SERVICE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
            >
              <option value="">Todas as Empresas</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.legal_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tabela de Serviços e Alvarás */}
        <div className="bg-[#0d1117] border border-slate-800 rounded-sm overflow-hidden shadow-xl">
          {loading ? (
            <div className="py-20 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 text-[#c2996b] animate-spin" />
              <span>Carregando processos de alvará...</span>
            </div>
          ) : alvaras.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Nenhum serviço/alvará cadastrado com os critérios selecionados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0a0f16] text-slate-400 uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Tipo & Protocolo</th>
                    <th className="py-3 px-4">Empresa / Imóvel</th>
                    <th className="py-3 px-4">Solicitante</th>
                    <th className="py-3 px-4 text-center">Situação / Status</th>
                    <th className="py-3 px-4 text-center">Risco / Área</th>
                    <th className="py-3 px-4 text-right">Valor</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {alvaras.map((alv) => {
                    const comp = companies.find((c) => c.id === alv.company_id)
                    const cl = clients.find((c) => c.id === alv.client_id)

                    return (
                      <tr key={alv.id} className="hover:bg-[#151e2a]/40 transition">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-medium text-white flex items-center gap-1.5">
                            <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span>{alv.service_type}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {alv.process_number || 'Sem nº processo'}
                            {alv.license_number && ` • Alvará: ${alv.license_number}`}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-medium text-white">
                            {comp ? comp.legal_name : 'Empresa não encontrada'}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                            {alv.building_address || 'Endereço da edificação'}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap text-slate-300">
                          {cl ? (
                            <div>
                              <div className="text-white flex items-center gap-1 font-medium">
                                <User className="w-3 h-3 text-[#dfba8f]" />
                                <span>{cl.name}</span>
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                CPF: {formatCPF(cl.cpf)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-block text-[10px] px-2.5 py-0.5 rounded font-medium ${
                              alv.status === 'Alvará emitido' || alv.status === 'Aprovado'
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold'
                                : alv.status === 'Recusado / Indeferido'
                                  ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                  : alv.status === 'Pendência técnica'
                                    ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 font-semibold'
                                    : 'bg-[#151e2a] text-[#dfba8f] border border-[#c2996b]/30'
                            }`}
                          >
                            {alv.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap text-[11px] text-slate-300">
                          <div>{alv.risk_level || 'Médio'}</div>
                          <div className="text-[10px] text-slate-500">
                            {alv.built_area ? `${alv.built_area.toLocaleString('pt-BR')} m²` : '—'}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono text-[11px] text-emerald-400">
                          {alv.service_value ? formatCurrency(alv.service_value) : '—'}
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setViewAlvara(alv)}
                              className="px-2 py-1 text-[11px] text-slate-300 hover:text-white bg-[#151e2a] hover:bg-[#1f2b3b] border border-slate-700/80 rounded-sm transition"
                              title="Ver ficha completa e histórico"
                            >
                              Ver Ficha
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(alv)}
                              className="px-2 py-1 text-[11px] text-[#dfba8f] hover:text-white bg-[#151e2a] hover:bg-[#1f2b3b] border border-[#c2996b]/30 rounded-sm transition"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => setAlvaraToDelete(alv)}
                              className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-sm transition"
                              title="Excluir serviço"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal de Formulário Completo de Serviço CBMESP */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <div className="max-w-4xl w-full bg-[#0d1117] border border-[#c2996b]/40 rounded-sm p-6 text-white space-y-5 shadow-2xl relative my-8">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    {editingAlvara ? 'Editar Serviço CBMESP' : 'Novo Serviço de Alvará CBMESP'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="text-slate-400 hover:text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4 text-xs">
                {/* 1. Vínculos Primários (Empresa + Solicitante) */}
                <div className="p-3 bg-[#151e2a] border border-[#c2996b]/30 rounded-sm space-y-3">
                  <h4 className="text-[11px] font-semibold text-[#dfba8f] uppercase tracking-wider">
                    1. Vínculos do Processo (Empresa e Solicitante)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Empresa Vinculada *
                      </label>
                      <select
                        required
                        value={formData.company_id}
                        onChange={(e) => handleCompanyChange(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0d1117] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                      >
                        <option value="">Selecione a empresa...</option>
                        {companies.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.legal_name} (CNPJ: {formatCNPJ(c.cnpj)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Cliente / Solicitante Responsável *
                      </label>
                      <select
                        required
                        value={formData.client_id}
                        onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                        className="w-full px-3 py-2 bg-[#0d1117] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                      >
                        <option value="">Selecione o solicitante...</option>
                        {clients.map((cl) => (
                          <option key={cl.id} value={cl.id}>
                            {cl.name} (CPF: {formatCPF(cl.cpf)})
                          </option>
                        ))}
                      </select>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        O mesmo cliente pode ser solicitante de múltiplos processos e empresas.
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Dados do Processo CBMESP */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Tipo de Serviço CBMESP *
                    </label>
                    <select
                      value={formData.service_type}
                      onChange={(e) => setFormData({ ...formData, service_type: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                    >
                      {SERVICE_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Situação / Status Atual *
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                    >
                      {STATUS_LIST.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Grau de Risco
                    </label>
                    <select
                      value={formData.risk_level}
                      onChange={(e) => setFormData({ ...formData, risk_level: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                    >
                      {RISK_LEVELS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Nº do Processo / Protocolo
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 2026/049182-CBMESP"
                      value={formData.process_number}
                      onChange={(e) => setFormData({ ...formData, process_number: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b] font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Número do Alvará (AVCB / CLCB)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: AVCB-SP-2026-08192"
                      value={formData.license_number}
                      onChange={(e) => setFormData({ ...formData, license_number: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b] font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Nº da Vistoria Técnica
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: VIST-2026-9912"
                      value={formData.inspection_number}
                      onChange={(e) =>
                        setFormData({ ...formData, inspection_number: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Data de Entrada
                    </label>
                    <input
                      type="date"
                      value={formData.entry_date}
                      onChange={(e) => setFormData({ ...formData, entry_date: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Data de Emissão do Alvará
                    </label>
                    <input
                      type="date"
                      value={formData.issue_date}
                      onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Data de Validade do Alvará
                    </label>
                    <input
                      type="date"
                      value={formData.expiration_date}
                      onChange={(e) =>
                        setFormData({ ...formData, expiration_date: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>
                </div>

                {/* 3. Características da Edificação e Incêndio */}
                <div className="pt-3 border-t border-slate-800">
                  <h4 className="text-[11px] font-semibold text-[#dfba8f] uppercase tracking-wider mb-2.5">
                    3. Características da Edificação & Carga de Incêndio
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Endereço Completo do Imóvel / Edificação
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Avenida Paulista, 1500 - Bela Vista, São Paulo - SP"
                        value={formData.building_address}
                        onChange={(e) =>
                          setFormData({ ...formData, building_address: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Ocupação / Uso (CBO / CBEA)
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: D-1 (Escritórios), C-2 (Comércio)"
                        value={formData.cbo_code}
                        onChange={(e) => setFormData({ ...formData, cbo_code: e.target.value })}
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Área Construída (m²)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="14250.80"
                        value={formData.built_area || ''}
                        onChange={(e) =>
                          setFormData({ ...formData, built_area: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Carga de Incêndio (MJ/m²)
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: 300 MJ/m²"
                        value={formData.fire_load}
                        onChange={(e) => setFormData({ ...formData, fire_load: e.target.value })}
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        População Fixa / Variável
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          placeholder="Fixa"
                          value={formData.fixed_population || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              fixed_population: Number(e.target.value),
                            })
                          }
                          className="px-2 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                        />
                        <input
                          type="number"
                          placeholder="Variável"
                          value={formData.variable_population || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              variable_population: Number(e.target.value),
                            })
                          }
                          className="px-2 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Medidas de Segurança Contra Incêndio Exigidas */}
                <div className="pt-3 border-t border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-[11px] font-semibold text-[#dfba8f] uppercase tracking-wider">
                      4. Medidas de Segurança Contra Incêndio CBMESP Exigidas
                    </h4>
                    <span className="text-[10px] text-slate-400">
                      {formData.safety_measures?.length || 0} selecionada(s)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-3 bg-[#0a0f16] border border-slate-800 rounded-sm">
                    {CBMESP_SAFETY_MEASURES.map((measure) => {
                      const isChecked = formData.safety_measures?.includes(measure)
                      return (
                        <label
                          key={measure}
                          className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-300 hover:text-white"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleSafetyMeasure(measure)}
                            className="rounded border-slate-700 bg-[#151e2a] text-[#c2996b] focus:ring-[#c2996b]"
                          />
                          <span className="truncate">{measure}</span>
                        </label>
                      )
                    })}
                  </div>
                </div>

                {/* 5. Responsável Técnico & Financeiro */}
                <div className="pt-3 border-t border-slate-800">
                  <h4 className="text-[11px] font-semibold text-[#dfba8f] uppercase tracking-wider mb-2.5">
                    5. Responsabilidade Técnica & Dados Financeiros
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Responsável Técnico
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Eng. César Tadeu da Silva"
                        value={formData.tech_responsible_name}
                        onChange={(e) =>
                          setFormData({ ...formData, tech_responsible_name: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Registro Profissional (CREA / CAU)
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: CREA-SP 5061928371"
                        value={formData.tech_responsible_crea}
                        onChange={(e) =>
                          setFormData({ ...formData, tech_responsible_crea: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Valor do Serviço (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="12500.00"
                        value={formData.service_value || ''}
                        onChange={(e) =>
                          setFormData({ ...formData, service_value: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Forma de Pagamento
                      </label>
                      <select
                        value={formData.payment_method}
                        onChange={(e) =>
                          setFormData({ ...formData, payment_method: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                      >
                        {PAYMENT_METHODS.map((pm) => (
                          <option key={pm} value={pm}>
                            {pm}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Status do Pagamento
                      </label>
                      <select
                        value={formData.payment_status}
                        onChange={(e) =>
                          setFormData({ ...formData, payment_status: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                      >
                        {PAYMENT_STATUSES.map((ps) => (
                          <option key={ps} value={ps}>
                            {ps}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* 6. Observações */}
                <div className="pt-3 border-t border-slate-800">
                  <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                    Observações e Pareceres Técnicos
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Orientações sobre FAT, vistoria agendada, documentos pendentes de upload..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                  />
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 text-xs bg-[#151e2a] hover:bg-[#1f2b3b] text-slate-300 rounded-sm border border-slate-700 transition"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-xs font-semibold bg-[#c2996b] hover:bg-[#dfba8f] text-[#0d1117] rounded-sm transition flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{editingAlvara ? 'Salvar Alterações' : 'Cadastrar Processo'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal de Ficha Completa & Histórico de Andamento */}
        {viewAlvara && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <div className="max-w-3xl w-full bg-[#0d1117] border border-[#c2996b]/40 rounded-sm p-6 text-white space-y-6 shadow-2xl relative my-8">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    Ficha Técnica do Processo: {viewAlvara.service_type}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setViewAlvara(null)}
                  className="text-slate-400 hover:text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Informações Resumidas */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#151e2a] border border-slate-800 rounded-sm text-xs">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase block">Protocolo:</span>
                  <span className="font-mono text-white font-semibold">
                    {viewAlvara.process_number || 'Sem protocolo'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase block">Nº Alvará:</span>
                  <span className="font-mono text-[#dfba8f]">
                    {viewAlvara.license_number || 'Não emitido'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase block">Status:</span>
                  <span className="text-amber-300 font-semibold">{viewAlvara.status}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase block">Risco / CBO:</span>
                  <span className="text-white">
                    {viewAlvara.risk_level} ({viewAlvara.cbo_code || 'Geral'})
                  </span>
                </div>
              </div>

              {/* Vínculos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-[#0a0f16] border border-slate-800 rounded-sm">
                  <span className="text-[#dfba8f] font-semibold uppercase text-[10px] block mb-1">
                    Empresa Vinculada
                  </span>
                  <div className="font-medium text-white">
                    {companies.find((c) => c.id === viewAlvara.company_id)?.legal_name || '—'}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    CNPJ: {companies.find((c) => c.id === viewAlvara.company_id)?.cnpj ? formatCNPJ(companies.find((c) => c.id === viewAlvara.company_id)!.cnpj) : '—'}
                  </div>
                </div>

                <div className="p-3 bg-[#0a0f16] border border-slate-800 rounded-sm">
                  <span className="text-[#dfba8f] font-semibold uppercase text-[10px] block mb-1">
                    Solicitante / Procurador
                  </span>
                  <div className="font-medium text-white">
                    {clients.find((c) => c.id === viewAlvara.client_id)?.name || '—'}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    CPF: {clients.find((c) => c.id === viewAlvara.client_id)?.cpf ? formatCPF(clients.find((c) => c.id === viewAlvara.client_id)!.cpf) : '—'}
                  </div>
                </div>
              </div>

              {/* Medidas de Segurança Exigidas */}
              <div>
                <h4 className="text-xs font-semibold text-[#dfba8f] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Medidas de Proteção Exigidas ({viewAlvara.safety_measures.length})</span>
                </h4>
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 bg-[#0a0f16] border border-slate-800 rounded-sm">
                  {viewAlvara.safety_measures.length === 0 ? (
                    <span className="text-slate-500 text-xs">Nenhuma medida registrada</span>
                  ) : (
                    viewAlvara.safety_measures.map((m) => (
                      <span
                        key={m}
                        className="px-2 py-0.5 rounded bg-[#151e2a] text-[#dfba8f] border border-[#c2996b]/30 text-[10px]"
                      >
                        ✓ {m}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Linha do Tempo / Histórico de Andamento */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold text-[#dfba8f] uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Histórico de Andamento do Processo</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setTimelineStatus(viewAlvara.status)
                      setTimelineDescription('')
                      setTimelineModalOpen(true)
                    }}
                    className="px-2.5 py-1 text-[11px] font-medium text-[#0d1117] bg-[#c2996b] hover:bg-[#dfba8f] rounded-sm transition flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Registrar Etapa</span>
                  </button>
                </div>

                <div className="max-h-56 overflow-y-auto space-y-2 p-3 bg-[#0a0f16] border border-slate-800 rounded-sm">
                  {viewAlvara.timeline_logs.length === 0 ? (
                    <div className="text-center py-4 text-xs text-slate-500">
                      Nenhuma etapa registrada no histórico deste processo.
                    </div>
                  ) : (
                    viewAlvara.timeline_logs.map((log, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 bg-[#151e2a] border border-slate-800 rounded-sm text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="px-2 py-0.2 rounded bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30">
                            {log.status}
                          </span>
                          <span className="text-slate-400">
                            {new Date(log.date).toLocaleDateString('pt-BR')} às{' '}
                            {new Date(log.date).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-slate-200 text-xs leading-relaxed">{log.description}</p>
                        <div className="text-[10px] text-slate-500">Responsável: {log.author}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewAlvara(null)}
                  className="px-4 py-1.5 text-xs bg-[#151e2a] hover:bg-[#1f2b3b] text-slate-300 rounded-sm border border-slate-700 transition"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Registro de Nova Etapa no Histórico */}
        {timelineModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="max-w-md w-full bg-[#0d1117] border border-[#c2996b]/40 rounded-sm p-6 text-white space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                  Registrar Nova Etapa / Andamento
                </h3>
                <button
                  type="button"
                  onClick={() => setTimelineModalOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                    Novo Status do Processo
                  </label>
                  <select
                    value={timelineStatus}
                    onChange={(e) => setTimelineStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                  >
                    {STATUS_LIST.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                    Descrição da Etapa *
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Ex: Documentação de cálculo de hidrantes protocolada no 1º GBM. Aguardando publicação em diário oficial."
                    value={timelineDescription}
                    onChange={(e) => setTimelineDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setTimelineModalOpen(false)}
                  className="px-4 py-2 text-xs bg-[#151e2a] hover:bg-[#1f2b3b] text-slate-300 rounded-sm border border-slate-700 transition"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleAddTimelineLog}
                  disabled={savingTimeline || !timelineDescription.trim()}
                  className="px-4 py-2 text-xs font-semibold bg-[#c2996b] hover:bg-[#dfba8f] text-[#0d1117] rounded-sm transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingTimeline && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Salvar Andamento</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Exclusão */}
        {alvaraToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="max-w-sm w-full bg-[#0d1117] border border-rose-500/40 rounded-sm p-6 text-white space-y-4 shadow-2xl">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                <div className="p-2 rounded-full bg-rose-500/10 text-rose-400">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    Excluir Serviço de Alvará
                  </h3>
                  <p className="text-[11px] text-slate-400">Esta ação não poderá ser desfeita</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Tem certeza de que deseja excluir este processo de{' '}
                <strong className="text-white">{alvaraToDelete.service_type}</strong> (
                {alvaraToDelete.process_number || 'Sem número'})?
              </p>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  onClick={() => setAlvaraToDelete(null)}
                  disabled={deleting}
                  className="px-4 py-2 text-xs bg-[#151e2a] hover:bg-[#1f2b3b] text-slate-300 rounded-sm border border-slate-700 transition"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-sm shadow transition flex items-center gap-1.5"
                >
                  {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirmar Exclusão</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
