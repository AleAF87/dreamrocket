import pb from '@/lib/pocketbase/client'

export interface TimelineLogItem {
  date: string
  status: string
  description: string
  author: string
}

export interface AlvaraRecord {
  id: string
  process_number?: string
  license_number?: string
  service_type: string
  status: string
  entry_date?: string
  issue_date?: string
  expiration_date?: string
  inspection_number?: string
  company_id: string
  client_id: string
  building_address?: string
  cbo_code?: string
  risk_level?: string
  built_area?: number
  fire_load?: string
  fixed_population?: number
  variable_population?: number
  safety_measures: string[]
  tech_responsible_name?: string
  tech_responsible_crea?: string
  service_value?: number
  payment_method?: string
  payment_status?: string
  notes?: string
  timeline_logs: TimelineLogItem[]
  created: string
  updated: string
  expand?: {
    company_id?: any
    client_id?: any
  }
}

export interface AlvaraPayload {
  process_number?: string
  license_number?: string
  service_type: string
  status: string
  entry_date?: string
  issue_date?: string
  expiration_date?: string
  inspection_number?: string
  company_id: string
  client_id: string
  building_address?: string
  cbo_code?: string
  risk_level?: string
  built_area?: number
  fire_load?: string
  fixed_population?: number
  variable_population?: number
  safety_measures?: string[]
  tech_responsible_name?: string
  tech_responsible_crea?: string
  service_value?: number
  payment_method?: string
  payment_status?: string
  notes?: string
  timeline_logs?: TimelineLogItem[]
}

export const CBMESP_SAFETY_MEASURES = [
  'Acesso de Viatura na Edificação',
  'Segurança Estrutural contra Incêndio',
  'Compartimentação Horizontal',
  'Compartimentação Vertical',
  'Controle de Materiais de Acabamento (CMAR)',
  'Saídas de Emergência',
  'Pressurização de Escada de Segurança',
  'Guarda-corpos e Corrimãos',
  'Isolamento de Risco',
  'Iluminação de Emergência',
  'Alarme de Incêndio',
  'Sinalização de Emergência',
  'Extintores de Incêndio',
  'Sistema de Hidrantes e Mangotinhos',
  'Sistema de Chuveiros Automáticos (Sprinklers)',
  'Sistema de Resfriamento',
  'Sistema de Espuma',
  'Sistema Fixo de Gases Limpos',
  'Sistema de Detecção de Fumaça/Calor',
  'Controle de Fumaça',
  'Plano de Emergência / PPCI',
  'Brigada de Incêndio',
  'SPDA (Pára-raios)',
]

function extractField(record: any, field: string): any {
  if (!record) return undefined
  if (typeof record.get === 'function') {
    return record.get(field)
  }
  return record[field]
}

