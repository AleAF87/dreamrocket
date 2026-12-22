import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { BellaGiApplicationServiceType, Client, ClientOwnedBusiness, Company, CustomerOrganization, Service, ServiceStatus } from '../types'
import { ServiceModule } from './ServiceModule'
import { BellaGiApplicationSettings } from './BellaGiApplicationSettings'
import { CalendarPage } from './CalendarPage'
import { UserManagement } from './UserManagement'
import { supabase } from '../lib/supabase'
import { companies as workspaceCompanies } from '../data/companies'
import { SiFacebook, SiGoogle, SiInstagram, SiPinterest, SiThreads, SiTiktok, SiWhatsapp, SiX, SiYoutube } from '@icons-pack/react-simple-icons'

type Props = {
  company: Company
  actor: { id: string; level: number } | null
  route: string
  clients: Client[]
  clientBusinesses: ClientOwnedBusiness[]
  clientsLoaded: boolean
  organizations: CustomerOrganization[]
  services: Service[]
  bellaGiApplicationTypes: BellaGiApplicationServiceType[]
  onNavigate: (path: string) => void
  onSignOut: () => void
  onCreateClient: (client: Omit<Client, 'id'>) => Promise<Client>
  onUpdateClient: (id: string, client: Omit<Client, 'id'>) => Promise<void>
  onArchiveClient: (id: string, archived: boolean) => Promise<void>
  onSaveClientBusiness: (business: ClientOwnedBusiness) => Promise<ClientOwnedBusiness>
  onArchiveClientBusiness: (id: string, archived: boolean) => Promise<void>
  onCreateOrganization: (organization: Omit<CustomerOrganization, 'id' | 'companyId'>) => CustomerOrganization
  onCreateService: (service: Omit<Service, 'id' | 'companyId' | 'createdAt'>) => void
  onUpdateService: (id: string, patch: Partial<Service>) => void
  onCreateBellaGiApplicationType: (name: string, supplier: string) => void
  onArchiveBellaGiApplicationType: (id: string) => void
  onRestoreBellaGiApplicationType: (id: string) => void
  onSaveBellaGiAreaValues: (typeId: string, name: string, areaValues: Record<string, string>, areaCapacities: Record<string, string>, supplier: string) => void
}

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const phoneDigits = (value: string) => value.replace(/\D/g, '').slice(0, 11)
const cpfDigits = (value: string) => value.replace(/\D/g, '').slice(0, 11)
const maskCpf = (value: string) => cpfDigits(value).replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1-$2')
const maskPhone = (value: string) => { const clean = phoneDigits(value); if (clean.length <= 2) return clean; const area = clean.slice(0, 2); const number = clean.slice(2); if (number.length <= 4) return `(${area}) ${number}`; const split = number.length > 8 ? 5 : 4; return `(${area}) ${number.slice(0, split)}-${number.slice(split)}` }
const maskBusinessCnpj = (value: string) => value.replace(/\D/g, '').slice(0, 14).replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2')
const links = [['inicio', 'Visão geral', ''], ['agenda', 'Agenda semanal', '/agenda'], ['empresas', 'Empresas', '/empresas'], ['clientes', 'Clientes', '/clientes'], ['servicos', 'Serviços', '/servicos'], ['financeiro', 'Financeiro', '/financeiro']] as const

export function CompanyWorkspace(props: Props) {
  const active = props.route.split('/').filter(Boolean)[0] || 'inicio'
  const root = `/empresa/${props.company.id}`
  return <main className="dashboard-page" style={{ '--accent': props.company.accent, '--accent-soft': props.company.accentSoft } as CSSProperties}>
    <aside className="sidebar">
      <button className="brand-button" onClick={() => props.onNavigate('/')}><span className="sidebar-logo"><img src={props.company.logo} alt="" /></span><span><strong>{props.company.shortName}</strong><small>{props.company.businessFocus}</small></span></button>
      <nav aria-label="Navegação principal">{links.map(([key, label, suffix]) => <a key={key} className={active === key ? 'active' : ''} href={`#${root}${suffix}`}>{label}</a>)}{props.company.id === 'bellagi' && <a className={active === 'aplicacoes' ? 'active' : ''} href={`#${root}/aplicacoes`}>Aplicações e valores</a>}{props.actor && props.actor.level <= 10 && <a className={active === 'acessos' ? 'active' : ''} href={`#${root}/acessos`}>Liberação de acessos</a>}</nav>
      <button className="switch-company" onClick={() => props.onNavigate('/')}>⇄ Trocar empresa</button>
      <button className="signout-company" onClick={props.onSignOut}>Sair da conta</button>
    </aside>
    <section className="workspace-content">
      {active === 'inicio' && <Dashboard {...props} />}
      {active === 'agenda' && <CalendarPage />}
      {active === 'acessos' && (props.actor && props.actor.level <= 10 ? <UserManagement actorId={props.actor.id} actorLevel={props.actor.level} /> : <p>Você não tem permissão para acessar esta página.</p>)}
      {active === 'empresas' && <Organizations {...props} />}
      {active === 'clientes' && <Clients {...props} />}
      {active === 'servicos' && <ServiceModule {...props} />}
      {active === 'financeiro' && <Finance {...props} />}
      {active === 'aplicacoes' && props.company.id === 'bellagi' && <BellaGiApplicationSettings applicationTypes={props.bellaGiApplicationTypes} onCreate={props.onCreateBellaGiApplicationType} onArchive={props.onArchiveBellaGiApplicationType} onRestore={props.onRestoreBellaGiApplicationType} onSaveAreaValues={props.onSaveBellaGiAreaValues} />}
    </section>
  </main>
}

