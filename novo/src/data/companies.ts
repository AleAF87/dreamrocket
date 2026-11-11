import bellagiLogo from '../assets/bellagi.png'
import dreamrocketLogo from '../assets/dreamrocket.png'
import geracaoLogo from '../assets/geracao-3dmais.png'
import type { Company } from '../types'

export const companies: Company[] = [
  { id: 'bellagi', name: 'BellaGi Uniformes', shortName: 'BellaGi', description: 'Uniformes, produção e relacionamento com clientes.', logo: bellagiLogo, accent: '#e31e67', accentSoft: '#fff0f6', businessFocus: 'Uniformes e personalização' },
  { id: 'dreamrocket', name: 'DreamRocket Tech', shortName: 'DreamRocket', description: 'Tecnologia, serviços, inovação e projetos digitais.', logo: dreamrocketLogo, accent: '#0a7cff', accentSoft: '#eaf5ff', businessFocus: 'Tecnologia e projetos digitais' },
  { id: 'geracao-3dmais', name: 'Geração 3DMais', shortName: 'Geração 3DMais', description: 'Criação, impressão 3D e soluções sob medida.', logo: geracaoLogo, accent: '#b57a12', accentSoft: '#fff8e8', businessFocus: 'Criação e impressão 3D' },
]
