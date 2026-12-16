# REPORT.md — Mejoras aplicadas y su impacto

Continuación de [AUDIT.md](./AUDIT.md). Las referencias P1–P6 y R1–R5 remiten a los problemas
y casos de refactorización descritos allí.

## 1. Resultado

Misma URL, mismo servidor de producción (`npm run build` + `vite preview`) y mismo método
que en la medición inicial: 5 ejecuciones por modo, se reporta la mediana.

### Puntuaciones

| Modo | Categoría | Antes | Después | Cambio |
|---|---|---|---|---|
| Escritorio | Performance | 100 | 100 | = |
| Escritorio | Accessibility | 100 | 100 | = |
| Escritorio | Best Practices | 100 | 100 | = |
| Escritorio | SEO | 82 | **100** | +18 |
| Móvil | Performance | 89 | **100** | +11 |
| Móvil | Accessibility | 100 | 100 | = |
| Móvil | Best Practices | 100 | 100 | = |
| Móvil | SEO | 82 | **100** | +18 |

Performance móvil en las 5 ejecuciones: antes 90, 89, 88, 87, 90; después 100, 100, 99, 100, 100.

### Métricas principales

| Métrica | Escritorio antes | Escritorio después | Móvil antes | Móvil después |
|---|---|---|---|---|
| FCP | 0,2 s | 0,2 s | 0,8 s | 0,8 s |
| LCP | 0,5 s | 0,2 s | 2,3 s | **1,6 s** |
| TBT | 60 ms | 40 ms | 410 ms | **40 ms** |
| CLS | 0,011 | **0** | 0,014 | **0** |
| Speed Index | 0,5 s | 0,4 s | 1,3 s | 0,8 s |
| Ejecución de JavaScript | — | — | 1,9 s | 0,2 s |
| Trabajo del hilo principal | — | — | 2,9 s | 0,7 s |
| Peso transferido en la carga | 223 kB | 229 kB | 223 kB | **123 kB** |

Dos matices para leer bien la tabla:

- **LCP de escritorio (0,5 s → 0,2 s):** parte de la bajada se debe a que cambia el elemento
  LCP. Antes era la cifra del primer KPI, que depende de la API. Ahora los textos estáticos
  se pintan en el primer render y uno de ellos pasa a ser el elemento más grande. Las cifras
  de los KPIs siguen llegando cuando responde la API.
- **Peso en escritorio (223 → 229 kB):** en escritorio los gráficos están en pantalla, así
  que se descarga lo mismo que antes, repartido en más archivos. El ahorro de peso solo se
  da cuando los gráficos no llegan a verse, como en la carga inicial en móvil.

Evidencia: `audit/after/` (capturas, informes HTML y `summary.json`), comparable archivo a
archivo con `audit/before/`.

## 2. Correcciones aplicadas

Se aplicaron de una en una y se volvió a medir tras cada cambio de rendimiento. La tabla
muestra el modo móvil, que es donde estaba el problema (el escritorio se mantuvo entre 99 y
100 en todos los pasos). Los pasos intermedios se midieron con 3 ejecuciones; la medición
inicial y la final, con 5.

| Paso | Performance (ejecuciones) | LCP | TBT | Ejecución de JS |
|---|---|---|---|---|
| Inicial | 89 (90, 89, 88, 87, 90) | 2,3 s | 410 ms | 1,9 s |
| C1 · Separar Recharts en su propio chunk | 84 (84, 87, 83) | 2,5 s | 510 ms | 2,2 s |
| C2 · Quitar la animación de entrada | 87 (87, 87, 84) | 2,4 s | 420 ms | 1,0 s |
| C3 · Montar los gráficos al acercarse al viewport | 100 (100, 100, 100) | 1,7 s | 30 ms | 0,2 s |
| C4 · Precargar `/api/metrics` | 100 (100, 100, 100) | 1,6 s | 50 ms | 0,3 s |
| C5 + C6 · Salto de layout y SEO (final) | 100 (100, 100, 99, 100, 100) | 1,6 s | 40 ms | 0,2 s |

