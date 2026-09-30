import pb from '@/lib/pocketbase/client'

export interface ClientRecord {
  id: string
  name: string
  cpf: string
  rg?: string
  email?: string
  phone?: string
  whatsapp?: string
  profession?: string
  cep?: string
  street?: string
  number?: string
  complement?: string
  neighborhood?: string
  city?: string
  state?: string
  notes?: string
  active: boolean
  created: string
  updated: string
  // Relações computadas/expandidas na visualização
  companiesCount?: number
  servicesCount?: number
}

export interface ClientPayload {
  name: string
  cpf: string
  rg?: string
  email?: string
  phone?: string
  whatsapp?: string
  profession?: string
  cep?: string
  street?: string
  number?: string
  complement?: string
  neighborhood?: string
  city?: string
  state?: string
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

export function mapClientRecord(record: any): ClientRecord {
  return {
    id: record.id,
    name: extractField(record, 'name') || '',
    cpf: extractField(record, 'cpf') || '',
    rg: extractField(record, 'rg') || '',
    email: extractField(record, 'email') || '',
    phone: extractField(record, 'phone') || '',
    whatsapp: extractField(record, 'whatsapp') || '',
    profession: extractField(record, 'profession') || '',
    cep: extractField(record, 'cep') || '',
    street: extractField(record, 'street') || '',
    number: extractField(record, 'number') || '',
    complement: extractField(record, 'complement') || '',
    neighborhood: extractField(record, 'neighborhood') || '',
    city: extractField(record, 'city') || '',
    state: extractField(record, 'state') || '',
    notes: extractField(record, 'notes') || '',
    active: extractField(record, 'active') !== false,
    created: extractField(record, 'created') || '',
    updated: extractField(record, 'updated') || '',
  }
}

export async function getClients(
  page = 1,
  perPage = 50,
  search = '',
): Promise<{
  items: ClientRecord[]
  totalItems: number
  page: number
  totalPages: number
}> {
  let filter = ''
  if (search.trim()) {
    const s = search.trim().replace(/'/g, "\\'")
    filter = `name ~ '${s}' || cpf ~ '${s}' || email ~ '${s}' || city ~ '${s}'`
  }

  const res = await pb.collection('clients').getList(page, perPage, {
    sort: '-created',
    filter,
  })

  return {
    items: res.items.map((r) => mapClientRecord(r)),
    totalItems: res.totalItems,
    page: res.page,
    totalPages: res.totalPages,
  }
}

export async function getAllClients(): Promise<ClientRecord[]> {
  const res = await pb.collection('clients').getFullList({
    sort: 'name',
  })
  return res.map((r) => mapClientRecord(r))
}

export async function getClientById(id: string): Promise<ClientRecord> {
  const res = await pb.collection('clients').getOne(id)
  return mapClientRecord(res)
}

export async function createClient(data: ClientPayload): Promise<ClientRecord> {
  const res = await pb.collection('clients').create({
    ...data,
    active: data.active !== false,
  })
  return mapClientRecord(res)
}

export async function updateClient(
  id: string,
  data: Partial<ClientPayload>,
): Promise<ClientRecord> {
  const res = await pb.collection('clients').update(id, data)
  return mapClientRecord(res)
}

export async function deleteClient(id: string): Promise<boolean> {
  return await pb.collection('clients').delete(id)
}
