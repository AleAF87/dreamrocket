import { FormEvent, type ReactNode, useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, Lock, Mail, ShieldAlert, UserPlus, X } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { loginWithEmail, getCurrentUser, isAuthenticated } from '@/services/auth'
import { checkIsSuperuser } from '@/services/permissions'
import { createAccessRequest } from '@/services/accessRequests'
import { FALLBACK_LEVEL_TITLES } from '@/services/accessLevels'
import { AureaLogo } from '@/components/AureaLogo'
import { formatCpfCnpj, formatPhone } from '@/lib/formatters'

const inputClass = 'w-full px-3 py-2.5 text-xs bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]'

export function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [requestOpen, setRequestOpen] = useState(false)
  const [requesting, setRequesting] = useState(false)
  const [requestSent, setRequestSent] = useState(false)
  const [request, setRequest] = useState({ name: '', email: '', phone: '', document: '', company: '', job_title: '', requested_level: '3', reason: '' })

  useEffect(() => {
    if (!isAuthenticated()) return
    const user = getCurrentUser()
    navigate(checkIsSuperuser(user?.email, user?.is_superuser) ? '/admin' : '/admin/pt-pts', { replace: true })
  }, [navigate])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault(); setError(null); setLoading(true)
    try {
      const user = await loginWithEmail(email, password)
      const requestedPath = (location.state as { from?: { pathname?: string } })?.from?.pathname
      const fallback = checkIsSuperuser(user.email, user.is_superuser) ? '/admin' : '/admin/pt-pts'
      navigate(requestedPath || fallback, { replace: true })
    } catch {
      setError('Credenciais inválidas ou conta ainda não liberada.')
    } finally { setLoading(false) }
  }

  const handleRequest = async (event: FormEvent) => {
    event.preventDefault(); setRequesting(true); setError(null)
    try {
      await createAccessRequest({ ...request, email: request.email.trim().toLowerCase(), requested_level: Number(request.requested_level), status: 'pending' })
      setRequestSent(true)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Não foi possível enviar a solicitação. Tente novamente mais tarde.')
    } finally { setRequesting(false) }
  }

  const closeRequest = () => {
    setRequestOpen(false)
  }

  return <div className="admin-auth-page min-h-screen bg-[#041935] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
    <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#c2996b]/10 blur-[120px] rounded-full" />
    <div className="w-full max-w-md relative z-10">
      <div className="text-center mb-6"><Link to="/" className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-[#dfba8f] mb-6"><ArrowLeft className="w-3.5 h-3.5" /> Voltar ao site público</Link><div className="flex justify-center"><AureaLogo variant="card" height={64} className="py-2 px-5" alt="AUREA Engenharia Consultiva" /></div></div>
      <div className="bg-[#0d1117] border border-[#c2996b]/30 rounded-sm p-6 sm:p-8 shadow-2xl">
        <h1 className="text-lg font-medium text-white">Área restrita</h1><p className="mt-1 text-xs text-slate-400">Entre com uma conta previamente autorizada.</p>
        {error && <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex gap-2"><ShieldAlert className="w-4 h-4 shrink-0" />{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4 mt-6">
          <label className="block text-xs text-slate-300 uppercase tracking-wider">E-mail<div className="relative mt-1.5"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" /><input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} pl-9`} /></div></label>
          <label className="block text-xs text-slate-300 uppercase tracking-wider">Senha<div className="relative mt-1.5"><Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" /><input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} pl-9`} /></div></label>
          <div className="-mt-2 text-right"><Link to="/admin/redefinir-senha" className="text-[11px] text-[#dfba8f] hover:text-white">Esqueci minha senha</Link></div>
          <button disabled={loading} className="w-full py-3 bg-[#c2996b] text-[#070b10] text-xs font-bold uppercase tracking-wider rounded-sm flex items-center justify-center gap-2">{loading ? 'Autenticando...' : 'Entrar no painel'}<ArrowRight className="w-4 h-4" /></button>
        </form>
        <div className="mt-6 pt-5 border-t border-slate-800 text-center"><p className="text-xs text-slate-400 mb-3">Ainda não possui acesso?</p><button type="button" onClick={() => { setRequestOpen(true); setRequestSent(false); setError(null) }} className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#c2996b]/40 text-[#dfba8f] text-xs font-semibold uppercase rounded-sm hover:bg-[#c2996b]/10"><UserPlus className="w-4 h-4" /> Solicitar autorização</button></div>
      </div>
    </div>
    {requestOpen && <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"><div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#0d1117] border border-[#c2996b]/30 rounded-sm p-6 shadow-2xl">
      <div className="flex items-start justify-between gap-4"><div><h2 className="text-lg text-white font-medium">Solicitar autorização de acesso</h2><p className="text-xs text-slate-400 mt-1">Os dados serão enviados ao superuser. A conta será criada somente depois da aprovação.</p></div><button type="button" onClick={closeRequest} className="text-slate-400"><X className="w-5 h-5" /></button></div>
      {requestSent ? <div className="py-12 text-center"><CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" /><h3 className="mt-4 text-white font-medium">Solicitação enviada</h3><p className="mt-2 text-sm text-slate-400">Aguarde a análise e liberação do cadastro pelo superuser.</p><button type="button" onClick={closeRequest} className="mt-6 px-5 py-2.5 bg-[#c2996b] text-[#070b10] text-xs font-bold uppercase rounded-sm">Fechar</button></div> : <form onSubmit={handleRequest} className="grid sm:grid-cols-2 gap-4 mt-6">
        <RequestField label="Nome completo *"><input required minLength={2} className={inputClass} value={request.name} onChange={(e) => setRequest({ ...request, name: e.target.value })} /></RequestField>
        <RequestField label="E-mail *"><input required type="email" className={inputClass} value={request.email} onChange={(e) => setRequest({ ...request, email: e.target.value })} /></RequestField>
        <RequestField label="Telefone / WhatsApp *"><input required type="tel" inputMode="numeric" autoComplete="tel" maxLength={15} placeholder="(11) 99999-9999" className={inputClass} value={request.phone} onChange={(e) => setRequest({ ...request, phone: formatPhone(e.target.value) })} /></RequestField>
        <RequestField label="CPF ou CNPJ"><input inputMode="numeric" maxLength={18} placeholder="000.000.000-00" className={inputClass} value={request.document} onChange={(e) => setRequest({ ...request, document: formatCpfCnpj(e.target.value) })} /></RequestField>
        <RequestField label="Empresa / organização"><input className={inputClass} value={request.company} onChange={(e) => setRequest({ ...request, company: e.target.value })} /></RequestField>
        <RequestField label="Cargo / função"><input className={inputClass} value={request.job_title} onChange={(e) => setRequest({ ...request, job_title: e.target.value })} /></RequestField>
        <RequestField label="Nível solicitado"><select className={inputClass} value={request.requested_level} onChange={(e) => setRequest({ ...request, requested_level: e.target.value })}>{[1, 2, 3].map((level) => <option key={level} value={level}>Nível {level} — {FALLBACK_LEVEL_TITLES[level]}</option>)}</select></RequestField>
        <div className="sm:col-span-2"><RequestField label="Justificativa / necessidade de acesso *"><textarea required rows={4} maxLength={2000} className={inputClass} value={request.reason} onChange={(e) => setRequest({ ...request, reason: e.target.value })} /></RequestField></div>
        <div className="sm:col-span-2 flex justify-end gap-3 pt-2"><button type="button" onClick={closeRequest} className="px-4 py-2.5 border border-slate-700 text-slate-300 text-xs rounded-sm">Cancelar</button><button disabled={requesting} className="px-5 py-2.5 bg-[#c2996b] text-[#070b10] text-xs font-bold uppercase rounded-sm">{requesting ? 'Enviando...' : 'Enviar solicitação'}</button></div>
      </form>}
    </div></div>}
  </div>
}

function RequestField({ label, children }: { label: string; children: ReactNode }) { return <label className="block text-[11px] text-slate-300 uppercase tracking-wider space-y-1.5">{label}{children}</label> }