### C1 — Separar Recharts en un chunk aparte (P2)

- **Cambio:** cada gráfico se divide en un contenedor ligero (`income-outcome-chart.tsx`,
  `profit-percent-chart.tsx`) y el trazado con Recharts (`income-outcome-plot.tsx`,
  `profit-percent-plot.tsx`), que se carga con `React.lazy`.
- **Efecto medido:** el bundle inicial baja de 584 kB a 216 kB (de 175 kB a 69 kB
  comprimido). Recharts queda en un chunk de 343 kB (101 kB comprimido) que se pide aparte.
- **Efecto en la puntuación:** ninguno por sí solo. La puntuación móvil quedó en 84–87, sin
  mejora respecto a la inicial. El motivo es que el cuello de botella no era descargar ni
  evaluar el código, sino el trabajo de render de los gráficos, que seguía ocurriendo igual.
  Este cambio es el que hace posible C3.

### C2 — Quitar la animación de entrada de las líneas (P1)

- **Cambio:** `isAnimationActive: false` en la configuración compartida de las líneas
  (`chart-config.ts`).
- **Efecto medido:** la ejecución de JavaScript baja de 2,2 s a 1,0 s y el trabajo del hilo
  principal de 3,6 s a 2,0 s.
- **Efecto en la puntuación:** dentro del ruido (87). El TBT apenas cambia porque la
  animación se reparte en muchas tareas cortas, y TBT solo cuenta las que pasan de 50 ms.
- **Coste:** las líneas aparecen ya dibujadas en lugar de trazarse. Es un cambio visible; si
  se prefiere conservar la animación, basta con revertir esa línea.

### C3 — Montar los gráficos solo cuando se acercan al viewport (P1)

- **Cambio:** nuevo hook `useInView` (basado en `IntersectionObserver`), usado por
  `ChartCard`. El gráfico se monta, y su chunk se descarga, cuando la tarjeta está a menos
  de 100 px de entrar en pantalla. Hasta entonces se muestra el esqueleto con la misma altura.
- **Efecto medido:** en móvil el TBT baja de 420 ms a 30 ms, el LCP de 2,4 s a 1,7 s y el
  peso transferido de 229 kB a 123 kB. La puntuación sube a 100.
- **Qué se gana exactamente:** el coste de renderizar los gráficos no desaparece, se
  **aplaza** hasta que el usuario hace scroll hacia ellos. En escritorio los gráficos están
  en pantalla desde el principio y se montan de inmediato, como antes. En móvil, quien solo
  consulta los KPIs no descarga ni ejecuta Recharts.

### C4 — Precargar la petición a la API (P3)

- **Cambio:** un pequeño plugin de Vite en `vite.config.ts` añade al HTML
  `<link rel="preload" as="fetch" href="…/api/metrics">`, respetando `VITE_API_BASE_URL`.
- **Efecto medido:** la petición a `/api/metrics` empieza a la vez que el bundle (en la traza,
  a los 53 ms en lugar de a los 164 ms) y se reutiliza: sigue habiendo una sola petición.
  El LCP móvil pasa de 1,7 s a 1,6 s.
- **Valoración:** mejora pequeña, cercana al margen de variación entre ejecuciones. Rompe la
  cadena HTML → JS → API descrita en P3, y su efecto será mayor cuanto más lenta sea la API.

### C5 — Eliminar el salto de layout (P4)

- **Cambio:** `KPICard` y `ChartCard` pintan desde el primer render lo que es estático
  (etiqueta, icono, texto de ayuda, título y descripción). Solo la cifra y el área del
  gráfico usan esqueleto, con la altura exacta del contenido final (36 px y 280 px).
- **Efecto medido:** CLS de 0,014 a 0 en móvil y de 0,011 a 0 en escritorio.

