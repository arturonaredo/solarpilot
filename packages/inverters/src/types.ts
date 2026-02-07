/**
 * Common inverter types and interfaces
 */

export interface InverterStatus {
  // Battery
  batterySoc: number          // % (0-100)
  batteryKwh: number          // Current stored energy
  batteryCapacity: number     // Total capacity kWh
  batteryPower: number        // W (positive=charging, negative=discharging)
  batteryState: 'charging' | 'discharging' | 'idle'
  batteryTemperature?: number // °C
  
  // Solar PV
  pvPower: number             // Total PV power W
  pv1Power?: number           // String 1 W
  pv2Power?: number           // String 2 W
  pv1Voltage?: number         // V
  pv2Voltage?: number         // V
  todayPvKwh: number          // Today's generation
  
  // Grid
  gridPower: number           // W (positive=import, negative=export)
  gridVoltage?: number        // V
  gridFrequency?: number      // Hz
  todayImportKwh: number
  todayExportKwh: number
  
  // Load
  loadPower: number           // Current consumption W
  todayLoadKwh: number
  
  // Inverter
  inverterPower?: number      // W
  inverterTemperature?: number
  maxOutputPower: number      // Max AC output W
  
  // Status
  isOnline: boolean
  lastUpdate: Date
  errors?: string[]
}

export interface ChargingSchedule {
  enabled: boolean
  startTime: string          // HH:MM
  endTime: string            // HH:MM
  targetSoc: number          // %
  chargeRate?: number        // W (optional, use max if not set)
}

export interface DischargingSchedule {
  enabled: boolean
  startTime: string
  endTime: string
  minSoc: number             // Don't discharge below this %
  dischargeRate?: number     // W
}

export interface InverterSettings {
  workMode: 'auto' | 'battery_first' | 'grid_first' | 'backup'
  chargeFromGrid: boolean
  exportToGrid: boolean
  reserveSoc: number         // Minimum SOC to maintain %
  maxChargeRate: number      // W
  maxDischargeRate: number   // W
  chargingSchedule?: ChargingSchedule
  dischargingSchedule?: DischargingSchedule
}

export interface InverterDriver {
  name: string
  manufacturer: string
  supportedModels: string[]
  
  // Connection
  connect(): Promise<boolean>
  disconnect(): Promise<void>
  isConnected(): boolean
  
  // Status
  getStatus(): Promise<InverterStatus>
  
  // Settings
  getSettings(): Promise<InverterSettings>
  setSettings(settings: Partial<InverterSettings>): Promise<boolean>
  
  // Control
  setChargeSchedule(schedule: ChargingSchedule): Promise<boolean>
  setDischargeSchedule(schedule: DischargingSchedule): Promise<boolean>
  setReserveSoc(percent: number): Promise<boolean>
  setChargeRate(watts: number): Promise<boolean>
  setDischargeRate(watts: number): Promise<boolean>
  
  // Direct control
  startCharge(targetSoc?: number): Promise<boolean>
  stopCharge(): Promise<boolean>
  startDischarge(minSoc?: number): Promise<boolean>
  stopDischarge(): Promise<boolean>
}

// Supported inverter brands
export const INVERTER_BRANDS = {
  DEYE: 'deye',
  HUAWEI: 'huawei',
  GROWATT: 'growatt',
  VICTRON: 'victron',
  SOLAREDGE: 'solaredge',
  FRONIUS: 'fronius',
  SOLIS: 'solis',
  SOFAR: 'sofar',
  GOODWE: 'goodwe',
} as const

export type InverterBrand = typeof INVERTER_BRANDS[keyof typeof INVERTER_BRANDS]
