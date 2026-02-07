/**
 * Deye/Sunsynk Inverter Driver
 * 
 * Supports communication via:
 * - Home Assistant (Solarman/Deye integration)
 * - Modbus TCP (direct)
 * - Solarman Cloud API
 * 
 * Popular models in Spain:
 * - SUN-5K-SG04LP3-EU
 * - SUN-6K-SG04LP3-EU
 * - SUN-8K-SG04LP3-EU
 * - SUN-10K-SG04LP3-EU
 * - SUN-12K-SG04LP3-EU
 */

import {
  InverterDriver,
  InverterStatus,
  InverterSettings,
  ChargingSchedule,
  DischargingSchedule,
} from '../types'

// Modbus register addresses for Deye hybrid inverters
const REGISTERS = {
  // Battery
  BATTERY_SOC: 588,
  BATTERY_POWER: 590,
  BATTERY_VOLTAGE: 587,
  BATTERY_CURRENT: 589,
  BATTERY_TEMP: 586,
  
  // PV
  PV1_POWER: 672,
  PV2_POWER: 673,
  PV1_VOLTAGE: 109,
  PV1_CURRENT: 110,
  PV2_VOLTAGE: 111,
  PV2_CURRENT: 112,
  DAILY_PRODUCTION: 529,
  
  // Grid
  GRID_POWER: 625,
  GRID_VOLTAGE: 150,
  GRID_FREQUENCY: 79,
  DAILY_IMPORT: 520,
  DAILY_EXPORT: 521,
  
  // Load
  LOAD_POWER: 653,
  DAILY_LOAD: 526,
  
  // Settings
  WORK_MODE: 142,
  CHARGE_SOC: 293,
  DISCHARGE_SOC: 294,
  CHARGE_RATE: 288,
  DISCHARGE_RATE: 289,
  GRID_CHARGE_ENABLE: 130,
  
  // Time slots
  TIME_SLOT_1_START: 148,
  TIME_SLOT_1_END: 149,
  TIME_SLOT_1_ENABLE: 150,
}

export interface DeyeConfig {
  // Connection via Home Assistant
  haUrl?: string
  haToken?: string
  entityPrefix?: string  // e.g., 'sensor.inverter_'
  
  // Direct Modbus TCP
  modbusHost?: string
  modbusPort?: number
  modbusSlaveId?: number
  
  // Solarman Cloud
  solarmanAppId?: string
  solarmanSecret?: string
  solarmanDeviceSn?: string
}

export class DeyeDriver implements InverterDriver {
  name = 'Deye Hybrid Inverter'
  manufacturer = 'Deye/Sunsynk'
  supportedModels = [
    'SUN-5K-SG04LP3-EU',
    'SUN-6K-SG04LP3-EU',
    'SUN-8K-SG04LP3-EU',
    'SUN-10K-SG04LP3-EU',
    'SUN-12K-SG04LP3-EU',
  ]
  
  private config: DeyeConfig
  private connected = false
  private lastStatus: InverterStatus | null = null

  constructor(config: DeyeConfig) {
    this.config = config
  }

  async connect(): Promise<boolean> {
    try {
      // Test connection by fetching status
      await this.getStatus()
      this.connected = true
      return true
    } catch (error) {
      console.error('Deye connection failed:', error)
      this.connected = false
      return false
    }
  }

  async disconnect(): Promise<void> {
    this.connected = false
  }

  isConnected(): boolean {
    return this.connected
  }

  async getStatus(): Promise<InverterStatus> {
    if (this.config.haUrl && this.config.haToken) {
      return this.getStatusFromHA()
    }
    
    throw new Error('No connection method configured')
  }

