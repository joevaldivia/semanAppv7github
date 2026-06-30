# Architecture — SemanApp v7 (Angular Desktop)

## System Context

SemanApp is an internal web app deployed on a Windows server at SEMANSAC (`172.17.1.10`). Users access it from browsers on the SEMANSAC local network. The Angular SPA is served by Nginx, which also proxies API calls to the Spring Boot backend.

```
SEMANSAC Network (LAN)
│
├── User Browser (any PC on the network)
│      │
│      └── HTTP  →  Nginx :80  (172.17.1.10)
│                      │
│                      ├── /            → serves Angular SPA (dist/seman-app-v5/browser/)
│                      └── /api/        → proxy_pass → http://127.0.0.1:8080/api/
│                                                          │
│                                                   Spring Boot :8080
│                                                   (NSSM service)
│                                                          │
│                                                      MySQL :3306
│                                                    (schema: semanmro)
```

## Frontend Architecture

### Framework & Patterns

- **Angular 18.2** with **standalone components** (no NgModules needed per component)
- `app.config.ts` bootstraps the app; `provideRouter()` and `provideHttpClient()` are registered there
- Route guards use the functional `authGuard` pattern (not class-based `CanActivate`)
- Angular Material 18.2.14 for UI components (dialogs, tables, forms, buttons)
- Bootstrap 5.3.8 for layout grid and utility classes

### Directory Structure

```
src/app/
├── app.config.ts              ← bootstrap config (provideRouter, provideHttpClient)
├── app.routes.ts              ← all routes with authGuard
├── environment.ts             ← env vars (apiUrl must be relative)
├── guards/
│   └── auth.guard.ts          ← checks localStorage token
├── services/
│   ├── auth.service.ts        ← login/logout/token management
│   ├── horashombre.service.ts ← horas hombre CRUD
│   ├── bancotareas.service.ts ← task bank
│   ├── work-order.service.ts  ← work orders + desviacion
│   ├── workshop.service.ts    ← workshops (manpower resources)
│   └── resumenhorashombre.service.ts ← monthly hour summaries
├── personal/
│   ├── personal.component.ts  ← personnel list
│   ├── personal.service.ts    ← personnel API calls
│   └── personaldetalle/       ← personnel detail view
├── home/                      ← dashboard
├── bancotareas/               ← task bank CRUD
├── horashombre/               ← hours entry and list
├── resumenhorashombre/        ← monthly aggregated view
├── reportehorashombre/        ← fatigue report (FRI indicator)
├── login/                     ← public login page
└── cambiar-password/          ← password change (auth-protected)
```

### HTTP Layer

All HTTP calls go through Angular's `HttpClient`. Services use **relative URLs** (`/api/v1/...`). Nginx forwards them to Spring Boot.

There is no HTTP interceptor for JWT currently — token is expected to be managed per-service or via query params. If a global Bearer header is needed, add an `HttpInterceptorFn` in `app.config.ts`.

### Authentication Flow

```
Login Page
   └─ AuthService.login(user, pass)
         └─ POST /api/v1/login
               │ success → save token to localStorage['semanapp_token']
               │           save user  to localStorage['semanapp_user']
               └─ redirect → /home

Protected Route
   └─ authGuard
         └─ AuthService.isLoggedIn() → checks !!localStorage['semanapp_token']
               │ false → redirect → /login
               └─ true → activate route
```

## Data Model (Frontend)

### Key Entities

**HorasHombre** — central entity
- `workOrderNo`, `taskCode`, `descTaskCode`
- `horasReales`, `horasDisponibles`
- `fechaRegistro`, `estado`
- `tecnico`, `workshop`
- `observaciones`

**Personal** — MRO technicians
- `dni`, `nombre`, `apellido`, `workshop`

**BancoTareas** — task catalog
- `codigo`, `descripcion`

**WorkOrder** — maintenance orders
- `workOrderNo` (format: `2120-XXXXX-2026`)
- `estado`, `desviacion`

**ManpowerRes (Workshop)** — workshop/area catalog

**ResumenHorasMes** — monthly aggregated hours per technician

## Fatigue Risk Index (FRI)

Core business metric calculated from hours data:

```
FRI = horasReales / horasDisponibles
```

| FRI range | Status | Display color |
|-----------|--------|---------------|
| ≤ 1.00 | Normal | Green |
| ≤ 1.10 | Precaución | Yellow |
| ≤ 1.25 | Alerta | Orange |
| > 1.25 | Crítico | Red |

Displayed in `reportehorashombre` component.

## Build & Deployment Pipeline

```
Developer Machine
   └─ ng build --configuration production
         └─ dist/seman-app-v5/browser/  (static files)
               └─ copy to Nginx root on 172.17.1.10
```

## Planned Improvements

- HTTP interceptor to auto-attach `Authorization: Bearer <token>` header
- Token refresh logic (JWT expiry handling)
- CI/CD via Self-Hosted GitHub Actions Runner (see docs/deployment.md)
- Unit tests for services and guard logic
- Environment-specific proxy configuration via `proxy.conf.json` for local dev