### C6 — SEO: `robots.txt`, meta descripción y título (P5, P6)

- **Cambio:** nuevo `public/robots.txt` válido; en `index.html`, meta descripción y un
  título descriptivo en lugar de `frontend`.
- **Efecto medido:** SEO de 82 a 100 en los dos modos.
- **Decisión a revisar:** el `robots.txt` permite la indexación (`Allow: /`). Es lo coherente
  con el objetivo de SEO del ejercicio. Si el dashboard fuese un backoffice privado, lo
  correcto sería `Disallow: /`, y la auditoría *is-crawlable* de Lighthouse bajaría la
  puntuación de SEO a propósito.

C5 y C6 se midieron juntos en la medición final. Sus efectos no se solapan: uno solo toca
CLS y el otro solo toca SEO.

## 3. Refactorizaciones integradas

| Caso | Abstracción | Archivo | Usado en |
|---|---|---|---|
| R1 | Componente `ChartCard` | `components/dashboard/chart-card.tsx` | Los dos gráficos |
| R2 | Componente `ChartTooltip` | `components/dashboard/chart-tooltip.tsx` | Los dos gráficos |
| R3 | Configuración compartida y `lineProps()` | `components/dashboard/chart-config.ts` | Los dos gráficos |
| R4 | Custom Hook `useFinancialData` | `hooks/use-financial-data.ts` | `App.tsx` |
| R5 | Estructura única en `KPICard` | `components/dashboard/kpi-card.tsx` | Las 4 tarjetas |
| — | Custom Hook `useInView` (nuevo, para C3) | `hooks/use-in-view.ts` | `ChartCard` |

Efecto sobre el código: los 6 archivos modificados pierden 269 líneas y ganan 69. `App.tsx`
pasa de 74 a 39 líneas y cada archivo de gráfico de más de 110 a 26, más su archivo de
trazado (44 y 38 líneas). `useFinancialData` añade además la cancelación de la petición al
desmontar, que antes no existía.

Un cambio visual menor derivado de unificar el tooltip: el del margen de beneficio usa ahora
el mismo espaciado que el de ingresos y gastos (unos píxeles más de separación). El formato
de los valores no cambia.

No se ha cambiado la arquitectura: sigue siendo la misma SPA de una vista, con el mismo
proxy `/api`, los mismos puertos y el mismo contrato de datos.

## 4. Uso de las skills de agente

Instaladas en `.agents/skills/`, que es donde `AGENTS.md` indica que deben estar:

- `core-web-vitals` y `performance`, de `addyosmani/web-quality-skills`.
- `web-perf` (Cloudflare) **no se instaló**: su flujo se basa en trazas con Chrome DevTools
  MCP, que no estaba disponible en el entorno de trabajo.

Cómo guiaron el trabajo:

| Indicación de la skill | Dónde se aplicó |
|---|---|
| Medir antes de optimizar y volver a medir en condiciones equivalentes (`performance`) | Ciclo completo; misma URL, servidor y número de ejecuciones |
| Lighthouse CLI como alternativa de laboratorio cuando no hay trazas de DevTools (`core-web-vitals`) | Método de medición |
| No afirmar mejoras de campo a partir de datos de laboratorio (`core-web-vitals`) | Limitaciones declaradas en AUDIT.md |
| *Component-based splitting* con `lazy()` para componentes pesados (`performance`) | C1 |
| Retrasar la carga hasta que el contenido es visible con `IntersectionObserver` (`performance`; el patrón se describe para widgets de terceros y aquí se aplica a los gráficos) | C3 |
| *Client-side rendering delays*: contenido que solo carga tras ejecutar JavaScript (`core-web-vitals`, LCP) | Diagnóstico de P3 |
| Precargar solo recursos cuyo descubrimiento tardío se ve en la traza (`performance`) | C4 |
| Reservar espacio para el contenido dinámico (`core-web-vitals`, referencia de CLS) | C5 |

