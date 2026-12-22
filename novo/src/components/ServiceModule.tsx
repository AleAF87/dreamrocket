import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import type { BellaGiApplicationServiceType, Client, Company, CustomerOrganization, Service, ServiceItem, ServicePayment, ServiceStage, ServiceStatus, ServiceWorkLog, ShirtArtPlacement, ShirtArtProcess, ShirtArtThirdPartyCost } from '../types'
import { bellaGiApplicationAreas, bellaGiPartLabel, type BellaGiApplicationArea } from '../data/bellagiApplicationAreas'

type Props = {
  company: Company
  route: string
  clients: Client[]
  organizations: CustomerOrganization[]
  services: Service[]
  bellaGiApplicationTypes: BellaGiApplicationServiceType[]
  onNavigate: (path: string) => void
  onCreateClient: (client: Omit<Client, 'id'>) => Promise<Client>
  onCreateOrganization: (organization: Omit<CustomerOrganization, 'id' | 'companyId'>) => CustomerOrganization
  onCreateService: (service: Omit<Service, 'id' | 'companyId' | 'createdAt'>) => void
  onUpdateService: (id: string, patch: Partial<Service>) => void
}

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const toNumber = (value: string) => Number(value.replace('.', '').replace(',', '.')) || 0
const dateLabel = (date?: string) => date ? new Intl.DateTimeFormat('pt-BR').format(new Date(`${date}T12:00:00`)) : '—'
const digits = (value: string) => value.replace(/\D/g, '')
const normalizeText = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('pt-BR')
const maskCpf = (value: string) => { const clean = digits(value).slice(0, 11); return clean.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2') }
const maskCnpj = (value: string) => { const clean = digits(value).slice(0, 14); return clean.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2') }
const maskPhone = (value: string) => { const clean = digits(value).slice(0, 11); return clean.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2') }
const isValidEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value)
const isValidCpf = (value: string) => { const cpf = digits(value); if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false; const check = (length: number) => { const sum = cpf.slice(0, length).split('').reduce((total, digit, index) => total + Number(digit) * (length + 1 - index), 0); const remainder = (sum * 10) % 11; return remainder === 10 ? 0 : remainder }; return check(9) === Number(cpf[9]) && check(10) === Number(cpf[10]) }
const isValidCnpj = (value: string) => { const cnpj = digits(value); if (cnpj.length !== 14 || /^(\d)\1+$/.test(cnpj)) return false; const check = (base: string) => { let factor = base.length - 7; const sum = base.split('').reduce((total, digit) => { const result = total + Number(digit) * factor; factor = factor === 2 ? 9 : factor - 1; return result }, 0); const remainder = sum % 11; return remainder < 2 ? 0 : 11 - remainder }; return check(cnpj.slice(0, 12)) === Number(cnpj[12]) && check(cnpj.slice(0, 13)) === Number(cnpj[13]) }

export function ServiceModule(props: Props) {
  if (props.route.includes('/novo')) return <ServiceForm {...props} />
  return <ServiceList {...props} />
}

function ServiceList({ company, services, onNavigate, onUpdateService }: Props) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'todos' | 'rascunho' | ServiceStatus | ServiceStage>('todos')
  const own = services.filter((service) => service.companyId === company.id)
  const reportable = own.filter((service) => !service.isDraft)
  const filtered = own.filter((service) => {
    const term = search.trim().toLocaleLowerCase('pt-BR')
    const matchingText = !term || [service.title, service.clientName, service.organizationName, service.description].some((value) => value?.toLocaleLowerCase('pt-BR').includes(term))
    const matchingStatus = filter === 'todos' || (filter === 'rascunho' && service.isDraft) || service.status === filter || service.stage === filter
    return matchingText && matchingStatus
  })
  const approved = reportable.filter((service) => service.status === 'aprovado')
  const totalApproved = approved.reduce((sum, service) => sum + service.value, 0)
  const awaiting = reportable.filter((service) => service.status === 'orcamento').length
  const active = reportable.filter((service) => service.stage === 'em_andamento').length
  return <>
    <header className="page-heading service-heading"><div><p className="eyebrow">Operação</p><h1>Serviços</h1><p>Ordens de serviço, orçamentos, precificação, pagamentos e acompanhamento do trabalho.</p></div><button className="primary-action" onClick={() => onNavigate(`/empresa/${company.id}/servicos/novo`)}>+ Novo serviço</button></header>
    <section className="service-summary"><Summary label="Aprovados" value={money.format(totalApproved)} note="Valor contratado" /><Summary label="Orçamentos" value={String(awaiting)} note="Aguardando decisão" /><Summary label="Em andamento" value={String(active)} note="Produção ativa" /><Summary label="Total de serviços" value={String(reportable.length)} note="Rascunhos não entram" /></section>
    <section className="service-toolbar"><label className="service-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por cliente, empresa ou descrição..." /></label><select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}><option value="todos">Todos os status</option><option value="rascunho">Rascunhos</option><option value="orcamento">Orçamentos</option><option value="aprovado">Aprovados</option><option value="aguardando">Aguardando</option><option value="em_andamento">Em andamento</option><option value="concluido">Concluídos</option><option value="cancelado">Cancelados</option></select></section>
    <div className="table-card service-table"><table><thead><tr><th>Cliente / empresa</th><th>Pedido / entrega</th><th>Financeiro</th><th>Orçamento</th><th>Andamento</th><th className="align-right">Ações</th></tr></thead><tbody>{filtered.length ? filtered.map((service) => <tr key={service.id} className={service.isDraft ? 'draft-row' : ''}><td><strong>{service.clientName || 'Sem cliente definido'}</strong><small>{service.organizationName || 'Sem empresa vinculada'}</small></td><td><span>{service.isDraft ? 'Rascunho' : dateLabel(service.requestDate)}</span><small>Entrega: {service.isDraft ? '—' : dateLabel(service.dueDate)}</small></td><td>{service.isDraft ? <span className="table-muted">Não considerado</span> : <><strong>{money.format(service.value)}</strong><small>Lucro: {money.format(service.value - (service.expenses || 0) - (service.discount || 0))}</small></>}</td><td>{service.isDraft ? <span className="draft-badge">Rascunho</span> : <BudgetBadge status={service.status} />}</td><td>{service.isDraft ? <span className="table-muted">Sem status</span> : <StageBadge stage={service.stage || 'aguardando'} />}</td><td className="align-right">{!service.isDraft && service.status === 'orcamento' ? <button className="table-action approve" onClick={() => onUpdateService(service.id, { status: 'aprovado', stage: service.stage === 'aguardando' ? 'em_andamento' : service.stage })}>Aprovar</button> : <span className="table-muted">{service.isDraft ? 'Não publicado' : 'Registrado'}</span>}</td></tr>) : <tr><td colSpan={6} className="empty-cell">Nenhum serviço encontrado para estes filtros.</td></tr>}</tbody></table></div>
  </>
}