function Header({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <header className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{action}</header>
}

function Dashboard({ company, clients, services, onNavigate }: Props) {
  const own = services.filter((service) => service.companyId === company.id && !service.isDraft)
  const approved = own.filter((service) => service.status === 'aprovado').reduce((sum, service) => sum + service.value, 0)
  const quoted = own.filter((service) => service.status === 'orcamento').reduce((sum, service) => sum + service.value, 0)
  const metrics = [['Aprovado', money.format(approved), 'Serviços com aprovação.'], ['Em orçamento', money.format(quoted), 'Aguardando retorno.'], ['Serviços cadastrados', String(own.length), 'Registros desta empresa.'], ['Clientes na base', String(clients.length), 'Base compartilhada.']]
  return <><Header eyebrow="Visão geral" title={`Painel ${company.shortName}`} description="Indicadores exclusivos desta empresa. Clientes podem ser reaproveitados entre as empresas." action={<button className="primary-action" onClick={() => onNavigate(`/empresa/${company.id}/servicos/novo`)}>+ Novo serviço</button>} /><section className="metric-grid">{metrics.map(([label, value, note]) => <article className="metric-card" key={label}><p>{label}</p><strong>{value}</strong><small>{note}</small></article>)}</section><section className="dashboard-bottom"><article className="focus-card"><p className="eyebrow">Estrutura padrão</p><h2>Cadastros e serviços usam a mesma base nas três empresas.</h2><p>Apenas regras e campos específicos entram como módulos próprios, sem duplicar as telas comuns.</p><button onClick={() => onNavigate(`/empresa/${company.id}/clientes`)}>Abrir clientes</button></article><Recent own={own} /></section></>
}

function Recent({ own }: { own: Service[] }) { return <article className="activity-card"><div className="section-heading"><div><p className="eyebrow">Atividade recente</p><h2>Serviços desta empresa</h2></div><span className="status-dot">{own.length} registro(s)</span></div>{own.length ? <ul className="compact-list">{own.slice(-4).reverse().map((service) => <li key={service.id}><span><strong>{service.title || 'Serviço'}</strong><small>{service.clientName || 'Sem cliente definido'}</small></span><Badge status={service.status} /></li>)}</ul> : <p className="empty-state">Nenhum serviço cadastrado até o momento.</p>}</article> }

function Organizations(props: Props) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived'>('active')
  const [archiveTarget, setArchiveTarget] = useState<ClientOwnedBusiness | null>(null)
  const [archiveWord, setArchiveWord] = useState('')
  const [archiveError, setArchiveError] = useState('')
  const [archiving, setArchiving] = useState(false)
  const creating = props.route.endsWith('/novo')
  const editId = props.route.match(/\/editar\/([^/]+)/)?.[1]
  const editing = editId ? props.clientBusinesses.find((business) => business.id === editId) : undefined
  if (creating || editId) return <ClientBusinessForm key={editing?.id || 'new-business'} company={props.company} clients={props.clients} business={editing} save={props.onSaveClientBusiness} cancel={() => props.onNavigate(`/empresa/${props.company.id}/empresas`)} />
  const normalized = query.trim().toLocaleLowerCase()
  const rows = props.clientBusinesses.filter((business) => (statusFilter === 'archived' ? business.archived : !business.archived)).filter((business) => {
    const ownerNames = business.ownerClientIds.map((id) => props.clients.find((client) => client.id === id)?.name || '').join(' ')
    const responsible = workspaceCompanies.find((item) => item.id === business.registeredByCompanyId)?.name || ''
    return !normalized || [business.name, business.legalName, business.document, business.contact, ownerNames, responsible].some((value) => value.toLocaleLowerCase().includes(normalized))
  })
  const confirmArchive = async () => {
    if (!archiveTarget || archiveWord.trim() !== 'ARQUIVAR' || archiving) return
    setArchiving(true); setArchiveError('')
    try { await props.onArchiveClientBusiness(archiveTarget.id, true); setArchiveTarget(null); setArchiveWord('') }
    catch (failure) { setArchiveError(failure instanceof Error ? failure.message : 'Não foi possível arquivar a empresa.') }
    finally { setArchiving(false) }
  }
  return <><Header eyebrow="Cadastros compartilhados" title="Empresas" description="Busque, edite, arquive e vincule cada empresa a um ou mais clientes. Os registros arquivados podem ser consultados pelo filtro." action={<button className="primary-action" onClick={() => props.onNavigate(`/empresa/${props.company.id}/empresas/novo`)}>+ Adicionar empresa</button>} /><div className="company-directory-toolbar"><label className="service-search company-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por empresa, CNPJ, contato ou cliente responsável..." /></label><select aria-label="Filtrar empresas" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'active' | 'archived')}><option value="active">Empresas ativas</option><option value="archived">Empresas arquivadas</option></select></div><Table headers={['Nome fantasia', 'CNPJ', 'Razão social', 'Clientes responsáveis', 'Cadastrada por', 'Ações']} rows={rows.map((business) => [business.name, business.document || '—', business.legalName || '—', business.ownerClientIds.map((id) => { const client = props.clients.find((item) => item.id === id); return client ? `${client.name} (${business.ownerRoles?.[id] || 'Proprietário(a)'})` : '' }).filter(Boolean).join(', ') || 'Nenhum cliente vinculado', workspaceCompanies.find((item) => item.id === business.registeredByCompanyId)?.name || 'DreamRocket Tech', <span className="company-row-actions"><button className="table-action edit" onClick={() => props.onNavigate(`/empresa/${props.company.id}/empresas/editar/${business.id}`)}>Editar</button>{business.archived ? <button className="table-action restore" onClick={() => void props.onArchiveClientBusiness(business.id, false)}>Restaurar</button> : <button className="table-action archive" onClick={() => { setArchiveTarget(business); setArchiveWord(''); setArchiveError('') }}>Arquivar</button>}</span>])} empty={normalized ? 'Nenhuma empresa corresponde à busca.' : statusFilter === 'archived' ? 'Nenhuma empresa arquivada.' : 'Nenhuma empresa cadastrada.'} />{archiveTarget && <div className="quick-dialog-backdrop" role="presentation" onMouseDown={() => !archiving && setArchiveTarget(null)}><section className="quick-dialog archive-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="archive-confirm-title" onMouseDown={(event) => event.stopPropagation()}><header><div><p className="eyebrow">Confirmar arquivamento</p><h2 id="archive-confirm-title">Arquivar {archiveTarget.name}?</h2><p>A empresa sairá da lista ativa. Você poderá encontrá-la no filtro de arquivadas e restaurá-la depois.</p></div><button type="button" className="dialog-close" aria-label="Fechar" disabled={archiving} onClick={() => setArchiveTarget(null)}>×</button></header><label className="field"><span>Digite <strong>ARQUIVAR</strong> para confirmar</span><input autoFocus value={archiveWord} onChange={(event) => setArchiveWord(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void confirmArchive() } }} /></label>{archiveError && <p className="dialog-error" role="alert">{archiveError}</p>}<div className="form-actions"><button type="button" className="secondary-action" disabled={archiving} onClick={() => setArchiveTarget(null)}>Cancelar</button><button type="button" className="danger-action" disabled={archiveWord.trim() !== 'ARQUIVAR' || archiving} onClick={() => void confirmArchive()}>{archiving ? 'Arquivando…' : 'Confirmar arquivamento'}</button></div></section></div>}</>
}

