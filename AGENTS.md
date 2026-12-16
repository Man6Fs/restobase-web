# AGENTS.md — RestoBase Web (Next.js 16 / React 19 / TypeScript)

## Stack y Entorno
- Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS + Shadcn UI sobre Node en WSL 2 (Ubuntu nativo).
- Comunicación con el backend Laravel (`http://localhost:8000/api/v1`) estrictamente por servidor mediante patrón BFF-Proxy (`app/api/<recurso>/route.ts`).

## Reglas de Arquitectura BFF y Modularidad
- El navegador NUNCA llama directamente a Laravel ni guarda tokens JWT en `localStorage`.
- Toda ruta BFF autenticada usa el helper central `authenticatedProxy` con cookies `HttpOnly`.
- En Next.js 16, todo handler `GET` dinámico debe recibir `request: NextRequest` y leer `request.nextUrl.search` para forzar renderizado dinámico (`ƒ`).
- `app/cpanel/<seccion>/<modulo>/page.tsx`: archivos minimalistas que únicamente montan el componente principal del módulo.
- Toda la lógica y UI modular vive en `features/<dominio>/{types,services,components,utils}`.

## Reglas Estrictas de React 19 y Next.js 16
- Envolver lecturas de `searchParams` y hooks dinámicos en `<Suspense>`.
- Prohibido `setState` síncrono dentro de `useEffect` (`react-hooks/set-state-in-effect`); usar cargas asíncronas limpias con bandera `cancelled`.
- Inmutabilidad en `useMemo` y render (`react-hooks/immutability`): no mutar acumuladores externos en `.map()`.
- No declarar ni instanciar componentes dinámicamente dentro del cuerpo de render (`react-hooks/static-components`).

## Permisos, Dependencias Livianas e Higiene
- Condicionar acciones en UI a `user?.permissions?.includes("modulo.accion")`.
- Mapear ícono en `AppSidebar` y etiquetas en español en la pantalla de Roles y Permisos al crear módulos nuevos.
- Priorizar soluciones livianas antes de instalar paquetes: gráficos SVG + Tailwind, PDF vía carga dinámica de `jspdf` + `jspdf-autotable`, y Excel nativo en SpreadsheetML (`.xls` UTF-8).
- Cero códigos internos (`HU-`, `RF-`, `TODO`) y cero datos simulados o placeholders en código productivo.

## Quality Gates obligatorios antes de commit
1. `npx eslint <archivos_modificados_y_nuevos>` (0 errores)
2. `npx tsc --noEmit` (0 errores)
3. `npm run build` (100% rutas compiladas en verde)

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