function ServiceForm({ company, clients, organizations, bellaGiApplicationTypes, onNavigate, onCreateClient, onCreateOrganization, onCreateService }: Props) {
  const [clientId, setClientId] = useState('')
  const [clientDocument, setClientDocument] = useState('')
  const [clientName, setClientName] = useState('')
  const [organizationDocument, setOrganizationDocument] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [description, setDescription] = useState('')
  const [requestDate, setRequestDate] = useState(new Date().toISOString().slice(0, 10))
  const [dueDate, setDueDate] = useState('')
  const [items, setItems] = useState<ServiceItem[]>([])
  const [itemDescription, setItemDescription] = useState('')
  const [itemCost, setItemCost] = useState('')
  const [itemExpense, setItemExpense] = useState('')
  const [deposit, setDeposit] = useState('')
  const [discount, setDiscount] = useState('')
  const [status, setStatus] = useState<ServiceStatus>('orcamento')
  const [stage, setStage] = useState<ServiceStage>('aguardando')
  const [payments, setPayments] = useState<ServicePayment[]>([])
  const [paymentMethod, setPaymentMethod] = useState('Pix')
  const [paymentDate, setPaymentDate] = useState('')
  const [paymentValue, setPaymentValue] = useState('')
  const [installments, setInstallments] = useState('1')
  const [workHistory, setWorkHistory] = useState<ServiceWorkLog[]>([])
  const [workDescription, setWorkDescription] = useState('')
  const [workDate, setWorkDate] = useState(new Date().toISOString().slice(0, 10))
  const [workHours, setWorkHours] = useState('')
  const [shirtArts, setShirtArts] = useState<ShirtArtPlacement[]>([])
  const [uniformQuantity, setUniformQuantity] = useState('1')
  const [quickClientOpen, setQuickClientOpen] = useState(false)
  const [quickClientName, setQuickClientName] = useState('')
  const [quickClientCpf, setQuickClientCpf] = useState('')
  const [quickClientPhone, setQuickClientPhone] = useState('')
  const [quickClientEmail, setQuickClientEmail] = useState('')
  const [quickClientNotes, setQuickClientNotes] = useState('')
  const [quickClientError, setQuickClientError] = useState('')
  const [quickCompanyOpen, setQuickCompanyOpen] = useState(false)
  const [quickCompanyName, setQuickCompanyName] = useState('')
  const [quickCompanyLegalName, setQuickCompanyLegalName] = useState('')
  const [quickCompanyCnpj, setQuickCompanyCnpj] = useState('')
  const [quickCompanyContact, setQuickCompanyContact] = useState('')
  const [quickCompanyError, setQuickCompanyError] = useState('')
  const client = clients.find((item) => item.id === clientId)
  const companyRecords = organizations.filter((item) => item.companyId === company.id)
  const selectClient = (item: AutocompleteRecord) => { setClientId(item.id); setClientDocument(item.document); setClientName(item.name) }
  const selectOrganization = (item: AutocompleteRecord) => { setOrganizationDocument(item.document); setOrganizationName(item.name) }
  const itemExpenses = items.reduce((sum, item) => sum + item.expense, 0)
  const uniforms = Math.max(0, Math.floor(Number(uniformQuantity) || 0))
  const shirtArtThirdPartyCosts: ShirtArtThirdPartyCost[] = company.id === 'bellagi' ? shirtArts.map((art) => {
    const applicationType = bellaGiApplicationTypes.find((item) => item.name === art.process)
    const artsPerPrint = Math.max(0, Math.floor(Number(applicationType?.areaCapacities?.[art.id]) || 0))
    const costPerPrint = toNumber(applicationType?.areaValues[art.id] || '')
    const printsNeeded = uniforms > 0 && artsPerPrint > 0 && costPerPrint > 0 ? Math.ceil(uniforms / artsPerPrint) : 0
    return { artId: art.id, areaLabel: `${bellaGiPartLabel(art.shirtPart)} · ${art.label}`, process: art.process, supplier: applicationType?.supplier?.trim() || 'Fornecedor não informado', uniformQuantity: uniforms, artsPerPrint, printsNeeded, costPerPrint, totalCost: printsNeeded * costPerPrint }
  }) : []
  const thirdPartyExpenses = shirtArtThirdPartyCosts.reduce((sum, item) => sum + item.totalCost, 0)
  const expenses = itemExpenses + thirdPartyExpenses
  const depositValue = toNumber(deposit)
  const discountValue = toNumber(discount)
  const netProfit = depositValue - expenses - discountValue
  const addItem = () => { if (!itemDescription.trim()) return; setItems((current) => [...current, { description: itemDescription.trim(), cost: toNumber(itemCost), expense: toNumber(itemExpense), status: 'aguardando' }]); setItemDescription(''); setItemCost(''); setItemExpense('') }
  const addPayment = () => { const value = toNumber(paymentValue); if (!value) return; setPayments((current) => [...current, { method: paymentMethod, date: paymentDate, value, installments: Math.max(1, Number(installments) || 1) }]); setPaymentValue(''); setPaymentDate(''); setInstallments('1') }
  const addWork = () => { if (!workDescription.trim()) return; setWorkHistory((current) => [...current, { description: workDescription.trim(), date: workDate, hours: toNumber(workHours), status: stage }]); setWorkDescription(''); setWorkHours('') }
  const closeQuickClient = () => { setQuickClientOpen(false); setQuickClientName(''); setQuickClientCpf(''); setQuickClientPhone(''); setQuickClientEmail(''); setQuickClientNotes(''); setQuickClientError('') }
  const closeQuickCompany = () => { setQuickCompanyOpen(false); setQuickCompanyName(''); setQuickCompanyLegalName(''); setQuickCompanyCnpj(''); setQuickCompanyContact(''); setQuickCompanyError('') }
  const saveQuickClient = async () => {
    if (!quickClientName.trim()) return setQuickClientError('Informe o nome completo do cliente.')
    if (quickClientCpf && !isValidCpf(quickClientCpf)) return setQuickClientError('Informe um CPF válido ou deixe o campo em branco.')
    if (quickClientEmail && !isValidEmail(quickClientEmail)) return setQuickClientError('Informe um e-mail válido ou deixe o campo em branco.')
    const duplicate = quickClientCpf && clients.find((item) => digits(item.document) === digits(quickClientCpf))
    if (duplicate) { selectClient(duplicate); closeQuickClient(); return }
    let created: Client
    try { created = await onCreateClient({ name: quickClientName.trim(), archived: false, document: quickClientCpf, phone: quickClientPhone, email: quickClientEmail.trim(), notes: quickClientNotes.trim() || undefined, linkedCompanyIds: [company.id] }) } catch (failure) { setQuickClientError(failure instanceof Error ? failure.message : 'Não foi possível salvar o cliente.'); return }
    selectClient(created); closeQuickClient()
  }
  const saveQuickCompany = () => {
    if (!quickCompanyName.trim()) return setQuickCompanyError('Informe o nome fantasia da empresa.')
    if (quickCompanyCnpj && !isValidCnpj(quickCompanyCnpj)) return setQuickCompanyError('Informe um CNPJ válido ou deixe o campo em branco.')
    const duplicate = quickCompanyCnpj && companyRecords.find((item) => digits(item.document) === digits(quickCompanyCnpj))
    if (duplicate) { selectOrganization(duplicate); closeQuickCompany(); return }
    const created = onCreateOrganization({ name: quickCompanyName.trim(), legalName: quickCompanyLegalName.trim() || undefined, document: quickCompanyCnpj, contact: quickCompanyContact.trim() })
    selectOrganization(created); closeQuickCompany()
  }
  const saveService = (isDraft: boolean) => { onCreateService({ clientId: client?.id || '', clientName: client?.name || clientName.trim(), organizationName, title: '', description: description.trim(), requestDate, dueDate, value: depositValue, expenses, discount: discountValue, status, stage, items, payments, workHistory, isDraft, shirtArts: company.id === 'bellagi' ? shirtArts : undefined, uniformQuantity: company.id === 'bellagi' ? uniforms : undefined, shirtArtThirdPartyCosts: company.id === 'bellagi' ? shirtArtThirdPartyCosts : undefined }); onNavigate(`/empresa/${company.id}/servicos`) }
  const submit = (event: FormEvent) => { event.preventDefault(); saveService(false) }
  return <><form className="service-form" onSubmit={submit}>
    <header className="page-heading"><div><p className="eyebrow">Novo serviço</p><h1>Ordem de serviço</h1><p>Preencha o que tiver disponível agora. Você pode salvar como rascunho sem gerar indicadores nem movimentações.</p></div><div className="header-actions"><button type="button" className="secondary-action" onClick={() => onNavigate(`/empresa/${company.id}/servicos`)}>Cancelar</button><button type="button" className="secondary-action draft-action" onClick={() => saveService(true)}>Salvar rascunho</button><button className="primary-action">Salvar serviço</button></div></header>
    <FormCard number="1" title="Cliente, empresa e identificação" description="Digite CPF, nome, CNPJ ou nome fantasia para localizar e completar os cadastros existentes." action={<div className="quick-actions"><button type="button" className="secondary-action" onClick={() => setQuickClientOpen(true)}>+ Cadastro rápido de cliente</button><button type="button" className="secondary-action" onClick={() => setQuickCompanyOpen(true)}>+ Cadastro rápido de empresa</button></div>}><div className="form-grid customer-grid"><AutocompleteField id="client-document" label="CPF do cliente" placeholder="000.000.000-00" value={clientDocument} mode="document" records={clients} selectedId={clientId} onType={(value) => { setClientDocument(maskCpf(value)); setClientName(''); setClientId('') }} onSelect={selectClient} empty="Nenhum cliente encontrado com este CPF." /><AutocompleteField id="client-name" label="Nome completo" placeholder="Digite o nome do cliente" value={clientName} mode="name" records={clients} selectedId={clientId} onType={(value) => { setClientName(value); setClientDocument(''); setClientId('') }} onSelect={selectClient} empty="Nenhum cliente encontrado com este nome." /><AutocompleteField id="company-document" label="CNPJ da empresa" placeholder="00.000.000/0000-00" value={organizationDocument} mode="document" records={companyRecords} onType={(value) => { setOrganizationDocument(maskCnpj(value)); setOrganizationName('') }} onSelect={selectOrganization} empty="Nenhuma empresa cadastrada com este CNPJ." /><AutocompleteField id="company-name" label="Nome fantasia da empresa" placeholder="Digite o nome fantasia" value={organizationName} mode="name" records={companyRecords} onType={(value) => { setOrganizationName(value); setOrganizationDocument('') }} onSelect={selectOrganization} empty="Nenhuma empresa encontrada com este nome." /><Field label="Data do pedido"><input type="date" value={requestDate} onChange={(event) => setRequestDate(event.target.value)} /></Field><Field label="Prazo estimado"><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></Field></div><Field label="Descrição completa"><textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Escopo, quantidades, entregáveis e especificações do pedido..." /></Field>{client ? <p className="linked-record">✓ Cliente vinculado: <strong>{client.name}</strong></p> : <p className="helper-text">O cliente é opcional; selecione uma sugestão quando quiser vinculá-lo ao histórico compartilhado.</p>}</FormCard>
    <FormCard number="2" title="Itens, custos e despesas" description="Monte os itens do serviço; as despesas formam o resumo financeiro automaticamente."><div className="add-row"><input value={itemDescription} onChange={(event) => setItemDescription(event.target.value)} placeholder="Descrição do item ou etapa" /><input value={itemCost} onChange={(event) => setItemCost(event.target.value)} inputMode="decimal" placeholder="Custo R$" /><input value={itemExpense} onChange={(event) => setItemExpense(event.target.value)} inputMode="decimal" placeholder="Despesa R$" /><button type="button" className="secondary-action" onClick={addItem}>Adicionar item</button></div>{items.length ? <MiniList rows={items.map((item) => ({ main: item.description, detail: `Custo ${money.format(item.cost)} · Despesa ${money.format(item.expense)}` }))} remove={(index) => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))} /> : <p className="helper-text">Inclua materiais, mão de obra, etapas ou serviços terceirizados.</p>}</FormCard>
    {company.id === 'bellagi' && <FormCard number="B" title="Artes na camiseta" description="Informe primeiro a quantidade de uniformes. Cada área marcada representa uma arte e recebe o tipo de serviço escolhido."><div className="uniform-quantity-control"><Field label="Quantidade deste uniforme"><input type="number" min="1" step="1" value={uniformQuantity} onChange={(event) => setUniformQuantity(event.target.value)} inputMode="numeric" /></Field><p>O custo terceirizado será calculado em blocos conforme a capacidade configurada para cada arte.</p></div><BellaGiArtSelector values={shirtArts} applicationTypes={bellaGiApplicationTypes} thirdPartyCosts={shirtArtThirdPartyCosts} totalThirdPartyCost={thirdPartyExpenses} onChange={setShirtArts} /></FormCard>}
    <FormCard number="3" title="Valores e margens" description="Valores são opcionais e ficam fora de qualquer indicador enquanto o registro estiver em rascunho."><div className="form-grid"><Field label="Valor cobrado / depósito"><input value={deposit} onChange={(event) => setDeposit(event.target.value)} inputMode="decimal" placeholder="0,00" /></Field><Field label="Despesas totais"><output>{money.format(expenses)}</output></Field><Field label="Desconto concedido"><input value={discount} onChange={(event) => setDiscount(event.target.value)} inputMode="decimal" placeholder="0,00" /></Field><Field label="Lucro líquido previsto"><output className={netProfit < 0 ? 'negative' : ''}>{money.format(netProfit)}</output></Field></div></FormCard>
    <FormCard number="4" title="Condições de pagamento" description="Registre entradas, forma de pagamento e parcelamento inicial."><div className="add-row payment-row"><select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option>Pix</option><option>Dinheiro</option><option>Cartão</option><option>Transferência</option><option>Boleto</option></select><input type="date" value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} /><input value={paymentValue} onChange={(event) => setPaymentValue(event.target.value)} inputMode="decimal" placeholder="Valor R$" /><input type="number" min="1" value={installments} onChange={(event) => setInstallments(event.target.value)} title="Parcelas" /><button type="button" className="secondary-action" onClick={addPayment}>Adicionar pagamento</button></div>{payments.length ? <MiniList rows={payments.map((item) => ({ main: `${item.method} · ${money.format(item.value)}`, detail: `${dateLabel(item.date)} · ${item.installments} parcela(s)` }))} remove={(index) => setPayments((current) => current.filter((_, itemIndex) => itemIndex !== index))} /> : <p className="helper-text">Você pode salvar o orçamento sem pagamento e incluir recebimentos depois.</p>}</FormCard>
    <FormCard number="5" title="Status e histórico de trabalho" description="Defina primeiro o orçamento e o status atual do serviço; depois registre as etapas executadas."><div className="service-status-controls"><div className="status-picker"><span>Situação do orçamento</span><div><button type="button" className={status === 'orcamento' ? 'selected quote' : ''} onClick={() => setStatus('orcamento')}>Orçamento</button><button type="button" className={status === 'aprovado' ? 'selected approved' : ''} onClick={() => setStatus('aprovado')}>Aprovado</button></div></div><div className="service-stage-control"><span>Status do serviço</span><div className="stage-stepper">{(['aguardando', 'em_andamento', 'concluido', 'cancelado'] as ServiceStage[]).map((item) => <button type="button" key={item} className={stage === item ? 'selected' : ''} onClick={() => setStage(item)}>{stageLabel(item)}</button>)}</div></div></div><div className="add-row work-row"><input type="date" value={workDate} onChange={(event) => setWorkDate(event.target.value)} /><input value={workDescription} onChange={(event) => setWorkDescription(event.target.value)} placeholder="Descrição da etapa" /><input value={workHours} onChange={(event) => setWorkHours(event.target.value)} inputMode="decimal" placeholder="Horas" /><button type="button" className="secondary-action" onClick={addWork}>Adicionar etapa</button></div>{workHistory.length ? <MiniList rows={workHistory.map((item) => ({ main: item.description, detail: `${dateLabel(item.date)} · ${item.hours || 0}h · ${stageLabel(item.status)}` }))} remove={(index) => setWorkHistory((current) => current.filter((_, itemIndex) => itemIndex !== index))} /> : <p className="helper-text">Nenhuma etapa adicionada ainda.</p>}</FormCard>
    <div className="form-actions bottom-actions"><button type="button" className="secondary-action" onClick={() => onNavigate(`/empresa/${company.id}/servicos`)}>Cancelar</button><button type="button" className="secondary-action draft-action" onClick={() => saveService(true)}>Salvar rascunho</button><button className="primary-action">Salvar serviço</button></div>
  </form><QuickDialog open={quickClientOpen} title="Cadastro rápido de cliente" description="O cliente será salvo e vinculado automaticamente a esta ordem de serviço." onClose={closeQuickClient}><div className="quick-form-grid"><Field label="Nome completo *"><input required value={quickClientName} onChange={(event) => setQuickClientName(event.target.value)} placeholder="Nome completo da pessoa física" /></Field><Field label="CPF (opcional)"><input value={quickClientCpf} onChange={(event) => setQuickClientCpf(maskCpf(event.target.value))} placeholder="000.000.000-00" inputMode="numeric" maxLength={14} /></Field><Field label="WhatsApp (opcional)"><input value={quickClientPhone} onChange={(event) => setQuickClientPhone(maskPhone(event.target.value))} placeholder="(00) 00000-0000" inputMode="tel" maxLength={15} /></Field><Field label="E-mail (opcional)"><input type="email" value={quickClientEmail} onChange={(event) => setQuickClientEmail(event.target.value)} placeholder="cliente@exemplo.com" /></Field></div><Field label="Observações (opcional)"><textarea value={quickClientNotes} onChange={(event) => setQuickClientNotes(event.target.value)} placeholder="Detalhes ou preferências do cliente..." /></Field>{quickClientError && <p className="dialog-error" role="alert">{quickClientError}</p>}<div className="form-actions"><button type="button" className="secondary-action" onClick={closeQuickClient}>Cancelar</button><button type="button" className="primary-action" onClick={saveQuickClient}>Salvar e vincular</button></div></QuickDialog><QuickDialog open={quickCompanyOpen} title="Cadastro rápido de empresa" description="A empresa será salva na empresa atual e selecionada nesta ordem de serviço." onClose={closeQuickCompany}><div className="quick-form-grid"><Field label="Nome fantasia *"><input required value={quickCompanyName} onChange={(event) => setQuickCompanyName(event.target.value)} placeholder="Ex.: Alfa Soluções" /></Field><Field label="CNPJ (opcional)"><input value={quickCompanyCnpj} onChange={(event) => setQuickCompanyCnpj(maskCnpj(event.target.value))} placeholder="00.000.000/0000-00" inputMode="numeric" maxLength={18} /></Field><Field label="Razão social (opcional)"><input value={quickCompanyLegalName} onChange={(event) => setQuickCompanyLegalName(event.target.value)} placeholder="Ex.: Alfa Soluções LTDA" /></Field><Field label="Contato (opcional)"><input value={quickCompanyContact} onChange={(event) => setQuickCompanyContact(event.target.value)} placeholder="Telefone ou e-mail" /></Field></div>{quickCompanyError && <p className="dialog-error" role="alert">{quickCompanyError}</p>}<div className="form-actions"><button type="button" className="secondary-action" onClick={closeQuickCompany}>Cancelar</button><button type="button" className="primary-action" onClick={saveQuickCompany}>Salvar e selecionar</button></div></QuickDialog></>
}

