import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

async function google(flow: 'login' | 'request') {
  if (!supabase) throw new Error('Configure o Supabase para continuar.')
  sessionStorage.setItem('dreamrocket-auth-flow', flow)
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname, queryParams: { prompt: 'select_account' } } })
  if (error) { sessionStorage.removeItem('dreamrocket-auth-flow'); throw error }
}

export function LoginPage({ onRequestAccess, notice }: { onRequestAccess: () => void; notice?: string }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function connect() {
    setBusy(true); setError('')
    try { await google('login') } catch { setError('Não foi possível conectar ao Google. Confira a configuração e tente novamente.'); setBusy(false) }
  }
  return <main className="login-page"><section className="login-card"><div className="login-brand"><span className="login-brand-mark">D</span><span><strong>DreamRocket</strong><small>Central de gestão</small></span></div><p className="eyebrow">Bem-vindo de volta</p><h1>Acesse sua conta</h1><p className="login-intro">Entre com sua conta Google para continuar.</p>{notice && <p className="login-error" role="status">{notice}</p>}{error && <p className="login-error" role="alert">{error}</p>}<button className="google-login-button" disabled={busy} onClick={connect}><span className="google-g">G</span>{busy ? 'Conectando…' : 'Acessar com Google'}</button><button className="login-request-access" onClick={onRequestAccess}>Solicitar acesso</button><p className="login-footer">Acesso individual para os dados da sua equipe</p></section><aside className="login-aside"><div className="login-aside-copy"><span className="login-aside-kicker">ORGANIZE. COLABORE. AVANCE.</span><h2>Seu trabalho,<br/>em um só lugar.</h2><p>Uma central simples para manter sua equipe conectada e cada empresa no caminho certo.</p></div></aside></main>
}

export function AccessRequestPage({ onBack }: { onBack: () => void }) {
  const [name, setName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'loading' | 'disconnected' | 'new' | 'existing' | 'error'>('loading')

  useEffect(() => {
    let active = true
    async function check() {
      if (!supabase) { if (active) setStatus('disconnected'); return }
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (!active) return
      if (userError || !user) { setStatus('disconnected'); return }
      const { data, error: profileError } = await supabase.from('profiles').select('id').eq('id', user.id).maybeSingle()
      if (!active) return
      if (profileError) { setStatus('error'); return }
      setEmail(user.email || ''); setStatus(data ? 'existing' : 'new')
    }
    void check()
    return () => { active = false }
  }, [])

  async function connect() {
    setError(''); setBusy(true)
    try { await google('request') } catch { setError('Não foi possível conectar ao Google.'); setBusy(false) }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || status !== 'new') return
    setBusy(true); setError('')
    const { error: saveError } = await supabase.rpc('submit_access_request', { requested_name: name.trim(), requested_birth_date: birthDate })
    setBusy(false)
    if (saveError) { setError(saveError.message); return }
    setMessage('Solicitação enviada. Aguarde a liberação de um administrador.')
    setStatus('existing')
  }
  async function back() { if (supabase) await supabase.auth.signOut({ scope: 'local' }); onBack() }
  return <main className="login-page"><section className="login-card access-card"><button className="access-back" onClick={back}>← Voltar ao login</button><div className="login-brand"><span className="login-brand-mark">D</span><span><strong>DreamRocket</strong><small>Solicitação de acesso</small></span></div><p className="eyebrow">Novo acesso</p><h1>Solicite seu cadastro</h1><p className="login-intro">Conecte sua conta Google e informe seus dados para enviar a solicitação.</p>{status === 'loading' && <p>Verificando conta…</p>}{status === 'disconnected' && <button className="google-login-button" disabled={busy} onClick={connect}><span className="google-g">G</span>Conectar com Google</button>}{status === 'error' && <p className="login-error" role="alert">Não foi possível verificar seu cadastro. Tente novamente mais tarde.</p>}{status === 'existing' && <p className="access-success" role="status">{message || 'Esta conta já possui cadastro. Entre em contato com o administrador.'}</p>}{status === 'new' && <><div className="connected-google"><span className="google-g">G</span><strong>{email}</strong></div><form className="login-form access-form" onSubmit={submit}><label className="login-field">Nome completo<input required minLength={3} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /></label><label className="login-field">Data de nascimento<input required type="date" autoComplete="bday" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} /></label><button className="login-submit" disabled={busy}>{busy ? 'Enviando…' : 'Cadastrar'}</button></form></>}{error && <p className="login-error" role="alert">{error}</p>}<p className="login-footer">A solicitação não libera acesso automaticamente</p></section></main>
}
