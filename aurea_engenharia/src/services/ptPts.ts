import pb from '@/lib/pocketbase/client'

export interface PtPtsPayload {
  title?: string
  process_type?: 'PT' | 'PTS'
  license_type?: 'AVCB' | 'CLCB'
  request_type?: string
  decree_reference?: string
  built_area?: number
  building_height?: number
  total_floors?: number
  max_population?: number
  building_address?: string
  location?: string
  owner_name?: string
  owner_document?: string
  use_responsible?: string
  activity_cnae?: string
  technical_responsible?: string
  professional_registration?: string
  main_occupancy?: string
  fire_load?: number
  has_basement?: boolean
  has_group_f?: boolean
  has_specific_risks?: boolean
  has_complex_measures?: boolean
  preliminary_result?: string
  notes?: string
}

export interface PtPtsRecord extends PtPtsPayload {
  id: string
  created: string
  updated: string
}

export async function getPtPtsRecords(page = 1, perPage = 50, search = '') {
  const term = search.trim().replace(/'/g, "\\'")
  const filter = term ? `title ~ '${term}' || building_address ~ '${term}' || owner_name ~ '${term}' || owner_document ~ '${term}'` : ''
  return pb.collection('pt_pts_assessments').getList<PtPtsRecord>(page, perPage, { sort: '-updated', filter })
}

export async function getPtPtsRecord(id: string) {
  return pb.collection('pt_pts_assessments').getOne<PtPtsRecord>(id)
}

export async function createPtPtsRecord(data: PtPtsPayload) {
  return pb.collection('pt_pts_assessments').create<PtPtsRecord>(data)
}

export async function updatePtPtsRecord(id: string, data: PtPtsPayload) {
  return pb.collection('pt_pts_assessments').update<PtPtsRecord>(id, data)
}

export async function deletePtPtsRecord(id: string) {
  return pb.collection('pt_pts_assessments').delete(id)
}
