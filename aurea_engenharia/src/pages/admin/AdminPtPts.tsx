import { FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react'
import { BookOpen, CheckCircle2, ExternalLink, FileText, Flame, Info, List, Save, ShieldAlert } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { useToast } from '@/hooks/use-toast'
import { createPtPtsRecord, getPtPtsRecord, updatePtPtsRecord, type PtPtsPayload, type PtPtsRecord } from '@/services/ptPts'
import { formatCpfCnpj } from '@/lib/formatters'

type FormState = {
  title: string; process_type: 'PT' | 'PTS'; license_type: 'AVCB' | 'CLCB'; request_type: string
  decree_reference: string; built_area: string; building_height: string; total_floors: string
  max_population: string; building_address: string; location: string; owner_name: string
  owner_document: string; use_responsible: string; activity_cnae: string
  technical_responsible: string; professional_registration: string; main_occupancy: string
  fire_load: string; has_basement: boolean; has_group_f: boolean; has_specific_risks: boolean
  has_complex_measures: boolean; notes: string
}

const initialForm: FormState = {
  title: '', process_type: 'PTS', license_type: 'AVCB', request_type: 'Primeira regularização',
  decree_reference: 'Decreto Estadual nº 69.118/2024', built_area: '', building_height: '',
  total_floors: '', max_population: '', building_address: '', location: '', owner_name: '',
  owner_document: '', use_responsible: '', activity_cnae: '', technical_responsible: '',
  professional_registration: '', main_occupancy: '', fire_load: '', has_basement: false,
  has_group_f: false, has_specific_risks: false, has_complex_measures: false, notes: '',
}

const fieldClass = 'w-full mt-1.5 px-3 py-2.5 text-sm bg-[#151e2a] border border-slate-700/80 rounded-sm text-white focus:outline-none focus:border-[#c2996b] focus:ring-1 focus:ring-[#c2996b]'
const labelClass = 'block text-[11px] font-semibold uppercase tracking-wider text-slate-400'

function recordToForm(record: PtPtsRecord): FormState {
  return {
    title: record.title || '', process_type: record.process_type || 'PTS', license_type: record.license_type || 'AVCB',
    request_type: record.request_type || 'Primeira regularização', decree_reference: record.decree_reference || '',
    built_area: record.built_area ? String(record.built_area) : '', building_height: record.building_height ? String(record.building_height) : '',
    total_floors: record.total_floors ? String(record.total_floors) : '', max_population: record.max_population ? String(record.max_population) : '',
    building_address: record.building_address || '', location: record.location || '', owner_name: record.owner_name || '',
    owner_document: formatCpfCnpj(record.owner_document || ''), use_responsible: record.use_responsible || '', activity_cnae: record.activity_cnae || '',
    technical_responsible: record.technical_responsible || '', professional_registration: record.professional_registration || '',
    main_occupancy: record.main_occupancy || '', fire_load: record.fire_load ? String(record.fire_load) : '',
    has_basement: Boolean(record.has_basement), has_group_f: Boolean(record.has_group_f),
    has_specific_risks: Boolean(record.has_specific_risks), has_complex_measures: Boolean(record.has_complex_measures),
    notes: record.notes || '',
  }
}

export function AdminPtPts() {
  const [params] = useSearchParams()
  const editingId = params.get('id')
  const navigate = useNavigate()
  const { toast } = useToast()
  const [form, setForm] = useState<FormState>(initialForm)
  const [loading, setLoading] = useState(Boolean(editingId))
  const [saving, setSaving] = useState(false)
  const setField = <K extends keyof FormState>(field: K, value: FormState[K]) => setForm((current) => ({ ...current, [field]: value }))

  useEffect(() => {
    if (!editingId) return
    getPtPtsRecord(editingId).then((record) => setForm(recordToForm(record)))
      .catch(() => toast({ variant: 'destructive', title: 'Cadastro não encontrado.' }))
      .finally(() => setLoading(false))
  }, [editingId, toast])

  const assessment = useMemo(() => {
    const area = Number(form.built_area) || 0
    const height = Number(form.building_height) || 0
    const floors = Number(form.total_floors) || 0
    const population = Number(form.max_population) || 0
    const basicBand = (area > 0 && area <= 750 && floors <= 3) || (area > 0 && area <= 1500 && height <= 6)
    const restrictions = form.has_basement || form.has_group_f || form.has_specific_risks || form.has_complex_measures || population > 250
    return { canBePts: basicBand && !restrictions }
  }, [form])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    const numeric = (value: string) => value === '' ? 0 : Number(value)
    const payload: PtPtsPayload = {
      title: form.title, process_type: form.process_type, license_type: form.license_type,
      request_type: form.request_type, decree_reference: form.decree_reference,
      built_area: numeric(form.built_area), building_height: numeric(form.building_height),
      total_floors: numeric(form.total_floors), max_population: numeric(form.max_population),
      building_address: form.building_address, location: form.location, owner_name: form.owner_name,
      owner_document: form.owner_document, use_responsible: form.use_responsible,
      activity_cnae: form.activity_cnae, technical_responsible: form.technical_responsible,
      professional_registration: form.professional_registration, main_occupancy: form.main_occupancy,
      fire_load: numeric(form.fire_load), has_basement: form.has_basement, has_group_f: form.has_group_f,
      has_specific_risks: form.has_specific_risks, has_complex_measures: form.has_complex_measures,
      preliminary_result: assessment.canBePts ? 'PTS pode ser avaliado' : 'Análise técnica para PT indicada',
      notes: form.notes,
    }
    try {
      if (editingId) await updatePtPtsRecord(editingId, payload)
      else await createPtPtsRecord(payload)
      toast({ title: editingId ? 'Cadastro atualizado.' : 'Cadastro salvo.', description: 'Os dados foram gravados no PocketBase.' })
      navigate('/admin/pt-pts/cadastros')
    } catch (error) {
      console.error('Erro ao salvar pré-enquadramento:', error)
      toast({ variant: 'destructive', title: 'Não foi possível salvar.', description: 'Verifique a conexão e a migração do PocketBase.' })
    } finally { setSaving(false) }
  }

  if (loading) return <AdminLayout><div className="text-sm text-slate-400">Carregando cadastro...</div></AdminLayout>

  return <AdminLayout><form onSubmit={handleSubmit} className="space-y-6 max-w-6xl">
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
      <div><div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#dfba8f]"><Flame className="w-4 h-4" /> Segurança contra incêndio</div><h1 className="mt-2 text-2xl sm:text-3xl font-light text-white">{editingId ? 'Editar pré-enquadramento' : 'Novo pré-enquadramento PT / PTS'}</h1><p className="mt-2 max-w-3xl text-sm text-slate-400">Todos os campos são opcionais. Salve um cadastro incompleto e continue depois.</p></div>
      <div className="flex flex-wrap gap-2"><Link to="/admin/pt-pts/cadastros" className="inline-flex items-center gap-2 px-4 py-3 border border-slate-700 text-slate-300 text-xs font-semibold uppercase rounded-sm"><List className="w-4 h-4" /> Ver cadastros</Link><Link to="/admin/legislacao" className="inline-flex items-center gap-2 px-4 py-3 border border-[#c2996b]/40 text-[#dfba8f] text-xs font-semibold uppercase rounded-sm"><BookOpen className="w-4 h-4" /> Documentos oficiais</Link></div>
    </div>
    <div className="border border-amber-500/30 bg-amber-950/15 p-4 rounded-sm flex gap-3 text-xs text-amber-100/85"><Info className="w-5 h-5 shrink-0 text-amber-400" /><p><strong>Resultado indicativo.</strong> A confirmação do enquadramento deve ser feita pelo responsável técnico com as ITs vigentes.</p></div>
    <section className="grid lg:grid-cols-3 gap-5"><div className="lg:col-span-2 space-y-5">
      <Section title="1. Processo e edificação"><div className="grid sm:grid-cols-2 gap-4">
        <Field label="Nome da edificação ou referência"><input className={fieldClass} placeholder="Ex.: Edifício Comercial Centro" value={form.title} onChange={(e) => setField('title', e.target.value)} /></Field>
        <Field label="Tipo de processo"><select className={fieldClass} value={form.process_type} onChange={(e) => setField('process_type', e.target.value as 'PT' | 'PTS')}><option value="PT">Projeto Técnico — PT</option><option value="PTS">Projeto Técnico Simplificado — PTS</option></select></Field>
        <Field label="Licença pretendida"><select className={fieldClass} value={form.license_type} onChange={(e) => setField('license_type', e.target.value as 'AVCB' | 'CLCB')}><option>AVCB</option><option>CLCB</option></select></Field>
        <Field label="Tipo da solicitação"><select className={fieldClass} value={form.request_type} onChange={(e) => setField('request_type', e.target.value)}>{['Primeira regularização','Renovação','Alteração','Ampliação','Mudança de ocupação','Atualização de projeto'].map((item) => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Decreto de referência"><input className={fieldClass} value={form.decree_reference} onChange={(e) => setField('decree_reference', e.target.value)} /></Field>
        <NumberField label="Área construída total (m²)" value={form.built_area} onChange={(v) => setField('built_area', v)} />
        <NumberField label="Altura da edificação (m)" value={form.building_height} onChange={(v) => setField('building_height', v)} />
        <NumberField label="Pavimentos totais" value={form.total_floors} onChange={(v) => setField('total_floors', v)} />
        <NumberField label="Lotação máxima declarada" value={form.max_population} onChange={(v) => setField('max_population', v)} />
      </div></Section>
      <Section title="2. Identificação e responsáveis"><div className="grid sm:grid-cols-2 gap-4">
        <TextField label="Endereço da edificação" placeholder="Logradouro, número e complemento" value={form.building_address} onChange={(v) => setField('building_address', v)} />
        <TextField label="CEP e município / UF" placeholder="00000-000 · São Paulo / SP" value={form.location} onChange={(v) => setField('location', v)} />
        <TextField label="Proprietário (PF ou PJ)" placeholder="Nome ou razão social" value={form.owner_name} onChange={(v) => setField('owner_name', v)} />
        <MaskedTextField label="CPF / CNPJ" placeholder="000.000.000-00" value={form.owner_document} onChange={(v) => setField('owner_document', formatCpfCnpj(v))} maxLength={18} />
        <TextField label="Responsável pelo uso" placeholder="Se diferente do proprietário" value={form.use_responsible} onChange={(v) => setField('use_responsible', v)} />
        <TextField label="Atividade / CNAE" placeholder="Atividade exercida no imóvel" value={form.activity_cnae} onChange={(v) => setField('activity_cnae', v)} />
        <TextField label="Responsável técnico" placeholder="Nome e profissão" value={form.technical_responsible} onChange={(v) => setField('technical_responsible', v)} />
        <TextField label="Conselho, registro e cadastro CBPMESP" placeholder="CREA/CAU/CFT · número" value={form.professional_registration} onChange={(v) => setField('professional_registration', v)} />
      </div></Section>
      <Section title="3. Ocupação, riscos e medidas"><div className="grid sm:grid-cols-2 gap-4"><TextField label="Ocupação predominante" placeholder="Ex.: C-2 — Comércio" value={form.main_occupancy} onChange={(v) => setField('main_occupancy', v)} /><NumberField label="Carga de incêndio (MJ/m²)" value={form.fire_load} onChange={(v) => setField('fire_load', v)} /></div>
        <div className="mt-5 grid sm:grid-cols-2 gap-3"><CheckBox label="Possui subsolo relevante" checked={form.has_basement} onChange={(v) => setField('has_basement', v)} /><CheckBox label="Possui ocupação do Grupo F" checked={form.has_group_f} onChange={(v) => setField('has_group_f', v)} /><CheckBox label="Há riscos específicos" checked={form.has_specific_risks} onChange={(v) => setField('has_specific_risks', v)} /><CheckBox label="Há exigência de medidas complexas" checked={form.has_complex_measures} onChange={(v) => setField('has_complex_measures', v)} /></div>
        <div className="mt-5"><Field label="Observações"><textarea className={fieldClass} rows={4} maxLength={5000} value={form.notes} onChange={(e) => setField('notes', e.target.value)} /></Field></div>
      </Section>
    </div><aside className="space-y-5"><div className={`border p-5 rounded-sm ${assessment.canBePts ? 'border-emerald-500/40 bg-emerald-950/15' : 'border-amber-500/35 bg-amber-950/15'}`}>{assessment.canBePts ? <CheckCircle2 className="w-6 h-6 text-emerald-400" /> : <ShieldAlert className="w-6 h-6 text-amber-400" />}<h2 className="mt-3 text-base font-medium text-white">{assessment.canBePts ? 'PTS pode ser avaliado' : 'Análise técnica para PT indicada'}</h2><p className="mt-2 text-xs text-slate-400">Este resultado preliminar será salvo com o cadastro.</p></div>
      <div className="border border-slate-800 bg-[#0d1117] p-5 rounded-sm"><FileText className="w-5 h-5 text-[#dfba8f]" /><h2 className="mt-3 text-sm font-semibold text-white">Checklist documental</h2><p className="mt-2 text-xs text-slate-400">Confira formulários, responsabilidade técnica, plantas, memoriais e procurações aplicáveis.</p><Link to="/admin/legislacao" className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#dfba8f]">Documentos oficiais <ExternalLink className="w-3.5 h-3.5" /></Link></div>
      <button type="submit" disabled={saving} className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#c2996b] text-[#070b10] font-bold text-xs uppercase tracking-wider rounded-sm disabled:opacity-50"><Save className="w-4 h-4" /> {saving ? 'Salvando...' : editingId ? 'Atualizar cadastro' : 'Salvar cadastro'}</button>
    </aside></section>
  </form></AdminLayout>
}

function Section({ title, children }: { title: string; children: ReactNode }) { return <div className="border border-slate-800 bg-[#0d1117] p-5 rounded-sm"><h2 className="text-sm font-semibold text-white uppercase tracking-wider mb-5">{title}</h2>{children}</div> }
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className={labelClass}>{label}{children}</label> }
function TextField({ label, placeholder, value, onChange }: { label: string; placeholder: string; value: string; onChange: (value: string) => void }) { return <Field label={label}><input className={fieldClass} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} /></Field> }
function MaskedTextField({ label, placeholder, value, onChange, maxLength }: { label: string; placeholder: string; value: string; onChange: (value: string) => void; maxLength: number }) { return <Field label={label}><input className={`${fieldClass} font-mono`} inputMode="numeric" maxLength={maxLength} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} /></Field> }
function NumberField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) { return <Field label={label}><input className={fieldClass} type="number" min="0" step="any" value={value} onChange={(e) => onChange(e.target.value)} /></Field> }
function CheckBox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) { return <label className="flex items-start gap-3 p-3 rounded-sm bg-[#151e2a] border border-slate-800 cursor-pointer text-xs text-slate-300"><input type="checkbox" className="mt-0.5 accent-[#c2996b]" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{label}</span></label> }