function ClientBusinessForm({ company, clients, business, save, cancel }: { company: Company; clients: Client[]; business?: ClientOwnedBusiness; save: (business: ClientOwnedBusiness) => Promise<ClientOwnedBusiness>; cancel: () => void }) {
  const [name, setName] = useState(business?.name || '')
  const [document, setDocument] = useState(business?.document || '')
  const [legalName, setLegalName] = useState(business?.legalName || '')
  const [contact, setContact] = useState(business?.contact || '')
  const [ownerIds, setOwnerIds] = useState<string[]>(business?.ownerClientIds || [])
  const [ownerRoles, setOwnerRoles] = useState<Record<string, string>>(business?.ownerRoles || {})
  const [ownerSearch, setOwnerSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const normalizedOwnerSearch = ownerSearch.trim().toLocaleLowerCase()
  const ownerMatches = normalizedOwnerSearch ? clients.filter((client) => !ownerIds.includes(client.id) && [client.name, client.document, client.email, client.phone].some((value) => (value || '').toLocaleLowerCase().includes(normalizedOwnerSearch))) : []
  const roles = ['Sócio(a)', 'Proprietário(a)', 'Administrador(a)', 'Diretor(a)', 'Gerente', 'Financeiro', 'Marketing', 'Funcionário(a)', 'Outro']
  const addOwner = (id: string) => { setOwnerIds((current) => [...current, id]); setOwnerRoles((current) => ({ ...current, [id]: current[id] || 'Proprietário(a)' })); setOwnerSearch('') }
  const removeOwner = (id: string) => { setOwnerIds((current) => current.filter((item) => item !== id)); setOwnerRoles((current) => { const next = { ...current }; delete next[id]; return next }) }
  return <form className="standard-form business-form" onSubmit={async (event) => { event.preventDefault(); if (!name.trim()) return; setSaving(true); setError(''); try { await save({ id: business?.id || crypto.randomUUID(), name: name.trim(), document: document.trim(), legalName: legalName.trim(), contact: contact.trim(), archived: business?.archived || false, registeredByCompanyId: business?.registeredByCompanyId || company.id, ownerClientIds: ownerIds, ownerRoles, accounts: business?.accounts || {}, passwords: business?.passwords || {}, site: business?.site || '', platform: business?.platform || '', otherAccounts: business?.otherAccounts || '', notes: business?.notes || '' }); cancel() } catch (failure) { setError(failure instanceof Error ? failure.message : 'Não foi possível salvar a empresa.') } finally { setSaving(false) } }}><Header eyebrow={business ? 'Editar empresa' : 'Nova empresa'} title={business ? 'Editar empresa' : 'Cadastrar empresa'} description="Os dados seguem os campos de empresa usados na seção inicial do cadastro de serviços." /><section className="form-card"><header><span>1</span><div><h2>Identificação da empresa</h2><p>Nome fantasia, documento, razão social e contato.</p></div></header><div className="form-grid"><Field label="Nome fantasia *"><input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Alfa Soluções" /></Field><Field label="CNPJ"><input value={document} onChange={(event) => setDocument(maskBusinessCnpj(event.target.value))} placeholder="00.000.000/0000-00" inputMode="numeric" /></Field><Field label="Razão social"><input value={legalName} onChange={(event) => setLegalName(event.target.value)} placeholder="Nome empresarial" /></Field><Field label="Contato"><input value={contact} onChange={(event) => setContact(event.target.value)} placeholder="Telefone ou e-mail" /></Field></div></section><section className="form-card"><header><span>2</span><div><h2>Clientes responsáveis (opcional)</h2><p>Busque clientes cadastrados e defina a função de cada responsável nesta empresa.</p></div></header><div className="owner-search-wrap"><Field label="Buscar por CPF, nome completo, e-mail ou telefone"><input value={ownerSearch} onChange={(event) => setOwnerSearch(event.target.value)} placeholder="Digite para buscar um cliente..." autoComplete="off" /></Field>{ownerMatches.length > 0 && <ul className="owner-search-results">{ownerMatches.slice(0, 8).map((client) => <li key={client.id}><button type="button" onClick={() => addOwner(client.id)}><strong>{client.name}</strong><small>{[client.document, client.email, client.phone].filter(Boolean).join(' · ')}</small></button></li>)}</ul>}{normalizedOwnerSearch && ownerMatches.length === 0 && <p className="helper-text">Nenhum cliente disponível encontrado com esses dados.</p>}</div>{ownerIds.length ? <ul className="business-owner-list">{ownerIds.map((id) => { const client = clients.find((item) => item.id === id); if (!client) return null; return <li key={id}><div className="business-owner-identity"><strong>{client.name}</strong><small>{[client.document, client.email, client.phone].filter(Boolean).join(' · ') || 'Sem outros dados cadastrados'}</small></div><label className="owner-role-field"><span>Função na empresa</span><select value={ownerRoles[id] || 'Proprietário(a)'} onChange={(event) => setOwnerRoles((current) => ({ ...current, [id]: event.target.value }))}>{roles.map((role) => <option key={role}>{role}</option>)}</select></label><button type="button" className="table-action archive" onClick={() => removeOwner(id)} aria-label={`Remover ${client.name} dos responsáveis`}>Remover</button></li> })}</ul> : <p className="empty-state owner-empty">Nenhum responsável adicionado. A empresa pode ser cadastrada sem vínculo.</p>}</section>{error && <p className="dialog-error" role="alert">{error}</p>}<Actions cancel={cancel} label={saving ? 'Salvando…' : business ? 'Salvar alterações' : 'Cadastrar empresa'} disabled={saving} /></form>
}
function Clients(props: Props) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived'>('active')
  const [archiveTarget, setArchiveTarget] = useState<Client | null>(null)
  const [archiveWord, setArchiveWord] = useState('')
  const [archiveError, setArchiveError] = useState('')
  const [archiving, setArchiving] = useState(false)
  const creating = props.route.includes('/novo')
  const editId = props.route.match(/\/editar\/([^/]+)/)?.[1]
  if (creating || editId) { const existing = props.clients.find((client) => client.id === editId); return <ClientForm key={existing?.id || 'new-client'} company={props.company} client={existing} businesses={props.clientBusinesses} save={async (data) => { if (existing) await props.onUpdateClient(existing.id, data); else await props.onCreateClient(data); props.onNavigate(`/empresa/${props.company.id}/clientes`) }} cancel={() => props.onNavigate(`/empresa/${props.company.id}/clientes`)} /> }
  const normalizedQuery = query.trim().toLocaleLowerCase()
  const visibleClients = props.clients.filter((client) => statusFilter === 'archived' ? client.archived : !client.archived).filter((client) => !normalizedQuery || [client.name, client.document, client.phone, client.email].some((value) => (value || '').toLocaleLowerCase().includes(normalizedQuery)))
  const confirmArchive = async () => { if (!archiveTarget || archiveWord.trim() !== 'ARQUIVAR' || archiving) return; setArchiving(true); setArchiveError(''); try { await props.onArchiveClient(archiveTarget.id, true); setArchiveTarget(null); setArchiveWord('') } catch (failure) { setArchiveError(failure instanceof Error ? failure.message : 'Não foi possível arquivar o cliente.') } finally { setArchiving(false) } }
  return <><Header eyebrow="Base compartilhada" title="Clientes" description="Um cliente pode ser usado nas três empresas, sem repetir o cadastro ou perder o histórico consolidado." action={<button className="primary-action" onClick={() => props.onNavigate(`/empresa/${props.company.id}/clientes/novo`)}>+ Cadastrar cliente</button>} /><div className="company-directory-toolbar"><label className="service-search company-search"><span>⌕</span><input aria-label="Buscar clientes" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nome, CPF, telefone ou e-mail..." /></label><select aria-label="Filtrar clientes" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'active' | 'archived')}><option value="active">Clientes ativos</option><option value="archived">Clientes arquivados</option></select></div>{!props.clientsLoaded ? <p className="empty-state">Carregando clientes…</p> : <Table headers={['Cliente', 'Empresa', 'Identificação', 'WhatsApp', 'E-mail', 'Situação', 'Ações']} rows={visibleClients.map((client) => [client.name, client.ownedBusinesses?.map((business) => business.name).join(', ') || client.business || '—', client.document || '—', client.phone || '—', client.email || '—', client.archived ? 'Arquivado' : client.linkedCompanyIds.includes(props.company.id) ? 'Vinculado' : 'Disponível na base', <span className="company-row-actions"><button className="table-action edit" onClick={() => props.onNavigate(`/empresa/${props.company.id}/clientes/editar/${client.id}`)}>Editar</button>{client.archived ? <button className="table-action restore" onClick={() => void props.onArchiveClient(client.id, false)}>Restaurar</button> : <button className="table-action archive" onClick={() => { setArchiveTarget(client); setArchiveWord(''); setArchiveError('') }}>Arquivar</button>}</span>])} empty={normalizedQuery ? 'Nenhum cliente corresponde à busca.' : statusFilter === 'archived' ? 'Nenhum cliente arquivado.' : 'Nenhum cliente cadastrado.'} />}{archiveTarget && <div className="quick-dialog-backdrop" role="presentation" onMouseDown={() => !archiving && setArchiveTarget(null)}><section className="quick-dialog archive-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="client-archive-title" onMouseDown={(event) => event.stopPropagation()}><header><div><p className="eyebrow">Confirmar arquivamento</p><h2 id="client-archive-title">Arquivar {archiveTarget.name}?</h2><p>O cliente sairá da lista ativa. Você poderá encontrá-lo nos arquivados e restaurá-lo depois.</p></div><button type="button" className="dialog-close" aria-label="Fechar" disabled={archiving} onClick={() => setArchiveTarget(null)}>×</button></header><label className="field"><span>Digite <strong>ARQUIVAR</strong> para confirmar</span><input autoFocus value={archiveWord} onChange={(event) => setArchiveWord(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void confirmArchive() } }} /></label>{archiveError && <p className="dialog-error" role="alert">{archiveError}</p>}<div className="form-actions"><button type="button" className="secondary-action" disabled={archiving} onClick={() => setArchiveTarget(null)}>Cancelar</button><button type="button" className="danger-action" disabled={archiveWord.trim() !== 'ARQUIVAR' || archiving} onClick={() => void confirmArchive()}>{archiving ? 'Arquivando…' : 'Confirmar arquivamento'}</button></div></section></div>}</>
}

