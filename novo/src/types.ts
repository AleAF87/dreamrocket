export type CompanyId = 'bellagi' | 'dreamrocket' | 'geracao-3dmais'

export type Company = {
  id: CompanyId
  name: string
  shortName: string
  description: string
  logo: string
  accent: string
  accentSoft: string
  businessFocus: string
}

export type CustomerOrganization = {
  id: string
  companyId: CompanyId
  name: string
  legalName?: string
  document: string
  contact: string
}

export type Client = {
  id: string
  archived: boolean
  name: string
  document: string
  phone: string
  email: string
  business?: string
  agreement?: string
  status?: string
  statusDeadline?: string
  accounts?: Record<string, string>
  passwords?: Record<string, string>
  site?: string
  platform?: string
  otherAccounts?: string
  notes?: string
  linkedCompanyIds: CompanyId[]
  ownedBusinesses?: ClientOwnedBusiness[]
}

export type ClientOwnedBusiness = {
  id: string
  name: string
  legalName: string
  document: string
  contact: string
  archived: boolean
  registeredByCompanyId: CompanyId
  ownerClientIds: string[]
  ownerRoles: Record<string, string>
  accounts: Record<string, string>
  passwords: Record<string, string>
  site: string
  platform: string
  otherAccounts: string
  notes: string
}

export type ServiceStatus = 'orcamento' | 'aprovado'
export type ServiceStage = 'aguardando' | 'em_andamento' | 'concluido' | 'cancelado'

export type ServiceItem = {
  description: string
  cost: number
  expense: number
  status: ServiceStage
}

export type ServicePayment = {
  method: string
  date: string
  value: number
  installments: number
}

export type ServiceWorkLog = {
  date: string
  description: string
  hours: number
  status: ServiceStage
}

/**
 * Nome do tipo de aplicação configurado pela BellaGi. É texto livre porque
 * novos processos podem ser criados sem precisar publicar uma nova versão.
 */
export type ShirtArtProcess = string

export type ShirtArtPlacement = {
  id: string
  shirtPart: 'frente' | 'costas' | 'manga_direita' | 'manga_esquerda'
  label: string
  heightCm: number
  widthCm: number
  process: ShirtArtProcess
}

export type ShirtArtThirdPartyCost = {
  artId: string
  areaLabel: string
  process: ShirtArtProcess
  supplier: string
  uniformQuantity: number
  artsPerPrint: number
  printsNeeded: number
  costPerPrint: number
  totalCost: number
}

export type BellaGiApplicationServiceType = {
  id: string
  name: string
  archived: boolean
  supplier?: string
  /** Valores em texto para preservar a digitação brasileira (ex.: 12,50). */
  areaValues: Record<string, string>
  /** Quantidade de artes que cabe na mesma impressão/fração de folha. */
  areaCapacities?: Record<string, string>
  createdAt: string
}

export type Service = {
  id: string
  companyId: CompanyId
  clientId: string
  clientName: string
  title: string
  value: number
  dueDate: string
  status: ServiceStatus
  createdAt: string
  isDraft?: boolean
  description?: string
  requestDate?: string
  organizationName?: string
  expenses?: number
  discount?: number
  stage?: ServiceStage
  items?: ServiceItem[]
  payments?: ServicePayment[]
  workHistory?: ServiceWorkLog[]
  shirtArts?: ShirtArtPlacement[]
  uniformQuantity?: number
  shirtArtThirdPartyCosts?: ShirtArtThirdPartyCost[]
  details?: Record<string, string>
}
