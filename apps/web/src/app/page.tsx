'use client'

import { useState, useEffect } from 'react'

// Simulated data for demo
const mockStatus = {
  batterySoc: 15,
  batteryKwh: 4.9,
  batteryCapacity: 32.7,
  batteryPower: -1200,
  pvPower: 0,
  gridPower: 5955,
  loadPower: 6315,
  todayPvKwh: 13.3,
  todayImportKwh: 45.2,
  todayExportKwh: 0,
}

const mockPrices = [
  { hour: 0, price: 0.08, period: 'valle' },
  { hour: 1, price: 0.07, period: 'valle' },
  { hour: 2, price: 0.06, period: 'valle' },
  { hour: 3, price: 0.05, period: 'valle' },
  { hour: 4, price: 0.05, period: 'valle' },
  { hour: 5, price: 0.06, period: 'valle' },
  { hour: 6, price: 0.07, period: 'valle' },
  { hour: 7, price: 0.08, period: 'valle' },
  { hour: 8, price: 0.12, period: 'llano' },
  { hour: 9, price: 0.14, period: 'llano' },
  { hour: 10, price: 0.18, period: 'punta' },
  { hour: 11, price: 0.20, period: 'punta' },
  { hour: 12, price: 0.19, period: 'punta' },
  { hour: 13, price: 0.18, period: 'punta' },
  { hour: 14, price: 0.15, period: 'llano' },
  { hour: 15, price: 0.14, period: 'llano' },
  { hour: 16, price: 0.13, period: 'llano' },
  { hour: 17, price: 0.14, period: 'llano' },
  { hour: 18, price: 0.20, period: 'punta' },
  { hour: 19, price: 0.22, period: 'punta' },
  { hour: 20, price: 0.21, period: 'punta' },
  { hour: 21, price: 0.19, period: 'punta' },
  { hour: 22, price: 0.12, period: 'llano' },
  { hour: 23, price: 0.10, period: 'llano' },
]

