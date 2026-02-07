/**
 * ESIOS/REE API Client
 * Fetches PVPC prices from Red Eléctrica de España
 * 
 * API Docs: https://api.esios.ree.es/
 * Free tier: 500 requests/month
 */

import axios from 'axios'

const ESIOS_BASE_URL = 'https://api.esios.ree.es'

// PVPC indicator IDs
const INDICATORS = {
  PVPC_PCB: 1001,      // PVPC Precio Consumidor con Bono Social
  PVPC_CYM: 1739,      // PVPC Carga y Movilidad (EV)
  PVPC_GEN: 10229,     // PVPC General (2.0TD)
  OMIE_SPOT: 600,      // Precio mercado spot OMIE
}

export interface PVPCPrice {
  datetime: Date
  priceEurMwh: number  // €/MWh
  priceEurKwh: number  // €/kWh (converted)
  period: 'punta' | 'llano' | 'valle'
}

export interface DayPrices {
  date: string
  prices: PVPCPrice[]
  minPrice: number
  maxPrice: number
  avgPrice: number
  cheapestHours: number[]
}

export class ESIOSClient {
  private token: string
  private axios: ReturnType<typeof axios.create>

  constructor(token?: string) {
    this.token = token || process.env.ESIOS_TOKEN || ''
    this.axios = axios.create({
      baseURL: ESIOS_BASE_URL,
      headers: this.token ? {
        'Authorization': `Token token="${this.token}"`,
        'Accept': 'application/json; application/vnd.esios-api-v1+json',
      } : {
        'Accept': 'application/json',
      },
      timeout: 15000,
    })
  }

  /**
   * Get PVPC prices for a specific date
   */
  async getPVPCPrices(date: Date = new Date()): Promise<DayPrices> {
    const dateStr = date.toISOString().split('T')[0]
    
    try {
      // Try the official API first (requires token)
      if (this.token) {
        return await this.fetchFromESIOS(date)
      }
      
      // Fallback to REE public API
      return await this.fetchFromREEPublic(date)
    } catch (error) {
      console.error('Failed to fetch PVPC prices:', error)
      throw error
    }
  }

  private async fetchFromESIOS(date: Date): Promise<DayPrices> {
    const startDate = new Date(date)
    startDate.setHours(0, 0, 0, 0)
    const endDate = new Date(date)
    endDate.setHours(23, 59, 59, 999)

    const response = await this.axios.get('/indicators/' + INDICATORS.PVPC_GEN, {
      params: {
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        time_trunc: 'hour',
      },
    })

    const values = response.data.indicator?.values || []
    return this.parseESIOSResponse(values, date)
  }

  private async fetchFromREEPublic(date: Date): Promise<DayPrices> {
    // REE public API endpoint
    const dateStr = date.toISOString().split('T')[0].replace(/-/g, '')
    const url = `https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real`
    
    const startDate = new Date(date)
    startDate.setHours(0, 0, 0, 0)
    const endDate = new Date(date)
    endDate.setHours(23, 59, 59, 999)

    const response = await axios.get(url, {
      params: {
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        time_trunc: 'hour',
      },
    })

    const pvpcData = response.data.included?.find(
      (item: any) => item.type === 'PVPC'
    )
    
    if (!pvpcData?.attributes?.values) {
      throw new Error('PVPC data not found in response')
    }

    return this.parseREEResponse(pvpcData.attributes.values, date)
  }

  private parseESIOSResponse(values: any[], date: Date): DayPrices {
    const prices: PVPCPrice[] = values.map((v: any) => {
      const datetime = new Date(v.datetime)
      const priceEurMwh = v.value
      return {
        datetime,
        priceEurMwh,
        priceEurKwh: priceEurMwh / 1000,
        period: this.getPeriodForHour(datetime.getHours(), datetime.getDay()),
      }
    })

    return this.createDayPrices(date, prices)
  }

  private parseREEResponse(values: any[], date: Date): DayPrices {
    const prices: PVPCPrice[] = values.map((v: any) => {
      const datetime = new Date(v.datetime)
      const priceEurMwh = v.value
      return {
        datetime,
        priceEurMwh,
        priceEurKwh: priceEurMwh / 1000,
        period: this.getPeriodForHour(datetime.getHours(), datetime.getDay()),
      }
    })

    return this.createDayPrices(date, prices)
  }

  private createDayPrices(date: Date, prices: PVPCPrice[]): DayPrices {
    const pricesKwh = prices.map(p => p.priceEurKwh)
    
    // Find cheapest consecutive hours (for charging planning)
    const sortedByPrice = [...prices].sort((a, b) => a.priceEurKwh - b.priceEurKwh)
    const cheapestHours = sortedByPrice.slice(0, 6).map(p => p.datetime.getHours())

    return {
      date: date.toISOString().split('T')[0],
      prices,
      minPrice: Math.min(...pricesKwh),
      maxPrice: Math.max(...pricesKwh),
      avgPrice: pricesKwh.reduce((a, b) => a + b, 0) / pricesKwh.length,
      cheapestHours: cheapestHours.sort((a, b) => a - b),
    }
  }

  private getPeriodForHour(hour: number, dayOfWeek: number): 'punta' | 'llano' | 'valle' {
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
    
    if (isWeekend) return 'valle'
    
    if ([10, 11, 12, 13, 18, 19, 20, 21].includes(hour)) return 'punta'
    if ([8, 9, 14, 15, 16, 17, 22, 23].includes(hour)) return 'llano'
    return 'valle'
  }

  /**
   * Get tomorrow's prices (available after 20:15)
   */
  async getTomorrowPrices(): Promise<DayPrices | null> {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    
    try {
      return await this.getPVPCPrices(tomorrow)
    } catch {
      // Prices not yet available
      return null
    }
  }

  /**
   * Get current price
   */
  async getCurrentPrice(): Promise<PVPCPrice | null> {
    const today = await this.getPVPCPrices()
    const currentHour = new Date().getHours()
    return today.prices.find(p => p.datetime.getHours() === currentHour) || null
  }

  /**
   * Find best hours to charge based on prices
   */
  async findBestChargingHours(
    kwNeeded: number,
    chargeRateKw: number,
    deadline?: Date
  ): Promise<number[]> {
    const hoursNeeded = Math.ceil(kwNeeded / chargeRateKw)
    const today = await this.getPVPCPrices()
    const tomorrow = await this.getTomorrowPrices()
    
    let allPrices = [...today.prices]
    if (tomorrow) {
      allPrices = [...allPrices, ...tomorrow.prices]
    }
    
    // Filter by deadline if specified
    if (deadline) {
      allPrices = allPrices.filter(p => p.datetime < deadline)
    }
    
    // Filter past hours
    const now = new Date()
    allPrices = allPrices.filter(p => p.datetime >= now)
    
    // Sort by price and take cheapest hours needed
    const sortedByPrice = [...allPrices].sort((a, b) => a.priceEurKwh - b.priceEurKwh)
    return sortedByPrice.slice(0, hoursNeeded).map(p => p.datetime.getHours())
  }
}
