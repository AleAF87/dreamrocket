import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import type { BellaGiApplicationServiceType, Client, Company, CustomerOrganization, Service, ServiceStatus } from '../types'
import { ServiceModule } from './ServiceModule'
import { BellaGiApplicationSettings } from './BellaGiApplicationSettings'
import { CalendarPage } from './CalendarPage'
import { UserManagement } from './UserManagement'
import { supabase } from '../lib/supabase'
import { SiFacebook, SiGoogle, SiInstagram, SiPinterest, SiThreads, SiTiktok, SiWhatsapp, SiX, SiYoutube } from '@icons-pack/react-simple-icons'

type Props = {
  company: Company
  actor: { id: string; level: number } | null
  route: string
  clients: Client[]
  clientsLoaded: boolean
  organizations: CustomerOrganization[]
  services: Service[]
  bellaGiApplicationTypes: BellaGiApplicationServiceType[]
  onNavigate: (path: string) => void
  onSignOut: () => void
  onCreateClient: (client: Omit<Client, 'id'>) => Promise<Client>
  onUpdateClient: (id: string, client: Omit<Client, 'id'>) => Promise<void>
  onCreateOrganization: (organization: Omit<CustomerOrganization, 'id' | 'companyId'>) => CustomerOrganization
  onCreateService: (service: Omit<Service, 'id' | 'companyId' | 'createdAt'>) => void
  onUpdateService: (id: string, patch: Partial<Service>) => void
  onCreateBellaGiApplicationType: (name: string, supplier: string) => void
  onArchiveBellaGiApplicationType: (id: string) => void
  onRestoreBellaGiApplicationType: (id: string) => void
  onSaveBellaGiAreaValues: (typeId: string, name: string, areaValues: Record<string, string>, areaCapacities: Record<string, string>, supplier: string) => void
}

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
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
  const creating = props.route.includes('/novo'); const rows = props.organizations.filter((item) => item.companyId === props.company.id)
  if (creating) return <OrganizationForm company={props.company} save={(data) => { props.onCreateOrganization(data); props.onNavigate(`/empresa/${props.company.id}/empresas`) }} cancel={() => props.onNavigate(`/empresa/${props.company.id}/empresas`)} />
  return <><Header eyebrow="Cadastros" title="Empresas clientes" description="Organizações atendidas por esta empresa. Cada operação mantém seu próprio cadastro de empresas." action={<button className="primary-action" onClick={() => props.onNavigate(`/empresa/${props.company.id}/empresas/novo`)}>+ Cadastrar empresa</button>} /><Table headers={['Empresa', 'CNPJ/CPF', 'Contato']} rows={rows.map((row) => [row.name, row.document || '—', row.contact || '—'])} empty="Nenhuma empresa cliente cadastrada." /></>
}

function Clients(props: Props) {
  const creating = props.route.includes('/novo')
  const editId = props.route.match(/\/editar\/([^/]+)/)?.[1]
  if (creating || editId) { const existing = props.clients.find((client) => client.id === editId); return <ClientForm key={existing?.id || 'new-client'} company={props.company} client={existing} save={async (data) => { if (existing) await props.onUpdateClient(existing.id, data); else await props.onCreateClient(data); props.onNavigate(`/empresa/${props.company.id}/clientes`) }} cancel={() => props.onNavigate(`/empresa/${props.company.id}/clientes`)} /> }
  return <><Header eyebrow="Base compartilhada" title="Clientes" description="Um cliente pode ser usado nas três empresas, sem repetir o cadastro ou perder o histórico consolidado." action={<button className="primary-action" onClick={() => props.onNavigate(`/empresa/${props.company.id}/clientes/novo`)}>+ Cadastrar cliente</button>} />{!props.clientsLoaded ? <p className="empty-state">Carregando clientes…</p> : <Table headers={['Cliente', 'Empresa', 'Identificação', 'Telefone', 'E-mail', 'Situação', 'Ações']} rows={props.clients.map((client) => [client.name, client.business || '—', client.document || '—', client.phone || '—', client.email || '—', client.linkedCompanyIds.includes(props.company.id) ? 'Vinculado' : 'Disponível na base', <button className="table-action edit" onClick={() => props.onNavigate(`/empresa/${props.company.id}/clientes/editar/${client.id}`)}>Editar</button>])} empty="Nenhum cliente cadastrado." />}</>
}

