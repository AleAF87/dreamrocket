import pb from '@/lib/pocketbase/client'
import { ClientRecord, mapClientRecord } from './clients'

export interface CompanyRecord {
  id: string
  legal_name: string
  trade_name?: string
  cnpj: string
  state_registration?: string
  municipal_registration?: string
  cnae?: string
  email?: string
  phone?: string
  whatsapp?: string
  legal_rep_id?: string
  client_ids?: string[]
  // Endereço fiscal
  fiscal_cep?: string
  fiscal_street?: string
  fiscal_number?: string
  fiscal_complement?: string
  fiscal_neighborhood?: string
  fiscal_city?: string
  fiscal_state?: string
  // Imóvel / Edificação
  diff_building_address?: boolean
  building_cep?: string
  building_street?: string
  building_number?: string
  building_complement?: string
  building_neighborhood?: string
  building_city?: string
  building_state?: string
  notes?: string
  active: boolean
  created: string
  updated: string
  // Expansões
  expand?: {
    legal_rep_id?: any
    client_ids?: any[]
  }
}

export interface CompanyPayload {
  legal_name: string
  trade_name?: string
  cnpj: string
  state_registration?: string
  municipal_registration?: string
  cnae?: string
  email?: string
  phone?: string
  whatsapp?: string
  legal_rep_id?: string
  client_ids?: string[]
  fiscal_cep?: string
  fiscal_street?: string
  fiscal_number?: string
  fiscal_complement?: string
  fiscal_neighborhood?: string
  fiscal_city?: string
  fiscal_state?: string
  diff_building_address?: boolean
  building_cep?: string
  building_street?: string
  building_number?: string
  building_complement?: string
  building_neighborhood?: string
  building_city?: string
  building_state?: string
  notes?: string
  active?: boolean
}

function extractField(record: any, field: string): any {
  if (!record) return undefined
  if (typeof record.get === 'function') {
    return record.get(field)
  }
  return record[field]
}

export function mapCompanyRecord(record: any): CompanyRecord {
  let clientIds: string[] = []
  const rawClientIds = extractField(record, 'client_ids')
  if (Array.isArray(rawClientIds)) {
    clientIds = rawClientIds
  } else if (typeof rawClientIds === 'string' && rawClientIds.trim()) {
    try {
      const parsed = JSON.parse(rawClientIds)
      if (Array.isArray(parsed)) clientIds = parsed
    } catch {
      clientIds = [rawClientIds]
    }
  }

  return {
    id: record.id,
    legal_name: extractField(record, 'legal_name') || '',
    trade_name: extractField(record, 'trade_name') || '',
    cnpj: extractField(record, 'cnpj') || '',
    state_registration: extractField(record, 'state_registration') || '',
    municipal_registration: extractField(record, 'municipal_registration') || '',
    cnae: extractField(record, 'cnae') || '',
    email: extractField(record, 'email') || '',
    phone: extractField(record, 'phone') || '',
    whatsapp: extractField(record, 'whatsapp') || '',
    legal_rep_id: extractField(record, 'legal_rep_id') || '',
    client_ids: clientIds,
    fiscal_cep: extractField(record, 'fiscal_cep') || '',
    fiscal_street: extractField(record, 'fiscal_street') || '',
    fiscal_number: extractField(record, 'fiscal_number') || '',
    fiscal_complement: extractField(record, 'fiscal_complement') || '',
    fiscal_neighborhood: extractField(record, 'fiscal_neighborhood') || '',
    fiscal_city: extractField(record, 'fiscal_city') || '',
    fiscal_state: extractField(record, 'fiscal_state') || '',
    diff_building_address: Boolean(extractField(record, 'diff_building_address')),
    building_cep: extractField(record, 'building_cep') || '',
    building_street: extractField(record, 'building_street') || '',
    building_number: extractField(record, 'building_number') || '',
    building_complement: extractField(record, 'building_complement') || '',
    building_neighborhood: extractField(record, 'building_neighborhood') || '',
    building_city: extractField(record, 'building_city') || '',
    building_state: extractField(record, 'building_state') || '',
    notes: extractField(record, 'notes') || '',
    active: extractField(record, 'active') !== false,
    created: extractField(record, 'created') || '',
    updated: extractField(record, 'updated') || '',
    expand: record.expand,
  }
}

export async function getCompanies(
  page = 1,
  perPage = 50,
  search = '',
): Promise<{
  items: CompanyRecord[]
  totalItems: number
  page: number
  totalPages: number
}> {
  let filter = ''
  if (search.trim()) {
    const s = search.trim().replace(/'/g, "\\'")
    filter = `legal_name ~ '${s}' || trade_name ~ '${s}' || cnpj ~ '${s}' || fiscal_city ~ '${s}'`
  }

  const res = await pb.collection('companies').getList(page, perPage, {
    sort: '-created',
    filter,
    expand: 'legal_rep_id,client_ids',
  })

  return {
    items: res.items.map((r) => mapCompanyRecord(r)),
    totalItems: res.totalItems,
    page: res.page,
    totalPages: res.totalPages,
  }
}

export async function getAllCompanies(): Promise<CompanyRecord[]> {
  const res = await pb.collection('companies').getFullList({
    sort: 'legal_name',
    expand: 'legal_rep_id,client_ids',
  })
  return res.map((r) => mapCompanyRecord(r))
}

export async function getCompanyById(id: string): Promise<CompanyRecord> {
  const res = await pb.collection('companies').getOne(id, {
    expand: 'legal_rep_id,client_ids',
  })
  return mapCompanyRecord(res)
}

export async function createCompany(data: CompanyPayload): Promise<CompanyRecord> {
  const res = await pb.collection('companies').create({
    ...data,
    active: data.active !== false,
  })
  return mapCompanyRecord(res)
}

export async function updateCompany(
  id: string,
  data: Partial<CompanyPayload>,
): Promise<CompanyRecord> {
  const res = await pb.collection('companies').update(id, data)
  return mapCompanyRecord(res)
}

export async function deleteCompany(id: string): Promise<boolean> {
  return await pb.collection('companies').delete(id)
}
