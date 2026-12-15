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