type AutocompleteRecord = { id: string; name: string; document: string }

function BellaGiArtSelector({ values, applicationTypes, thirdPartyCosts, totalThirdPartyCost, onChange }: { values: ShirtArtPlacement[]; applicationTypes: BellaGiApplicationServiceType[]; thirdPartyCosts: ShirtArtThirdPartyCost[]; totalThirdPartyCost: number; onChange: (values: ShirtArtPlacement[]) => void }) {
  const activeTypes = applicationTypes.filter((item) => !item.archived)
  const activeNames = activeTypes.map((item) => item.name)
  const availableNames = [...new Set([...activeNames, ...values.map((item) => item.process)])]
  const [bulkProcess, setBulkProcess] = useState<ShirtArtProcess>(activeNames[0] || '')
  const selected = (id: string) => values.some((item) => item.id === id)
  const toggle = (definition: BellaGiApplicationArea) => {
    if (selected(definition.id)) { onChange(values.filter((item) => item.id !== definition.id)); return }
    if (!activeNames.length) return
    const { positionClass: _, ...placement } = definition
    onChange([...values, { ...placement, process: bulkProcess || activeNames[0] }])
  }
  const updateProcess = (id: string, process: ShirtArtProcess) => onChange(values.map((item) => item.id === id ? { ...item, process } : item))
  const applyBulkProcess = () => onChange(values.map((item) => ({ ...item, process: bulkProcess })))
  const supplierTotals = thirdPartyCosts.reduce<Record<string, number>>((totals, item) => ({ ...totals, [item.supplier]: (totals[item.supplier] || 0) + item.totalCost }), {})
  const parts: { id: ShirtArtPlacement['shirtPart']; label: string; kind: 'shirt' | 'sleeve' }[] = [{ id: 'frente', label: 'Camiseta frente', kind: 'shirt' }, { id: 'manga_direita', label: 'Manga direita', kind: 'sleeve' }, { id: 'costas', label: 'Camiseta costas', kind: 'shirt' }, { id: 'manga_esquerda', label: 'Manga esquerda', kind: 'sleeve' }]
  return <div className="art-selector"><p className="art-selector-note">Cada área marcada representa uma arte. Clique novamente em uma área para removê-la.</p>{!activeNames.length && <p className="application-warning">Não há tipo de serviço ativo. Cadastre ou mantenha um tipo ativo em “Aplicações e valores”.</p>}<div className="shirt-map-grid">{parts.map((part) => <article className={`shirt-map-card ${part.kind}`} key={part.id}><header><h3>{part.label}</h3><span>{bellaGiApplicationAreas.filter((item) => item.shirtPart === part.id).length} área(s)</span></header><div className={`shirt-diagram ${part.id}`}>{bellaGiApplicationAreas.filter((item) => item.shirtPart === part.id).map((definition) => <button key={definition.id} type="button" disabled={!activeNames.length && !selected(definition.id)} onClick={() => toggle(definition)} className={`art-spot ${definition.positionClass} ${selected(definition.id) ? 'selected' : ''}`} aria-pressed={selected(definition.id)} title={`${definition.label} — ${definition.heightCm} × ${definition.widthCm} cm`}><span>{definition.heightCm}×{definition.widthCm}</span></button>)}</div><p className="diagram-caption">Toque nas marcações para selecionar a área.</p></article>)}</div>{values.length ? <section className="art-selection-list"><header><div><p className="eyebrow">Artes selecionadas</p><h3>{values.length} aplicação(ões) na lista</h3></div><div className="bulk-process"><label htmlFor="bulk-art-process">Aplicar a todas</label><select id="bulk-art-process" value={bulkProcess} onChange={(event) => setBulkProcess(event.target.value as ShirtArtProcess)}>{availableNames.map((name) => <option key={name} value={name}>{name}</option>)}</select><button type="button" className="secondary-action" onClick={applyBulkProcess} disabled={!bulkProcess}>Aplicar</button></div></header><ul>{values.map((item) => { const cost = thirdPartyCosts.find((row) => row.artId === item.id); const supplier = cost?.supplier || 'Fornecedor não informado'; const configured = Boolean(cost && cost.costPerPrint > 0 && cost.artsPerPrint > 0); const calculation = configured && cost ? `${cost.uniformQuantity} uniforme(s) ÷ ${cost.artsPerPrint} arte(s) por impressão = ${cost.printsNeeded} impressão(ões) × ${money.format(cost.costPerPrint)}` : 'Configure custo e capacidade desta área em Aplicações e valores.'; return <li key={item.id}><span><strong>{bellaGiPartLabel(item.shirtPart)} · {item.label}</strong><small>{item.heightCm} cm × {item.widthCm} cm · Fornecedor: {supplier} · {calculation}</small></span><select value={item.process} onChange={(event) => updateProcess(item.id, event.target.value as ShirtArtProcess)} aria-label={`Serviço de ${item.label}`}>{availableNames.map((name) => <option key={name} value={name}>{name}</option>)}</select><output className={configured ? '' : 'pending'}>{configured && cost ? money.format(cost.totalCost) : 'A configurar'}</output><button type="button" className="remove-art" onClick={() => onChange(values.filter((value) => value.id !== item.id))} aria-label={`Remover ${item.label}`}>×</button></li> })}</ul><footer className="art-cost-total"><div><span>Total por fornecedor</span>{Object.entries(supplierTotals).map(([supplier, total]) => <small key={supplier}>{supplier}: <strong>{money.format(total)}</strong></small>)}</div><span className="art-cost-grand-total">Total a pagar a terceiros <strong>{money.format(totalThirdPartyCost)}</strong></span></footer></section> : <p className="helper-text">Nenhuma área marcada ainda. Selecione uma ou mais artes no mapa acima.</p>}</div>
}

