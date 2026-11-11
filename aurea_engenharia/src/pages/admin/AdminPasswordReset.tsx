import { FormEvent, useState } from 'react'
import { ArrowLeft, CheckCircle2, KeyRound, Mail, ShieldAlert } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { AureaLogo } from '@/components/AureaLogo'
import { confirmPasswordReset, requestPasswordReset } from '@/services/auth'

const inputClass = 'w-full px-3 py-2.5 text-sm bg-[#151e2a] border border-slate-700/80 rounded-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c2996b]'

export function AdminPasswordReset() {
  const [params] = useSearchParams()
  const directToken = params.get('token')?.trim() || ''
  const resetUrl = params.get('reset_url')?.trim() || ''
  // O Skip fornece {RESET_URL} (a URL completa), mas não expõe o token como
  // variável isolada. Aceitamos a URL completa para o botão funcionar no local.
  let token = directToken
  if (!token && resetUrl) {
    try {
      token = new URL(resetUrl).searchParams.get('token')?.trim() || ''
    } catch {
      token = resetUrl.match(/[?&]token=([^&]+)/)?.[1]?.trim() || ''
    }
  }
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRequest = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await requestPasswordReset(email)
      setSuccess(true)
    } catch {
      setError('Não foi possível enviar o e-mail. Verifique a configuração de e-mail do sistema.')
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError('A nova senha deve possuir pelo menos 8 caracteres.')
      return
    }
    if (password !== passwordConfirm) {
      setError('A confirmação da senha não confere.')
      return
    }
    setLoading(true)
    try {
      await confirmPasswordReset(token, password, passwordConfirm)
      setPassword('')
      setPasswordConfirm('')
      setSuccess(true)
    } catch {
      setError('O link é inválido ou expirou. Solicite um novo e-mail de recuperação.')
    } finally {
      setLoading(false)
    }
  }

  return <div className="admin-auth-page min-h-screen bg-[#041935] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
    <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#c2996b]/10 blur-[120px] rounded-full" />
    <div className="w-full max-w-md relative z-10">
      <div className="text-center mb-6"><Link to="/admin/login" className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-[#dfba8f] mb-6"><ArrowLeft className="w-3.5 h-3.5" /> Voltar ao login</Link><div className="flex justify-center"><AureaLogo variant="card" height={64} className="py-2 px-5" alt="AUREA Engenharia Consultiva" /></div></div>
      <div className="bg-[#0d1117] border border-[#c2996b]/30 rounded-sm p-6 sm:p-8 shadow-2xl">
        <div className="w-10 h-10 flex items-center justify-center border border-[#c2996b]/30 bg-[#c2996b]/10 text-[#dfba8f] rounded-sm"><KeyRound className="w-5 h-5" /></div>
        <h1 className="mt-4 text-lg font-medium text-white">{token ? 'Definir nova senha' : 'Recuperar acesso'}</h1>
        <p className="mt-1 text-xs text-slate-400">{token ? 'Crie uma nova senha para acessar a área restrita.' : 'Enviaremos um link para o e-mail cadastrado após a aprovação da conta.'}</p>

        {error && <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex gap-2"><ShieldAlert className="w-4 h-4 shrink-0" />{error}</div>}

        {success ? <div className="mt-6 py-6 text-center"><CheckCircle2 className="w-11 h-11 text-emerald-400 mx-auto" /><h2 className="mt-4 text-sm font-medium text-white">{token ? 'Senha definida com sucesso' : 'Confira seu e-mail'}</h2><p className="mt-2 text-xs text-slate-400">{token ? 'Você já pode entrar com sua nova senha.' : 'Se existir uma conta aprovada para esse endereço, o link de recuperação será enviado.'}</p><Link to="/admin/login" className="mt-6 inline-flex px-5 py-2.5 bg-[#c2996b] text-[#070b10] text-xs font-bold uppercase rounded-sm">Ir para o login</Link></div> : token ? <form onSubmit={handleConfirm} className="space-y-4 mt-6">
          <label className="block text-xs text-slate-300 uppercase tracking-wider">Nova senha<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={`${inputClass} mt-1.5`} /></label>
          <label className="block text-xs text-slate-300 uppercase tracking-wider">Confirmar nova senha<input required type="password" minLength={8} autoComplete="new-password" value={passwordConfirm} onChange={(event) => setPasswordConfirm(event.target.value)} className={`${inputClass} mt-1.5`} /></label>
          <button disabled={loading} className="w-full py-3 bg-[#c2996b] text-[#070b10] text-xs font-bold uppercase tracking-wider rounded-sm">{loading ? 'Salvando...' : 'Definir nova senha'}</button>
        </form> : <form onSubmit={handleRequest} className="space-y-4 mt-6">
          <label className="block text-xs text-slate-300 uppercase tracking-wider">E-mail cadastrado<div className="relative mt-1.5"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" /><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={`${inputClass} pl-9`} /></div></label>
          <button disabled={loading} className="w-full py-3 bg-[#c2996b] text-[#070b10] text-xs font-bold uppercase tracking-wider rounded-sm">{loading ? 'Enviando...' : 'Enviar link de recuperação'}</button>
        </form>}
      </div>
    </div>
  </div>
}
