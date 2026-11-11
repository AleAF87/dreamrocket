import { useState, type FormEvent, type ReactNode } from 'react'
import { bellaGiApplicationAreas, bellaGiPartLabel } from '../data/bellagiApplicationAreas'
import type { BellaGiApplicationServiceType } from '../types'

type Props = {
  applicationTypes: BellaGiApplicationServiceType[]
  onCreate: (name: string, supplier: string) => void
  onArchive: (id: string) => void
  onRestore: (id: string) => void
  onSaveAreaValues: (typeId: string, name: string, areaValues: Record<string, string>, areaCapacities: Record<string, string>, supplier: string) => void
}

export function BellaGiApplicationSettings({ applicationTypes, onCreate, onArchive, onRestore, onSaveAreaValues }: Props) {
  const [showArchived, setShowArchived] = useState(false)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<BellaGiApplicationServiceType | null>(null)
  const activeTypes = applicationTypes.filter((item) => !item.archived)
  const archivedTypes = applicationTypes.filter((item) => item.archived)

  return <section className="application-settings">
    <header className="page-heading"><div><p className="eyebrow">BellaGi · configurações</p><h1>Aplicações e valores</h1><p>Gerencie os tipos de aplicação, fornecedores, custos terceirizados e capacidade de impressão.</p></div><button className="primary-action" onClick={() => setCreating(true)}>+ Novo tipo</button></header>
    <section className="application-directory"><header><div><h2>Tipos de serviço ativos</h2><p>{activeTypes.length} tipo(s) disponível(is) para novos orçamentos.</p></div>{archivedTypes.length > 0 && <button type="button" className="secondary-action" onClick={() => setShowArchived((current) => !current)}>{showArchived ? 'Ocultar arquivados' : `Ver arquivados (${archivedTypes.length})`}</button>}</header><ApplicationTable rows={activeTypes} empty="Nenhum tipo de serviço ativo." onEdit={setEditing} onArchive={onArchive} /></section>
    {showArchived && <section className="application-directory archived-directory"><header><div><h2>Tipos arquivados</h2><p>Não ficam disponíveis em novos orçamentos até serem reativados.</p></div></header><ApplicationTable rows={archivedTypes} empty="Nenhum tipo arquivado." onRestore={onRestore} /></section>}
    <CreateTypeDialog open={creating} existingTypes={applicationTypes} onClose={() => setCreating(false)} onCreate={(name, supplier) => { onCreate(name, supplier); setCreating(false) }} />
    {editing && <EditTypeDialog key={editing.id} item={editing} onClose={() => setEditing(null)} onSave={(name, areaValues, areaCapacities, supplier) => { onSaveAreaValues(editing.id, name, areaValues, areaCapacities, supplier); setEditing(null) }} />}
  </section>
}

function ApplicationTable({ rows, empty, onEdit, onArchive, onRestore }: { rows: BellaGiApplicationServiceType[]; empty: string; onEdit?: (item: BellaGiApplicationServiceType) => void; onArchive?: (id: string) => void; onRestore?: (id: string) => void }) {
  return <div className="application-table"><table><thead><tr><th>Tipo de serviço</th><th>Fornecedor</th><th className="align-right">Ações</th></tr></thead><tbody>{rows.length ? rows.map((item) => <tr key={item.id}><td><strong>{item.name}</strong></td><td>{item.supplier || <span className="table-muted">Não informado</span>}</td><td className="align-right"><div className="application-row-actions">{onEdit && <button type="button" className="table-action edit" onClick={() => onEdit(item)}>Editar</button>}{onArchive && <button type="button" className="table-action archive" onClick={() => onArchive(item.id)}>Arquivar</button>}{onRestore && <button type="button" className="table-action restore" onClick={() => onRestore(item.id)}>Reativar</button>}</div></td></tr>) : <tr><td colSpan={3} className="empty-cell">{empty}</td></tr>}</tbody></table></div>
}