function QuickDialog({ open, title, description, onClose, children }: { open: boolean; title: string; description: string; onClose: () => void; children: ReactNode }) {
  if (!open) return null
  return <div className="quick-dialog-backdrop" role="presentation" onMouseDown={onClose}><section className="quick-dialog" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}><header><div><h2>{title}</h2><p>{description}</p></div><button type="button" className="dialog-close" onClick={onClose} aria-label="Fechar">×</button></header>{children}</section></div>
}

function AutocompleteField({ id, label, placeholder, value, mode, records, selectedId, onType, onSelect, empty }: { id: string; label: string; placeholder: string; value: string; mode: 'name' | 'document'; records: AutocompleteRecord[]; selectedId?: string; onType: (value: string) => void; onSelect: (record: AutocompleteRecord) => void; empty: string }) {
  const [open, setOpen] = useState(false)
  const normalizedQuery = mode === 'document' ? digits(value) : normalizeText(value)
  const matches = normalizedQuery ? records.filter((record) => (mode === 'document' ? digits(record.document) : normalizeText(record.name)).includes(normalizedQuery)).slice(0, 6) : []
  const change = (nextValue: string) => {
    onType(nextValue)
    setOpen(Boolean(nextValue.trim()))
    const exact = records.find((record) => mode === 'document' ? digits(record.document) === digits(nextValue) : normalizeText(record.name) === normalizeText(nextValue))
    if (exact) onSelect(exact)
  }
  return <div className="field autocomplete-field"><label htmlFor={id}>{label}</label><div className="autocomplete-control"><input id={id} required={label.includes('*')} value={value} onChange={(event) => change(event.target.value)} onFocus={() => { if (value.trim()) setOpen(true) }} onBlur={() => window.setTimeout(() => setOpen(false), 160)} placeholder={placeholder} autoComplete="off" inputMode={mode === 'document' ? 'numeric' : undefined} />{open && normalizedQuery && <div className="autocomplete-menu">{matches.length ? matches.map((record) => <button type="button" key={record.id} onMouseDown={() => { onSelect(record); setOpen(false) }} className={selectedId === record.id ? 'selected' : ''}><strong>{record.name}</strong><small>{record.document || 'Sem CPF/CNPJ cadastrado'}</small></button>) : <p>{empty}</p>}</div>}</div></div>
}