export function mapAlvaraRecord(record: any): AlvaraRecord {
  let safetyMeasures: string[] = []
  const rawSafety = extractField(record, 'safety_measures')
  if (Array.isArray(rawSafety)) {
    safetyMeasures = rawSafety
  } else if (typeof rawSafety === 'string' && rawSafety.trim()) {
    try {
      const parsed = JSON.parse(rawSafety)
      if (Array.isArray(parsed)) safetyMeasures = parsed
    } catch {
      safetyMeasures = [rawSafety]
    }
  }

  let timelineLogs: TimelineLogItem[] = []
  const rawLogs = extractField(record, 'timeline_logs')
  if (Array.isArray(rawLogs)) {
    timelineLogs = rawLogs
  } else if (typeof rawLogs === 'string' && rawLogs.trim()) {
    try {
      const parsed = JSON.parse(rawLogs)
      if (Array.isArray(parsed)) timelineLogs = parsed
    } catch {
      timelineLogs = []
    }
  }

  return {
    id: record.id,
    process_number: extractField(record, 'process_number') || '',
    license_number: extractField(record, 'license_number') || '',
    service_type: extractField(record, 'service_type') || 'Novo Alvará (AVCB)',
    status: extractField(record, 'status') || 'Em elaboração',
    entry_date: extractField(record, 'entry_date') || '',
    issue_date: extractField(record, 'issue_date') || '',
    expiration_date: extractField(record, 'expiration_date') || '',
    inspection_number: extractField(record, 'inspection_number') || '',
    company_id: extractField(record, 'company_id') || '',
    client_id: extractField(record, 'client_id') || '',
    building_address: extractField(record, 'building_address') || '',
    cbo_code: extractField(record, 'cbo_code') || '',
    risk_level: extractField(record, 'risk_level') || 'Médio Risco',
    built_area: Number(extractField(record, 'built_area')) || 0,
    fire_load: extractField(record, 'fire_load') || '',
    fixed_population: Number(extractField(record, 'fixed_population')) || 0,
    variable_population: Number(extractField(record, 'variable_population')) || 0,
    safety_measures: safetyMeasures,
    tech_responsible_name: extractField(record, 'tech_responsible_name') || '',
    tech_responsible_crea: extractField(record, 'tech_responsible_crea') || '',
    service_value: Number(extractField(record, 'service_value')) || 0,
    payment_method: extractField(record, 'payment_method') || 'Boleto Bancário',
    payment_status: extractField(record, 'payment_status') || 'Pendente',
    notes: extractField(record, 'notes') || '',
    timeline_logs: timelineLogs,
    created: extractField(record, 'created') || '',
    updated: extractField(record, 'updated') || '',
    expand: record.expand,
  }
}

export async function getAlvaras(
  page = 1,
  perPage = 50,
  options?: {
    search?: string
    status?: string
    serviceType?: string
    companyId?: string
    clientId?: string
  },
): Promise<{
  items: AlvaraRecord[]
  totalItems: number
  page: number
  totalPages: number
}> {
  const filterParts: string[] = []

  if (options?.search?.trim()) {
    const s = options.search.trim().replace(/'/g, "\\'")
    filterParts.push(
      `(process_number ~ '${s}' || license_number ~ '${s}' || building_address ~ '${s}' || inspection_number ~ '${s}')`,
    )
  }
  if (options?.status && options.status !== 'todos') {
    filterParts.push(`status = '${options.status}'`)
  }
  if (options?.serviceType && options.serviceType !== 'todos') {
    filterParts.push(`service_type = '${options.serviceType}'`)
  }
  if (options?.companyId) {
    filterParts.push(`company_id = '${options.companyId}'`)
  }
  if (options?.clientId) {
    filterParts.push(`client_id = '${options.clientId}'`)
  }

  const res = await pb.collection('alvaras').getList(page, perPage, {
    sort: '-created',
    filter: filterParts.join(' && '),
    expand: 'company_id,client_id',
  })

  return {
    items: res.items.map((r) => mapAlvaraRecord(r)),
    totalItems: res.totalItems,
    page: res.page,
    totalPages: res.totalPages,
  }
}

export async function getAlvaraById(id: string): Promise<AlvaraRecord> {
  const res = await pb.collection('alvaras').getOne(id, {
    expand: 'company_id,client_id',
  })
  return mapAlvaraRecord(res)
}

export async function createAlvara(data: AlvaraPayload): Promise<AlvaraRecord> {
  const res = await pb.collection('alvaras').create({
    ...data,
    safety_measures: data.safety_measures || [],
    timeline_logs: data.timeline_logs || [],
  })
  return mapAlvaraRecord(res)
}

export async function updateAlvara(
  id: string,
  data: Partial<AlvaraPayload>,
): Promise<AlvaraRecord> {
  const res = await pb.collection('alvaras').update(id, data)
  return mapAlvaraRecord(res)
}

export async function deleteAlvara(id: string): Promise<boolean> {
  return await pb.collection('alvaras').delete(id)
}