function CreateTypeDialog({ open, existingTypes, onClose, onCreate }: { open: boolean; existingTypes: BellaGiApplicationServiceType[]; onClose: () => void; onCreate: (name: string, supplier: string) => void }) {
  const [name, setName] = useState('')
  const [supplier, setSupplier] = useState('')
  const [error, setError] = useState('')
  const submit = (event: FormEvent) => { event.preventDefault(); const cleanName = name.trim(); const cleanSupplier = supplier.trim(); if (!cleanName || !cleanSupplier) return setError('Informe o tipo de serviço e o fornecedor.'); if (existingTypes.some((item) => item.name.localeCompare(cleanName, 'pt-BR', { sensitivity: 'accent' }) === 0)) return setError('Já existe um tipo de serviço com este nome.'); onCreate(cleanName, cleanSupplier) }
  return <ApplicationDialog open={open} title="Novo tipo de serviço" description="Informe o tipo e o fornecedor. Os valores por área poderão ser preenchidos ao editar o registro." onClose={onClose}><form onSubmit={submit}><div className="quick-form-grid"><ConfigField label="Tipo de serviço"><input autoFocus value={name} onChange={(event) => { setName(event.target.value); setError('') }} placeholder="Ex.: DTF" /></ConfigField><ConfigField label="Fornecedor"><input value={supplier} onChange={(event) => { setSupplier(event.target.value); setError('') }} placeholder="Nome do fornecedor" /></ConfigField></div>{error && <p className="dialog-error" role="alert">{error}</p>}<DialogActions cancel={onClose} label="Criar tipo" /></form></ApplicationDialog>
}

function EditTypeDialog({ item, onClose, onSave }: { item: BellaGiApplicationServiceType; onClose: () => void; onSave: (name: string, areaValues: Record<string, string>, areaCapacities: Record<string, string>, supplier: string) => void }) {
  const [name, setName] = useState(item.name)
  const [supplier, setSupplier] = useState(item.supplier || '')
  const [areaValues, setAreaValues] = useState<Record<string, string>>(item.areaValues)
  const [areaCapacities, setAreaCapacities] = useState<Record<string, string>>(item.areaCapacities || {})
  const [error, setError] = useState('')
  const submit = (event: FormEvent) => { event.preventDefault(); if (!name.trim() || !supplier.trim()) return setError('Informe o tipo de serviço e o fornecedor.'); onSave(name.trim(), areaValues, areaCapacities, supplier.trim()) }
  return <ApplicationDialog open title={`Editar ${item.name}`} description="O custo é pago ao terceirizado por impressão; a capacidade define quantas artes cabem nela." onClose={onClose}><form onSubmit={submit}><div className="quick-form-grid"><ConfigField label="Tipo de serviço"><input value={name} onChange={(event) => { setName(event.target.value); setError('') }} /></ConfigField><ConfigField label="Fornecedor"><input value={supplier} onChange={(event) => { setSupplier(event.target.value); setError('') }} /></ConfigField></div><div className="application-area-table dialog-area-table"><table><thead><tr><th>Área</th><th>Medida</th><th>Custo / impressão</th><th>Artes por impressão</th></tr></thead><tbody>{bellaGiApplicationAreas.map((area) => <tr key={area.id}><td><strong>{bellaGiPartLabel(area.shirtPart)} · {area.label}</strong></td><td>{area.heightCm} × {area.widthCm} cm</td><td><label className="price-input"><span>R$</span><input value={areaValues[area.id] || ''} onChange={(event) => setAreaValues((current) => ({ ...current, [area.id]: event.target.value }))} inputMode="decimal" placeholder="0,00" aria-label={`Custo de ${area.label}`} /></label></td><td><input className="capacity-input" value={areaCapacities[area.id] || ''} onChange={(event) => setAreaCapacities((current) => ({ ...current, [area.id]: event.target.value.replace(/\D/g, '') }))} inputMode="numeric" placeholder="Ex.: 8" aria-label={`Capacidade de ${area.label}`} /></td></tr>)}</tbody></table></div>{error && <p className="dialog-error" role="alert">{error}</p>}<DialogActions cancel={onClose} label="Salvar alterações" /></form></ApplicationDialog>
}

function ApplicationDialog({ open, title, description, onClose, children }: { open: boolean; title: string; description: string; onClose: () => void; children: ReactNode }) { if (!open) return null; return <div className="quick-dialog-backdrop" role="presentation" onMouseDown={onClose}><section className="quick-dialog application-dialog" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}><header><div><h2>{title}</h2><p>{description}</p></div><button type="button" className="dialog-close" onClick={onClose} aria-label="Fechar">×</button></header>{children}</section></div> }
function ConfigField({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }
function DialogActions({ cancel, label }: { cancel: () => void; label: string }) { return <div className="form-actions"><button type="button" className="secondary-action" onClick={cancel}>Cancelar</button><button className="primary-action">{label}</button></div> }