function FormCard({ number, title, description, action, children }: { number: string; title: string; description: string; action?: ReactNode; children: ReactNode }) { return <section className="form-card"><header><span>{number}</span><div><h2>{title}</h2><p>{description}</p></div>{action}</header>{children}</section> }
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }
function Summary({ label, value, note }: { label: string; value: string; note: string }) { return <article><span>{label}</span><strong>{value}</strong><small>{note}</small></article> }
function MiniList({ rows, remove }: { rows: { main: string; detail: string }[]; remove: (index: number) => void }) { return <ul className="mini-list">{rows.map((row, index) => <li key={`${row.main}-${index}`}><span><strong>{row.main}</strong><small>{row.detail}</small></span><button type="button" onClick={() => remove(index)} aria-label="Remover">×</button></li>)}</ul> }
function BudgetBadge({ status }: { status: ServiceStatus }) { return <span className={`status-badge ${status}`}>{status === 'aprovado' ? 'Aprovado' : 'Orçamento'}</span> }
function StageBadge({ stage }: { stage: ServiceStage }) { return <span className={`stage-badge ${stage}`}>{stageLabel(stage)}</span> }
function stageLabel(stage: ServiceStage) { return ({ aguardando: 'Aguardando', em_andamento: 'Em andamento', concluido: 'Concluído', cancelado: 'Cancelado' })[stage] }
