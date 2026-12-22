import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { CompanyWorkspace } from './components/CompanyWorkspace'
import { companies } from './data/companies'
import type { BellaGiApplicationServiceType, Client, CustomerOrganization, Service } from './types'
import { AccessRequestPage, LoginPage } from './components/LoginPage'
import { supabase } from './lib/supabase'

function readHash() { return window.location.hash.replace(/^#/, '') || '/' }
function navigate(path: string) { window.location.hash = path }

export default function App() {
  const [path, setPath] = useState(readHash)
  const [authenticated, setAuthenticated] = useState(false)
  const [accessApproved, setAccessApproved] = useState(false)
  const [actor, setActor] = useState<{ id: string; level: number } | null>(null)
  const [accessChecked, setAccessChecked] = useState(false)
  const [notice, setNotice] = useState('')
  const [pendingLogin, setPendingLogin] = useState(false)
  const [connectionWarning, setConnectionWarning] = useState(false)
  const [clients, setClients] = useState<Client[]>([])
  const [clientsLoaded, setClientsLoaded] = useState(false)
  const [organizations, setOrganizations] = useState<CustomerOrganization[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [bellaGiApplicationTypes, setBellaGiApplicationTypes] = useState<BellaGiApplicationServiceType[]>([
    { id: 'dtf', name: 'DTF', archived: false, areaValues: {}, createdAt: new Date().toISOString() },
    { id: 'sublimacao', name: 'Sublimação', archived: false, areaValues: {}, createdAt: new Date().toISOString() },
  ])

  useEffect(() => {
    const change = () => setPath(readHash())
    window.addEventListener('hashchange', change)
    if (supabase) {
      let active = true
      let generation = 0
      let timer: ReturnType<typeof setTimeout> | undefined
      let retryTimer: ReturnType<typeof setTimeout> | undefined
      let approvedUserId: string | null = null
      const loadAccess = async (session: import('@supabase/supabase-js').Session | null) => {
        const current = ++generation
        setAuthenticated(Boolean(session))
        if (!session) { approvedUserId = null; if (retryTimer) clearTimeout(retryTimer); setConnectionWarning(false); setActor(null); setAccessApproved(false); setAccessChecked(true); return }
        const flow = sessionStorage.getItem('dreamrocket-auth-flow')
        if (flow === 'request') {
          sessionStorage.removeItem('dreamrocket-auth-flow')
          setAccessApproved(false); setAccessChecked(true)
          navigate('/solicitar-acesso')
          return
        }
        if (readHash() === '/solicitar-acesso') { setAccessChecked(true); return }
        const backgroundCheck = approvedUserId === session.user.id
        if (!backgroundCheck) { approvedUserId = null; setAccessApproved(false); setActor(null); setAccessChecked(false) }
        let profile: { access_status: string; access_level: number } | null = null
        let error: unknown = null
        try {
          const result = await supabase!.from('profiles').select('access_status,access_level').eq('id', session.user.id).maybeSingle()
          profile = result.data
          error = result.error
        } catch (failure) { error = failure }
        if (!active || current !== generation) return
        if (retryTimer) clearTimeout(retryTimer)
        if (error && backgroundCheck) {
          setConnectionWarning(true)
          retryTimer = setTimeout(() => { if (active && approvedUserId === session.user.id) void loadAccess(session) }, 30000)
          return
        }
        setConnectionWarning(false)
        approvedUserId = !error && profile?.access_status === 'approved' ? session.user.id : null
        setAccessApproved(!error && profile?.access_status === 'approved')
        setActor(!error && profile?.access_status === 'approved' ? { id: session.user.id, level: profile.access_level } : null)
        if (!error && profile?.access_status === 'approved') {
          const clientResult = await supabase!.from('clients').select('*').order('name')
          if (!clientResult.error) {
            setClients((clientResult.data || []).map((row: any) => ({ id: row.id, name: row.name, business: row.business || '', document: row.document || '', phone: row.phone || '', email: row.email || '', accounts: row.accounts || {}, passwords: row.passwords || {}, site: row.site || '', platform: row.platform || '', otherAccounts: row.other_accounts || '', notes: row.notes || '', linkedCompanyIds: row.linked_company_ids || [] })))
            setClientsLoaded(true)
          }
        } else { setClients([]); setClientsLoaded(false) }
        setAccessChecked(true)
        sessionStorage.removeItem('dreamrocket-auth-flow')
        if (error || profile?.access_status !== 'approved') {
          const pending = !error && profile?.access_status === 'pending' && flow === 'login'
          setNotice(error ? 'Não foi possível verificar sua autorização. Tente novamente.' : backgroundCheck ? 'Seu acesso não está mais liberado. Entre em contato com o administrador.' : !profile ? 'Cadastro não encontrado. Solicite acesso para continuar.' : profile.access_status === 'rejected' ? 'Seu acesso não foi liberado. Entre em contato com o administrador.' : '')
          setPendingLogin(pending)
          const signOut = async () => { await supabase!.auth.signOut({ scope: 'local' }); if (active) { setPendingLogin(false); navigate('/') } }
          if (pending) timer = setTimeout(() => { void signOut() }, 5000)
          else void signOut()
        }
      }
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setTimeout(() => { if (active) void loadAccess(session) }, 0)
      })
      return () => { active = false; if (timer) clearTimeout(timer); if (retryTimer) clearTimeout(retryTimer); window.removeEventListener('hashchange', change); subscription.unsubscribe() }
    }
    return () => window.removeEventListener('hashchange', change)
  }, [])
  const company = useMemo(() => { const match = path.match(/^\/empresa\/([a-z0-9-]+)/); return companies.find((item) => item.id === match?.[1]) }, [path])

  if (path === '/solicitar-acesso') return <AccessRequestPage onBack={() => navigate('/')} />
  if (supabase && !accessChecked) return <main className="placeholder-page"><p>Verificando autorização…</p></main>
  if (pendingLogin) return <main className="placeholder-page"><h1>Acesso pendente</h1><p>Sua solicitação aguarda liberação. Você retornará ao login em 5 segundos.</p></main>
  if (!authenticated || !accessApproved) return <LoginPage notice={notice} onRequestAccess={() => { setNotice(''); navigate('/solicitar-acesso') }} />
  if (company) {
    const route = path.replace(new RegExp(`^/empresa/${company.id}`), '')
    return <><ConnectionWarning visible={connectionWarning} /><CompanyWorkspace company={company} actor={actor} route={route} clients={clients} clientsLoaded={clientsLoaded} organizations={organizations} services={services} bellaGiApplicationTypes={bellaGiApplicationTypes} onNavigate={navigate} onSignOut={async () => { if (supabase) await supabase.auth.signOut(); setAuthenticated(false); setAccessApproved(false); navigate('/') }} onCreateClient={async (client) => { if (!supabase) throw new Error('Supabase não configurado.'); const result = await supabase.from('clients').insert({ name: client.name, business: client.business || '', document: client.document, phone: client.phone, email: client.email, accounts: client.accounts || {}, passwords: client.passwords || {}, site: client.site || '', platform: client.platform || '', other_accounts: client.otherAccounts || '', notes: client.notes || '', linked_company_ids: client.linkedCompanyIds }).select('*').single(); if (result.error) throw result.error; const row = result.data; const created: Client = { ...client, id: row.id }; setClients((current) => [...current, created]); return created }} onUpdateClient={async (id, client) => { if (!supabase) throw new Error('Supabase não configurado.'); const result = await supabase.from('clients').update({ name: client.name, business: client.business || '', document: client.document, phone: client.phone, email: client.email, accounts: client.accounts || {}, passwords: client.passwords || {}, site: client.site || '', platform: client.platform || '', other_accounts: client.otherAccounts || '', notes: client.notes || '', linked_company_ids: client.linkedCompanyIds }).eq('id', id); if (result.error) throw result.error; setClients((current) => current.map((item) => item.id === id ? { ...client, id } : item)) }} onCreateOrganization={(organization) => { const created = { ...organization, id: crypto.randomUUID(), companyId: company.id }; setOrganizations((current) => [...current, created]); return created }} onCreateService={(service) => setServices((current) => [...current, { ...service, id: crypto.randomUUID(), companyId: company.id, createdAt: new Date().toISOString() }])} onUpdateService={(id, patch) => setServices((current) => current.map((service) => service.id === id ? { ...service, ...patch } : service))} onCreateBellaGiApplicationType={(name, supplier) => setBellaGiApplicationTypes((current) => [...current, { id: crypto.randomUUID(), name, supplier, archived: false, areaValues: {}, areaCapacities: {}, createdAt: new Date().toISOString() }])} onArchiveBellaGiApplicationType={(id) => setBellaGiApplicationTypes((current) => current.map((type) => type.id === id ? { ...type, archived: true } : type))} onRestoreBellaGiApplicationType={(id) => setBellaGiApplicationTypes((current) => current.map((type) => type.id === id ? { ...type, archived: false } : type))} onSaveBellaGiAreaValues={(typeId, name, areaValues, areaCapacities, supplier) => setBellaGiApplicationTypes((current) => current.map((type) => type.id === typeId ? { ...type, name, areaValues, areaCapacities, supplier } : type))} /></>
  }
  if (path.startsWith('/casa')) return <><ConnectionWarning visible={connectionWarning} /><HomePlaceholder /></>
  return <><ConnectionWarning visible={connectionWarning} /><CompanySelector onSignOut={async () => { if (supabase) await supabase.auth.signOut(); setAuthenticated(false); setAccessApproved(false); navigate('/') }} /></>
}

function ConnectionWarning({ visible }: { visible: boolean }) { return visible ? <div className="connection-warning" role="status">Não foi possível verificar sua autorização. Tentaremos novamente em instantes.</div> : null }

function CompanySelector({ onSignOut }: { onSignOut: () => void }) {
  return <main className="selector-page"><div className="selector-orbit selector-orbit-one" /><div className="selector-orbit selector-orbit-two" /><section className="selector-content" aria-labelledby="selector-title"><button className="selector-signout" onClick={onSignOut}>Sair da conta</button><p className="eyebrow">Central administrativa</p><h1 id="selector-title">Qual empresa você deseja gerenciar?</h1><p className="intro">Escolha uma empresa para acessar o painel. Os dados operacionais serão isolados por empresa, enquanto os clientes poderão ter um histórico compartilhado.</p><div className="company-grid">{companies.map((company) => <button className="company-card" key={company.id} onClick={() => navigate(`/empresa/${company.id}`)} style={{ '--accent': company.accent, '--accent-soft': company.accentSoft } as CSSProperties}><span className="logo-frame"><img src={company.logo} alt={`Logo ${company.name}`} /></span><span className="company-card-content"><strong>{company.name}</strong><small>{company.description}</small></span><span className="enter-link">Abrir painel <span aria-hidden="true">→</span></span></button>)}</div><button className="home-link" onClick={() => navigate('/casa')}><span aria-hidden="true">⌂</span> Contas da Casa <small>em preparação</small></button></section></main>
}

function HomePlaceholder() {
  return <main className="placeholder-page"><button className="back-link" onClick={() => navigate('/')}>← Voltar para empresas</button><p className="eyebrow">Área pessoal</p><h1>Contas da Casa</h1><p>Este ambiente será integrado em uma próxima etapa, junto do módulo de mesada dos filhos.</p><div className="placeholder-links"><button onClick={() => navigate('/casa/mesada')}>Mesada dos filhos <span>em planejamento</span></button><button disabled>Entradas e saídas <span>em planejamento</span></button></div></main>
}