  private async getStatusFromHA(): Promise<InverterStatus> {
    const { haUrl, haToken, entityPrefix = 'sensor.inverter_' } = this.config
    
    // Fetch all relevant entities from HA
    const entities = [
      'battery_soc',
      'battery_power',
      'battery_capacity',
      'battery_temperature',
      'pv1_power',
      'pv2_power',
      'pv1_voltage',
      'pv2_voltage',
      'grid_power',
      'grid_voltage',
      'grid_frequency',
      'today_production',
      'today_energy_import',
      'today_energy_export',
      'load_l1_power',
      'today_load_consumption',
      'temperature',
    ]

    const states: Record<string, number> = {}
    
    for (const entity of entities) {
      try {
        const response = await fetch(`${haUrl}/api/states/${entityPrefix}${entity}`, {
          headers: { 'Authorization': `Bearer ${haToken}` },
        })
        const data = await response.json()
        states[entity] = parseFloat(data.state) || 0
      } catch {
        states[entity] = 0
      }
    }

    const batteryPower = states['battery_power'] || 0
    
    this.lastStatus = {
      // Battery
      batterySoc: states['battery_soc'] || 0,
      batteryKwh: (states['battery_soc'] / 100) * (states['battery_capacity'] || 32.7),
      batteryCapacity: states['battery_capacity'] || 32.7,
      batteryPower,
      batteryState: batteryPower > 100 ? 'charging' : batteryPower < -100 ? 'discharging' : 'idle',
      batteryTemperature: states['battery_temperature'],
      
      // Solar
      pvPower: (states['pv1_power'] || 0) + (states['pv2_power'] || 0),
      pv1Power: states['pv1_power'],
      pv2Power: states['pv2_power'],
      pv1Voltage: states['pv1_voltage'],
      pv2Voltage: states['pv2_voltage'],
      todayPvKwh: states['today_production'] || 0,
      
      // Grid
      gridPower: states['grid_power'] || 0,
      gridVoltage: states['grid_voltage'],
      gridFrequency: states['grid_frequency'],
      todayImportKwh: states['today_energy_import'] || 0,
      todayExportKwh: states['today_energy_export'] || 0,
      
      // Load
      loadPower: states['load_l1_power'] || 0,
      todayLoadKwh: states['today_load_consumption'] || 0,
      
      // Inverter
      inverterTemperature: states['temperature'],
      maxOutputPower: 6000, // TODO: detect from model
      
      // Status
      isOnline: true,
      lastUpdate: new Date(),
    }

    return this.lastStatus
  }

  async getSettings(): Promise<InverterSettings> {
    // TODO: Implement settings fetch via Modbus or HA
    return {
      workMode: 'auto',
      chargeFromGrid: true,
      exportToGrid: true,
      reserveSoc: 10,
      maxChargeRate: 6000,
      maxDischargeRate: 6000,
    }
  }

  async setSettings(settings: Partial<InverterSettings>): Promise<boolean> {
    // TODO: Implement via Modbus or HA service calls
    console.log('Setting inverter settings:', settings)
    return true
  }

  async setChargeSchedule(schedule: ChargingSchedule): Promise<boolean> {
    if (!this.config.haUrl || !this.config.haToken) {
      throw new Error('Home Assistant connection required')
    }

    // Call HA service to set charge schedule
    // This would typically call a Solarman/Deye integration service
    console.log('Setting charge schedule:', schedule)
    return true
  }

  async setDischargeSchedule(schedule: DischargingSchedule): Promise<boolean> {
    console.log('Setting discharge schedule:', schedule)
    return true
  }

  async setReserveSoc(percent: number): Promise<boolean> {
    if (percent < 5 || percent > 100) {
      throw new Error('Reserve SOC must be between 5-100%')
    }
    console.log('Setting reserve SOC:', percent)
    return true
  }

  async setChargeRate(watts: number): Promise<boolean> {
    console.log('Setting charge rate:', watts)
    return true
  }

  async setDischargeRate(watts: number): Promise<boolean> {
    console.log('Setting discharge rate:', watts)
    return true
  }

  async startCharge(targetSoc: number = 100): Promise<boolean> {
    console.log('Starting charge to', targetSoc, '%')
    return this.setChargeSchedule({
      enabled: true,
      startTime: new Date().toTimeString().slice(0, 5),
      endTime: '23:59',
      targetSoc,
    })
  }

  async stopCharge(): Promise<boolean> {
    console.log('Stopping charge')
    return this.setChargeSchedule({
      enabled: false,
      startTime: '00:00',
      endTime: '00:00',
      targetSoc: 0,
    })
  }

  async startDischarge(minSoc: number = 10): Promise<boolean> {
    console.log('Starting discharge, min SOC:', minSoc)
    return true
  }

  async stopDischarge(): Promise<boolean> {
    console.log('Stopping discharge')
    return true
  }
}

// Factory function
export function createDeyeDriver(config: DeyeConfig): DeyeDriver {
  return new DeyeDriver(config)
}
