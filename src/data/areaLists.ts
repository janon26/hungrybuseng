import { KATIPUNAN } from './katipunan'
import { BGC } from './bgc'
import { POBLACION } from './poblacion'
import { TOMAS_MORATO } from './tomas-morato'
import { MAGINHAWA } from './maginhawa'
import { GREENHILLS } from './greenhills'
import { SAMPALOC } from './sampaloc'
import { TAFT_AVENUE } from './taft-avenue'
import { BINONDO } from './binondo'
import { CUBAO } from './cubao'
import { KAPITOLYO } from './kapitolyo'
import { ORTIGAS_CENTER } from './ortigas-center'
import { ALABANG } from './alabang'

export interface ListedPlace {
  name: string
  hours: string
  cuisine: string
  address: string
  /** Left out when the address couldn't be placed on the map. */
  lat?: number
  lon?: number
  approx?: boolean
}

/** Popular areas with their own list, keyed by the area's label. Other places use the map. */
export const AREA_LISTS: Record<string, ListedPlace[] | undefined> = {
  'Katipunan, Quezon City': KATIPUNAN,
  'BGC, Taguig': BGC,
  'Poblacion, Makati': POBLACION,
  'Tomas Morato, QC': TOMAS_MORATO,
  'Maginhawa, QC': MAGINHAWA,
  'Greenhills, San Juan': GREENHILLS,
  'Sampaloc, Manila': SAMPALOC,
  'Taft Avenue, Manila': TAFT_AVENUE,
  'Binondo, Manila': BINONDO,
  'Cubao, QC': CUBAO,
  'Kapitolyo, Pasig': KAPITOLYO,
  'Ortigas Center, Pasig': ORTIGAS_CENTER,
  'Alabang, Muntinlupa': ALABANG,
}
