/**
 * SolarPilot Optimizer
 * AI-powered battery optimization engine
 * 
 * Decides when to:
 * - Charge battery from grid (during cheap hours)
 * - Charge battery from solar (always preferred)
 * - Discharge battery to house
 * - Export to grid (when profitable)
 */

import { InverterStatus, ChargingSchedule, DischargingSchedule } from '@solarpilot/inverters'
import { DayPrices, PVPCPrice } from '@solarpilot/tariffs'

export interface OptimizationConfig {
  // Battery
  batteryCapacity: number       // kWh
  maxChargeRate: number         // W
  maxDischargeRate: number      // W
  batteryEfficiency: number     // 0.9 = 90% round-trip
  reserveSoc: number            // Minimum SOC to maintain %
  
  // Inverter
  maxOutputPower: number        // W
  
  // Preferences
  preferSelfConsumption: boolean
  allowExport: boolean
  allowGridCharge: boolean
  carChargingEnabled: boolean
  carTargetSoc?: number         // % if EV connected
  carDeadline?: Date            // When car needs to be charged
  
  // Thresholds
  cheapRateThreshold: number    // €/kWh below which is "cheap"
  exportRateMultiplier: number  // Export rate as % of import rate
}

export interface HourlyPlan {
  hour: number                  // 0-23
  price: number                 // €/kWh
  action: 'charge_grid' | 'charge_solar' | 'discharge' | 'idle' | 'export'
  power: number                 // W (positive = charge/import, negative = discharge/export)
  expectedSoc: number           // Expected SOC at end of hour %
  expectedCost: number          // € for this hour
  reason: string                // Why this action
}

export interface OptimizationPlan {
  generatedAt: Date
  validUntil: Date
  hourlyPlan: HourlyPlan[]
  summary: {
    totalCost: number           // Expected total cost €
    totalImport: number         // kWh from grid
    totalExport: number         // kWh to grid
    totalSolar: number          // kWh from solar (estimated)
    selfConsumptionRate: number // %
    savings: number             // € saved vs no optimization
  }
  alerts: string[]
}

export class SolarPilotOptimizer {
  private config: OptimizationConfig
  
  constructor(config: OptimizationConfig) {
    this.config = config
  }

  /**
   * Generate optimal charging/discharging plan
   */
  async generatePlan(
    currentStatus: InverterStatus,
    todayPrices: DayPrices,
    tomorrowPrices: DayPrices | null,
    solarForecast: number[], // 24 hourly values in W
    loadForecast: number[],  // 24 hourly values in W
  ): Promise<OptimizationPlan> {
    const currentHour = new Date().getHours()
    const hourlyPlan: HourlyPlan[] = []
    let currentSoc = currentStatus.batterySoc
    let totalCost = 0
    let totalImport = 0
    let totalExport = 0
    let totalSolar = 0
    const alerts: string[] = []

    // Combine today and tomorrow prices
    const allPrices = [...todayPrices.prices]
    if (tomorrowPrices) {
      allPrices.push(...tomorrowPrices.prices)
    }

    // Find the cheapest hours for charging
    const cheapHours = this.findCheapestHours(allPrices, 6)
    
    // Plan for each remaining hour of today
    for (let h = currentHour; h < 24; h++) {
      const price = todayPrices.prices.find(p => p.datetime.getHours() === h)
      const priceValue = price?.priceEurKwh || 0.15
      const solarPower = solarForecast[h] || 0
      const loadPower = loadForecast[h] || 1000

      const hourPlan = this.planHour(
        h,
        priceValue,
        currentSoc,
        solarPower,
        loadPower,
        cheapHours.includes(h),
        price?.period || 'llano'
      )

      hourlyPlan.push(hourPlan)
      currentSoc = hourPlan.expectedSoc
      totalCost += hourPlan.expectedCost
      
      if (hourPlan.action === 'charge_grid') {
        totalImport += hourPlan.power / 1000
      } else if (hourPlan.action === 'export') {
        totalExport += Math.abs(hourPlan.power) / 1000
      }
      
      totalSolar += solarPower / 1000
    }

    // Calculate self-consumption
    const totalLoad = loadForecast.slice(currentHour).reduce((a, b) => a + b, 0) / 1000
    const selfConsumption = totalLoad > 0 
      ? ((totalSolar + (this.config.batteryCapacity * (100 - currentStatus.batterySoc) / 100)) / totalLoad) * 100
      : 100

    // Calculate savings (vs buying everything from grid at average price)
    const avgPrice = todayPrices.avgPrice
    const noOptimizationCost = totalLoad * avgPrice
    const savings = noOptimizationCost - totalCost

    // Generate alerts
    if (currentSoc < 20) {
      alerts.push('⚠️ Batería baja. Considera cargar durante horas valle.')
    }
    if (!tomorrowPrices) {
      alerts.push('ℹ️ Precios de mañana aún no disponibles.')
    }
    if (solarForecast.every(s => s === 0)) {
      alerts.push('☁️ No hay previsión solar. Usando estimaciones.')
    }

    return {
      generatedAt: new Date(),
      validUntil: new Date(Date.now() + 30 * 60 * 1000), // Valid for 30 mins
      hourlyPlan,
      summary: {
        totalCost: Math.round(totalCost * 100) / 100,
        totalImport: Math.round(totalImport * 10) / 10,
        totalExport: Math.round(totalExport * 10) / 10,
        totalSolar: Math.round(totalSolar * 10) / 10,
        selfConsumptionRate: Math.min(100, Math.round(selfConsumption)),
        savings: Math.round(savings * 100) / 100,
      },
      alerts,
    }
  }

