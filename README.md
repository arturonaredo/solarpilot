# ☀️ SolarPilot

**Optimización inteligente de baterías solares con IA para España**

> Un Predbat moderno, con IA, enfocado al mercado español.

## ✨ Características

### 🇪🇸 Hecho para España
- **Tarifas PVPC** en tiempo real via API ESIOS/REE
- **Comercializadoras**: Iberdrola, Endesa, Naturgy, Octopus, Holaluz, Som Energia...
- **Periodos 2.0TD**: Punta, Llano, Valle automáticos
- **Festivos nacionales** incluidos

### 🔋 Inversores Soportados
- **Deye/Sunsynk** (SUN-xK-SG04LP3-EU)
- **Huawei** (SUN2000)
- **Growatt** (MIN, SPH, MOD)
- **Victron** (MultiPlus, Quattro)
- **SolarEdge** (SE-xxxH)
- **Fronius** (Symo, Primo)
- **Solis** (S5-EH1P)

### 🧠 IA Integrada
- **Predicción de consumo** basada en histórico con ML
- **Optimización de carga** considerando precio + solar + consumo
- **Lenguaje natural** via WhatsApp/Telegram
- **Detección de anomalías** en el sistema
- **Aprendizaje continuo** de tus patrones

### 📊 Dashboard Visual
- Flujo de energía en tiempo real
- Gráficas de precios PVPC
- Plan de carga/descarga
- Histórico de ahorro
- Control manual

## 🚀 Instalación

### Home Assistant Add-on (Recomendado)

```yaml
# En tu configuration.yaml o add-on store
- https://github.com/arturonaredo/solarpilot
```

### Docker

```bash
docker run -d \
  --name solarpilot \
  -p 5000:5000 \
  -e HA_URL=http://homeassistant:8123 \
  -e HA_TOKEN=your_token \
  -e ESIOS_TOKEN=your_esios_token \
  ghcr.io/arturonaredo/solarpilot:latest
```

### Manual (LXC/VM)

```bash
git clone https://github.com/arturonaredo/solarpilot.git
cd solarpilot
npm install
npm run build
npm start
```

## ⚙️ Configuración

### 1. Selecciona tu país
Al iniciar por primera vez, selecciona:
- 🇪🇸 España (PVPC, 2.0TD)
- 🇵🇹 Portugal (próximamente)
- 🇫🇷 Francia (próximamente)

### 2. Conecta tu inversor
```yaml
inverter:
  type: deye
  connection: homeassistant  # o modbus, cloud
  entity_prefix: sensor.inverter_
```

### 3. Configura tu tarifa
```yaml
tariff:
  type: pvpc           # pvpc, indexed, fixed
  company: endesa      # opcional
```

### 4. Conecta Home Assistant
```yaml
homeassistant:
  url: http://homeassistant.local:8123
  token: !secret ha_token
```

## 📱 Comandos de Voz/Chat

Habla con SolarPilot via WhatsApp o Telegram:

- "¿Cuánto he ahorrado hoy?"
- "Carga el coche para las 7am"
- "¿Cuál es el precio ahora?"
- "Pon la batería al 80%"
- "Activa modo vacaciones"

## 📈 Cómo Funciona

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   ESIOS     │     │   Solcast   │     │    Home     │
│  (Precios)  │     │   (Solar)   │     │  Assistant  │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       └───────────────────┼───────────────────┘
                           │
                    ┌──────▼──────┐
                    │  SolarPilot │
                    │    Core     │
                    │  (ML + AI)  │
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
       ┌──────▼──────┐ ┌───▼───┐ ┌──────▼──────┐
       │  Dashboard  │ │ API   │ │  Inversor   │
       │    (Web)    │ │       │ │  (Control)  │
       └─────────────┘ └───────┘ └─────────────┘
```

## 🔧 Desarrollo

```bash
# Instalar dependencias
npm install

# Desarrollo
npm run dev

# Tests
npm test

# Build
npm run build
```

## 📄 API

```bash
# Estado actual
GET /api/status

# Precios PVPC
GET /api/prices?date=2024-01-15

# Plan de optimización
GET /api/plan

# Control manual
POST /api/control
{ "action": "charge", "targetSoc": 80 }
```

## 🆚 SolarPilot vs Predbat

| Feature | SolarPilot | Predbat |
|---------|------------|---------|
| Enfoque mercado | 🇪🇸 España primero | 🇬🇧 UK primero |
| Stack | Next.js + Python | Python/AppDaemon |
| UI | Dashboard moderno | Básico |
| IA | ML predictions | Reglas fijas |
| Chat | WhatsApp/Telegram | No |
| Carga EV | Integrado | Parcial |
| Load Management | Sí | No |

## 📝 Licencia

MIT License - Arturo Naredo

## 🙏 Créditos

Inspirado por [Predbat](https://github.com/springfall2008/batpred) y la comunidad de autoconsumo solar española.
