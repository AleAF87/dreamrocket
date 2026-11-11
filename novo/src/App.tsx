import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { CompanyWorkspace } from './components/CompanyWorkspace'
import { companies } from './data/companies'
import type { BellaGiApplicationServiceType, Client, CustomerOrganization, Service } from './types'

function readHash() { return window.location.hash.replace(/^#/, '') || '/' }
function navigate(path: string) { window.location.hash = path }

export default function App() {
  const [path, setPath] = useState(readHash)
  const [clients, setClients] = useState<Client[]>([])
  const [organizations, setOrganizations] = useState<CustomerOrganization[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [bellaGiApplicationTypes, setBellaGiApplicationTypes] = useState<BellaGiApplicationServiceType[]>([
    { id: 'dtf', name: 'DTF', archived: false, areaValues: {}, createdAt: new Date().toISOString() },
    { id: 'sublimacao', name: 'Sublimação', archived: false, areaValues: {}, createdAt: new Date().toISOString() },
  ])

  useEffect(() => { const change = () => setPath(readHash()); window.addEventListener('hashchange', change); return () => window.removeEventListener('hashchange', change) }, [])
  const company = useMemo(() => { const match = path.match(/^\/empresa\/([a-z0-9-]+)/); return companies.find((item) => item.id === match?.[1]) }, [path])

  if (company) {
    const route = path.replace(new RegExp(`^/empresa/${company.id}`), '')
    return <CompanyWorkspace company={company} route={route} clients={clients} organizations={organizations} services={services} bellaGiApplicationTypes={bellaGiApplicationTypes} onNavigate={navigate} onCreateClient={(client) => { const created = { ...client, id: crypto.randomUUID() }; setClients((current) => [...current, created]); return created }} onCreateOrganization={(organization) => { const created = { ...organization, id: crypto.randomUUID(), companyId: company.id }; setOrganizations((current) => [...current, created]); return created }} onCreateService={(service) => setServices((current) => [...current, { ...service, id: crypto.randomUUID(), companyId: company.id, createdAt: new Date().toISOString() }])} onUpdateService={(id, patch) => setServices((current) => current.map((service) => service.id === id ? { ...service, ...patch } : service))} onCreateBellaGiApplicationType={(name, supplier) => setBellaGiApplicationTypes((current) => [...current, { id: crypto.randomUUID(), name, supplier, archived: false, areaValues: {}, areaCapacities: {}, createdAt: new Date().toISOString() }])} onArchiveBellaGiApplicationType={(id) => setBellaGiApplicationTypes((current) => current.map((type) => type.id === id ? { ...type, archived: true } : type))} onRestoreBellaGiApplicationType={(id) => setBellaGiApplicationTypes((current) => current.map((type) => type.id === id ? { ...type, archived: false } : type))} onSaveBellaGiAreaValues={(typeId, name, areaValues, areaCapacities, supplier) => setBellaGiApplicationTypes((current) => current.map((type) => type.id === typeId ? { ...type, name, areaValues, areaCapacities, supplier } : type))} />
  }
  if (path.startsWith('/casa')) return <HomePlaceholder />
  return <CompanySelector />
}

function CompanySelector() {
  return <main className="selector-page"><div className="selector-orbit selector-orbit-one" /><div className="selector-orbit selector-orbit-two" /><section className="selector-content" aria-labelledby="selector-title"><p className="eyebrow">Central administrativa</p><h1 id="selector-title">Qual empresa você deseja gerenciar?</h1><p className="intro">Escolha uma empresa para acessar o painel. Os dados operacionais serão isolados por empresa, enquanto os clientes poderão ter um histórico compartilhado.</p><div className="company-grid">{companies.map((company) => <button className="company-card" key={company.id} onClick={() => navigate(`/empresa/${company.id}`)} style={{ '--accent': company.accent, '--accent-soft': company.accentSoft } as CSSProperties}><span className="logo-frame"><img src={company.logo} alt={`Logo ${company.name}`} /></span><span className="company-card-content"><strong>{company.name}</strong><small>{company.description}</small></span><span className="enter-link">Abrir painel <span aria-hidden="true">→</span></span></button>)}</div><button className="home-link" onClick={() => navigate('/casa')}><span aria-hidden="true">⌂</span> Contas da Casa <small>em preparação</small></button></section></main>
}

function HomePlaceholder() {
  return <main className="placeholder-page"><button className="back-link" onClick={() => navigate('/')}>← Voltar para empresas</button><p className="eyebrow">Área pessoal</p><h1>Contas da Casa</h1><p>Este ambiente será integrado em uma próxima etapa, junto do módulo de mesada dos filhos.</p><div className="placeholder-links"><button onClick={() => navigate('/casa/mesada')}>Mesada dos filhos <span>em planejamento</span></button><button disabled>Entradas e saídas <span>em planejamento</span></button></div></main>
}
