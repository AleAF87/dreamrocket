import { FormEvent, useEffect, useState } from 'react'
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Edit2,
  FileText,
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
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import {
  getClients,
  createClient,
  updateClient,
  deleteClient,
  type ClientRecord,
  type ClientPayload,
} from '@/services/clients'
import { getAllCompanies, type CompanyRecord } from '@/services/companies'
import { getAlvaras, type AlvaraRecord } from '@/services/alvaras'
import { formatCPF, validateCPF, formatCNPJ, formatPhone, formatCEP } from '@/lib/formatters'
import { useToast } from '@/hooks/use-toast'

export function AdminClients() {
  const { toast } = useToast()

  const [clients, setClients] = useState<ClientRecord[]>([])
  const [companies, setCompanies] = useState<CompanyRecord[]>([])
  const [alvaras, setAlvaras] = useState<AlvaraRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilter, setActiveFilter] = useState<'todos' | 'ativos' | 'inativos'>('todos')

  // Modal formulário
  const [modalOpen, setModalOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null)
  const [saving, setSaving] = useState(false)

  // Modal de vínculos / visualização detalhada
  const [viewClient, setViewClient] = useState<ClientRecord | null>(null)

  // Modal de confirmação de exclusão
  const [clientToDelete, setClientToDelete] = useState<ClientRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Estado do formulário
  const [formData, setFormData] = useState<ClientPayload>({
    name: '',
    cpf: '',
    rg: '',
    email: '',
    phone: '',
    whatsapp: '',
    profession: '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: 'São Paulo',
    state: 'SP',
    notes: '',
    active: true,
  })

  const loadData = async () => {
    setLoading(true)
    try {
      const [clientsRes, companiesRes, alvarasRes] = await Promise.all([
        getClients(1, 100, searchTerm),
        getAllCompanies(),
        getAlvaras(1, 100),
      ])
      setClients(clientsRes.items)
      setCompanies(companiesRes)
      setAlvaras(alvarasRes.items)
    } catch (err) {
      console.error('Erro ao carregar clientes:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao carregar clientes',
        description: 'Não foi possível buscar a lista de clientes.',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Dispara busca com debounce simples
  useEffect(() => {
    const timer = setTimeout(() => {
      loadData()
    }, 300)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const handleOpenCreate = () => {
    setEditingClient(null)
    setFormData({
      name: '',
      cpf: '',
      rg: '',
      email: '',
      phone: '',
      whatsapp: '',
      profession: '',
      cep: '',
      street: '',
      number: '',
      complement: '',
      neighborhood: '',
      city: 'São Paulo',
      state: 'SP',
      notes: '',
      active: true,
    })
    setModalOpen(true)
  }

  const handleOpenEdit = (client: ClientRecord) => {
    setEditingClient(client)
    setFormData({
      name: client.name,
      cpf: formatCPF(client.cpf),
      rg: client.rg || '',
      email: client.email || '',
      phone: formatPhone(client.phone || ''),
      whatsapp: formatPhone(client.whatsapp || ''),
      profession: client.profession || '',
      cep: client.cep || '',
      street: client.street || '',
      number: client.number || '',
      complement: client.complement || '',
      neighborhood: client.neighborhood || '',
      city: client.city || 'São Paulo',
      state: client.state || 'SP',
      notes: client.notes || '',
      active: client.active,
    })
    setModalOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()

    if (!formData.name.trim()) {
      toast({
        variant: 'destructive',
        title: 'Campo obrigatório',
        description: 'Informe o nome completo do cliente.',
      })
      return
    }

    if (!validateCPF(formData.cpf)) {
      toast({
        variant: 'destructive',
        title: 'CPF inválido',
        description: 'O CPF digitado não é válido. Verifique os dígitos.',
      })
      return
    }

    setSaving(true)
    try {
      if (editingClient) {
        const updated = await updateClient(editingClient.id, formData)
        setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
        toast({
          title: 'Cliente atualizado!',
          description: `Os dados de ${updated.name} foram salvos com sucesso.`,
        })
      } else {
        const created = await createClient(formData)
        setClients((prev) => [created, ...prev])
        toast({
          title: 'Cliente cadastrado!',
          description: `Cliente ${created.name} registrado com sucesso.`,
        })
      }
      setModalOpen(false)
    } catch (err: any) {
      console.error('Erro ao salvar cliente:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar cliente',
        description: err?.message || 'Falha ao salvar dados no PocketBase.',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!clientToDelete) return
    setDeleting(true)
    try {
      await deleteClient(clientToDelete.id)
      setClients((prev) => prev.filter((c) => c.id !== clientToDelete.id))
      toast({
        title: 'Cliente excluído',
        description: `O cadastro de ${clientToDelete.name} foi removido.`,
      })
      setClientToDelete(null)
    } catch (err) {
      console.error('Erro ao excluir cliente:', err)
      toast({
        variant: 'destructive',
        title: 'Falha na exclusão',
        description: 'Não foi possível excluir o cliente.',
      })
    } finally {
      setDeleting(false)
    }
  }

  // Filtragem
  const filteredClients = clients.filter((c) => {
    if (activeFilter === 'ativos' && !c.active) return false
    if (activeFilter === 'inativos' && c.active) return false
    return true
  })

  // Dados vinculados ao cliente selecionado para visualização
  const clientCompanies = companies.filter((comp) => {
    if (!viewClient) return false
    return (
      comp.legal_rep_id === viewClient.id ||
      (Array.isArray(comp.client_ids) && comp.client_ids.includes(viewClient.id))
    )
  })

  const clientAlvaras = alvaras.filter((alv) => {
    if (!viewClient) return false
    return alv.client_id === viewClient.id
  })

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#c2996b] uppercase tracking-widest">
              <Users className="w-4 h-4" />
              <span>Módulo de Gestão</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-light text-white tracking-tight mt-1">
              Cadastro de Clientes (Pessoa Física / Solicitante)
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Gerencie solicitantes, procuradores e representantes legais. Um cliente pode dar
              entrada e vincular-se a múltiplas empresas e processos de Alvará de Bombeiros.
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
              <span>Novo Cliente</span>
            </button>
          </div>
        </div>

        {/* Filtros e Busca */}
        <div className="bg-[#0d1117] border border-slate-800 p-4 rounded-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por nome, CPF, e-mail ou cidade..."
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

        {/* Tabela de Clientes */}
        <div className="bg-[#0d1117] border border-slate-800 rounded-sm overflow-hidden shadow-xl">
          {loading ? (
            <div className="py-20 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 text-[#c2996b] animate-spin" />
              <span>Carregando clientes cadastrados...</span>
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Nenhum cliente cadastrado ou localizado pelos filtros.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0a0f16] text-slate-400 uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Nome do Solicitante</th>
                    <th className="py-3 px-4">CPF / Documento</th>
                    <th className="py-3 px-4">Contato</th>
                    <th className="py-3 px-4">Localização</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Vínculos</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredClients.map((client) => {
                    // Contagem de empresas vinculadas
                    const linkedCompaniesCount = companies.filter(
                      (comp) =>
                        comp.legal_rep_id === client.id ||
                        (Array.isArray(comp.client_ids) && comp.client_ids.includes(client.id)),
                    ).length

                    // Contagem de alvarás
                    const linkedAlvarasCount = alvaras.filter(
                      (alv) => alv.client_id === client.id,
                    ).length

                    return (
                      <tr key={client.id} className="hover:bg-[#151e2a]/40 transition">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-medium text-white">{client.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {client.profession || 'Pessoa Física'}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap font-mono text-[11px] text-slate-300">
                          <div>{formatCPF(client.cpf)}</div>
                          {client.rg && (
                            <div className="text-[10px] text-slate-500 font-sans">
                              RG: {client.rg}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {client.whatsapp || client.phone ? (
                            <div className="text-slate-300 flex items-center gap-1.5">
                              <Phone className="w-3 h-3 text-[#dfba8f]" />
                              <span>{formatPhone(client.whatsapp || client.phone || '')}</span>
                            </div>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                          {client.email && (
                            <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                              {client.email}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap text-slate-300 text-[11px]">
                          <div>
                            {client.city ? `${client.city} - ${client.state || 'SP'}` : '—'}
                          </div>
                          {client.neighborhood && (
                            <div className="text-[10px] text-slate-500">{client.neighborhood}</div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-block text-[10px] px-2 py-0.5 rounded font-medium ${
                              client.active
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {client.active ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setViewClient(client)}
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[#151e2a] hover:bg-[#1f2b3b] text-[11px] text-[#dfba8f] border border-[#c2996b]/30 transition"
                            title="Ver vínculos e histórico"
                          >
                            <Building2 className="w-3 h-3" />
                            <span>{linkedCompaniesCount} emp.</span>
                            <span className="text-slate-500">|</span>
                            <Flame className="w-3 h-3 text-amber-400" />
                            <span>{linkedAlvarasCount} proc.</span>
                          </button>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(client)}
                              className="px-2.5 py-1 text-[11px] text-[#dfba8f] hover:text-white bg-[#151e2a] hover:bg-[#1f2b3b] border border-[#c2996b]/30 rounded-sm transition"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => setClientToDelete(client)}
                              className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-sm transition"
                              title="Excluir cliente"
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
            <div className="max-w-2xl w-full bg-[#0d1117] border border-[#c2996b]/40 rounded-sm p-6 text-white space-y-5 shadow-2xl relative my-8">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#c2996b]" />
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    {editingClient
                      ? 'Editar Cliente'
                      : 'Novo Cliente (Pessoa Física / Solicitante)'}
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
                {/* Dados Pessoais */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      maxLength={14}
                      placeholder="Ex: Carlos Eduardo Silveira"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      CPF * (com validação)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={15}
                      required
                      placeholder="000.000.000-00"
                      value={formData.cpf}
                      onChange={(e) => setFormData({ ...formData, cpf: formatCPF(e.target.value) })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b] font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      RG / Órgão Emissor
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={15}
                      placeholder="Ex: 28.192.401-X SSP/SP"
                      value={formData.rg}
                      onChange={(e) => setFormData({ ...formData, rg: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      E-mail
                    </label>
                    <input
                      type="email"
                      placeholder="solicitante@gestaoimoveis.com.br"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Celular / WhatsApp
                    </label>
                    <input
                      type="text"
                      placeholder="(11) 98765-4321"
                      value={formData.whatsapp}
                      onChange={(e) =>
                        setFormData({ ...formData, whatsapp: formatPhone(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Telefone Fixo
                    </label>
                    <input
                      type="text"
                      placeholder="(11) 3456-7890"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: formatPhone(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Profissão / Cargo
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Administrador Predial, Síndico, Diretor"
                      value={formData.profession}
                      onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                      className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                    />
                  </div>
                </div>

                {/* Endereço */}
                <div className="pt-3 border-t border-slate-800">
                  <h4 className="text-[11px] font-semibold text-[#dfba8f] uppercase tracking-wider mb-2.5">
                    Endereço Completo
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        CEP
                      </label>
                      <input
                        type="text"
                        placeholder="01310-100"
                        value={formData.cep}
                        onChange={(e) =>
                          setFormData({ ...formData, cep: formatCEP(e.target.value) })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Logradouro (Rua / Av.)
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Avenida Paulista"
                        value={formData.street}
                        onChange={(e) => setFormData({ ...formData, street: e.target.value })}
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
                        value={formData.number}
                        onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Complemento
                      </label>
                      <input
                        type="text"
                        placeholder="Conjunto 81"
                        value={formData.complement}
                        onChange={(e) => setFormData({ ...formData, complement: e.target.value })}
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
                        value={formData.neighborhood}
                        onChange={(e) => setFormData({ ...formData, neighborhood: e.target.value })}
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Cidade
                      </label>
                      <input
                        type="text"
                        placeholder="São Paulo"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                        Estado (UF)
                      </label>
                      <input
                        type="text"
                        maxLength={2}
                        placeholder="SP"
                        value={formData.state}
                        onChange={(e) =>
                          setFormData({ ...formData, state: e.target.value.toUpperCase() })
                        }
                        className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                      />
                    </div>
                  </div>
                </div>

                {/* Observações & Status */}
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div>
                    <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                      Observações Internas
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Informações adicionais sobre o cliente, procurações ou contato preferencial..."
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
                      <span className="text-slate-300">Cliente Ativo no Sistema</span>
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
                    <span>{editingClient ? 'Salvar Alterações' : 'Cadastrar Cliente'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal de Visualização de Vínculos do Cliente */}
        {viewClient && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <div className="max-w-2xl w-full bg-[#0d1117] border border-[#c2996b]/40 rounded-sm p-6 text-white space-y-5 shadow-2xl relative my-8">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#c2996b]" />
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    Vínculos de {viewClient.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setViewClient(null)}
                  className="text-slate-400 hover:text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Resumo do Cliente */}
              <div className="p-3 bg-[#151e2a] border border-slate-800 rounded-sm text-xs grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">CPF:</span>
                  <span className="font-mono text-white">{formatCPF(viewClient.cpf)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Contato:</span>
                  <span className="text-white">
                    {viewClient.whatsapp || viewClient.phone ? formatPhone(viewClient.whatsapp || viewClient.phone || '') : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">E-mail:</span>
                  <span className="text-white truncate block">{viewClient.email || '—'}</span>
                </div>
              </div>

              {/* Empresas Vinculadas */}
              <div>
                <h4 className="text-xs font-semibold text-[#dfba8f] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Empresas Vinculadas a este Solicitante ({clientCompanies.length})</span>
                </h4>

                {clientCompanies.length === 0 ? (
                  <div className="p-4 bg-[#0a0f16] border border-slate-800 rounded-sm text-center text-xs text-slate-500">
                    Nenhuma empresa associada a este cliente até o momento.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {clientCompanies.map((comp) => (
                      <div
                        key={comp.id}
                        className="p-3 bg-[#151e2a] border border-slate-800 rounded-sm flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-medium text-white">{comp.legal_name}</div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-2">
                            <span>CNPJ: {formatCNPJ(comp.cnpj)}</span>
                            {comp.trade_name && <span>• {comp.trade_name}</span>}
                          </div>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#c2996b]/15 text-[#dfba8f] border border-[#c2996b]/30">
                          {comp.legal_rep_id === viewClient.id
                            ? 'Responsável Legal'
                            : 'Solicitante Associado'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Serviços / Alvarás do Cliente */}
              <div>
                <h4 className="text-xs font-semibold text-[#dfba8f] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>Processos de Alvará CBMESP deste Solicitante ({clientAlvaras.length})</span>
                </h4>

                {clientAlvaras.length === 0 ? (
                  <div className="p-4 bg-[#0a0f16] border border-slate-800 rounded-sm text-center text-xs text-slate-500">
                    Nenhum serviço/alvará cadastrado com este solicitante.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {clientAlvaras.map((alv) => (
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
                  onClick={() => setViewClient(null)}
                  className="px-4 py-1.5 text-xs bg-[#151e2a] hover:bg-[#1f2b3b] text-slate-300 rounded-sm border border-slate-700 transition"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Exclusão */}
        {clientToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="max-w-sm w-full bg-[#0d1117] border border-rose-500/40 rounded-sm p-6 text-white space-y-4 shadow-2xl">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                <div className="p-2 rounded-full bg-rose-500/10 text-rose-400">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    Excluir Cliente
                  </h3>
                  <p className="text-[11px] text-slate-400">Esta ação não poderá ser desfeita</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Tem certeza de que deseja excluir o cadastro de{' '}
                <strong className="text-white">{clientToDelete.name}</strong> (CPF:{' '}
                {formatCPF(clientToDelete.cpf)})?
              </p>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  onClick={() => setClientToDelete(null)}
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