function Finance({ company, services }: Props) {
  const own = services.filter((item) => item.companyId === company.id && !item.isDraft); const approved = own.filter((item) => item.status === 'aprovado').reduce((sum, item) => sum + item.value, 0); const quotes = own.filter((item) => item.status === 'orcamento').reduce((sum, item) => sum + item.value, 0)
  return <><Header eyebrow="Financeiro" title="Resumo financeiro" description="Os indicadores mostrados pertencem somente à empresa ativa. A integração persistente será feita com Firebase." /><section className="finance-summary"><article><span>Serviços aprovados</span><strong>{money.format(approved)}</strong></article><article><span>Orçamentos em aberto</span><strong>{money.format(quotes)}</strong></article><article><span>Registros</span><strong>{own.length}</strong></article></section><ServiceTable services={own} compact /></>
}

function ClientForm({ company, client, businesses, save, cancel }: { company: Company; client?: Client; businesses: ClientOwnedBusiness[]; save: (data: Omit<Client, 'id'>) => Promise<void>; cancel: () => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const dirtyRef = useRef(false)
  const currentHashRef = useRef(window.location.hash)
  const pendingTargetRef = useRef('')
  const [dirty, setDirty] = useState(false)
  const [leaveModalOpen, setLeaveModalOpen] = useState(false)
  const [name, setName] = useState(client?.name || '')
  const [document, setDocument] = useState(maskCpf(client?.document || ''))
  const [phone, setPhone] = useState(maskPhone(client?.phone || ''))
  const [email, setEmail] = useState(client?.email || '')
  const [ownedBusinesses, setOwnedBusinesses] = useState<ClientOwnedBusiness[]>(() => client?.ownedBusinesses || [])
  const [selectedBusinessId, setSelectedBusinessId] = useState('')
  const [businessSearch, setBusinessSearch] = useState('')
  const [matchedBusinessId, setMatchedBusinessId] = useState('')
  const [unlinkTarget, setUnlinkTarget] = useState<ClientOwnedBusiness | null>(null)
  const [unlinkWord, setUnlinkWord] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({})
  const [copiedField, setCopiedField] = useState('')
  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null
      if (!target || !dirtyRef.current) return
      const nextHash = target.getAttribute('href') || ''
      if (!nextHash || nextHash === currentHashRef.current) return
      event.preventDefault()
      event.stopPropagation()
      pendingTargetRef.current = nextHash
      setLeaveModalOpen(true)
    }
    const onHashChange = () => {
      const nextHash = window.location.hash
      if (nextHash === currentHashRef.current) return
      if (dirtyRef.current) {
        pendingTargetRef.current = nextHash
        window.history.replaceState(null, '', currentHashRef.current)
        setLeaveModalOpen(true)
        return
      }
      currentHashRef.current = nextHash
    }
    const onBeforeUnload = (event: BeforeUnloadEvent) => { if (dirtyRef.current) { event.preventDefault(); event.returnValue = '' } }
    window.document.addEventListener('click', onDocumentClick, true)
    window.addEventListener('hashchange', onHashChange, true)
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => { window.document.removeEventListener('click', onDocumentClick, true); window.removeEventListener('hashchange', onHashChange, true); window.removeEventListener('beforeunload', onBeforeUnload) }
  }, [])
  const markDirty = () => { dirtyRef.current = true; setDirty(true) }
  const selectedBusiness = ownedBusinesses.find((business) => business.id === selectedBusinessId)
  const accounts = selectedBusiness?.accounts || {}
  const passwords = selectedBusiness?.passwords || {}
  const copyValue = async (key: string, value: string) => { if (!value) return; try { await navigator.clipboard.writeText(value); setCopiedField(key); window.setTimeout(() => setCopiedField((current) => current === key ? '' : current), 1400) } catch { setCopiedField('') } }
  const updateSelectedBusiness = (patch: Partial<ClientOwnedBusiness>) => { if (!selectedBusinessId) return; setOwnedBusinesses((current) => current.map((business) => business.id === selectedBusinessId ? { ...business, ...patch } : business)) }
  const updateLogin = (key: string, value: string) => updateSelectedBusiness({ accounts: { ...accounts, [key]: value } })
  const updatePassword = (key: string, value: string) => updateSelectedBusiness({ passwords: { ...passwords, [key]: value } })
  const renderNetwork = (network: (typeof socialAccounts)[number]) => <SocialAccountRow key={network.key} network={network} login={accounts[network.key] || ''} password={passwords[network.key] || ''} passwordVisible={Boolean(visiblePasswords[network.key])} loginCopied={copiedField === `login-${network.key}`} passwordCopied={copiedField === `password-${network.key}`} onLoginChange={(value) => updateLogin(network.key, value)} onPasswordChange={(value) => updatePassword(network.key, value)} onRevealPassword={() => setVisiblePasswords((current) => ({ ...current, [network.key]: !current[network.key] }))} onCopyLogin={() => void copyValue(`login-${network.key}`, accounts[network.key] || '')} onCopyPassword={() => void copyValue(`password-${network.key}`, passwords[network.key] || '')} />
  const searchDigits = businessSearch.replace(/\D/g, '')
  const businessMatches = businessSearch.trim() ? businesses.filter((business) => !business.archived && !ownedBusinesses.some((owned) => owned.id === business.id) && ([business.name, business.legalName, business.document, business.contact].some((value) => value.toLocaleLowerCase().includes(businessSearch.trim().toLocaleLowerCase())) || (searchDigits.length > 0 && `${business.document} ${business.contact}`.replace(/\D/g, '').includes(searchDigits)))) : []
  const matchedBusiness = businesses.find((business) => business.id === matchedBusinessId && !business.archived && !ownedBusinesses.some((owned) => owned.id === business.id))
  const addBusiness = () => { if (!matchedBusiness) return; if (ownedBusinesses.some((business) => business.id === matchedBusiness.id)) { setError('Essa empresa já está vinculada a este cliente.'); return } const added: ClientOwnedBusiness = { ...matchedBusiness, ownerClientIds: [...new Set([...(matchedBusiness.ownerClientIds || []), ...(client?.id ? [client.id] : [])])], ownerRoles: { ...(matchedBusiness.ownerRoles || {}), ...(client?.id ? { [client.id]: matchedBusiness.ownerRoles?.[client.id] || 'Proprietário(a)' } : {}) } }; setOwnedBusinesses((current) => [...current, added]); setBusinessSearch(''); setMatchedBusinessId(''); setError('') }
  const confirmUnlink = () => { if (!unlinkTarget || unlinkWord.trim() !== unlinkTarget.name.trim().toLocaleUpperCase()) return; setOwnedBusinesses((current) => current.filter((business) => business.id !== unlinkTarget.id)); if (selectedBusinessId === unlinkTarget.id) setSelectedBusinessId(''); setUnlinkTarget(null); setUnlinkWord('') }
  return <form ref={formRef} className="standard-form client-form" onChange={markDirty} onSubmit={async (event) => { event.preventDefault(); if (!name.trim()) return; setSaving(true); setError(''); try { await save({ name: name.trim(), archived: client?.archived || false, document: cpfDigits(document), phone: phone.trim(), email: email.trim(), linkedCompanyIds: client?.linkedCompanyIds?.length ? client.linkedCompanyIds : [company.id], ownedBusinesses }); dirtyRef.current = false; setDirty(false); const target = pendingTargetRef.current; pendingTargetRef.current = ''; if (target) { currentHashRef.current = target; window.location.hash = target } else cancel() } catch (failure) { setError(failure instanceof Error ? failure.message : 'Não foi possível salvar o cliente.') } finally { setSaving(false) } }}>
    <Header eyebrow={client ? 'Editar cadastro' : 'Novo cadastro'} title={client ? 'Editar cliente' : 'Cadastrar cliente'} description="O perfil do cliente é compartilhado; os dados e arquivos abaixo pertencem à empresa selecionada." />
    <FormCard number="1" title="Identificação e contato" description="Dados pessoais compartilhados entre as empresas do cliente."><div className="form-grid"><ClientTextField label="Cliente — nome completo *" value={name} onChange={setName} copied={copiedField === 'name'} onCopy={() => void copyValue('name', name)} required placeholder="Nome do cliente" /><ClientTextField label="CPF" value={document} onChange={(value) => setDocument(maskCpf(value))} copied={copiedField === 'document'} onCopy={() => void copyValue('document', document)} placeholder="000.000.000-00" inputMode="numeric" maxLength={14} /><WhatsAppField value={phone} onChange={(value) => setPhone(maskPhone(value))} copied={copiedField === 'phone'} onCopy={() => void copyValue('phone', phone)} /><ClientTextField label="E-mail" value={email} onChange={setEmail} copied={copiedField === 'email'} onCopy={() => void copyValue('email', email)} type="email" /></div></FormCard>
    <FormCard number="2" title="Empresas do cliente" description="Busque uma empresa já cadastrada por CNPJ, nome, telefone ou e-mail e vincule-a ao cliente."><div className="business-add-row"><div className="business-owner-search"><input aria-label="Buscar empresa por CNPJ, nome, telefone ou e-mail" value={matchedBusiness ? matchedBusiness.name : businessSearch} onChange={(event) => { setBusinessSearch(event.target.value); setMatchedBusinessId('') }} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); if (businessMatches.length === 1) { setMatchedBusinessId(businessMatches[0].id); setBusinessSearch(businessMatches[0].name) } } }} placeholder="CNPJ, nome, telefone ou e-mail" />{businessSearch.trim() && !matchedBusiness && <ul className="owner-search-results">{businessMatches.length ? businessMatches.slice(0, 8).map((business) => <li key={business.id}><button type="button" className={matchedBusinessId === business.id ? 'matched' : ''} onClick={() => { setMatchedBusinessId(business.id); setBusinessSearch(business.name) }}><strong>{business.name}</strong><small>{[business.document, business.contact, business.legalName].filter(Boolean).join(' · ') || 'Sem outros dados'}</small></button></li>) : <li className="business-no-match">Nenhuma empresa encontrada.</li>}</ul>}</div><button type="button" className="secondary-action" onClick={addBusiness} disabled={!matchedBusiness}>+ Adicionar empresa</button>{selectedBusiness && <button type="button" className="table-action archive" onClick={() => { setUnlinkTarget(selectedBusiness); setUnlinkWord('') }}>Desvincular empresa</button>}</div>{ownedBusinesses.length ? <><div className="owned-business-list" aria-label="Empresas do cliente">{ownedBusinesses.map((business) => <button type="button" key={business.id} className={selectedBusinessId === business.id ? 'selected' : ''} aria-pressed={selectedBusinessId === business.id} onClick={() => setSelectedBusinessId(business.id)}><span aria-hidden="true">▣</span>{business.name}</button>)}</div>{!selectedBusinessId && <p className="helper-text">Clique em uma empresa para abrir as contas, observações e arquivos dela.</p>}</> : <p className="empty-state">Busque e selecione uma empresa já cadastrada para vinculá-la ao cliente.</p>}</FormCard>
    {selectedBusiness && <>
      <FormCard number="3" title={`Contas e plataformas — ${selectedBusiness.name}`} description="Cada login, senha, site e plataforma fica salvo somente neste cadastro de empresa."><div className="credential-list">{socialAccounts.filter((network) => network.key !== 'site' && network.key !== 'other').map(renderNetwork)}{socialAccounts.filter((network) => network.key === 'other').map(renderNetwork)}<div className="form-grid credential-extra site-address-row"><ClientTextField label="Endereço do site" value={selectedBusiness.site} onChange={(value) => updateSelectedBusiness({ site: value })} copied={copiedField === 'site-address'} onCopy={() => void copyValue('site-address', selectedBusiness.site)} placeholder="https://" /></div>{socialAccounts.filter((network) => network.key === 'site').map(renderNetwork)}<div className="form-grid credential-extra"><ClientTextField label="Plataforma / hospedagem" value={selectedBusiness.platform} onChange={(value) => updateSelectedBusiness({ platform: value })} copied={copiedField === 'platform'} onCopy={() => void copyValue('platform', selectedBusiness.platform)} placeholder="Ex.: Wix, Shopify, WordPress" /></div></div></FormCard>
      <FormCard number="4" title={`Observações e arquivos — ${selectedBusiness.name}`} description="Essas notas e arquivos ficam separados dos outros negócios deste cliente."><ClientTextField label="Observações" value={selectedBusiness.notes} onChange={(value) => updateSelectedBusiness({ notes: value })} copied={copiedField === 'notes'} onCopy={() => void copyValue('notes', selectedBusiness.notes)} multiline placeholder="Anotações sobre esta empresa" />{client ? <ClientFiles clientId={client.id} businessId={selectedBusiness.id} /> : <div className="file-explorer-placeholder"><strong>Arquivos da empresa</strong><p>Salve o cliente primeiro; depois poderá enviar e gerenciar arquivos desta empresa.</p></div>}</FormCard>
    </>}
    {error && <p className="dialog-error" role="alert">{error}</p>}<Actions cancel={cancel} label={saving ? 'Salvando…' : 'Salvar cliente'} disabled={saving} />{leaveModalOpen && <div className="quick-dialog-backdrop" role="presentation" onMouseDown={() => { setLeaveModalOpen(false); pendingTargetRef.current = '' }}><section className="quick-dialog archive-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="unsaved-client-title" onMouseDown={(event) => event.stopPropagation()}><header><div><p className="eyebrow">Alterações não salvas</p><h2 id="unsaved-client-title">Deseja salvar o cliente?</h2><p>Você fez alterações neste cadastro. Se sair agora, elas serão perdidas.</p></div><button type="button" className="dialog-close" aria-label="Voltar para edição" onClick={() => { setLeaveModalOpen(false); pendingTargetRef.current = '' }}>×</button></header>{error && <p className="dialog-error" role="alert">{error}</p>}<div className="form-actions"><button type="button" className="secondary-action" onClick={() => { setLeaveModalOpen(false); pendingTargetRef.current = '' }}>Voltar para edição</button><button type="button" className="primary-action" disabled={saving} onClick={() => formRef.current?.requestSubmit()}>{saving ? 'Salvando…' : 'Salvar e sair'}</button></div></section></div>}{unlinkTarget && <div className="quick-dialog-backdrop" role="presentation" onMouseDown={() => setUnlinkTarget(null)}><section className="quick-dialog archive-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="unlink-business-title" onMouseDown={(event) => event.stopPropagation()}><header><div><p className="eyebrow">Confirmar desvinculação</p><h2 id="unlink-business-title">Desvincular {unlinkTarget.name}?</h2><p>A empresa continuará cadastrada e vinculada a outros clientes. Esta ação a remove somente deste cliente.</p></div><button type="button" className="dialog-close" aria-label="Fechar" onClick={() => setUnlinkTarget(null)}>×</button></header><label className="field"><span>Digite <strong>{unlinkTarget.name.trim().toLocaleUpperCase()}</strong> para confirmar</span><input autoFocus value={unlinkWord} onChange={(event) => setUnlinkWord(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); confirmUnlink() } }} /></label><div className="form-actions"><button type="button" className="secondary-action" onClick={() => setUnlinkTarget(null)}>Cancelar</button><button type="button" className="danger-action" disabled={unlinkWord.trim() !== unlinkTarget.name.trim().toLocaleUpperCase()} onClick={confirmUnlink}>Confirmar desvinculação</button></div></section></div>}
  </form>
}
const socialAccounts = [
  { key: 'gmail', label: 'Google', mark: 'G', color: '#4285f4' },
  { key: 'youtube', label: 'YouTube', mark: '▶', color: '#ff0033' },
  { key: 'instagram', label: 'Instagram', mark: '◎', color: '#c13584' },
  { key: 'facebook', label: 'Facebook', mark: 'f', color: '#1877f2' },
  { key: 'tiktok', label: 'TikTok', mark: '♪', color: '#111827' },
  { key: 'whatsapp', label: 'WhatsApp Business', mark: '◉', color: '#25d366' },
  { key: 'linkedin', label: 'LinkedIn', mark: 'in', color: '#0a66c2' },
  { key: 'pinterest', label: 'Pinterest', mark: 'P', color: '#bd081c' },
  { key: 'x', label: 'X', mark: '𝕏', color: '#111827' },
  { key: 'threads', label: 'Threads', mark: '@', color: '#41444b' },
  { key: 'site', label: 'Site', mark: '↗', color: '#5b6472' },
  { key: 'other', label: 'Outra conta', mark: '⋯', color: '#718096' },
] as const

