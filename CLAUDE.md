# CLAUDE.md — SemanApp v7 (Angular Desktop)

## Project Overview

Angular 18.2 desktop web application for MRO (Maintenance, Repair & Overhaul) human hours management at SEMANSAC. Tracks technician hours against work orders, calculates fatigue indicators (FRI), and generates reports.

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Angular 18.2.0 (standalone components) |
| UI | Angular Material 18.2.14 + Bootstrap 5.3.8 |
| HTTP | Angular HttpClient (no HttpClientModule — uses provideHttpClient()) |
| Build | angular.json project name: `semanAppv5` |
| Build output | `dist/seman-app-v5/browser/` |
| Auth | JWT token stored in localStorage (key: `semanapp_token`) |

## Critical Rule: API URLs Must Be Relative

**Never use absolute URLs like `http://localhost:8080` or `http://172.17.1.10:8080`.**

All services must use relative paths starting with `/api/`:
```typescript
private apiUrl = '/api/v1/horas-hombre';  // CORRECT
private apiUrl = 'http://localhost:8080/api/v1/horas-hombre';  // WRONG
```

Nginx on the production server (`172.17.1.10`) proxies `/api/` → `http://127.0.0.1:8080/api/`. Relative URLs let every browser on the SEMANSAC network reach the backend through the proxy. Absolute `localhost` URLs resolve to the user's own machine and fail.

## API Endpoints (Current)

| Service file | Base URL |
|-------------|----------|
| auth.service.ts | `/api/v1` |
| horashombre.service.ts | `/api/v1/horas-hombre` |
| bancotareas.service.ts | `/api/v1/banco-tareas` |
| personal.service.ts | `/api/v1/personal` |
| resumenhorashombre.service.ts | `/api/v1/resumenhorasmes` |
| workshop.service.ts | `/api/v1/manpowerres` |
| work-order.service.ts | `/api/work-orders` |

## Routing

Auth guard (`authGuard`) protects all routes except `login`.

| Route | Guard | Component |
|-------|-------|-----------|
| `''` | — | redirects → `/login` |
| `login` | — | LoginComponent |
| `home` | authGuard | HomeComponent |
| `personal` | authGuard | PersonalComponent |
| `personaldetalle` | authGuard | PersonalDetalleComponent |
| `bancotareas` | authGuard | BancoTareasComponent |
| `horashombre` | authGuard | HorasHombreComponent |
| `resumenhorashombre` | authGuard | ResumenHorasHombreComponent |
| `reportehorashombre` | authGuard | ReporteHorasHombreComponent |
| `edit/:id` | authGuard | EditComponent |
| `edithorashombre/:id` | authGuard | EditHorasHombreComponent |
| `addhorashombre` | authGuard | AddHorasHombreComponent |
| `add` | authGuard | AddComponent |
| `cambiar-password` | authGuard | CambiarPasswordComponent |

## Fatigue Risk Index (FRI)

MRO standard metric. Formula: `FRI = horasReales / horasDisponibles`

| Range | Status |
|-------|--------|
| FRI ≤ 1.00 | Normal |
| FRI ≤ 1.10 | Precaución |
| FRI ≤ 1.25 | Alerta |
| FRI > 1.25 | Crítico |

Displayed with color coding in `reportehorashombre`.

## Authentication Flow

1. `AuthService.login()` → POST `/api/v1/login`
2. On success: saves JWT to `localStorage['semanapp_token']` and user data to `localStorage['semanapp_user']`
3. `authGuard` checks `AuthService.isLoggedIn()` → reads token from localStorage
4. `AuthService.logout()` clears both keys plus legacy `currentUser`

## Deployment (Production)

- Server: `172.17.1.10` (SEMANSAC internal network)
- Nginx serves Angular from: `/var/www/semanapp/` (or Windows equivalent)
- Spring Boot runs as NSSM service on port `8080`
- Nginx config: `location /api/ { proxy_pass http://127.0.0.1:8080/api/; }`
- Build command: `ng build --configuration production`
- Deploy: copy `dist/seman-app-v5/browser/` to Nginx root

## Development Commands

```bash
npm install          # Install dependencies
ng serve             # Dev server at http://localhost:4200
ng build             # Dev build
ng build --configuration production  # Production build
ng test              # Unit tests
ng lint              # Lint
```

## Color Palette

Primary brand color: Crimson `#8E0000` (SEMANSAC MRO corporate).

## localStorage Keys

| Key | Content |
|-----|---------|
| `semanapp_token` | JWT Bearer token |
| `semanapp_user` | JSON-serialized user object |

## Environment File

`src/app/environment.ts` — do not add absolute URLs here. Keep `apiUrl` as a relative path or empty string.

## Adding a New Module/Feature

1. Create service in `src/app/services/` with relative `apiUrl`
2. Create component(s) in `src/app/<feature>/`
3. Add route(s) to `src/app/app.routes.ts` with `authGuard`
4. Import Angular Material modules as needed in the component
5. Never add `HttpClientModule` to any module (deprecated) — use `provideHttpClient()` in `app.config.ts`