function Finance({ company, services }: Props) {
  const own = services.filter((item) => item.companyId === company.id && !item.isDraft); const approved = own.filter((item) => item.status === 'aprovado').reduce((sum, item) => sum + item.value, 0); const quotes = own.filter((item) => item.status === 'orcamento').reduce((sum, item) => sum + item.value, 0)
  return <><Header eyebrow="Financeiro" title="Resumo financeiro" description="Os indicadores mostrados pertencem somente à empresa ativa. A integração persistente será feita com Firebase." /><section className="finance-summary"><article><span>Serviços aprovados</span><strong>{money.format(approved)}</strong></article><article><span>Orçamentos em aberto</span><strong>{money.format(quotes)}</strong></article><article><span>Registros</span><strong>{own.length}</strong></article></section><ServiceTable services={own} compact /></>
}

function OrganizationForm({ company, save, cancel }: { company: Company; save: (data: Omit<CustomerOrganization, 'id' | 'companyId'>) => void; cancel: () => void }) {
  const [name, setName] = useState(''); const [document, setDocument] = useState(''); const [contact, setContact] = useState('')
  return <form className="standard-form" onSubmit={(event) => { event.preventDefault(); if (name.trim()) save({ name: name.trim(), document: document.trim(), contact: contact.trim() }) }}><Header eyebrow="Novo cadastro" title="Cadastrar empresa cliente" description={`O registro será relacionado somente à operação ${company.shortName}.`} /><div className="form-grid"><Field label="Nome da empresa *"><input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome fantasia ou razão social" /></Field><Field label="CNPJ/CPF"><input value={document} onChange={(event) => setDocument(event.target.value)} placeholder="00.000.000/0000-00" /></Field><Field label="Contato"><input value={contact} onChange={(event) => setContact(event.target.value)} placeholder="Telefone ou e-mail" /></Field></div><Actions cancel={cancel} label="Salvar empresa" /></form>
}

