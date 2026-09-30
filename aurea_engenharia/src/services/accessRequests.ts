import pb from '@/lib/pocketbase/client'

export interface AccessRequestPayload {
  name: string
  email: string
  phone: string
  document?: string
  company?: string
  job_title?: string
  requested_level?: number
  reason: string
  status?: 'pending' | 'approved' | 'rejected'
  review_notes?: string
}

export interface AccessRequestRecord extends AccessRequestPayload {
  id: string
  status: 'pending' | 'approved' | 'rejected'
  created: string
  updated: string
}

interface AccessRequestMetadata {
  document?: string
  company?: string
  job_title?: string
  requested_level?: number
  reason: string
  status: 'pending' | 'approved' | 'rejected'
  review_notes?: string
}

interface StorageLeadRecord {
  id: string
  name: string
  email: string
  phone: string
  message: string
  created: string
  updated: string
}

// Compatibilidade com o PocketBase atual do GoSkip, que ainda não recebeu a
// migration da coleção access_requests. O marcador separa estes registros dos leads.
export const ACCESS_REQUEST_MARKER = '__AUREA_ACCESS_REQUEST_V1__:'
const STORAGE_ID_PREFIX = 'lead:'

function encodeMetadata(data: AccessRequestPayload): string {
  const metadata: AccessRequestMetadata = {
    document: data.document,
    company: data.company,
    job_title: data.job_title,
    requested_level: data.requested_level,
    reason: data.reason,
    status: data.status || 'pending',
    review_notes: data.review_notes,
  }
  return `${ACCESS_REQUEST_MARKER}${JSON.stringify(metadata)}`
}

function decodeMetadata(message: string): AccessRequestMetadata | null {
  if (!message.startsWith(ACCESS_REQUEST_MARKER)) return null
  try {
    return JSON.parse(message.slice(ACCESS_REQUEST_MARKER.length)) as AccessRequestMetadata
  } catch {
    return null
  }
}

function toAccessRequest(lead: StorageLeadRecord): AccessRequestRecord | null {
  const metadata = decodeMetadata(lead.message || '')
  if (!metadata) return null
  return {
    id: `${STORAGE_ID_PREFIX}${lead.id}`,
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    ...metadata,
    status: metadata.status || 'pending',
    created: lead.created,
    updated: lead.updated,
  }
}

export async function createAccessRequest(data: AccessRequestPayload) {
  const lead = await pb.collection('leads').create<StorageLeadRecord>({
    name: data.name,
    email: data.email,
    phone: data.phone,
    property_type: 'comercial',
    message: encodeMetadata({ ...data, status: 'pending' }),
  })
  return toAccessRequest(lead)
}

export async function getPendingAccessRequests() {
  const leads = await pb.collection('leads').getFullList<StorageLeadRecord>({ sort: '-created' })
  return leads
    .map(toAccessRequest)
    .filter((request): request is AccessRequestRecord => request?.status === 'pending')
}

export async function updateAccessRequest(id: string, data: Partial<AccessRequestPayload>) {
  if (!id.startsWith(STORAGE_ID_PREFIX)) throw new Error('Identificador de solicitação inválido.')
  const leadId = id.slice(STORAGE_ID_PREFIX.length)
  const lead = await pb.collection('leads').getOne<StorageLeadRecord>(leadId)
  const current = toAccessRequest(lead)
  if (!current) throw new Error('Solicitação de acesso não encontrada.')

  const updated = { ...current, ...data }
  const savedLead = await pb.collection('leads').update<StorageLeadRecord>(leadId, {
    message: encodeMetadata(updated),
  })
  return toAccessRequest(savedLead)
}
