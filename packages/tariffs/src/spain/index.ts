/**
 * Spanish Electricity Tariffs
 * Supports PVPC, Indexada, and fixed tariffs
 */

export interface TariffPeriod {
  name: string
  hours: number[]  // 0-23
  pricePerKwh?: number  // For fixed tariffs
}

export interface Tariff {
  id: string
  name: string
  type: 'pvpc' | 'indexed' | 'fixed' | 'discriminacion'
  company?: string
  periods: TariffPeriod[]
  margin?: number  // For indexed tariffs (€/kWh)
  apiSource?: string
}

// Spanish tariff periods for 2.0TD (residential)
export const PERIODS_2_0TD: TariffPeriod[] = [
  {
    name: 'Punta',
    hours: [10, 11, 12, 13, 18, 19, 20, 21], // Weekdays only
  },
  {
    name: 'Llano', 
    hours: [8, 9, 14, 15, 16, 17, 22, 23],
  },
  {
    name: 'Valle',
    hours: [0, 1, 2, 3, 4, 5, 6, 7], // + weekends/holidays all day
  },
]

// Spanish electricity companies
export const COMPANIES = {
  IBERDROLA: {
    id: 'iberdrola',
    name: 'Iberdrola',
    logo: '/logos/iberdrola.svg',
    tariffs: ['pvpc', 'plan_estable', 'plan_online'],
  },
  ENDESA: {
    id: 'endesa',
    name: 'Endesa',
    logo: '/logos/endesa.svg',
    tariffs: ['pvpc', 'one_luz', 'tempo_happy'],
  },
  NATURGY: {
    id: 'naturgy',
    name: 'Naturgy',
    logo: '/logos/naturgy.svg',
    tariffs: ['pvpc', 'por_uso'],
  },
  OCTOPUS: {
    id: 'octopus',
    name: 'Octopus Energy',
    logo: '/logos/octopus.svg',
    tariffs: ['inteligente', 'relax'],
    hasApi: true,
  },
  HOLALUZ: {
    id: 'holaluz',
    name: 'Holaluz',
    logo: '/logos/holaluz.svg',
    tariffs: ['classic', 'solar_cloud'],
  },
  SOM_ENERGIA: {
    id: 'som_energia',
    name: 'Som Energia',
    logo: '/logos/som_energia.svg',
    tariffs: ['indexada', 'periodos'],
    isCooperative: true,
  },
  LUCERA: {
    id: 'lucera',
    name: 'Lucera',
    logo: '/logos/lucera.svg',
    tariffs: ['lucera_index'],
  },
  REPSOL: {
    id: 'repsol',
    name: 'Repsol',
    logo: '/logos/repsol.svg',
    tariffs: ['luz_a_tu_ritmo'],
  },
}

// Pre-configured tariffs
export const TARIFFS: Record<string, Tariff> = {
  PVPC: {
    id: 'pvpc',
    name: 'PVPC (Precio Voluntario Pequeño Consumidor)',
    type: 'pvpc',
    periods: PERIODS_2_0TD,
    apiSource: 'esios', // REE/ESIOS API
  },
  INDEXADA_SOM: {
    id: 'indexada_som',
    name: 'Indexada Som Energia',
    type: 'indexed',
    company: 'som_energia',
    periods: PERIODS_2_0TD,
    margin: 0.01, // 1 céntimo de margen
    apiSource: 'omie',
  },
  OCTOPUS_INTELIGENTE: {
    id: 'octopus_inteligente',
    name: 'Octopus Inteligente',
    type: 'indexed',
    company: 'octopus',
    periods: PERIODS_2_0TD,
    margin: 0.015,
    apiSource: 'octopus_api',
  },
}

/**
 * Get current tariff period based on time and day
 */
export function getCurrentPeriod(tariff: Tariff, date: Date = new Date()): TariffPeriod {
  const hour = date.getHours()
  const dayOfWeek = date.getDay()
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
  // TODO: Check Spanish holidays
  
  // For 2.0TD, weekends are always Valle
  if (isWeekend && tariff.type !== 'fixed') {
    return tariff.periods.find(p => p.name === 'Valle') || tariff.periods[0]
  }
  
  for (const period of tariff.periods) {
    if (period.hours.includes(hour)) {
      return period
    }
  }
  
  return tariff.periods[0]
}

/**
 * Check if current time is in cheap period (Valle)
 */
export function isValleHour(date: Date = new Date()): boolean {
  const hour = date.getHours()
  const dayOfWeek = date.getDay()
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
  
  if (isWeekend) return true
  return PERIODS_2_0TD.find(p => p.name === 'Valle')?.hours.includes(hour) || false
}

/**
 * Get hours until next Valle period
 */
export function hoursUntilValle(date: Date = new Date()): number {
  if (isValleHour(date)) return 0
  
  const hour = date.getHours()
  const valleHours = PERIODS_2_0TD.find(p => p.name === 'Valle')?.hours || [0]
  const nextValle = valleHours.find(h => h > hour) || valleHours[0]
  
  if (nextValle > hour) {
    return nextValle - hour
  } else {
    return (24 - hour) + nextValle
  }
}
