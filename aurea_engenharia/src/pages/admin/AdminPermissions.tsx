import { useEffect, useState } from 'react'
import {
  Check,
  CheckCircle2,
  Crown,
  LayoutGrid,
  Loader2,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  User,
  X,
} from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { getUsers, updateUserPermissions, type UserRecord } from '@/services/users'
import { getCurrentUser } from '@/services/auth'
import {
  APP_MODULES,
  AppModuleKey,
  checkIsSuperuser,
  hasModuleAccess,
} from '@/services/permissions'
import { useToast } from '@/hooks/use-toast'
import {
  getLevelDefaultPermissions,
  updateAccessLevelDefaultPermissions,
  useAccessLevels,
  type AccessLevelRecord,
} from '@/services/accessLevels'

export function AdminPermissions() {
  const { toast } = useToast()
  const currentUser = getCurrentUser()
  const { levels, setLevels, titleFor } = useAccessLevels(true)
  const [users, setUsers] = useState<UserRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null)
  const [savingKey, setSavingKey] = useState<string | null>(null)
  const [bulkSaving, setBulkSaving] = useState(false)
  const [selectedLevel, setSelectedLevel] = useState<AccessLevelRecord | null>(null)
  const [levelSavingKey, setLevelSavingKey] = useState<string | null>(null)

  useEffect(() => {
    const configurableLevel = levels.find((level) => level.level > 0)
    if (!selectedLevel && configurableLevel) setSelectedLevel(configurableLevel)
  }, [levels, selectedLevel])

  const handleToggleLevelDefault = async (modKey: AppModuleKey) => {
    if (!selectedLevel || selectedLevel.level === 0) return
    const defaults = { ...(selectedLevel.default_permissions || {}) }
    defaults[modKey] = !Boolean(defaults[modKey])
    setLevelSavingKey(modKey)
    try {
      const updated = await updateAccessLevelDefaultPermissions(selectedLevel.id, defaults)
      setSelectedLevel(updated)
      setLevels((items) => items.map((item) => item.id === updated.id ? updated : item))
      toast({ title: 'Padrão do nível salvo', description: 'Será aplicado automaticamente nas próximas liberações.' })
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Não foi possível salvar o padrão', description: err?.message || 'Verifique a coleção access_levels no PocketBase.' })
    } finally {
      setLevelSavingKey(null)
    }
  }

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const res = await getUsers(1, 150)
      setUsers(res.items)
      if (res.items.length > 0) {
        if (!selectedUser) {
          setSelectedUser(res.items[0])
        } else {
          const refreshed = res.items.find((u) => u.id === selectedUser.id)
          if (refreshed) setSelectedUser(refreshed)
        }
      }
    } catch (err) {
      console.error('Erro ao buscar lista de usuários:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao carregar usuários',
        description: 'Não foi possível carregar a lista de usuários para permissões.',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const selectUser = (u: UserRecord) => {
    setSelectedUser(u)
  }

  // AUTO-SAVE IMEDIATO AO CLICAR NO INTERRUPTOR
  const handleToggleModule = async (modKey: AppModuleKey) => {
    if (!selectedUser) return
    if (checkIsSuperuser(selectedUser.email, selectedUser.is_superuser)) {
      toast({
        title: 'Superusuário',
        description: 'O Superuser possui acesso irrestrito garantido a todas as páginas.',
      })
      return
    }

    const currentAccess = hasModuleAccess(modKey, selectedUser)
    const newAccess = !currentAccess

    // Atualiza otimista no estado do usuário
    const currentPerms = { ...(selectedUser.permissions || {}) }
    currentPerms[modKey] = newAccess

    const optimisticUser: UserRecord = {
      ...selectedUser,
      permissions: currentPerms,
    }
    setSelectedUser(optimisticUser)
    setUsers((prev) => prev.map((u) => (u.id === optimisticUser.id ? optimisticUser : u)))
    setSavingKey(modKey)

    try {
      const updated = await updateUserPermissions(selectedUser.id, currentPerms)
      setSelectedUser(updated)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))

      const modDef = APP_MODULES.find((m) => m.key === modKey)
      toast({
        title: 'Permissão salva no banco',
        description: `Página "${modDef?.label || modKey}": ${
          newAccess ? 'Liberada' : 'Bloqueada'
        }.`,
        duration: 2500,
      })
    } catch (err) {
      console.error('Erro ao salvar permissão:', err)
      fetchUsers()
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar permissão',
        description: 'Não foi possível gravar a permissão no banco.',
      })
    } finally {
      setSavingKey(null)
    }
  }

  // Ações em lote com auto-save
  const handleGrantAll = async () => {
    if (!selectedUser) return
    if (checkIsSuperuser(selectedUser.email, selectedUser.is_superuser)) return

    setBulkSaving(true)
    const allPerms: Record<string, boolean> = {}
    APP_MODULES.forEach((m) => {
      if (!m.superuserOnly) allPerms[m.key] = true
    })

    try {
      const updated = await updateUserPermissions(selectedUser.id, allPerms)
      setSelectedUser(updated)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      toast({
        title: 'Todas as páginas liberadas!',
        description: `Permissões salvas no banco para ${updated.name || updated.email}.`,
      })
    } catch (err) {
      console.error('Erro ao atualizar permissões:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar permissões',
        description: 'Falha ao atualizar o lote de páginas.',
      })
    } finally {
      setBulkSaving(false)
    }
  }

  const handleRevokeAll = async () => {
    if (!selectedUser) return
    if (checkIsSuperuser(selectedUser.email, selectedUser.is_superuser)) return

    setBulkSaving(true)
    const noPerms: Record<string, boolean> = {}
    APP_MODULES.forEach((m) => {
      if (!m.superuserOnly) noPerms[m.key] = false
    })

    try {
      const updated = await updateUserPermissions(selectedUser.id, noPerms)
      setSelectedUser(updated)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      toast({
        title: 'Acessos revogados',
        description: `Todas as páginas opcionais foram desativadas para ${
          updated.name || updated.email
        }.`,
      })
    } catch (err) {
      console.error('Erro ao revogar permissões:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar',
        description: 'Falha ao gravar alterações no banco.',
      })
    } finally {
      setBulkSaving(false)
    }
  }

  const handleResetToDefault = async () => {
    if (!selectedUser) return
    if (checkIsSuperuser(selectedUser.email, selectedUser.is_superuser)) return

    setBulkSaving(true)
    const resetPerms = await getLevelDefaultPermissions(selectedUser.access_level)

    try {
      const updated = await updateUserPermissions(selectedUser.id, resetPerms)
      setSelectedUser(updated)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      toast({
        title: 'Padrão do Nível restaurado',
        description: `Páginas ajustadas ao perfil padrão do Nível ${selectedUser.access_level}.`,
      })
    } catch (err) {
      console.error('Erro ao resetar permissões:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao restaurar padrão',
        description: 'Falha ao gravar no banco.',
      })
    } finally {
      setBulkSaving(false)
    }
  }

  const filteredUsers = users.filter((u) => {
    const term = searchTerm.toLowerCase()
    return (
      (u.name && u.name.toLowerCase().includes(term)) ||
      (u.email && u.email.toLowerCase().includes(term))
    )
  })

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-widest">
              <Crown className="w-4 h-4" />
              <span>Painel do Superuser</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-light text-white tracking-tight mt-1">
              Controle de Permissões por Página
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Visão geral de acesso granular de cada usuário. Todos os interruptores salvam
              automaticamente no banco (<strong>auto-save imediato</strong>).
            </p>
          </div>

          <button
            onClick={fetchUsers}
            disabled={loading}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-[#151e2a] hover:bg-[#1f2b3b] border border-slate-700/80 rounded-sm transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar dados</span>
          </button>
        </div>

        {/* Layout Grid: Lista de Usuários à esquerda e Switches à direita */}
        <section className="bg-[#0d1117] border border-[#c2996b]/35 rounded-sm overflow-hidden">
          <div className="p-4 border-b border-slate-800 bg-[#0a0f16] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#dfba8f] uppercase tracking-widest"><LayoutGrid className="w-4 h-4" />Padrões por nível</div>
              <p className="text-[11px] text-slate-400 mt-1">Define os acessos atribuídos automaticamente a novos usuários. Abaixo você pode criar exceções individuais.</p>
            </div>
            <select value={selectedLevel?.id || ''} onChange={(event) => setSelectedLevel(levels.find((level) => level.id === event.target.value) || null)} className="bg-[#151e2a] border border-slate-700 text-xs text-white px-3 py-2 rounded-sm focus:outline-none focus:border-amber-500">
              {levels.filter((level) => level.level > 0).map((level) => <option key={level.id} value={level.id}>{level.title} · Nível {level.level}</option>)}
            </select>
          </div>
          {selectedLevel ? <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {APP_MODULES.filter((module) => !module.superuserOnly).map((module) => {
              const allowed = Boolean(selectedLevel.default_permissions?.[module.key]); const saving = levelSavingKey === module.key
              return <button key={module.key} type="button" disabled={saving} onClick={() => handleToggleLevelDefault(module.key)} className={`text-left p-3 border rounded-sm transition disabled:opacity-60 ${allowed ? 'bg-emerald-500/10 border-emerald-500/40' : 'bg-[#0a0f16] border-slate-800 hover:border-slate-700'}`}>
                <div className="flex justify-between gap-2 items-center"><span className="text-xs font-medium text-white">{module.label}</span>{saving ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#dfba8f]" /> : allowed ? <Check className="w-4 h-4 text-emerald-400" /> : <X className="w-4 h-4 text-slate-600" />}</div>
                <span className={`block mt-1 text-[10px] ${allowed ? 'text-emerald-300' : 'text-slate-500'}`}>{allowed ? 'Liberado no padrão' : 'Não liberado'}</span>
              </button>
            })}
          </div> : <p className="p-4 text-xs text-slate-500">Crie a coleção access_levels no PocketBase e atualize esta página para configurar os padrões.</p>}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Coluna 1: Lista de Usuários */}
          <div className="lg:col-span-5 bg-[#0d1117] border border-slate-800 rounded-sm overflow-hidden">
            <div className="p-3.5 border-b border-slate-800 bg-[#0a0f16]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar usuário cadastrado..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="max-h-[580px] overflow-y-auto divide-y divide-slate-800/60">
              {loading ? (
                <div className="py-12 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                  <Loader2 className="w-5 h-5 text-amber-400 animate-spin" />
                  <span>Carregando usuários...</span>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  Nenhum usuário encontrado.
                </div>
              ) : (
                filteredUsers.map((u) => {
                  const isSelected = selectedUser?.id === u.id
                  const isSuper = checkIsSuperuser(u.email, u.is_superuser)

                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => selectUser(u)}
                      className={`w-full text-left p-3.5 flex items-center justify-between gap-3 transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#151e2a] border-l-2 border-amber-400'
                          : 'hover:bg-[#111923]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                            isSuper
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : u.access_level === 1
                                ? 'bg-[#c2996b]/20 text-[#dfba8f] border border-[#c2996b]/40'
                                : 'bg-slate-800 text-slate-300 border border-slate-700'
                          }`}
                        >
                          {isSuper ? (
                            <Crown className="w-3.5 h-3.5 text-amber-400" />
                          ) : (
                            u.name?.[0]?.toUpperCase() || u.email[0]?.toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-xs text-white truncate flex items-center gap-1.5">
                            <span>{u.name || 'Sem nome'}</span>
                            {isSuper && (
                              <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold uppercase">
                                Super
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{u.email}</div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`inline-block text-[10px] px-2 py-0.5 rounded font-medium ${
                            isSuper
                              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                              : u.access_level === 1
                                ? 'bg-[#c2996b]/15 text-[#dfba8f]'
                                : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {isSuper ? `${titleFor(0)} · Nível 0` : `${titleFor(u.access_level)} · Nível ${u.access_level}`}
                        </span>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </div>

          {/* Coluna 2: Detalhes e Switches com Auto-Save */}
          <div className="lg:col-span-7 bg-[#0d1117] border border-slate-800 rounded-sm p-6 space-y-6">
            {selectedUser ? (
              <>
                {/* Cabeçalho do usuário selecionado */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
                        {selectedUser.name || 'Usuário sem nome'}
                      </h2>
                      {checkIsSuperuser(selectedUser.email, selectedUser.is_superuser) ? (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold flex items-center gap-1">
                          <Crown className="w-3 h-3" /> SUPERUSER
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#151e2a] text-[#dfba8f] border border-[#c2996b]/30 font-medium">
                          {titleFor(selectedUser.access_level)} · Nível {selectedUser.access_level}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 font-mono">{selectedUser.email}</p>
                  </div>

                  {!checkIsSuperuser(selectedUser.email, selectedUser.is_superuser) && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={bulkSaving}
                        onClick={handleGrantAll}
                        className="px-2.5 py-1 text-[11px] text-slate-300 hover:text-white bg-[#151e2a] hover:bg-[#1f2b3b] border border-slate-700/80 rounded-sm transition cursor-pointer disabled:opacity-50"
                      >
                        Liberar Todas
                      </button>
                      <button
                        type="button"
                        disabled={bulkSaving}
                        onClick={handleRevokeAll}
                        className="px-2.5 py-1 text-[11px] text-slate-400 hover:text-rose-300 bg-[#151e2a] hover:bg-rose-500/10 border border-slate-700/80 rounded-sm transition cursor-pointer disabled:opacity-50"
                      >
                        Bloquear Todas
                      </button>
                      <button
                        type="button"
                        disabled={bulkSaving}
                        onClick={handleResetToDefault}
                        className="px-2.5 py-1 text-[11px] text-[#dfba8f] hover:text-white bg-[#151e2a] hover:bg-[#1f2b3b] border border-[#c2996b]/30 rounded-sm transition cursor-pointer disabled:opacity-50"
                      >
                        Padrão do Nível
                      </button>
                    </div>
                  )}
                </div>

                {/* Banner de Auto-Save */}
                <div className="p-3 bg-[#151e2a] border border-[#c2996b]/30 rounded-sm text-[11px] text-slate-300 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>
                      <strong>Auto-Save ativado:</strong> Clique no interruptor de qualquer página
                      para salvar na hora.
                    </span>
                  </div>
                </div>

                {checkIsSuperuser(selectedUser.email, selectedUser.is_superuser) ? (
                  <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-sm text-xs text-amber-200 space-y-2">
                    <div className="font-semibold flex items-center gap-1.5 text-amber-300">
                      <Crown className="w-4 h-4" /> Acesso Irrestrito Nativo
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      Este usuário é o Superuser do sistema. Por definição de arquitetura, ele
                      possui acesso irrestrito e perpétuo a todas as telas do sistema.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-2.5">
                      {APP_MODULES.filter((m) => !m.superuserOnly).map((module) => {
                        const isGranted = hasModuleAccess(module.key, selectedUser)
                        const isSavingThis = savingKey === module.key
                        const isLevelDefault = selectedUser.access_level === 1
                          ? module.defaultLevel1
                          : selectedUser.access_level === 2
                            ? module.defaultLevel2
                            : module.defaultLevel3

                        return (
                          <div
                            key={module.key}
                            onClick={() => !isSavingThis && handleToggleModule(module.key)}
                            className={`p-3.5 rounded-sm border transition flex items-center justify-between gap-4 cursor-pointer select-none ${
                              isGranted
                                ? 'bg-[#151e2a] border-[#c2996b]/40 hover:border-[#c2996b]'
                                : 'bg-[#0a0f16] border-slate-800 hover:border-slate-700 opacity-60'
                            }`}
                          >
                            <div className="space-y-1 flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-white">
                                  {module.label}
                                </span>
                                <span className="text-[10px] font-mono text-slate-400">
                                  {module.path}
                                </span>
                                <span className={`text-[9px] px-1.5 py-0.5 rounded ${isLevelDefault ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-800 text-slate-500'}`}>
                                  {isLevelDefault ? 'Padrão do nível' : 'Fora do padrão'}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 leading-normal truncate">
                                {module.description}
                              </p>
                            </div>

                            {/* Switch Toggle */}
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
                                  isGranted
                                    ? 'bg-[#c2996b]'
                                    : 'bg-slate-800 border border-slate-700'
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
                      })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="py-20 text-center text-xs text-slate-400">
                Selecione um usuário na coluna lateral para gerenciar suas permissões.
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