function SocialAccountRow({ network, login, password, passwordVisible, loginCopied, passwordCopied, onLoginChange, onPasswordChange, onRevealPassword, onCopyLogin, onCopyPassword }: { network: (typeof socialAccounts)[number]; login: string; password: string; passwordVisible: boolean; loginCopied: boolean; passwordCopied: boolean; onLoginChange: (value: string) => void; onPasswordChange: (value: string) => void; onRevealPassword: () => void; onCopyLogin: () => void; onCopyPassword: () => void }) {
  return <div className="credential-row"><div className="credential-network"><span className={`network-logo ${network.key}`} style={{ '--network-color': network.color } as CSSProperties}><BrandIcon network={network} /></span><strong>{network.label}</strong></div><div className="credential-cell"><label htmlFor={`login-${network.key}`}>Login</label><div className="credential-input"><input id={`login-${network.key}`} value={login} onChange={(event) => onLoginChange(event.target.value)} autoComplete="off" placeholder="Usuário, e-mail ou telefone" /><button type="button" disabled={!login} onClick={onCopyLogin} aria-label={`Copiar login ${network.label}`} title={loginCopied ? 'Copiado' : 'Copiar login'}>{loginCopied ? '✓' : '⧉'}</button></div></div><div className="credential-cell"><label htmlFor={`password-${network.key}`}>Senha</label><div className="credential-input"><input id={`password-${network.key}`} type={passwordVisible ? 'text' : 'password'} value={password} onChange={(event) => onPasswordChange(event.target.value)} autoComplete="new-password" placeholder="Senha" /><button type="button" onClick={onRevealPassword} aria-label={passwordVisible ? `Ocultar senha ${network.label}` : `Mostrar senha ${network.label}`} title={passwordVisible ? 'Ocultar senha' : 'Mostrar senha'}>{passwordVisible ? '◉' : '◎'}</button><button type="button" disabled={!password} onClick={onCopyPassword} aria-label={`Copiar senha ${network.label}`} title={passwordCopied ? 'Copiado' : 'Copiar senha'}>{passwordCopied ? '✓' : '⧉'}</button></div></div></div>
}