function ClientForm({ company, client, save, cancel }: { company: Company; client?: Client; save: (data: Omit<Client, 'id'>) => Promise<void>; cancel: () => void }) {
  const [name, setName] = useState(client?.name || ''); const [business, setBusiness] = useState(client?.business || ''); const [document, setDocument] = useState(client?.document || ''); const [phone, setPhone] = useState(client?.phone || ''); const [email, setEmail] = useState(client?.email || ''); const [site, setSite] = useState(client?.site || ''); const [platform, setPlatform] = useState(client?.platform || ''); const [otherAccounts, setOtherAccounts] = useState(client?.otherAccounts || ''); const [notes, setNotes] = useState(client?.notes || '')
  const [accounts, setAccounts] = useState<Record<string, string>>(() => ({ gmail: '', youtube: '', tiktok: '', facebook: '', instagram: '', whatsapp: '', linkedin: '', pinterest: '', x: '', threads: '', ...(client?.accounts || {}), site: client?.accounts?.site || '', other: client?.accounts?.other || client?.otherAccounts || '' }))
  const [passwords, setPasswords] = useState<Record<string, string>>({ gmail: '', youtube: '', tiktok: '', facebook: '', instagram: '', site: '', other: '', ...(client?.passwords || {}) })
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({})
  const [copiedField, setCopiedField] = useState('')
  const copyValue = async (key: string, value: string) => { if (!value) return; try { await navigator.clipboard.writeText(value); setCopiedField(key); window.setTimeout(() => setCopiedField((current) => current === key ? '' : current), 1400) } catch { setCopiedField('') } }
  const renderNetwork = (network: (typeof socialAccounts)[number]) => <SocialAccountRow key={network.key} network={network} login={accounts[network.key] || ''} password={passwords[network.key] || ''} passwordVisible={Boolean(visiblePasswords[network.key])} loginCopied={copiedField === `login-${network.key}`} passwordCopied={copiedField === `password-${network.key}`} onLoginChange={(value) => setAccounts((current) => ({ ...current, [network.key]: value }))} onPasswordChange={(value) => setPasswords((current) => ({ ...current, [network.key]: value }))} onRevealPassword={() => setVisiblePasswords((current) => ({ ...current, [network.key]: !current[network.key] }))} onCopyLogin={() => void copyValue(`login-${network.key}`, accounts[network.key] || '')} onCopyPassword={() => void copyValue(`password-${network.key}`, passwords[network.key] || '')} />
  return <form className="standard-form client-form" onSubmit={async (event) => { event.preventDefault(); if (!name.trim()) return; setSaving(true); setError(''); try { await save({ name: name.trim(), business: business.trim(), document: document.trim(), phone: phone.trim(), email: email.trim(), accounts, passwords, site: site.trim(), platform: platform.trim(), otherAccounts: accounts.other || otherAccounts.trim(), notes: notes.trim(), linkedCompanyIds: client?.linkedCompanyIds.length ? client.linkedCompanyIds : [company.id] }) } catch (failure) { setError(failure instanceof Error ? failure.message : 'Não foi possível salvar o cliente.') } finally { setSaving(false) } }}><Header eyebrow={client ? 'Editar cadastro' : 'Novo cadastro'} title={client ? 'Editar cliente' : 'Cadastrar cliente'} description="Cadastro compartilhado entre as empresas, salvo no Supabase." />
    <div className="shared-note">Por segurança, as senhas não serão exibidas na lista de clientes. O armazenamento persistente e protegido ainda precisa ser conectado antes de usar este cadastro com dados reais.</div>
    <FormCard number="2" title="Contas e plataformas" description="Login e senha aparecem juntos em cada linha. Campos sem dados podem ficar vazios."><div className="credential-list">{socialAccounts.filter((network) => network.key !== 'site' && network.key !== 'other').map(renderNetwork)}{socialAccounts.filter((network) => network.key === 'other').map(renderNetwork)}<div className="form-grid credential-extra site-address-row"><ClientTextField label="Endereço do site" value={site} onChange={setSite} copied={copiedField === 'site-address'} onCopy={() => void copyValue('site-address', site)} placeholder="https://" /></div>{socialAccounts.filter((network) => network.key === 'site').map(renderNetwork)}<div className="form-grid credential-extra"><ClientTextField label="Plataforma / hospedagem" value={platform} onChange={setPlatform} copied={copiedField === 'platform'} onCopy={() => void copyValue('platform', platform)} placeholder="Ex.: Wix, Shopify, WordPress" /></div></div></FormCard>
    <FormCard number="2" title="Contas e plataformas" description="Login e senha aparecem juntos em cada linha. Campos sem dados podem ficar vazios."><div className="credential-list">{socialAccounts.filter((network) => network.key !== 'site' && network.key !== 'other').map((network) => <SocialAccountRow key={network.key} network={network} login={accounts[network.key] || ''} password={passwords[network.key] || ''} passwordVisible={Boolean(visiblePasswords[network.key])} loginCopied={copiedField === `login-${network.key}`} passwordCopied={copiedField === `password-${network.key}`} onLoginChange={(value) => setAccounts((current) => ({ ...current, [network.key]: value }))} onPasswordChange={(value) => setPasswords((current) => ({ ...current, [network.key]: value }))} onRevealPassword={() => setVisiblePasswords((current) => ({ ...current, [network.key]: !current[network.key] }))} onCopyLogin={() => void copyValue(`login-${network.key}`, accounts[network.key] || '')} onCopyPassword={() => void copyValue(`password-${network.key}`, passwords[network.key] || '')} />)}<div className="form-grid credential-extra"><ClientTextField label="Endereço do site" value={site} onChange={setSite} copied={copiedField === 'site-address'} onCopy={() => void copyValue('site-address', site)} placeholder="https://" /><ClientTextField label="Plataforma / hospedagem" value={platform} onChange={setPlatform} copied={copiedField === 'platform'} onCopy={() => void copyValue('platform', platform)} placeholder="Ex.: Wix, Shopify, WordPress" /></div>{socialAccounts.filter((network) => network.key === 'site' || network.key === 'other').map((network) => <SocialAccountRow key={network.key} network={network} login={accounts[network.key] || ''} password={passwords[network.key] || ''} passwordVisible={Boolean(visiblePasswords[network.key])} loginCopied={copiedField === `login-${network.key}`} passwordCopied={copiedField === `password-${network.key}`} onLoginChange={(value) => setAccounts((current) => ({ ...current, [network.key]: value }))} onPasswordChange={(value) => setPasswords((current) => ({ ...current, [network.key]: value }))} onRevealPassword={() => setVisiblePasswords((current) => ({ ...current, [network.key]: !current[network.key] }))} onCopyLogin={() => void copyValue(`login-${network.key}`, accounts[network.key] || '')} onCopyPassword={() => void copyValue(`password-${network.key}`, passwords[network.key] || '')} />)}</div></FormCard>
    <FormCard number="3" title="Observações e arquivos" description="Notas e documentos vinculados a este cliente."><ClientTextField label="Observações" value={notes} onChange={setNotes} copied={copiedField === 'notes'} onCopy={() => void copyValue('notes', notes)} multiline placeholder="Anotações sobre o cliente" />{client ? <ClientFiles clientId={client.id} /> : <div className="file-explorer-placeholder"><strong>Arquivos do cliente</strong><p>Salve o cadastro primeiro; depois você poderá abrir a pasta para enviar e gerenciar arquivos.</p></div>}</FormCard>
    {error && <p className="dialog-error" role="alert">{error}</p>}<Actions cancel={cancel} label={saving ? 'Salvando…' : 'Salvar cliente'} disabled={saving} /></form>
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

function ClientTextField({ label, value, onChange, onCopy, copied, type = 'text', required = false, placeholder, multiline = false, revealable = false, revealed = false, onReveal }: { label: string; value: string; onChange: (value: string) => void; onCopy: () => void; copied: boolean; type?: string; required?: boolean; placeholder?: string; multiline?: boolean; revealable?: boolean; revealed?: boolean; onReveal?: () => void }) {
  return <div className="field client-copy-field"><span>{label}</span><div className="client-input-actions">{multiline ? <textarea required={required} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /> : <input required={required} type={type} autoComplete={revealable ? 'new-password' : undefined} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />}<div className="client-field-buttons">{revealable && <button type="button" onClick={onReveal} aria-label={revealed ? 'Ocultar senha' : 'Mostrar senha'} title={revealed ? 'Ocultar senha' : 'Mostrar senha'}>{revealed ? '◉' : '◎'}</button>}<button type="button" onClick={onCopy} disabled={!value} aria-label={copied ? 'Copiado' : `Copiar ${label}`} title={copied ? 'Copiado' : 'Copiar'}>{copied ? '✓' : '⧉'}</button></div></div></div>
}
type ClientFileRow = { id: string; client_id: string; file_name: string; storage_path: string; mime_type: string; size_bytes: number; created_at: string }
function ClientFiles({ clientId }: { clientId: string }) {
  const [files, setFiles] = useState<ClientFileRow[]>([]); const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [preview, setPreview] = useState<{ url: string; type: string; name: string } | null>(null)
  const refresh = async () => { if (!supabase) return; const result = await supabase.from('client_files').select('*').eq('client_id', clientId).order('created_at', { ascending: false }); if (result.error) { setMessage(result.error.message); return } setFiles(result.data || []) }
  useEffect(() => { void refresh() }, [clientId])
  const upload = async (file: File, replace?: ClientFileRow) => { if (!supabase) return; setBusy(true); setMessage(''); try { const path = replace?.storage_path || `${clientId}/${crypto.randomUUID()}-${file.name.replace(/[^\p{L}\p{N}._-]/gu, '_')}`; const uploaded = await supabase.storage.from('client-files').upload(path, file, { upsert: Boolean(replace), contentType: file.type || 'application/octet-stream' }); if (uploaded.error) throw uploaded.error; if (replace) { const updated = await supabase.from('client_files').update({ file_name: file.name, mime_type: file.type || 'application/octet-stream', size_bytes: file.size }).eq('id', replace.id); if (updated.error) throw updated.error } else { const inserted = await supabase.from('client_files').insert({ client_id: clientId, file_name: file.name, storage_path: path, mime_type: file.type || 'application/octet-stream', size_bytes: file.size }); if (inserted.error) { await supabase.storage.from('client-files').remove([path]); throw inserted.error } } await refresh() } catch (failure) { setMessage(failure instanceof Error ? failure.message : 'Não foi possível enviar o arquivo.') } finally { setBusy(false) } }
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
