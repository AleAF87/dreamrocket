import { useState, type CSSProperties, type ReactNode } from 'react'
import type { BellaGiApplicationServiceType, Client, Company, CustomerOrganization, Service, ServiceStatus } from '../types'
import { ServiceModule } from './ServiceModule'
import { BellaGiApplicationSettings } from './BellaGiApplicationSettings'
import { CalendarPage } from './CalendarPage'
import { UserManagement } from './UserManagement'

type Props = {
  company: Company
  actor: { id: string; level: number } | null
  route: string
  clients: Client[]
  organizations: CustomerOrganization[]
  services: Service[]
  bellaGiApplicationTypes: BellaGiApplicationServiceType[]
  onNavigate: (path: string) => void
  onSignOut: () => void
  onCreateClient: (client: Omit<Client, 'id'>) => Client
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
  if (creating) return <ClientForm company={props.company} save={(data) => { props.onCreateClient(data); props.onNavigate(`/empresa/${props.company.id}/clientes`) }} cancel={() => props.onNavigate(`/empresa/${props.company.id}/clientes`)} />
  return <><Header eyebrow="Base compartilhada" title="Clientes" description="Um cliente pode ser usado nas três empresas, sem repetir o cadastro ou perder o histórico consolidado." action={<button className="primary-action" onClick={() => props.onNavigate(`/empresa/${props.company.id}/clientes/novo`)}>+ Cadastrar cliente</button>} /><div className="shared-note">Ao cadastrar por <strong>{props.company.shortName}</strong>, o cliente entra na base compartilhada e ganha seu primeiro vínculo com esta empresa.</div><Table headers={['Cliente', 'Documento', 'Contato', 'Situação nesta empresa']} rows={props.clients.map((client) => [client.name, client.document || '—', client.phone || client.email || '—', client.linkedCompanyIds.includes(props.company.id) ? 'Vinculado' : 'Disponível na base'])} empty="Nenhum cliente cadastrado." /></>
}

function Finance({ company, services }: Props) {
  const own = services.filter((item) => item.companyId === company.id && !item.isDraft); const approved = own.filter((item) => item.status === 'aprovado').reduce((sum, item) => sum + item.value, 0); const quotes = own.filter((item) => item.status === 'orcamento').reduce((sum, item) => sum + item.value, 0)
  return <><Header eyebrow="Financeiro" title="Resumo financeiro" description="Os indicadores mostrados pertencem somente à empresa ativa. A integração persistente será feita com Firebase." /><section className="finance-summary"><article><span>Serviços aprovados</span><strong>{money.format(approved)}</strong></article><article><span>Orçamentos em aberto</span><strong>{money.format(quotes)}</strong></article><article><span>Registros</span><strong>{own.length}</strong></article></section><ServiceTable services={own} compact /></>
}

function OrganizationForm({ company, save, cancel }: { company: Company; save: (data: Omit<CustomerOrganization, 'id' | 'companyId'>) => void; cancel: () => void }) {
  const [name, setName] = useState(''); const [document, setDocument] = useState(''); const [contact, setContact] = useState('')
  return <form className="standard-form" onSubmit={(event) => { event.preventDefault(); if (name.trim()) save({ name: name.trim(), document: document.trim(), contact: contact.trim() }) }}><Header eyebrow="Novo cadastro" title="Cadastrar empresa cliente" description={`O registro será relacionado somente à operação ${company.shortName}.`} /><div className="form-grid"><Field label="Nome da empresa *"><input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome fantasia ou razão social" /></Field><Field label="CNPJ/CPF"><input value={document} onChange={(event) => setDocument(event.target.value)} placeholder="00.000.000/0000-00" /></Field><Field label="Contato"><input value={contact} onChange={(event) => setContact(event.target.value)} placeholder="Telefone ou e-mail" /></Field></div><Actions cancel={cancel} label="Salvar empresa" /></form>
}

function ClientForm({ company, save, cancel }: { company: Company; save: (data: Omit<Client, 'id'>) => void; cancel: () => void }) {
  const [name, setName] = useState(''); const [document, setDocument] = useState(''); const [phone, setPhone] = useState(''); const [email, setEmail] = useState('')
  return <form className="standard-form" onSubmit={(event) => { event.preventDefault(); if (name.trim()) save({ name: name.trim(), document: document.trim(), phone: phone.trim(), email: email.trim(), linkedCompanyIds: [company.id] }) }}><Header eyebrow="Novo cadastro" title="Cadastrar cliente" description="Cadastro único e reaproveitável nas três empresas." /><div className="form-grid"><Field label="Nome completo *"><input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome do cliente" /></Field><Field label="CPF/CNPJ"><input value={document} onChange={(event) => setDocument(event.target.value)} placeholder="Documento" /></Field><Field label="Telefone"><input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="(00) 00000-0000" /></Field><Field label="E-mail"><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="cliente@email.com" /></Field></div><Actions cancel={cancel} label="Salvar cliente" /></form>
}

function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }
function Actions({ cancel, label, disabled = false }: { cancel: () => void; label: string; disabled?: boolean }) { return <div className="form-actions"><button type="button" className="secondary-action" onClick={cancel}>Cancelar</button><button type="submit" className="primary-action" disabled={disabled}>{label}</button></div> }
function Table({ headers, rows, empty }: { headers: string[]; rows: string[][]; empty: string }) { return <div className="table-card"><table><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, index) => <tr key={`${row[0]}-${index}`}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>) : <tr><td className="empty-cell" colSpan={headers.length}>{empty}</td></tr>}</tbody></table></div> }
function ServiceTable({ services, compact = false }: { services: Service[]; compact?: boolean }) { return <div className="table-card"><table><thead><tr><th>Serviço</th><th>Cliente</th><th>Prazo</th><th>Status</th><th className="align-right">Valor</th></tr></thead><tbody>{services.length ? services.map((service) => <tr key={service.id}><td>{service.title || 'Serviço'}</td><td>{service.clientName || 'Sem cliente definido'}</td><td>{service.dueDate ? new Intl.DateTimeFormat('pt-BR').format(new Date(`${service.dueDate}T12:00:00`)) : '—'}</td><td><Badge status={service.status} /></td><td className="align-right">{money.format(service.value)}</td></tr>) : <tr><td className="empty-cell" colSpan={5}>{compact ? 'Nenhum lançamento para exibir.' : 'Nenhum serviço cadastrado nesta empresa.'}</td></tr>}</tbody></table></div> }
function Badge({ status }: { status: ServiceStatus }) { return <span className={`status-badge ${status}`}>{status === 'aprovado' ? 'Aprovado' : 'Orçamento'}</span> }