**Correcciones requeridas frente a sugerencias.** Se trataron como requeridas las que
atacaban una métrica fuera de rango o una auditoría fallida: P1 (TBT), P5 y P6 (SEO). P2, P3
y P4 estaban dentro de umbral y se aplicaron por ser cambios pequeños y dirigidos. Se
descartaron expresamente las recomendaciones de las skills que no aplican a este proyecto:
optimización de imágenes y de fuentes (no hay ninguna en la página), *Speculation Rules* (no
hay navegación entre páginas), *service worker* y SSR (sería reestructurar la arquitectura).

## 5. Qué tuvo más impacto

1. **C3, con diferencia.** Es el único cambio que movió la puntuación de Performance: de
   84–87 a 100 en móvil, con el TBT bajando de ~420 ms a ~30 ms. La auditoría apuntaba al
   tamaño del bundle como sospechoso principal, pero las mediciones de C1 y C2 demostraron
   que partir el bundle y quitar la animación no bastaban: el problema era renderizar dos
   gráficos que el usuario todavía no ve.
2. **C6** en SEO: dos correcciones triviales suben 18 puntos en ambos modos.
3. **C5** deja el CLS en 0.
4. **C1** no puntúa por sí solo, pero es condición necesaria de C3 y reduce el bundle
   inicial más de un 60 %.
5. **C2 y C4** reducen trabajo real (1,2 s menos de JavaScript; la API se pide 110 ms antes)
   sin reflejarse apenas en la puntuación.

La lección metodológica es la del enunciado: medir tras cada cambio. Sin las mediciones
intermedias, C1 y C2 se habrían dado por buenos como causa de la mejora.

## 6. Verificación

- `npm run build`, `npm run lint` y `npm test` (6 de 6) en `frontend/`: correctos.
- `pytest` en `backend/` (15 de 15): correcto. El backend no se ha modificado.
- Prueba en navegador contra el build de producción:
  - Escritorio (1350 × 940): KPIs y los dos gráficos visibles al cargar, tooltip funcional.
  - Móvil (412 × 823): al cargar no se pide el chunk de Recharts; tras hacer scroll se
    montan los dos gráficos y el tooltip funciona.
  - Una única petición a `/api/metrics` y ningún error ni aviso en consola.
  - Con el backend parado se muestra el mensaje de error y los KPIs con `—`, como antes.

## 7. Limitaciones y pendientes

- **Un incidente durante el proceso:** la primera versión de C3 tenía un fallo. El
  observador no se enganchaba cuando la tarjeta arrancaba en estado de carga, y los gráficos
  no llegaban a montarse. Lo detectó la prueba en navegador y quedó resuelto en C5, al
  unificar la estructura de la tarjeta. Las cifras móviles de C3 y C4 no se ven afectadas,
  porque en esa carga los gráficos están fuera de pantalla en cualquier caso; las de
  escritorio de esos dos pasos no se reportan por ese motivo. La medición final es posterior
  al arreglo.
- **Datos de laboratorio en `localhost`.** Faltan datos de usuarios reales y un TTFB
  representativo. En un despliegue real habría que revisar además la compresión y la caché
  del servidor que sirva los estáticos.
- **Coste aplazado en móvil.** Al hacer scroll hasta los gráficos se paga su render en ese
  momento. No ocurre durante una interacción directa, pero conviene vigilarlo con datos de
  INP reales.
- **Recharts sigue pesando 101 kB comprimido.** Lighthouse aún estima entre 25 y 46 KiB de
  JavaScript sin usar. Reducirlo exigiría cambiar de librería de gráficos.
- **Deuda documentada en AUDIT.md (sección 5):** fórmula del margen duplicada, variantes de
  estilo idénticas, periodo fijo en la cabecera y dos archivos sin uso.
- **Un solo frontend.** El enunciado pide dos; este repositorio solo tiene uno.
