import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

type UserRecord = { id: string; full_name: string; birth_date: string | null; email: string | null; access_status: 'pending' | 'approved' | 'rejected'; access_level: 0 | 10 | 20; created_at: string }
const levels: Record<number, string> = { 0: 'Superuser', 10: 'Administrador', 20: 'Moderador' }
const statuses: Record<string, string> = { pending: 'Pendente', approved: 'Liberado', rejected: 'Não liberado' }

export function UserManagement({ actorId, actorLevel }: { actorId: string; actorLevel: number }) {
  const [users, setUsers] = useState<UserRecord[]>([])
  const [filter, setFilter] = useState('pending')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<UserRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const load = useCallback(async () => {
    if (!supabase) { setError('Supabase não configurado.'); setLoading(false); return }
    setLoading(true)
    const { data, error: failure } = await supabase.rpc('admin_list_users')
    setLoading(false)
    if (failure) { setError('Não foi possível carregar os cadastros. Confirme a permissão e a configuração no Supabase.'); return }
    setError(''); setUsers(data || [])
  }, [])
  useEffect(() => { void load() }, [load])
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || !editing || !editing.birth_date) return
    setSaving(true); setError(''); setSuccess('')
    const { error: failure } = await supabase.rpc('admin_update_user', { target_id: editing.id, new_name: editing.full_name.trim(), new_birth_date: editing.birth_date, new_status: editing.access_status, new_level: editing.access_level })
    setSaving(false)
    if (failure) { setError(failure.message); return }
    setEditing(null); setSuccess('Cadastro atualizado.'); await load()
  }
  const visible = users.filter((item) => (filter === 'all' || item.access_status === filter) && `${item.full_name} ${item.email || ''}`.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR')))
  return <section><header className="page-heading"><div><p className="eyebrow">Administração</p><h1>Liberação de acessos</h1><p>Revise as solicitações enviadas e mantenha os dados e níveis dos usuários.</p></div></header>{error && <p className="calendar-error" role="alert">{error}</p>}{success && <p className="access-success" role="status">{success}</p>}<section className="service-toolbar"><label className="service-search"><span>⌕</span><input aria-label="Buscar por nome ou e-mail" placeholder="Buscar por nome ou e-mail" value={search} onChange={(event) => setSearch(event.target.value)} /></label><select aria-label="Filtrar por situação" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="pending">Pendentes</option><option value="approved">Liberados</option><option value="rejected">Não liberados</option><option value="all">Todos</option></select></section><div className="table-card"><table><thead><tr><th>Nome</th><th>E-mail Google</th><th>Solicitado em</th><th>Situação</th><th>Nível</th><th>Ação</th></tr></thead><tbody>{loading ? <tr><td className="empty-cell" colSpan={6}>Carregando…</td></tr> : visible.length ? visible.map((item) => <tr key={item.id}><td>{item.full_name}</td><td>{item.email || '—'}</td><td>{new Date(item.created_at).toLocaleDateString('pt-BR')}</td><td>{statuses[item.access_status]}</td><td>{item.access_level} — {levels[item.access_level]}</td><td><button className="table-action edit" onClick={() => { setError(''); setSuccess(''); setEditing(item) }}>Revisar / editar</button></td></tr>) : <tr><td className="empty-cell" colSpan={6}>Nenhum cadastro encontrado.</td></tr>}</tbody></table></div>{editing && <div className="quick-dialog-backdrop"><section className="quick-dialog" role="dialog" aria-modal="true" aria-labelledby="user-dialog-title"><header><div><h2 id="user-dialog-title">Revisar cadastro</h2><p>{editing.email || 'E-mail indisponível'} · O e-mail é administrado pela conta Google.</p></div><button type="button" className="dialog-close" aria-label="Fechar" onClick={() => setEditing(null)}>×</button></header><form onSubmit={save}><div className="form-grid"><label className="field">Nome completo<input required minLength={3} value={editing.full_name} onChange={(event) => setEditing({ ...editing, full_name: event.target.value })} /></label><label className="field">Data de nascimento<input required type="date" value={editing.birth_date || ''} onChange={(event) => setEditing({ ...editing, birth_date: event.target.value })} /></label><label className="field">Situação<select value={editing.access_status} disabled={editing.id === actorId} onChange={(event) => setEditing({ ...editing, access_status: event.target.value as UserRecord['access_status'] })}><option value="pending">Pendente</option><option value="approved">Liberado</option><option value="rejected">Não liberado</option></select></label><label className="field">Nível<select value={editing.access_level} disabled={editing.id === actorId || (actorLevel > 0 && editing.access_level === 0)} onChange={(event) => setEditing({ ...editing, access_level: Number(event.target.value) as UserRecord['access_level'] })}>{actorLevel === 0 && <option value="0">0 — Superuser</option>}<option value="10">10 — Administrador</option><option value="20">20 — Moderador</option></select></label></div>{editing.id === actorId && <p className="helper-text">Para evitar bloqueio, sua própria liberação e nível não podem ser alterados aqui.</p>}{actorLevel > 0 && editing.access_level === 0 && <p className="helper-text">Somente um superuser pode editar esse cadastro.</p>}{error && <p className="login-error" role="alert">{error}</p>}<div className="form-actions"><button type="button" className="secondary-action" onClick={() => setEditing(null)}>Cancelar</button><button className="primary-action" disabled={saving || (actorLevel > 0 && editing.access_level === 0)}>{saving ? 'Salvando…' : 'Salvar alterações'}</button></div></form></section></div>}</section>
}
