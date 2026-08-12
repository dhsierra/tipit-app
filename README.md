# Tipit

App móvil de propinas (iOS / Android) con backend Python y MySQL.

## Stack

- **Frontend:** React Native (Expo Router)
- **Backend:** FastAPI + SQLAlchemy
- **DB:** MySQL 8

## Roles

| Rol | Descripción |
|---|---|
| **Tipper** | Da propinas |
| **Tipee** | Recibe propinas (lo crea el Owner) |
| **Owner** | Dueño del local |
| **Admin** | Back office (fuera de este MVP) |

## Flujo Tipper (≤ 3 toques)

1. Elegir local  
2. Elegir persona  
3. Indicar monto → éxito  

## Arranque rápido

### 1) MySQL

```bash
# Con Docker (recomendado)
docker compose up -d mysql

# O MySQL local: crear DB/usuario tipit / tipit_secret
```

### 2) Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API: `http://localhost:8000` · Docs: `http://localhost:8000/docs`

### 3) Frontend

```bash
cd frontend
npm install
npx expo start
```

Para web: `npx expo start --web`  
Variable opcional: `EXPO_PUBLIC_API_URL=http://localhost:8000/api/v1`

## Usuarios demo (seed)

| Email | Password | Rol |
|---|---|---|
| `tipper@tipit.app` | `tipit123` | Tipper |
| `owner@tipit.app` | `tipit123` | Owner |

Incluye locales de ejemplo en Palermo/Centro con personal y favoritos.

## Modalidades de propina

- **Por persona:** el 100% va al tipee elegido.
- **Por equipo:** se divide en partes iguales entre el personal activo, al instante.

El Owner es intermediario: no retiene fondos.

## Estructura

```
backend/          FastAPI + modelos MySQL
frontend/         Expo React Native
docker-compose.yml
docs/
```