function BrandIcon({ network }: { network: (typeof socialAccounts)[number] }) {
  const props = { size: 20, color: 'default', title: network.label, 'aria-hidden': true as const }
  switch (network.key) {
    case 'gmail': return <SiGoogle {...props} />
    case 'youtube': return <SiYoutube {...props} />
    case 'instagram': return <SiInstagram {...props} />
    case 'facebook': return <SiFacebook {...props} />
    case 'tiktok': return <SiTiktok {...props} />
    case 'whatsapp': return <SiWhatsapp {...props} />
    case 'pinterest': return <SiPinterest {...props} />
    case 'threads': return <SiThreads {...props} />
    case 'x': return <SiX {...props} />
    case 'linkedin': return <svg width="20" height="20" viewBox="0 0 24 24" fill="#0A66C2" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.44c.98 0 1.79-.77 1.79-1.72V1.72C24 .77 23.19 0 22.21 0Z" /></svg>
    default: return <span aria-hidden="true">{network.mark}</span>
  }
}

function ClientTextField({ label, value, onChange, onCopy, copied, type = 'text', required = false, placeholder, multiline = false, revealable = false, revealed = false, onReveal, inputMode, maxLength }: { label: string; value: string; onChange: (value: string) => void; onCopy: () => void; copied: boolean; type?: string; required?: boolean; placeholder?: string; multiline?: boolean; revealable?: boolean; revealed?: boolean; onReveal?: () => void; inputMode?: 'numeric' | 'text' | 'tel' | 'email' | 'url' | 'search' | 'decimal' | 'none'; maxLength?: number }) {
  return <div className="field client-copy-field"><span>{label}</span><div className="client-input-actions">{multiline ? <textarea required={required} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /> : <input required={required} type={type} inputMode={inputMode} maxLength={maxLength} autoComplete={revealable ? 'new-password' : undefined} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />}<div className="client-field-buttons">{revealable && <button type="button" onClick={onReveal} aria-label={revealed ? 'Ocultar senha' : 'Mostrar senha'} title={revealed ? 'Ocultar senha' : 'Mostrar senha'}>{revealed ? '◉' : '◎'}</button>}<button type="button" onClick={onCopy} disabled={!value} aria-label={copied ? 'Copiado' : `Copiar ${label}`} title={copied ? 'Copiado' : 'Copiar'}>{copied ? '✓' : '⧉'}</button></div></div></div>
}
function WhatsAppField({ value, onChange, onCopy, copied }: { value: string; onChange: (value: string) => void; onCopy: () => void; copied: boolean }) {
  const startChat = () => { const digits = phoneDigits(value); if (!digits) return; const international = digits.startsWith('55') && (digits.length === 12 || digits.length === 13) ? digits : `55${digits}`; window.open(`https://wa.me/${international}`, '_blank', 'noopener,noreferrer') }
  return <div className="field client-copy-field"><span>WhatsApp</span><div className="whatsapp-field"><div className="client-input-actions"><input type="tel" inputMode="numeric" autoComplete="tel-national" value={value} onChange={(event) => onChange(event.target.value)} placeholder="(00) 00000-0000" maxLength={15} aria-label="Número do WhatsApp" /><div className="client-field-buttons"><button type="button" onClick={onCopy} disabled={!value} aria-label={copied ? 'Número copiado' : 'Copiar WhatsApp'} title={copied ? 'Copiado' : 'Copiar'}>{copied ? '✓' : '⧉'}</button></div></div><button type="button" className="start-whatsapp-chat" disabled={phoneDigits(value).length < 10} onClick={startChat}>Iniciar chat</button></div></div>
}
type ClientFileRow = { id: string; client_id: string; file_name: string; storage_path: string; mime_type: string; size_bytes: number; created_at: string }
function ClientFiles({ clientId, businessId }: { clientId: string; businessId: string }) {
  const [files, setFiles] = useState<ClientFileRow[]>([]); const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [preview, setPreview] = useState<{ url: string; type: string; name: string } | null>(null)
  const refresh = async () => { if (!supabase) return; const result = await supabase.from('client_files').select('*').eq('client_business_id', businessId).order('created_at', { ascending: false }); if (result.error) { setMessage(result.error.message); return } setFiles(result.data || []) }
  useEffect(() => { void refresh() }, [clientId, businessId])
  const upload = async (file: File, replace?: ClientFileRow) => { if (!supabase) return; setBusy(true); setMessage(''); try { const path = replace?.storage_path || `${clientId}/${businessId}/${crypto.randomUUID()}-${file.name.replace(/[^\p{L}\p{N}._-]/gu, '_')}`; const uploaded = await supabase.storage.from('client-files').upload(path, file, { upsert: Boolean(replace), contentType: file.type || 'application/octet-stream' }); if (uploaded.error) throw uploaded.error; if (replace) { const updated = await supabase.from('client_files').update({ file_name: file.name, mime_type: file.type || 'application/octet-stream', size_bytes: file.size }).eq('id', replace.id); if (updated.error) throw updated.error } else { const inserted = await supabase.from('client_files').insert({ client_id: clientId, client_business_id: businessId, file_name: file.name, storage_path: path, mime_type: file.type || 'application/octet-stream', size_bytes: file.size }); if (inserted.error) { await supabase.storage.from('client-files').remove([path]); throw inserted.error } } await refresh() } catch (failure) { setMessage(failure instanceof Error ? failure.message : 'Não foi possível enviar o arquivo.') } finally { setBusy(false) } }
  const openFile = async (file: ClientFileRow) => { if (!supabase) return; const result = await supabase.storage.from('client-files').createSignedUrl(file.storage_path, 60); if (result.error) { setMessage(result.error.message); return } setPreview({ url: result.data.signedUrl, type: file.mime_type, name: file.file_name }) }
  const remove = async (file: ClientFileRow) => { if (!supabase || !window.confirm(`Excluir “${file.file_name}”?`)) return; setBusy(true); const removed = await supabase.storage.from('client-files').remove([file.storage_path]); if (removed.error) { setMessage(removed.error.message); setBusy(false); return } const deleted = await supabase.from('client_files').delete().eq('id', file.id); if (deleted.error) setMessage(deleted.error.message); await refresh(); setBusy(false) }
  return <div className="client-file-explorer"><header><div><strong>Arquivos do cliente</strong><small>Documentos e imagens armazenados em pasta privada.</small></div><label className="secondary-action file-upload-button">+ Enviar arquivo<input type="file" disabled={busy} onChange={(event) => { const selected = event.target.files?.[0]; if (selected) void upload(selected); event.currentTarget.value = '' }} /></label></header>{message && <p className="dialog-error" role="alert">{message}</p>}{files.length ? <ul>{files.map((file) => <li key={file.id}><button type="button" className="file-open" onClick={() => void openFile(file)}><span aria-hidden="true">{file.mime_type.startsWith('image/') ? '▧' : '▤'}</span><span><strong>{file.file_name}</strong><small>{(file.size_bytes / 1024).toFixed(0)} KB · {new Intl.DateTimeFormat('pt-BR').format(new Date(file.created_at))}</small></span></button><label className="table-action edit file-replace">Substituir<input type="file" disabled={busy} onChange={(event) => { const selected = event.target.files?.[0]; if (selected) void upload(selected, file); event.currentTarget.value = '' }} /></label><button type="button" className="table-action archive" disabled={busy} onClick={() => void remove(file)}>Excluir</button></li>)}</ul> : <p className="empty-state">Nenhum arquivo enviado.</p>}{preview && <div className="quick-dialog-backdrop" role="presentation" onMouseDown={() => setPreview(null)}><section className="quick-dialog file-preview" role="dialog" aria-modal="true" aria-label={preview.name} onMouseDown={(event) => event.stopPropagation()}><header><div><h2>{preview.name}</h2></div><button type="button" className="dialog-close" onClick={() => setPreview(null)}>×</button></header>{preview.type.startsWith('image/') ? <img src={preview.url} alt={preview.name} /> : <iframe src={preview.url} title={preview.name} />}</section></div>}</div>
}
function FormCard({ number, title, description, children }: { number: string; title: string; description: string; children: ReactNode }) { return <section className="form-card"><header><span>{number}</span><div><h2>{title}</h2><p>{description}</p></div></header>{children}</section> }
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }
function Actions({ cancel, label, disabled = false }: { cancel: () => void; label: string; disabled?: boolean }) { return <div className="form-actions"><button type="button" className="secondary-action" onClick={cancel}>Cancelar</button><button type="submit" className="primary-action" disabled={disabled}>{label}</button></div> }
function Table({ headers, rows, empty }: { headers: string[]; rows: ReactNode[][]; empty: string }) { return <div className="table-card"><table><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, index) => <tr key={`${String(row[0])}-${index}`}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>) : <tr><td className="empty-cell" colSpan={headers.length}>{empty}</td></tr>}</tbody></table></div> }
function ServiceTable({ services, compact = false }: { services: Service[]; compact?: boolean }) { return <div className="table-card"><table><thead><tr><th>Serviço</th><th>Cliente</th><th>Prazo</th><th>Status</th><th className="align-right">Valor</th></tr></thead><tbody>{services.length ? services.map((service) => <tr key={service.id}><td>{service.title || 'Serviço'}</td><td>{service.clientName || 'Sem cliente definido'}</td><td>{service.dueDate ? new Intl.DateTimeFormat('pt-BR').format(new Date(`${service.dueDate}T12:00:00`)) : '—'}</td><td><Badge status={service.status} /></td><td className="align-right">{money.format(service.value)}</td></tr>) : <tr><td className="empty-cell" colSpan={5}>{compact ? 'Nenhum lançamento para exibir.' : 'Nenhum serviço cadastrado nesta empresa.'}</td></tr>}</tbody></table></div> }
function Badge({ status }: { status: ServiceStatus }) { return <span className={`status-badge ${status}`}>{status === 'aprovado' ? 'Aprovado' : 'Orçamento'}</span> }
