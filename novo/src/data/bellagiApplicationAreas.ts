import type { ShirtArtPlacement } from '../types'

export type BellaGiApplicationArea = Omit<ShirtArtPlacement, 'process'> & {
  positionClass: string
}

/** Fonte única das áreas da camiseta, usada no orçamento e na configuração. */
export const bellaGiApplicationAreas: BellaGiApplicationArea[] = [
  { id: 'frente-peito-direito', shirtPart: 'frente', label: 'Peito direito', heightCm: 10, widthCm: 10, positionClass: 'spot-chest-right' },
  { id: 'frente-peito-esquerdo', shirtPart: 'frente', label: 'Peito esquerdo', heightCm: 10, widthCm: 10, positionClass: 'spot-chest-left' },
  { id: 'frente-centro-peito', shirtPart: 'frente', label: 'Centro do peito', heightCm: 20, widthCm: 30, positionClass: 'spot-chest-center' },
  { id: 'frente-lateral-esquerda-abdomen', shirtPart: 'frente', label: 'Lateral esquerda abdômen', heightCm: 25, widthCm: 15, positionClass: 'spot-abdomen-left' },
  { id: 'frente-lateral-direita-abdomen', shirtPart: 'frente', label: 'Lateral direita abdômen', heightCm: 25, widthCm: 15, positionClass: 'spot-abdomen-right' },
  { id: 'frente-barra', shirtPart: 'frente', label: 'Barra', heightCm: 10, widthCm: 25, positionClass: 'spot-hem' },
  { id: 'costas-centro-topo', shirtPart: 'costas', label: 'Centro topo', heightCm: 10, widthCm: 10, positionClass: 'spot-top-center' },
  { id: 'costas-centro-escapula', shirtPart: 'costas', label: 'Centro escápula', heightCm: 25, widthCm: 20, positionClass: 'spot-scapula-center' },
  { id: 'costas-abaixo-escapula', shirtPart: 'costas', label: 'Abaixo da escápula', heightCm: 25, widthCm: 20, positionClass: 'spot-scapula-lower' },
  { id: 'costas-barra', shirtPart: 'costas', label: 'Barra', heightCm: 10, widthCm: 25, positionClass: 'spot-hem' },
  { id: 'manga-direita-centro', shirtPart: 'manga_direita', label: 'Centro', heightCm: 6, widthCm: 8, positionClass: 'spot-sleeve-center' },
  { id: 'manga-esquerda-centro', shirtPart: 'manga_esquerda', label: 'Centro', heightCm: 6, widthCm: 8, positionClass: 'spot-sleeve-center' },
]

export function bellaGiPartLabel(part: ShirtArtPlacement['shirtPart']) {
  return ({ frente: 'Frente', costas: 'Costas', manga_direita: 'Manga direita', manga_esquerda: 'Manga esquerda' })[part]
}
