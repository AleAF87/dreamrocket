import { FormEvent, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Crown,
  KeyRound,
  LayoutGrid,
  Loader2,
  Mail,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  User,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import {
  getUsers,
  createUser,
  updateUserData,
  updateUserAccessLevel,
  updateUserPermissions,
  toggleUserActive,
  deleteUser,
  type UserRecord,
} from '@/services/users'
import { getCurrentUser } from '@/services/auth'
import {
  APP_MODULES,
  AppModuleKey,
  checkIsSuperuser,
  hasModuleAccess,
  SUPERUSER_EMAIL,
} from '@/services/permissions'
import { useToast } from '@/hooks/use-toast'
import { getPendingAccessRequests, updateAccessRequest, type AccessRequestRecord } from '@/services/accessRequests'
import { getLevelDefaultPermissions, useAccessLevels } from '@/services/accessLevels'
import { formatCpfCnpj, formatPhone } from '@/lib/formatters'

function generateTemporaryPassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(20))
  return `Aa1!${Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')}`
}

export function AdminUsers() {
  const { toast } = useToast()
  const currentUser = getCurrentUser()
  const isSuper = checkIsSuperuser(currentUser?.email, currentUser?.is_superuser)
  const { levels, titleFor } = useAccessLevels(true)
  const [accessRequests, setAccessRequests] = useState<AccessRequestRecord[]>([])
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null)

  const [users, setUsers] = useState<UserRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [levelFilter, setLevelFilter] = useState<'todos' | '1' | '2' | '3' | 'superuser'>('todos')
  const [statusFilter, setStatusFilter] = useState<'todos' | 'ativos' | 'inativos'>('todos')

  // Controle de carregamentos em lote / inline
  const [updatingLevelId, setUpdatingLevelId] = useState<string | null>(null)
  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null)

  // Modal de Criação / Edição de Dados Básicos
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null)
  const [savingForm, setSavingForm] = useState(false)

  // Campos do formulário de usuário
  const [formName, setFormName] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formPassword, setFormPassword] = useState('')
  const [formLevel, setFormLevel] = useState<1 | 2 | 3>(1)
  const [formIsSuperuser, setFormIsSuperuser] = useState(false)
  const [formActive, setFormActive] = useState(true)

  // Modal de Permissões de Páginas (Auto-save)
  const [pagesModalUser, setPagesModalUser] = useState<UserRecord | null>(null)
  const [savingModuleKey, setSavingModuleKey] = useState<string | null>(null)
  const [bulkSavingPages, setBulkSavingPages] = useState(false)

  // Modal de Confirmação de Exclusão
  const [userToDelete, setUserToDelete] = useState<UserRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Modal de Confirmação de Auto-Rebaixamento / Auto-Desativação
  const [securityModal, setSecurityModal] = useState<{
    type: 'demote' | 'deactivate'
    user: UserRecord
    targetValue?: any
  } | null>(null)

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const res = await getUsers(1, 150)
      setUsers(res.items)
      // Se o modal de páginas estiver aberto, atualiza a referência do usuário
      if (pagesModalUser) {
        const refreshed = res.items.find((u) => u.id === pagesModalUser.id)
        if (refreshed) {
          setPagesModalUser(refreshed)
        }
      }
    } catch (err) {
      console.error('Erro ao buscar usuários:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao carregar usuários',
        description: 'Não foi possível carregar a lista de usuários cadastrados.',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
    if (isSuper) {
      getPendingAccessRequests().then(setAccessRequests).catch(() => setAccessRequests([]))
    }
  }, [])

  const handlePrepareRequest = (request: AccessRequestRecord) => {
    setEditingUser(null)
    setSelectedRequestId(request.id)
    setFormName(request.name)
    setFormEmail(request.email)
    setFormPassword('')
    setFormLevel(([1, 2, 3].includes(Number(request.requested_level)) ? Number(request.requested_level) : 3) as 1 | 2 | 3)
    setFormIsSuperuser(false)
    setFormActive(true)
    setFormModalOpen(true)
  }

  const handleRejectRequest = async (request: AccessRequestRecord) => {
    await updateAccessRequest(request.id, { status: 'rejected' })
    setAccessRequests((items) => items.filter((item) => item.id !== request.id))
    toast({ title: 'Solicitação recusada.' })
  }

  // ==========================================
  // 1. ALTERAÇÃO DIRETA DE NÍVEL NA LISTA
  // ==========================================
  const handleLevelChangeSelect = async (user: UserRecord, rawVal: string) => {
    const isTargetSuper = rawVal === 'superuser'
    const targetLevel = isTargetSuper ? 0 : (Number(rawVal) as 1 | 2 | 3)
    const isSelf = user.id === currentUser?.id

    // Prevenção de bloqueio da própria conta superuser
    if (isSelf && user.is_superuser && !isTargetSuper) {
      setSecurityModal({
        type: 'demote',
        user,
        targetValue: targetLevel,
      })
      return
    }

    // Auto-rebaixamento de Nível 1 para Nível 2 ou 3
    if (isSelf && !user.is_superuser && user.access_level === 1 && targetLevel > 1) {
      setSecurityModal({
        type: 'demote',
        user,
        targetValue: targetLevel,
      })
      return
    }

    await executeLevelChange(user, targetLevel, isTargetSuper)
  }

  const executeLevelChange = async (
    user: UserRecord,
    targetLevel: number,
    targetSuperuser: boolean,
  ) => {
    setUpdatingLevelId(user.id)
    setSecurityModal(null)

    try {
      // Atualiza no banco o access_level e is_superuser
      const updated = await updateUserData(user.id, {
        access_level: targetLevel,
        is_superuser: targetSuperuser,
      })

      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))

      if (pagesModalUser?.id === updated.id) {
        setPagesModalUser(updated)
      }

      toast({
        title: 'Nível atualizado!',
        description: `${updated.name || updated.email} agora é ${
          targetSuperuser ? 'Superuser' : `Nível ${targetLevel}`
        }.`,
      })
    } catch (err: any) {
      console.error('Erro ao alterar nível de acesso:', err)
      toast({
        variant: 'destructive',
        title: 'Falha ao alterar nível',
        description: err?.message || 'Não foi possível salvar o novo nível no banco.',
      })
    } finally {
      setUpdatingLevelId(null)
    }
  }

  // ==========================================
  // 2. MODAL DE PÁGINAS (SWITCHES COM AUTO-SAVE)
  // ==========================================
  const handleOpenPagesModal = (user: UserRecord) => {
    setPagesModalUser(user)
  }

  const handleTogglePagePermission = async (moduleKey: AppModuleKey) => {
    if (!pagesModalUser) return

    // Se for superuser, tem tudo e não pode ser desabilitado
    if (checkIsSuperuser(pagesModalUser.email, pagesModalUser.is_superuser)) {
      toast({
        title: 'Superusuário',
        description: 'O Superuser possui acesso irrestrito garantido a todas as páginas.',
      })
      return
    }

    // Estado atual resolvido da permissão
    const currentStatus = hasModuleAccess(moduleKey, pagesModalUser)
    const newStatus = !currentStatus

    // Clonar mapa de permissões existente e gravar imediatamente
    const currentPermissions = { ...(pagesModalUser.permissions || {}) }
    currentPermissions[moduleKey] = newStatus

    setSavingModuleKey(moduleKey)

    // Atualização otimista local imediata para responsividade instantânea
    const optimisticUser: UserRecord = {
      ...pagesModalUser,
      permissions: currentPermissions,
    }
    setPagesModalUser(optimisticUser)
    setUsers((prev) => prev.map((u) => (u.id === optimisticUser.id ? optimisticUser : u)))

    try {
      const updated = await updateUserPermissions(pagesModalUser.id, currentPermissions)
      setPagesModalUser(updated)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))

      const moduleDef = APP_MODULES.find((m) => m.key === moduleKey)
      toast({
        title: 'Permissão atualizada',
        description: `Página "${moduleDef?.label || moduleKey}": ${
          newStatus ? 'Acesso liberado' : 'Acesso desativado'
        }.`,
        duration: 2500,
      })
    } catch (err: any) {
      console.error('Erro no auto-save da permissão:', err)
      // Reverter estado local em caso de erro
      fetchUsers()
      toast({
        variant: 'destructive',
        title: 'Falha ao salvar permissão',
        description: 'Não foi possível persistir a alteração no banco.',
      })
    } finally {
      setSavingModuleKey(null)
    }
  }

  const handleApplyAllPages = async (grantAll: boolean) => {
    if (!pagesModalUser) return
    if (checkIsSuperuser(pagesModalUser.email, pagesModalUser.is_superuser)) return

    setBulkSavingPages(true)
    const newPerms: Record<string, boolean> = {}
    APP_MODULES.forEach((m) => {
      if (!m.superuserOnly) {
        newPerms[m.key] = grantAll
      }
    })

    try {
      const updated = await updateUserPermissions(pagesModalUser.id, newPerms)
      setPagesModalUser(updated)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      toast({
        title: grantAll ? 'Todas as páginas liberadas!' : 'Acessos revogados',
        description: `As permissões de ${updated.name || updated.email} foram gravadas.`,
      })
    } catch (err) {
      console.error('Erro ao atualizar páginas em lote:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar',
        description: 'Não foi possível gravar o lote de permissões.',
      })
    } finally {
      setBulkSavingPages(false)
    }
  }

  const handleResetPagesToLevelDefault = async () => {
    if (!pagesModalUser) return
    if (checkIsSuperuser(pagesModalUser.email, pagesModalUser.is_superuser)) return

    setBulkSavingPages(true)
    const resetPerms = await getLevelDefaultPermissions(pagesModalUser.access_level)

    try {
      const updated = await updateUserPermissions(pagesModalUser.id, resetPerms)
      setPagesModalUser(updated)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      toast({
        title: 'Padrão do Nível restaurado',
        description: `As páginas agora seguem os acessos padrão do Nível ${pagesModalUser.access_level}.`,
      })
    } catch (err) {
      console.error('Erro ao redefinir permissões:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao redefinir',
        description: 'Não foi possível restaurar os padrões.',
      })
    } finally {
      setBulkSavingPages(false)
    }
  }

  // ==========================================
  // 3. ATIVAR / DESATIVAR USUÁRIO
  // ==========================================
  const handleToggleActiveClick = async (user: UserRecord) => {
    const isSelf = user.id === currentUser?.id
    const newActiveState = !(user.active !== false)

    if (isSelf && !newActiveState) {
      setSecurityModal({
        type: 'deactivate',
        user,
      })
      return
    }

    await executeToggleActive(user, newActiveState)
  }

  const executeToggleActive = async (user: UserRecord, newActiveState: boolean) => {
    setTogglingStatusId(user.id)
    setSecurityModal(null)

    try {
      const updated = await toggleUserActive(user.id, newActiveState)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))

      if (pagesModalUser?.id === updated.id) {
        setPagesModalUser(updated)
      }

      toast({
        title: newActiveState ? 'Usuário ativado' : 'Usuário desativado',
        description: `${updated.name || updated.email} agora está ${
          newActiveState ? 'com acesso permitido' : 'bloqueado para login'
        }.`,
      })
    } catch (err: any) {
      console.error('Erro ao alternar status ativo/inativo:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao alterar status',
        description: err?.message || 'Não foi possível alterar o status do usuário.',
      })
    } finally {
      setTogglingStatusId(null)
    }
  }

  // ==========================================
  // 4. CADASTRO / EDIÇÃO DE DADOS BÁSICOS
  // ==========================================
  const handleOpenCreate = () => {
    setSelectedRequestId(null)
    setEditingUser(null)
    setFormName('')
    setFormEmail('')
    setFormPassword('')
    setFormLevel(2)
    setFormIsSuperuser(false)
    setFormActive(true)
    setFormModalOpen(true)
  }

  const handleOpenEdit = (user: UserRecord) => {
    setSelectedRequestId(null)
    setEditingUser(user)
    setFormName(user.name || '')
    setFormEmail(user.email || '')
    setFormPassword('')
    setFormLevel((user.access_level as 1 | 2 | 3) || 1)
    setFormIsSuperuser(Boolean(user.is_superuser))
    setFormActive(user.active !== false)
    setFormModalOpen(true)
  }

  const handleSaveForm = async (e: FormEvent) => {
    e.preventDefault()
    setSavingForm(true)

    try {
      if (editingUser) {
        const updatePayload: any = {
          name: formName.trim(),
          access_level: formIsSuperuser ? 0 : formLevel,
          active: formActive,
        }
        if (isSuper) {
          updatePayload.is_superuser = formIsSuperuser
        }
        if (formPassword.trim()) {
          updatePayload.password = formPassword.trim()
          updatePayload.passwordConfirm = formPassword.trim()
        }
        const updated = await updateUserData(editingUser.id, updatePayload)
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
        if (pagesModalUser?.id === updated.id) {
          setPagesModalUser(updated)
        }
        toast({
          title: 'Usuário atualizado com sucesso!',
          description: `Os dados de ${updated.name || updated.email} foram gravados.`,
        })
      } else {
        if (!formEmail.trim()) {
          toast({
            variant: 'destructive',
            title: 'E-mail obrigatório',
            description: 'Por favor informe um e-mail válido.',
          })
          setSavingForm(false)
          return
        }
        if (!formPassword.trim() && !selectedRequestId) {
          toast({
            variant: 'destructive',
            title: 'Senha inicial obrigatória',
            description: 'Defina uma senha inicial segura para concluir a liberação.',
          })
          setSavingForm(false)
          return
        }

        const initialPassword = formPassword.trim() || generateTemporaryPassword()
        // Congela o padrão vigente do nível neste usuário. Assim, ajustes
        // posteriores no nível não removem exceções já concedidas manualmente.
        const levelPermissions = formIsSuperuser ? {} : await getLevelDefaultPermissions(formLevel)
        const created = await createUser({
          name: formName.trim(),
          email: formEmail.trim().toLowerCase(),
          password: initialPassword,
          access_level: formIsSuperuser ? 0 : formLevel,
          is_superuser: isSuper ? formIsSuperuser : false,
          active: formActive,
          permissions: levelPermissions,
        })

        setUsers((prev) => [created, ...prev])
        if (selectedRequestId) {
          await updateAccessRequest(selectedRequestId, { status: 'approved' })
          setAccessRequests((items) => items.filter((item) => item.id !== selectedRequestId))
          setSelectedRequestId(null)
        }
        toast({
          title: 'Novo usuário cadastrado!',
          description: selectedRequestId
            ? `Usuário ${created.name || created.email} liberado. Ele deverá usar “Esqueci minha senha” no primeiro acesso.`
            : `Usuário ${created.name || created.email} criado com a senha inicial definida no formulário.`,
        })
      }
      setFormModalOpen(false)
    } catch (err: any) {
      console.error('Erro ao salvar usuário:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar usuário',
        description: err?.message || 'Verifique se o e-mail não pertence a outro usuário.',
      })
    } finally {
      setSavingForm(false)
    }
  }

  // ==========================================
  // 5. EXCLUSÃO DE USUÁRIO
  // ==========================================
  const handleDeleteUser = async () => {
    if (!userToDelete) return
    setDeleting(true)

    try {
      await deleteUser(userToDelete.id)
      setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id))
      if (pagesModalUser?.id === userToDelete.id) {
        setPagesModalUser(null)
      }
      toast({
        title: 'Usuário removido',
        description: `O cadastro de ${userToDelete.name || userToDelete.email} foi excluído.`,
      })
      setUserToDelete(null)
    } catch (err: any) {
      console.error('Erro ao excluir usuário:', err)
      toast({
        variant: 'destructive',
        title: 'Falha na exclusão',
        description: err?.message || 'Não foi possível excluir o usuário.',
      })
    } finally {
      setDeleting(false)
    }
  }

  // ==========================================
  // FILTRAGEM E ESTATÍSTICAS
  // ==========================================
  const filteredUsers = useMemo(() => {
    const term = searchTerm.toLowerCase().trim()
    return users.filter((u) => {
      const matchesSearch =
        !term ||
        (u.name && u.name.toLowerCase().includes(term)) ||
        (u.email && u.email.toLowerCase().includes(term))

      const isSuperAccount = checkIsSuperuser(u.email, u.is_superuser)
      const matchesLevel =
        levelFilter === 'todos' ||
        (levelFilter === 'superuser' && isSuperAccount) ||
        (levelFilter === '1' && !isSuperAccount && u.access_level === 1) ||
        (levelFilter === '2' && !isSuperAccount && u.access_level === 2) ||
        (levelFilter === '3' && !isSuperAccount && u.access_level === 3)

      const isActive = u.active !== false
      const matchesStatus =
        statusFilter === 'todos' ||
        (statusFilter === 'ativos' && isActive) ||
        (statusFilter === 'inativos' && !isActive)

      return matchesSearch && matchesLevel && matchesStatus
    })
  }, [users, searchTerm, levelFilter, statusFilter])

  const totalCount = users.length
  const activeCount = users.filter((u) => u.active !== false).length
  const inactiveCount = totalCount - activeCount

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#c2996b] uppercase tracking-widest">
              <Users className="w-4 h-4" />
              <span>Gestão Central de Contas</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-light text-white tracking-tight mt-1">
              Usuários e Níveis de Acesso
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Altere o nível de cada usuário <strong>diretamente na lista</strong>. Clique no botão{' '}
              <strong className="text-[#dfba8f]">"Páginas"</strong> para abrir o modal de
              interruptores (auto-save imediato).
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={fetchUsers}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-[#151e2a] hover:bg-[#1f2b3b] border border-slate-700/80 rounded-sm transition cursor-pointer"
              title="Atualizar lista"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Atualizar</span>
            </button>

            <button
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0d1117] bg-gradient-to-r from-[#dfba8f] to-[#c2996b] hover:brightness-110 active:scale-[0.99] transition rounded-sm shadow-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Usuário</span>
            </button>
          </div>
        </div>

        {isSuper && accessRequests.length > 0 && (
          <section className="bg-amber-950/15 border border-amber-500/35 rounded-sm p-4 sm:p-5">
            <div className="flex items-center gap-2 mb-4">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-semibold text-amber-200">Pendências de liberação ({accessRequests.length})</h2>
            </div>
            <div className="space-y-3">
              {accessRequests.map((request) => (
                <div key={request.id} className="bg-[#0d1117] border border-slate-800 p-4 rounded-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white">{request.name}</div>
                    <div className="text-xs text-slate-400 mt-1">{request.email} · {formatPhone(request.phone)} · {titleFor(Number(request.requested_level) || 3)} (nível {request.requested_level || 3})</div>
                    {request.document && <div className="text-xs text-slate-500 mt-1">CPF/CNPJ: {formatCpfCnpj(request.document)}</div>}
                    <div className="text-xs text-slate-500 mt-1">{request.company || 'Empresa não informada'}{request.job_title ? ` · ${request.job_title}` : ''}</div>
                    <p className="text-xs text-slate-300 mt-2">{request.reason}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button type="button" onClick={() => handleRejectRequest(request)} className="px-3 py-2 text-xs text-rose-300 border border-rose-500/30 rounded-sm">Recusar</button>
                    <button type="button" onClick={() => handlePrepareRequest(request)} className="px-3 py-2 text-xs font-semibold text-[#070b10] bg-[#c2996b] rounded-sm">Validar e ativar</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Barra de Filtros e Pesquisa */}
        <div className="bg-[#0d1117] border border-slate-800 p-4 rounded-sm flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por nome ou e-mail..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filtro por Nível */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400 uppercase tracking-wider">Nível:</span>
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as any)}
                className="text-xs bg-[#151e2a] border border-slate-700/80 rounded-sm text-white px-2.5 py-1.5 focus:outline-none focus:border-[#c2996b]"
              >
                <option value="todos">Todos ({totalCount})</option>
                <option value="superuser">Superusers</option>
                <option value="1">Nível 1 ({titleFor(1)})</option>
                <option value="2">Nível 2 ({titleFor(2)})</option>
                <option value="3">Nível 3 ({titleFor(3)})</option>
              </select>
            </div>

            {/* Filtro por Status */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400 uppercase tracking-wider">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="text-xs bg-[#151e2a] border border-slate-700/80 rounded-sm text-white px-2.5 py-1.5 focus:outline-none focus:border-[#c2996b]"
              >
                <option value="todos">Todos os status</option>
                <option value="ativos">Ativos ({activeCount})</option>
                <option value="inativos">Desativados ({inactiveCount})</option>
              </select>
            </div>

            <div className="hidden sm:block text-xs text-slate-400 pl-2 border-l border-slate-800">
              Total: <strong className="text-white">{filteredUsers.length}</strong>
            </div>
          </div>
        </div>

        {/* Tabela de Usuários com Nível Direto e Botão Páginas */}
        <div className="bg-[#0d1117] border border-slate-800 rounded-sm overflow-hidden shadow-xl">
          {loading ? (
            <div className="py-20 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 text-[#c2996b] animate-spin" />
              <span>Carregando usuários do sistema...</span>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Nenhum usuário localizado para os filtros informados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0a0f16] text-slate-400 uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Identificação</th>
                    <th className="py-3 px-4">E-mail Institucional</th>
                    <th className="py-3 px-4 text-center">Nível de Acesso (Direto)</th>
                    <th className="py-3 px-4 text-center">Acesso a Páginas</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredUsers.map((u) => {
                    const isSuperAccount = checkIsSuperuser(u.email, u.is_superuser)
                    const isSelf = u.id === currentUser?.id
                    const isActive = u.active !== false
                    const isUpdatingLevel = updatingLevelId === u.id
                    const isTogglingStatus = togglingStatusId === u.id

                    // Valor do select de nível
                    const currentLevelValue = isSuperAccount ? 'superuser' : String(u.access_level)

                    // Resumo de páginas liberadas
                    const allowedPagesCount = APP_MODULES.filter(
                      (m) => !m.superuserOnly && hasModuleAccess(m.key, u),
                    ).length
                    const totalPublicPages = APP_MODULES.filter((m) => !m.superuserOnly).length

                    return (
                      <tr
                        key={u.id}
                        className={`transition ${
                          !isActive
                            ? 'bg-rose-950/10 opacity-75'
                            : isSelf
                              ? 'bg-[#151e2a]/30'
                              : 'hover:bg-[#151e2a]/40'
                        }`}
                      >
                        {/* Nome / Avatar */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                                isSuperAccount
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                                  : u.access_level === 1
                                    ? 'bg-[#c2996b]/20 text-[#dfba8f] border border-[#c2996b]/40'
                                    : u.access_level === 2
                                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                                      : 'bg-slate-800 text-slate-300 border border-slate-700'
                              }`}
                            >
                              {isSuperAccount ? (
                                <Crown className="w-3.5 h-3.5 text-amber-400" />
                              ) : (
                                u.name?.[0]?.toUpperCase() || u.email[0]?.toUpperCase()
                              )}
                            </div>
                            <div>
                              <div className="font-medium text-white flex items-center gap-2">
                                <span>{u.name || 'Sem nome'}</span>
                                {isSelf && (
                                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#c2996b]/20 text-[#dfba8f] border border-[#c2996b]/30">
                                    Você
                                  </span>
                                )}
                                {!isActive && (
                                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold uppercase">
                                    Desativado
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono">ID: {u.id}</div>
                            </div>
                          </div>
                        </td>

                        {/* E-mail */}
                        <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap font-mono text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-slate-500" />
                            <span>{u.email}</span>
                          </div>
                        </td>

                        {/* SELETOR DIRETO DE NÍVEL (Requisito 1) */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <div className="relative">
                              <select
                                value={currentLevelValue}
                                disabled={isUpdatingLevel || (!isSuper && isSuperAccount)}
                                onChange={(e) => handleLevelChangeSelect(u, e.target.value)}
                                className={`text-xs font-semibold py-1.5 pl-2.5 pr-7 rounded-sm border transition cursor-pointer focus:outline-none ${
                                  isSuperAccount
                                    ? 'bg-amber-950/40 text-amber-300 border-amber-500/50 shadow-sm'
                                    : u.access_level === 1
                                      ? 'bg-[#151e2a] text-[#dfba8f] border-[#c2996b]/40 hover:border-[#c2996b]'
                                      : u.access_level === 2
                                        ? 'bg-[#151e2a] text-cyan-300 border-cyan-500/40 hover:border-cyan-500'
                                        : 'bg-[#151e2a] text-slate-300 border-slate-700 hover:border-slate-500'
                                } disabled:opacity-70 disabled:cursor-not-allowed`}
                              >
                                {(levels.length ? levels : [1, 2, 3].map((level) => ({ id: String(level), level, title: titleFor(level) })))
                                  .filter((item) => item.level > 0)
                                  .map((item) => <option key={item.level} value={item.level}>Nível {item.level} — {item.title}</option>)}
                                {isSuper && (
                                  <option value="superuser">★ {titleFor(0)} · Nível 0 (Irrestrito)</option>
                                )}
                              </select>

                              {isUpdatingLevel && (
                                <div className="absolute right-2 top-1/2 -translate-y-1/2">
                                  <Loader2 className="w-3.5 h-3.5 text-[#c2996b] animate-spin" />
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* BOTÃO PÁGINAS (MODAL DE INTERRUPTORES) (Requisito 2) */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleOpenPagesModal(u)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border transition cursor-pointer shadow-sm ${
                              isSuperAccount
                                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                                : 'bg-[#151e2a] text-[#dfba8f] border-[#c2996b]/40 hover:bg-[#1f2b3b] hover:border-[#c2996b]'
                            }`}
                            title="Gerenciar páginas permitidas para este usuário"
                          >
                            <LayoutGrid className="w-3.5 h-3.5 text-[#c2996b]" />
                            <span>Páginas</span>
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#0a0f16] border border-slate-700 text-slate-300">
                              {isSuperAccount
                                ? 'Todas'
                                : `${allowedPagesCount}/${totalPublicPages}`}
                            </span>
                          </button>
                        </td>

                        {/* Status (Ativo / Desativado) com toggle rápido */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleToggleActiveClick(u)}
                            disabled={isTogglingStatus}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] rounded-sm border font-medium transition cursor-pointer ${
                              isActive
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                                : 'bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/25'
                            } disabled:opacity-50`}
                            title={
                              isActive
                                ? 'Clique para desativar o usuário'
                                : 'Clique para reativar o usuário'
                            }
                          >
                            {isTogglingStatus ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : isActive ? (
                              <Power className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <PowerOff className="w-3 h-3 text-rose-400" />
                            )}
                            <span>{isActive ? 'Ativo' : 'Inativo'}</span>
                          </button>
                        </td>

                        {/* Ações: Editar dados / Excluir */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(u)}
                              className="px-2.5 py-1 text-[11px] text-[#dfba8f] hover:text-white bg-[#151e2a] hover:bg-[#1f2b3b] border border-[#c2996b]/30 rounded-sm transition cursor-pointer"
                              title="Editar nome ou alterar senha"
                            >
                              Editar
                            </button>

                            {!isSelf && !isSuperAccount && (
                              <button
                                type="button"
                                onClick={() => setUserToDelete(u)}
                                className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-sm transition cursor-pointer"
                                title="Excluir cadastro"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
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

        {/* ========================================================= */}
        {/* MODAL DE PÁGINAS COM INTERRUPTORES (AUTO-SAVE IMEDIATO)  */}
        {/* ========================================================= */}
        {pagesModalUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in-50">
            <div className="max-w-xl w-full bg-[#0d1117] border border-[#c2996b]/50 rounded-sm p-6 text-white space-y-5 shadow-2xl relative max-h-[90vh] flex flex-col">
              {/* Topo do Modal */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-4 shrink-0">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-[#c2996b]/20 text-[#dfba8f] rounded-sm">
                      <LayoutGrid className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                        Páginas Permitidas
                      </h3>
                      <p className="text-xs text-slate-400">
                        Usuário:{' '}
                        <strong className="text-white">
                          {pagesModalUser.name || pagesModalUser.email}
                        </strong>{' '}
                        ({pagesModalUser.email})
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPagesModalUser(null)}
                  className="text-slate-400 hover:text-white p-1 rounded-sm hover:bg-slate-800 transition cursor-pointer"
                  title="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Banner Informativo Auto-save */}
              <div className="p-3 bg-[#151e2a] border border-[#c2996b]/30 rounded-sm text-[11px] text-slate-300 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>
                    <strong>Auto-save ativado:</strong> Cada interruptor salva imediatamente no
                    banco de dados ao ser alternado, sem necessidade de botão salvar.
                  </span>
                </div>
              </div>

              {/* Botões de Ação Rápida */}
              {!checkIsSuperuser(pagesModalUser.email, pagesModalUser.is_superuser) && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3 shrink-0">
                  <span className="text-[11px] text-slate-400">Ações em lote:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={bulkSavingPages}
                      onClick={() => handleApplyAllPages(true)}
                      className="px-2.5 py-1 text-[11px] text-slate-300 hover:text-white bg-[#151e2a] hover:bg-[#1f2b3b] border border-slate-700/80 rounded-sm transition cursor-pointer disabled:opacity-50"
                    >
                      Liberar Todas
                    </button>
                    <button
                      type="button"
                      disabled={bulkSavingPages}
                      onClick={() => handleApplyAllPages(false)}
                      className="px-2.5 py-1 text-[11px] text-slate-400 hover:text-rose-300 bg-[#151e2a] hover:bg-rose-500/10 border border-slate-700/80 rounded-sm transition cursor-pointer disabled:opacity-50"
                    >
                      Bloquear Todas
                    </button>
                    <button
                      type="button"
                      disabled={bulkSavingPages}
                      onClick={handleResetPagesToLevelDefault}
                      className="px-2.5 py-1 text-[11px] text-[#dfba8f] hover:text-white bg-[#151e2a] hover:bg-[#1f2b3b] border border-[#c2996b]/30 rounded-sm transition cursor-pointer disabled:opacity-50"
                      title="Restaura os padrões de visualização recomendados para o nível deste usuário"
                    >
                      Padrão Nível {pagesModalUser.access_level}
                    </button>
                  </div>
                </div>
              )}

              {/* Lista de Módulos com Switches */}
              <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
                {checkIsSuperuser(pagesModalUser.email, pagesModalUser.is_superuser) ? (
                  <div className="p-5 bg-amber-500/10 border border-amber-500/30 rounded-sm text-xs text-amber-200 space-y-2 text-center">
                    <Crown className="w-8 h-8 text-amber-400 mx-auto" />
                    <div className="font-semibold text-amber-300 text-sm">
                      Superusuário Irrestrito
                    </div>
                    <p className="text-[11px] leading-relaxed max-w-md mx-auto">
                      Esta conta possui privilégio máximo de Superuser no banco de dados. Ela possui
                      acesso a 100% das páginas e funções administrativas por padrão de segurança e
                      não pode ser restrita.
                    </p>
                  </div>
                ) : (
                  APP_MODULES.filter((m) => !m.superuserOnly).map((module) => {
                    const isGranted = hasModuleAccess(module.key, pagesModalUser)
                    const isSavingThis = savingModuleKey === module.key

                    return (
                      <div
                        key={module.key}
                        onClick={() => !isSavingThis && handleTogglePagePermission(module.key)}
                        className={`p-3 rounded-sm border transition flex items-center justify-between gap-4 cursor-pointer select-none ${
                          isGranted
                            ? 'bg-[#151e2a] border-[#c2996b]/40 hover:border-[#c2996b]'
                            : 'bg-[#0a0f16] border-slate-800 hover:border-slate-700 opacity-60'
                        }`}
                      >
                        <div className="space-y-0.5 flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-white">{module.label}</span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {module.path}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">
                            {module.description}
                          </p>
                        </div>

                        {/* INTERRUPTOR (SWITCH TOGGLE) */}
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wider ${
                              isGranted ? 'text-emerald-400' : 'text-slate-500'
                            }`}
                          >
                            {isGranted ? 'Ativado' : 'Desativado'}
                          </span>

                          <button
                            type="button"
                            aria-label={`Alternar ${module.label}`}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                              isGranted ? 'bg-[#c2996b]' : 'bg-slate-800 border border-slate-700'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                isGranted ? 'translate-x-6' : 'translate-x-1'
                              } flex items-center justify-center`}
                            >
                              {isSavingThis && (
                                <Loader2 className="w-2.5 h-2.5 text-[#0d1117] animate-spin" />
                              )}
                            </span>
                          </button>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Rodapé do Modal */}
              <div className="border-t border-slate-800 pt-3 flex items-center justify-between text-xs shrink-0">
                <span className="text-[11px] text-slate-500">
                  Alterações salvas automaticamente na nuvem.
                </span>
                <button
                  type="button"
                  onClick={() => setPagesModalUser(null)}
                  className="px-4 py-1.5 text-xs font-medium text-slate-200 bg-[#151e2a] hover:bg-[#1f2b3b] border border-slate-700 rounded-sm transition cursor-pointer"
                >
                  Concluir / Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL DE CRIAÇÃO / EDIÇÃO DE DADOS BÁSICOS               */}
        {/* ========================================================= */}
        {formModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in-50">
            <div className="max-w-md w-full bg-[#0d1117] border border-[#c2996b]/40 rounded-sm p-6 text-white space-y-5 shadow-2xl relative">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#c2996b]" />
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    {editingUser ? 'Editar Usuário' : 'Novo Usuário do Sistema'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="text-slate-400 hover:text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveForm} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Carlos Eduardo de Oliveira"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                    E-mail de Acesso *
                  </label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(editingUser)}
                    placeholder="colaborador@aureaengenhariaconsultiva.com.br"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b] disabled:opacity-60"
                  />
                  {editingUser && (
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      O e-mail é a chave de login e não pode ser editado.
                    </span>
                  )}
                </div>

                {!selectedRequestId && <div>
                  <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                    {editingUser ? 'Nova Senha (deixe em branco para manter)' : 'Senha Inicial'}
                  </label>
                  <input
                    type="password"
                    required={!editingUser && !selectedRequestId}
                    placeholder={editingUser ? 'Manter senha atual' : 'Defina uma senha inicial segura'}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]"
                  />
                </div>}

                {selectedRequestId && <div className="p-3 border border-[#c2996b]/30 bg-[#c2996b]/5 text-xs text-slate-300 leading-relaxed">
                  Uma senha temporária aleatória será criada. O usuário deverá clicar em <strong className="text-[#dfba8f]">Esqueci minha senha</strong> no primeiro acesso para definir a própria senha.
                </div>}

                <div>
                  <label className="block text-slate-300 font-medium uppercase tracking-wider mb-1">
                    Nível de Acesso Hierárquico
                  </label>
                  <select
                    value={formLevel}
                    onChange={(e) => setFormLevel(Number(e.target.value) as 1 | 2 | 3)}
                    className="w-full px-3 py-2 bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b]"
                  >
                    {(levels.length ? levels : [1, 2, 3].map((level) => ({ id: String(level), level, title: titleFor(level) })))
                      .filter((item) => item.level > 0)
                      .map((item) => <option key={item.level} value={item.level}>Nível {item.level} — {item.title}</option>)}
                  </select>
                </div>

                {/* Status Ativo */}
                <div className="pt-2 border-t border-slate-800">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formActive}
                      onChange={(e) => setFormActive(e.target.checked)}
                      className="rounded border-slate-700 bg-[#151e2a] text-[#c2996b] focus:ring-[#c2996b]"
                    />
                    <span className="text-slate-300 font-medium">
                      Conta ativa (permite login e uso do painel)
                    </span>
                  </label>
                </div>

                {/* Superuser Flag */}
                {isSuper && (
                  <div className="pt-2 border-t border-slate-800">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formIsSuperuser}
                        onChange={(e) => setFormIsSuperuser(e.target.checked)}
                        className="rounded border-slate-700 bg-[#151e2a] text-amber-500 focus:ring-amber-500"
                      />
                      <span className="text-amber-300 font-medium flex items-center gap-1">
                        <Crown className="w-3.5 h-3.5 text-amber-400" /> Atribuir privilégio de
                        Superuser
                      </span>
                    </label>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setFormModalOpen(false)}
                    className="px-4 py-2 text-xs bg-[#151e2a] hover:bg-[#1f2b3b] text-slate-300 rounded-sm border border-slate-700 transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingForm}
                    className="px-4 py-2 text-xs font-semibold bg-[#c2996b] hover:bg-[#dfba8f] text-[#0d1117] rounded-sm transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow"
                  >
                    {savingForm && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{editingUser ? 'Salvar Alterações' : 'Criar Usuário'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL DE CONFIRMAÇÃO DE SEGURANÇA (AUTO-REBAIXAMENTO)     */}
        {/* ========================================================= */}
        {securityModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="max-w-md w-full bg-[#0d1117] border border-amber-500/40 rounded-sm p-6 text-white space-y-4 shadow-2xl">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                <div className="p-2 rounded-full bg-amber-500/10 text-amber-400">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    Confirmação de Segurança
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Você está alterando sua própria conta
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {securityModal.type === 'demote' ? (
                  <>
                    Você está prestes a rebaixar o privilégio da sua conta para o{' '}
                    <strong className="text-amber-400">Nível {securityModal.targetValue}</strong>.
                    Você perderá privilégios administrativos imediatos nesta sessão.
                  </>
                ) : (
                  <>
                    Você está prestes a <strong className="text-rose-400">desativar</strong> sua
                    própria conta de login. Você será desconectado e não poderá mais logar.
                  </>
                )}
              </p>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSecurityModal(null)}
                  className="px-4 py-2 text-xs bg-[#151e2a] hover:bg-[#1f2b3b] text-slate-300 rounded-sm border border-slate-700 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (securityModal.type === 'demote') {
                      executeLevelChange(securityModal.user, securityModal.targetValue, false)
                    } else {
                      executeToggleActive(securityModal.user, false)
                    }
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white rounded-sm shadow transition cursor-pointer"
                >
                  Confirmar Alteração
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO                          */}
        {/* ========================================================= */}
        {userToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="max-w-sm w-full bg-[#0d1117] border border-rose-500/40 rounded-sm p-6 text-white space-y-4 shadow-2xl">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                <div className="p-2 rounded-full bg-rose-500/10 text-rose-400">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    Excluir Usuário
                  </h3>
                  <p className="text-[11px] text-slate-400">Esta ação não poderá ser desfeita</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Tem certeza de que deseja excluir permanentemente o usuário{' '}
                <strong className="text-white">{userToDelete.name || userToDelete.email}</strong>?
              </p>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setUserToDelete(null)}
                  disabled={deleting}
                  className="px-4 py-2 text-xs bg-[#151e2a] hover:bg-[#1f2b3b] text-slate-300 rounded-sm border border-slate-700 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleDeleteUser}
                  disabled={deleting}
                  className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-sm shadow transition flex items-center gap-1.5 cursor-pointer"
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