  private planHour(
    hour: number,
    price: number,
    currentSoc: number,
    solarPower: number,
    loadPower: number,
    isCheapHour: boolean,
    period: string,
  ): HourlyPlan {
    const { batteryCapacity, maxChargeRate, maxDischargeRate, reserveSoc, batteryEfficiency } = this.config
    
    // Calculate net power (solar - load)
    const netPower = solarPower - loadPower
    
    let action: HourlyPlan['action'] = 'idle'
    let power = 0
    let reason = ''

    // Decision tree
    if (netPower > 0) {
      // Excess solar - charge battery or export
      if (currentSoc < 95) {
        action = 'charge_solar'
        power = Math.min(netPower, maxChargeRate)
        reason = 'Exceso solar → batería'
      } else if (this.config.allowExport) {
        action = 'export'
        power = -netPower
        reason = 'Batería llena → exportar'
      }
    } else {
      // Deficit - use battery or grid
      const deficit = Math.abs(netPower)
      
      if (isCheapHour && currentSoc < 80 && this.config.allowGridCharge) {
        // Cheap hour - charge from grid
        action = 'charge_grid'
        power = Math.min(maxChargeRate, (80 - currentSoc) / 100 * batteryCapacity * 1000)
        reason = `Hora barata (${period}) → cargar batería`
      } else if (currentSoc > reserveSoc + 5) {
        // Use battery
        action = 'discharge'
        power = -Math.min(deficit, maxDischargeRate)
        reason = 'Déficit → usar batería'
      } else {
        // Must import from grid
        action = 'idle'
        power = 0
        reason = 'Reserva batería → importar red'
      }
    }

    // Calculate expected SOC change
    const energyChange = power / 1000 * batteryEfficiency // kWh
    const socChange = (energyChange / batteryCapacity) * 100
    const expectedSoc = Math.max(reserveSoc, Math.min(100, currentSoc + socChange))

    // Calculate cost
    let expectedCost = 0
    if (action === 'charge_grid' || action === 'idle') {
      const gridImport = Math.max(0, loadPower - solarPower + power) / 1000
      expectedCost = gridImport * price
    } else if (action === 'export') {
      expectedCost = power / 1000 * price * this.config.exportRateMultiplier * -1 // Negative = income
    }

    return {
      hour,
      price,
      action,
      power: Math.round(power),
      expectedSoc: Math.round(expectedSoc),
      expectedCost: Math.round(expectedCost * 100) / 100,
      reason,
    }
  }

  private findCheapestHours(prices: PVPCPrice[], count: number): number[] {
    const now = new Date()
    const futurePrices = prices.filter(p => p.datetime > now)
    const sorted = [...futurePrices].sort((a, b) => a.priceEurKwh - b.priceEurKwh)
    return sorted.slice(0, count).map(p => p.datetime.getHours())
  }

  /**
   * Get immediate action recommendation
   */
  getImmediateAction(
    status: InverterStatus,
    currentPrice: number,
    isValleHour: boolean,
  ): { action: string; reason: string } {
    const { batterySoc, pvPower, loadPower, batteryPower } = status
    
    // Low battery + cheap hour = charge
    if (batterySoc < 30 && isValleHour && this.config.allowGridCharge) {
      return {
        action: 'charge_grid',
        reason: `Batería al ${batterySoc}% y hora valle. Recomiendo cargar.`,
      }
    }
    
    // High solar + low SOC = charge from solar
    if (pvPower > loadPower && batterySoc < 90) {
      return {
        action: 'charge_solar',
        reason: `Exceso solar (${pvPower}W) cargando batería.`,
      }
    }
    
    // High price + good SOC = discharge
    if (currentPrice > 0.15 && batterySoc > 40) {
      return {
        action: 'discharge',
        reason: `Precio alto (${(currentPrice * 100).toFixed(1)}c/kWh). Usando batería.`,
      }
    }

    return {
      action: 'auto',
      reason: 'Sistema funcionando en modo automático.',
    }
  }
}
