import { FormEvent, useEffect, useState } from 'react'
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Edit2,
  Flame,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import {
  getCompanies,
  createCompany,
  updateCompany,
  deleteCompany,
  type CompanyRecord,
  type CompanyPayload,
} from '@/services/companies'
import { getAllClients, type ClientRecord } from '@/services/clients'
import { getAlvaras, type AlvaraRecord } from '@/services/alvaras'
import { formatCNPJ, validateCNPJ, formatCPF, formatPhone, formatCEP } from '@/lib/formatters'
import { useToast } from '@/hooks/use-toast'

export function AdminCompanies() {
  const { toast } = useToast()

  const [companies, setCompanies] = useState<CompanyRecord[]>([])
  const [clients, setClients] = useState<ClientRecord[]>([])
  const [alvaras, setAlvaras] = useState<AlvaraRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilter, setActiveFilter] = useState<'todos' | 'ativos' | 'inativos'>('todos')

  // Modal de formulário
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCompany, setEditingCompany] = useState<CompanyRecord | null>(null)
  const [saving, setSaving] = useState(false)

  // Modal de visualização de vínculos detalhados
  const [viewCompany, setViewCompany] = useState<CompanyRecord | null>(null)

  // Modal de exclusão
  const [companyToDelete, setCompanyToDelete] = useState<CompanyRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Estado do formulário
  const [formData, setFormData] = useState<CompanyPayload>({
    legal_name: '',
    trade_name: '',
    cnpj: '',
    state_registration: '',
    municipal_registration: '',
    cnae: '',
    email: '',
    phone: '',
    whatsapp: '',
    legal_rep_id: '',
    client_ids: [],
    fiscal_cep: '',
    fiscal_street: '',
    fiscal_number: '',
    fiscal_complement: '',
    fiscal_neighborhood: '',
    fiscal_city: 'São Paulo',
    fiscal_state: 'SP',
    diff_building_address: false,
    building_cep: '',
    building_street: '',
    building_number: '',
    building_complement: '',
    building_neighborhood: '',
    building_city: 'São Paulo',
    building_state: 'SP',
    notes: '',
    active: true,
  })

  const loadData = async () => {
    setLoading(true)
    try {
      const [companiesRes, clientsRes, alvarasRes] = await Promise.all([
        getCompanies(1, 100, searchTerm),
        getAllClients(),
        getAlvaras(1, 100),
      ])
      setCompanies(companiesRes.items)
      setClients(clientsRes)
      setAlvaras(alvarasRes.items)
    } catch (err) {
      console.error('Erro ao carregar empresas:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao carregar empresas',
        description: 'Não foi possível buscar a lista de empresas cadastradas.',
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
  }, [searchTerm])

  const handleOpenCreate = () => {
    setEditingCompany(null)
    setFormData({
      legal_name: '',
      trade_name: '',
      cnpj: '',
      state_registration: '',
      municipal_registration: '',
      cnae: '',
      email: '',
      phone: '',
      whatsapp: '',
      legal_rep_id: clients[0]?.id || '',
      client_ids: clients[0] ? [clients[0].id] : [],
      fiscal_cep: '',
      fiscal_street: '',
      fiscal_number: '',
      fiscal_complement: '',
      fiscal_neighborhood: '',
      fiscal_city: 'São Paulo',
      fiscal_state: 'SP',
      diff_building_address: false,
      building_cep: '',
      building_street: '',
      building_number: '',
      building_complement: '',
      building_neighborhood: '',
      building_city: 'São Paulo',
      building_state: 'SP',
      notes: '',
      active: true,
    })
    setModalOpen(true)
  }

  const handleOpenEdit = (company: CompanyRecord) => {
    setEditingCompany(company)
    setFormData({
      legal_name: company.legal_name,
      trade_name: company.trade_name || '',
      cnpj: formatCNPJ(company.cnpj),
      state_registration: company.state_registration || '',
      municipal_registration: company.municipal_registration || '',
      cnae: company.cnae || '',
      email: company.email || '',
      phone: formatPhone(company.phone || ''),
      whatsapp: formatPhone(company.whatsapp || ''),
      legal_rep_id: company.legal_rep_id || '',
      client_ids: company.client_ids || [],
      fiscal_cep: company.fiscal_cep || '',
      fiscal_street: company.fiscal_street || '',
      fiscal_number: company.fiscal_number || '',
      fiscal_complement: company.fiscal_complement || '',
      fiscal_neighborhood: company.fiscal_neighborhood || '',
      fiscal_city: company.fiscal_city || 'São Paulo',
      fiscal_state: company.fiscal_state || 'SP',
      diff_building_address: Boolean(company.diff_building_address),
      building_cep: company.building_cep || '',
      building_street: company.building_street || '',
      building_number: company.building_number || '',
      building_complement: company.building_complement || '',
      building_neighborhood: company.building_neighborhood || '',
      building_city: company.building_city || 'São Paulo',
      building_state: company.building_state || 'SP',
      notes: company.notes || '',
      active: company.active,
    })
    setModalOpen(true)
  }

  const handleToggleClientId = (clientId: string) => {
    const current = formData.client_ids || []
    if (current.includes(clientId)) {
      setFormData({
        ...formData,
        client_ids: current.filter((id) => id !== clientId),
      })
    } else {
      setFormData({
        ...formData,
        client_ids: [...current, clientId],
      })
    }
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()

    if (!formData.legal_name.trim()) {
      toast({
        variant: 'destructive',
        title: 'Razão Social obrigatória',
        description: 'Informe a Razão Social da empresa.',
      })
      return
    }

    if (!validateCNPJ(formData.cnpj)) {
      toast({
        variant: 'destructive',
        title: 'CNPJ inválido',
        description: 'O número de CNPJ informado é inválido. Verifique os dígitos.',
      })
      return
    }

    setSaving(true)
    try {
      if (editingCompany) {
        const updated = await updateCompany(editingCompany.id, formData)
        setCompanies((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
        toast({
          title: 'Empresa atualizada!',
          description: `Os dados de ${updated.legal_name} foram salvos com sucesso.`,
        })
      } else {
        const created = await createCompany(formData)
        setCompanies((prev) => [created, ...prev])
        toast({
          title: 'Empresa cadastrada!',
          description: `Empresa ${created.legal_name} registrada com sucesso.`,
        })
      }
      setModalOpen(false)
    } catch (err: any) {
      console.error('Erro ao salvar empresa:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar empresa',
        description: err?.message || 'Falha ao salvar no banco PocketBase.',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!companyToDelete) return
    setDeleting(true)
    try {
      await deleteCompany(companyToDelete.id)
      setCompanies((prev) => prev.filter((c) => c.id !== companyToDelete.id))
      toast({
        title: 'Empresa removida',
        description: `O cadastro da empresa ${companyToDelete.legal_name} foi excluído.`,
      })
      setCompanyToDelete(null)
    } catch (err) {
      console.error('Erro ao excluir empresa:', err)
      toast({
        variant: 'destructive',
        title: 'Falha na exclusão',
        description: 'Não foi possível excluir a empresa.',
      })
    } finally {
      setDeleting(false)
    }
  }

  // Filtragem
  const filteredCompanies = companies.filter((c) => {
    if (activeFilter === 'ativos' && !c.active) return false
    if (activeFilter === 'inativos' && c.active) return false
    return true
  })

  // Alvarás da empresa selecionada no modal
  const companyAlvaras = alvaras.filter((alv) => {
    if (!viewCompany) return false
    return alv.company_id === viewCompany.id
  })

  // Clientes associados à empresa selecionada no modal
  const companyClients = clients.filter((cl) => {
    if (!viewCompany) return false
    return (
      cl.id === viewCompany.legal_rep_id ||
      (Array.isArray(viewCompany.client_ids) && viewCompany.client_ids.includes(cl.id))
    )
  })

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#c2996b] uppercase tracking-widest">
              <Building2 className="w-4 h-4" />
              <span>Módulo de Gestão</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-light text-white tracking-tight mt-1">
              Cadastro de Empresas & Edificações
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Gerencie pessoas jurídicas, locais de instalação, dados fiscais e o endereço do
              imóvel/edificação a ser regularizado junto ao Corpo de Bombeiros SP.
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
              <span>Nova Empresa</span>
            </button>
          </div>
        </div>

        {/* Filtros e Busca */}
        <div className="bg-[#0d1117] border border-slate-800 p-4 rounded-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por Razão Social, Nome Fantasia, CNPJ ou cidade..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-[11px] text-slate-400 uppercase tracking-wider">Status:</span>
            <div className="inline-flex items-center p-0.5 bg-[#151e2a] border border-slate-700/80 rounded-sm">
              {(['todos', 'ativos', 'inativos'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setActiveFilter(st)}
                  className={`px-3 py-1 text-xs rounded-sm transition capitalize ${
                    activeFilter === st
                      ? 'bg-[#c2996b] text-[#070b10] font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tabela de Empresas */}
        <div className="bg-[#0d1117] border border-slate-800 rounded-sm overflow-hidden shadow-xl">
          {loading ? (
            <div className="py-20 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 text-[#c2996b] animate-spin" />
              <span>Carregando empresas cadastradas...</span>
            </div>
          ) : filteredCompanies.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Nenhuma empresa encontrada com os parâmetros informados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0a0f16] text-slate-400 uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Razão Social / Nome Fantasia</th>
                    <th className="py-3 px-4">CNPJ</th>
                    <th className="py-3 px-4">Responsável Legal</th>
                    <th className="py-3 px-4">Endereço da Edificação</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Vínculos</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredCompanies.map((comp) => {
                    const legalRep = clients.find((cl) => cl.id === comp.legal_rep_id)
                    const linkedAlvarasCount = alvaras.filter(
                      (alv) => alv.company_id === comp.id,
                    ).length
                    const totalLinkedClients =
                      (comp.client_ids?.length || 0) + (comp.legal_rep_id ? 1 : 0)

                    return (
                      <tr key={comp.id} className="hover:bg-[#151e2a]/40 transition">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-medium text-white">{comp.legal_name}</div>
                          {comp.trade_name && (
                            <div className="text-[11px] text-[#dfba8f]">{comp.trade_name}</div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap font-mono text-[11px] text-slate-300">
                          {formatCNPJ(comp.cnpj)}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap text-slate-300">
                          {legalRep ? (
                            <div>
                              <div className="font-medium text-white flex items-center gap-1.5">
                                <User className="w-3 h-3 text-[#dfba8f]" />
                                <span>{legalRep.name}</span>
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                CPF: {formatCPF(legalRep.cpf)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-500">Não vinculado</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap text-slate-300 text-[11px]">
                          {comp.diff_building_address ? (
                            <div>
                              <span className="text-amber-400 text-[10px] uppercase font-semibold block">
                                Edificação (Diferente do fiscal):
                              </span>
                              <span>
                                {comp.building_street
                                  ? `${comp.building_street}, ${comp.building_number || 'S/N'}`
                                  : comp.building_city || '—'}
                              </span>
                            </div>
                          ) : (
                            <div>
                              <span>
                                {comp.fiscal_street
                                  ? `${comp.fiscal_street}, ${comp.fiscal_number || 'S/N'}`
                                  : comp.fiscal_city || '—'}
                              </span>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-block text-[10px] px-2 py-0.5 rounded font-medium ${
                              comp.active
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {comp.active ? 'Ativa' : 'Inativa'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setViewCompany(comp)}
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[#151e2a] hover:bg-[#1f2b3b] text-[11px] text-[#dfba8f] border border-[#c2996b]/30 transition"
                            title="Ver solicitantes e alvarás vinculados"
                          >
                            <Users className="w-3 h-3" />
                            <span>{totalLinkedClients} clientes</span>
                            <span className="text-slate-500">|</span>
                            <Flame className="w-3 h-3 text-amber-400" />
                            <span>{linkedAlvarasCount} proc.</span>
                          </button>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(comp)}
                              className="px-2.5 py-1 text-[11px] text-[#dfba8f] hover:text-white bg-[#151e2a] hover:bg-[#1f2b3b] border border-[#c2996b]/30 rounded-sm transition"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => setCompanyToDelete(comp)}
                              className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-sm transition"
                              title="Excluir empresa"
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

        {/* Modal de Cadastro / Edição */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <div className="max-w-3xl w-full bg-[#0d1117] border border-[#c2996b]/40 rounded-sm p-6 text-white space-y-5 shadow-2xl relative my-8">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#c2996b]" />
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    {editingCompany ? 'Editar Empresa' : 'Nova Empresa & Edificação'}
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
                {/* Dados da Empresa */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Razão Social *
                    </label>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      maxLength={18}
                      placeholder="Ex: TechTower Centro Empresarial Ltda"
                      value={formData.legal_name}
                      onChange={(e) => setFormData({ ...formData, legal_name: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Nome Fantasia
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={15}
                      placeholder="Ex: Edifício TechTower Paulista"
                      value={formData.trade_name}
                      onChange={(e) => setFormData({ ...formData, trade_name: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      CNPJ * (com validação)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="00.000.000/0000-00"
                      value={formData.cnpj}
                      onChange={(e) =>
                        setFormData({ ...formData, cnpj: formatCNPJ(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b] font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Inscrição Estadual (IE)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 112.445.670.119"
                      value={formData.state_registration}
                      onChange={(e) =>
                        setFormData({ ...formData, state_registration: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Inscrição Municipal (IM)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 8.910.112-3"
                      value={formData.municipal_registration}
                      onChange={(e) =>
                        setFormData({ ...formData, municipal_registration: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      CNAE Principal
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 6822-6/00 - Gestão Imobiliária"
                      value={formData.cnae}
                      onChange={(e) => setFormData({ ...formData, cnae: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      E-mail Institucional
                    </label>
                    <input
                      type="email"
                      placeholder="contato@techtower.com.br"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Telefone da Empresa
                    </label>
                    <input
                      type="text"
                      placeholder="(11) 3100-2000"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: formatPhone(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>
                </div>

                {/* Vínculo com Responsável Legal & Solicitantes */}
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <h4 className="text-[11px] font-semibold text-[#dfba8f] uppercase tracking-wider">
                    Vínculo com Solicitantes (Clientes Cadastrados)
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Responsável Legal Principal
                      </label>
                      <select
                        value={formData.legal_rep_id}
                        onChange={(e) => setFormData({ ...formData, legal_rep_id: e.target.value })}
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                      >
                        <option value="">Selecione um cliente...</option>
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} (CPF: {formatCPF(c.cpf)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Outros Solicitantes Associados (N:N)
                      </label>
                      <div className="max-h-28 overflow-y-auto p-2 bg-[#151e2a] border border-slate-700/80 rounded-sm space-y-1">
                        {clients.length === 0 ? (
                          <span className="text-slate-500 text-[11px]">
                            Nenhum cliente cadastrado
                          </span>
                        ) : (
                          clients.map((c) => {
                            const isChecked = formData.client_ids?.includes(c.id)
                            return (
                              <label
                                key={c.id}
                                className="flex items-center gap-2 cursor-pointer hover:text-white"
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleToggleClientId(c.id)}
                                  className="rounded border-slate-700 bg-[#0d1117] text-[#c2996b] focus:ring-[#c2996b]"
                                />
                                <span className="text-[11px] truncate">
                                  {c.name} <span className="text-slate-500">({formatCPF(c.cpf)})</span>
                                </span>
                              </label>
                            )
                          })
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Endereço Fiscal */}
                <div className="pt-3 border-t border-slate-800">
                  <h4 className="text-[11px] font-semibold text-[#dfba8f] uppercase tracking-wider mb-2.5">
                    Endereço Fiscal / Sede da Empresa
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        CEP Fiscal
                      </label>
                      <input
                        type="text"
                        placeholder="01310-100"
                        value={formData.fiscal_cep}
                        onChange={(e) =>
                          setFormData({ ...formData, fiscal_cep: formatCEP(e.target.value) })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Logradouro
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Avenida Paulista"
                        value={formData.fiscal_street}
                        onChange={(e) =>
                          setFormData({ ...formData, fiscal_street: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Número
                      </label>
                      <input
                        type="text"
                        placeholder="1500"
                        value={formData.fiscal_number}
                        onChange={(e) =>
                          setFormData({ ...formData, fiscal_number: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Bairro
                      </label>
                      <input
                        type="text"
                        placeholder="Bela Vista"
                        value={formData.fiscal_neighborhood}
                        onChange={(e) =>
                          setFormData({ ...formData, fiscal_neighborhood: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Cidade / UF
                      </label>
                      <input
                        type="text"
                        placeholder="São Paulo - SP"
                        value={formData.fiscal_city}
                        onChange={(e) => setFormData({ ...formData, fiscal_city: e.target.value })}
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>
                  </div>
                </div>

                {/* Dados do Imóvel / Edificação (quando diferir do fiscal) */}
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-semibold text-[#dfba8f] uppercase tracking-wider">
                      Endereço da Edificação / Imóvel a Regularizar
                    </h4>
                    <label className="flex items-center gap-2 cursor-pointer text-xs">
                      <input
                        type="checkbox"
                        checked={formData.diff_building_address}
                        onChange={(e) =>
                          setFormData({ ...formData, diff_building_address: e.target.checked })
                        }
                        className="rounded border-slate-700 bg-[#151e2a] text-[#c2996b] focus:ring-[#c2996b]"
                      />
                      <span className="text-amber-300">
                        O local da edificação difere do endereço fiscal
                      </span>
                    </label>
                  </div>

                  {formData.diff_building_address && (
                    <div className="p-3 bg-[#0a0f16] border border-amber-500/30 rounded-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                          CEP da Edificação
                        </label>
                        <input
                          type="text"
                          placeholder="05275-000"
                          value={formData.building_cep}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              building_cep: formatCEP(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                          Logradouro do Imóvel
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Rodovia Anhanguera"
                          value={formData.building_street}
                          onChange={(e) =>
                            setFormData({ ...formData, building_street: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                          Número / Km
                        </label>
                        <input
                          type="text"
                          placeholder="Km 26"
                          value={formData.building_number}
                          onChange={(e) =>
                            setFormData({ ...formData, building_number: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                          Bairro
                        </label>
                        <input
                          type="text"
                          placeholder="Perus"
                          value={formData.building_neighborhood}
                          onChange={(e) =>
                            setFormData({ ...formData, building_neighborhood: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                          Cidade / UF
                        </label>
                        <input
                          type="text"
                          placeholder="São Paulo - SP"
                          value={formData.building_city}
                          onChange={(e) =>
                            setFormData({ ...formData, building_city: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Observações & Status */}
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Observações / Detalhes Construtivos
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Informações sobre o galpão, pavimentos, área total construída ou características específicas..."
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.active}
                        onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                        className="rounded border-slate-700 bg-[#151e2a] text-[#c2996b] focus:ring-[#c2996b]"
                      />
                      <span className="text-slate-300">Empresa Ativa</span>
                    </label>
                  </div>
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
                    <span>{editingCompany ? 'Salvar Alterações' : 'Cadastrar Empresa'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal de Vínculos da Empresa */}
        {viewCompany && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <div className="max-w-2xl w-full bg-[#0d1117] border border-[#c2996b]/40 rounded-sm p-6 text-white space-y-5 shadow-2xl relative my-8">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#c2996b]" />
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    Vínculos de {viewCompany.legal_name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setViewCompany(null)}
                  className="text-slate-400 hover:text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Resumo */}
              <div className="p-3 bg-[#151e2a] border border-slate-800 rounded-sm text-xs grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">CNPJ:</span>
                  <span className="font-mono text-white">{formatCNPJ(viewCompany.cnpj)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Contato:</span>
                  <span className="text-white">
                    {viewCompany.phone ? formatPhone(viewCompany.phone) : viewCompany.email || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Cidade Fiscal:</span>
                  <span className="text-white truncate block">
                    {viewCompany.fiscal_city || '—'}
                  </span>
                </div>
              </div>

              {/* Clientes Vinculados */}
              <div>
                <h4 className="text-xs font-semibold text-[#dfba8f] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>Clientes e Solicitantes Vinculados ({companyClients.length})</span>
                </h4>

                {companyClients.length === 0 ? (
                  <div className="p-4 bg-[#0a0f16] border border-slate-800 rounded-sm text-center text-xs text-slate-500">
                    Nenhum cliente associado a esta empresa.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {companyClients.map((cl) => (
                      <div
                        key={cl.id}
                        className="p-3 bg-[#151e2a] border border-slate-800 rounded-sm flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-medium text-white">{cl.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            CPF: {formatCPF(cl.cpf)} {cl.whatsapp ? `• ${formatPhone(cl.whatsapp)}` : ''}
                          </div>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#c2996b]/15 text-[#dfba8f] border border-[#c2996b]/30">
                          {cl.id === viewCompany.legal_rep_id
                            ? 'Responsável Legal'
                            : 'Solicitante Associado'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Serviços / Alvarás CBMESP */}
              <div>
                <h4 className="text-xs font-semibold text-[#dfba8f] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>Processos de Alvará CBMESP desta Empresa ({companyAlvaras.length})</span>
                </h4>

                {companyAlvaras.length === 0 ? (
                  <div className="p-4 bg-[#0a0f16] border border-slate-800 rounded-sm text-center text-xs text-slate-500">
                    Nenhum processo de alvará cadastrado para esta empresa.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {companyAlvaras.map((alv) => (
                      <div
                        key={alv.id}
                        className="p-3 bg-[#151e2a] border border-slate-800 rounded-sm flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-medium text-white">{alv.service_type}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {alv.process_number || 'Sem protocolo'} •{' '}
                            {alv.license_number || 'Sem alvará'}
                          </div>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-medium">
                          {alv.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewCompany(null)}
                  className="px-4 py-1.5 text-xs bg-[#151e2a] hover:bg-[#1f2b3b] text-slate-300 rounded-sm border border-slate-700 transition"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Exclusão */}
        {companyToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="max-w-sm w-full bg-[#0d1117] border border-rose-500/40 rounded-sm p-6 text-white space-y-4 shadow-2xl">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                <div className="p-2 rounded-full bg-rose-500/10 text-rose-400">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    Excluir Empresa
                  </h3>
                  <p className="text-[11px] text-slate-400">Esta ação não poderá ser desfeita</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Tem certeza de que deseja excluir a empresa{' '}
                <strong className="text-white">{companyToDelete.legal_name}</strong> (CNPJ:{' '}
                {formatCNPJ(companyToDelete.cnpj)})?
              </p>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  onClick={() => setCompanyToDelete(null)}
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