export default function Dashboard() {
  const [country, setCountry] = useState<string | null>(null)
  const [currentHour] = useState(new Date().getHours())
  const currentPrice = mockPrices[currentHour]

  // Country selection on first visit
  if (!country) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 to-orange-100">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
          <div className="text-center mb-8">
            <div className="text-6xl mb-4">☀️</div>
            <h1 className="text-3xl font-bold text-gray-800">SolarPilot</h1>
            <p className="text-gray-500 mt-2">Optimización solar con IA</p>
          </div>
          
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Selecciona tu país</h2>
          <div className="space-y-3">
            <button
              onClick={() => setCountry('ES')}
              className="w-full p-4 rounded-xl border-2 border-gray-200 hover:border-amber-500 hover:bg-amber-50 transition-all flex items-center gap-4"
            >
              <span className="text-4xl">🇪🇸</span>
              <div className="text-left">
                <div className="font-semibold">España</div>
                <div className="text-sm text-gray-500">PVPC, 2.0TD, comercializadoras</div>
              </div>
            </button>
            
            <button
              disabled
              className="w-full p-4 rounded-xl border-2 border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed flex items-center gap-4"
            >
              <span className="text-4xl">🇵🇹</span>
              <div className="text-left">
                <div className="font-semibold">Portugal</div>
                <div className="text-sm text-gray-400">Próximamente</div>
              </div>
            </button>
            
            <button
              disabled
              className="w-full p-4 rounded-xl border-2 border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed flex items-center gap-4"
            >
              <span className="text-4xl">🇫🇷</span>
              <div className="text-left">
                <div className="font-semibold">France</div>
                <div className="text-sm text-gray-400">Bientôt</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-gradient-to-r from-amber-500 to-orange-500 text-white p-4 shadow-lg">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">☀️</span>
            <div>
              <h1 className="text-xl font-bold">SolarPilot</h1>
              <p className="text-amber-100 text-sm">Deye SUN-6K-SG04LP3-EU</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-sm text-amber-100">Precio actual</div>
              <div className={`text-2xl font-bold ${
                currentPrice.period === 'valle' ? 'text-green-200' :
                currentPrice.period === 'punta' ? 'text-red-200' : 'text-yellow-200'
              }`}>
                {(currentPrice.price * 100).toFixed(1)}c/kWh
              </div>
            </div>
            <div className={`px-3 py-1 rounded-full text-sm font-medium ${
              currentPrice.period === 'valle' ? 'bg-green-600' :
              currentPrice.period === 'punta' ? 'bg-red-600' : 'bg-yellow-600'
            }`}>
              {currentPrice.period.toUpperCase()}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 space-y-6">
        {/* Status Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Battery */}
          <div className="bg-white rounded-xl shadow p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">🔋</span>
              <span className="text-gray-500 text-sm">Batería</span>
            </div>
            <div className="text-3xl font-bold text-blue-600">{mockStatus.batterySoc}%</div>
            <div className="text-sm text-gray-400">{mockStatus.batteryKwh.toFixed(1)} kWh</div>
            <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className={`h-full ${mockStatus.batterySoc < 20 ? 'bg-red-500' : 'bg-blue-500'}`}
                style={{ width: `${mockStatus.batterySoc}%` }}
              />
            </div>
          </div>

          {/* Solar */}
          <div className="bg-white rounded-xl shadow p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">☀️</span>
              <span className="text-gray-500 text-sm">Solar</span>
            </div>
            <div className={`text-3xl font-bold ${mockStatus.pvPower > 0 ? 'text-yellow-500' : 'text-gray-400'}`}>
              {mockStatus.pvPower}W
            </div>
            <div className="text-sm text-gray-400">Hoy: {mockStatus.todayPvKwh} kWh</div>
          </div>

          {/* Grid */}
          <div className="bg-white rounded-xl shadow p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">🔌</span>
              <span className="text-gray-500 text-sm">Red</span>
            </div>
            <div className={`text-3xl font-bold ${mockStatus.gridPower > 0 ? 'text-red-500' : 'text-green-500'}`}>
              {mockStatus.gridPower > 0 ? '+' : ''}{mockStatus.gridPower}W
            </div>
            <div className="text-sm text-gray-400">
              {mockStatus.gridPower > 0 ? 'Importando' : 'Exportando'}
            </div>
          </div>

          {/* Load */}
          <div className="bg-white rounded-xl shadow p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">🏠</span>
              <span className="text-gray-500 text-sm">Consumo</span>
            </div>
            <div className="text-3xl font-bold text-purple-600">{mockStatus.loadPower}W</div>
            <div className="text-sm text-gray-400">Ahora mismo</div>
          </div>
        </div>

        {/* Price Chart */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">📊 Precios PVPC Hoy</h2>
          <div className="flex items-end gap-1 h-40">
            {mockPrices.map((p, i) => {
              const maxPrice = Math.max(...mockPrices.map(x => x.price))
              const height = (p.price / maxPrice) * 100
              const isNow = i === currentHour
              
              return (
                <div
                  key={i}
                  className={`flex-1 rounded-t transition-all ${
                    isNow ? 'ring-2 ring-amber-500 ring-offset-2' : ''
                  } ${
                    p.period === 'valle' ? 'bg-green-400' :
                    p.period === 'punta' ? 'bg-red-400' : 'bg-yellow-400'
                  }`}
                  style={{ height: `${height}%` }}
                  title={`${i}:00 - ${(p.price * 100).toFixed(1)}c/kWh`}
                />
              )
            })}
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-2">
            <span>0h</span>
            <span>6h</span>
            <span>12h</span>
            <span>18h</span>
            <span>23h</span>
          </div>
          <div className="flex gap-4 mt-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-400 rounded" />
              <span>Valle</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-yellow-400 rounded" />
              <span>Llano</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-400 rounded" />
              <span>Punta</span>
            </div>
          </div>
        </div>

        {/* AI Recommendation */}
        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-start gap-4">
            <div className="text-4xl">🤖</div>
            <div>
              <h3 className="text-lg font-bold mb-2">Recomendación IA</h3>
              <p className="text-indigo-100">
                Batería al {mockStatus.batterySoc}%. La próxima hora valle es a las 00:00.
                Recomiendo <strong>cargar de red entre 02:00-05:00</strong> cuando el precio
                baja a 5c/kWh. Ahorro estimado: <strong>€1.20</strong> respecto a cargar ahora.
              </p>
              <button className="mt-4 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg font-medium transition-colors">
                Aplicar plan automáticamente
              </button>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="bg-white rounded-xl shadow p-4 hover:shadow-lg transition-shadow text-left">
            <span className="text-3xl">⚡</span>
            <div className="mt-2 font-medium">Cargar ahora</div>
            <div className="text-sm text-gray-500">Al 80%</div>
          </button>
          <button className="bg-white rounded-xl shadow p-4 hover:shadow-lg transition-shadow text-left">
            <span className="text-3xl">🚗</span>
            <div className="mt-2 font-medium">Cargar coche</div>
            <div className="text-sm text-gray-500">Para las 7am</div>
          </button>
          <button className="bg-white rounded-xl shadow p-4 hover:shadow-lg transition-shadow text-left">
            <span className="text-3xl">🏖️</span>
            <div className="mt-2 font-medium">Modo vacaciones</div>
            <div className="text-sm text-gray-500">Mínimo consumo</div>
          </button>
          <button className="bg-white rounded-xl shadow p-4 hover:shadow-lg transition-shadow text-left">
            <span className="text-3xl">⚙️</span>
            <div className="mt-2 font-medium">Configuración</div>
            <div className="text-sm text-gray-500">Ajustes</div>
          </button>
        </div>
      </main>
    </div>
  )
}
