import { useCallback, useEffect, useState } from 'react'
import { Edit3, FilePlus2, Search, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { deletePtPtsRecord, getPtPtsRecords, type PtPtsRecord } from '@/services/ptPts'
import { useToast } from '@/hooks/use-toast'

export function AdminPtPtsList() {
  const { toast } = useToast()
  const [records, setRecords] = useState<PtPtsRecord[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const result = await getPtPtsRecords(1, 100, search)
      setRecords(result.items)
    } catch {
      toast({ variant: 'destructive', title: 'Não foi possível carregar os cadastros.' })
    } finally {
      setLoading(false)
    }
  }, [search, toast])

  useEffect(() => {
    const timer = window.setTimeout(load, 250)
    return () => window.clearTimeout(timer)
  }, [load])

  const remove = async (record: PtPtsRecord) => {
    if (!window.confirm(`Excluir o cadastro “${record.title || 'Sem identificação'}”?`)) return
    try {
      await deletePtPtsRecord(record.id)
      setRecords((items) => items.filter((item) => item.id !== record.id))
      toast({ title: 'Cadastro excluído.' })
    } catch {
      toast({ variant: 'destructive', title: 'Não foi possível excluir.' })
    }
  }

  return <AdminLayout><div className="space-y-6">
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div><p className="text-[10px] uppercase tracking-[0.16em] text-[#dfba8f] font-semibold">PT / PTS</p><h1 className="mt-1 text-2xl font-light text-white">Cadastros de pré-enquadramento</h1><p className="mt-2 text-sm text-slate-400">Consulte, edite ou exclua os levantamentos salvos.</p></div>
      <Link to="/admin/pt-pts" className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#c2996b] text-[#070b10] text-xs font-bold uppercase rounded-sm"><FilePlus2 className="w-4 h-4" /> Novo cadastro</Link>
    </div>
    <div className="relative max-w-xl"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome, endereço, proprietário ou documento..." className="w-full pl-10 pr-3 py-3 bg-[#151e2a] border border-slate-700 rounded-sm text-sm text-white" /></div>
    <div className="border border-slate-800 bg-[#0d1117] rounded-sm overflow-x-auto"><table className="w-full min-w-[780px] text-left">
      <thead className="bg-[#151e2a] text-[10px] uppercase tracking-wider text-slate-400"><tr><th className="p-4">Identificação</th><th className="p-4">Processo</th><th className="p-4">Edificação</th><th className="p-4">Resultado</th><th className="p-4">Atualizado</th><th className="p-4 text-right">Ações</th></tr></thead>
      <tbody className="divide-y divide-slate-800">
        {records.map((record) => <tr key={record.id} className="text-sm">
          <td className="p-4"><div className="font-medium text-white">{record.title || 'Sem identificação'}</div><div className="text-xs text-slate-500">{record.owner_name || 'Proprietário não informado'}</div></td>
          <td className="p-4 text-slate-300">{record.process_type || '—'} · {record.license_type || '—'}</td>
          <td className="p-4 text-slate-400 max-w-xs truncate">{record.building_address || record.location || '—'}</td>
          <td className="p-4"><span className="text-xs text-[#dfba8f]">{record.preliminary_result || 'Não calculado'}</span></td>
          <td className="p-4 text-xs text-slate-400">{record.updated ? new Date(record.updated).toLocaleDateString('pt-BR') : '—'}</td>
          <td className="p-4"><div className="flex justify-end gap-2"><Link to={`/admin/pt-pts?id=${record.id}`} className="p-2 text-[#dfba8f] border border-[#c2996b]/30 rounded-sm" title="Editar"><Edit3 className="w-4 h-4" /></Link><button type="button" onClick={() => remove(record)} className="p-2 text-rose-400 border border-rose-500/30 rounded-sm" title="Excluir"><Trash2 className="w-4 h-4" /></button></div></td>
        </tr>)}
        {!loading && records.length === 0 && <tr><td colSpan={6} className="p-10 text-center text-sm text-slate-500">Nenhum cadastro encontrado.</td></tr>}
        {loading && <tr><td colSpan={6} className="p-10 text-center text-sm text-slate-500">Carregando...</td></tr>}
      </tbody>
    </table></div>
  </div></AdminLayout>
}
