# Active Context

## Estado actual

Implementado en código:

- API FastAPI con health check, movimientos simulados y endpoints de métricas (`backend/app/routes.py`).
- Dashboard financiero con filtros, alertas, comparación B2B/B2C, accesibilidad mejorada y tema visual claro (`frontend/src/App.tsx`, `frontend/src/components/dashboard/`).
- Comparación con caché/deduplicación SWR; gráficas y comparación con carga diferida, `Activity` conserva la vista visitada y los efectos dependen de fechas primitivas.
- Gráficas con tablas accesibles, navegación por teclado de pestañas, enlace para saltar al contenido, validaciones asociadas y preferencia de movimiento reducido.
- Pruebas backend con pytest y pruebas de utilidades frontend con Vitest (`backend/tests/test_routes.py`, `frontend/src/lib/financial-utils.test.ts`).

## Verificación reciente

- Frontend: 8 pruebas Vitest, ESLint y build aprobados; respuesta HTTP local `200`.
- No se ha realizado una comprobación manual con lector de pantalla ni Lighthouse.
