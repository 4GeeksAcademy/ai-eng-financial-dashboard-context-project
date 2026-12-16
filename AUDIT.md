# AUDIT.md — Auditoría de rendimiento del frontend

Auditoría inicial del dashboard financiero (`frontend/`), hecha **antes de modificar código**.
Las correcciones aplicadas y su impacto están en [REPORT.md](./REPORT.md).

## 1. Alcance

El enunciado habla de dos frontends (sitio corporativo y backoffice). Este repositorio
contiene **un único frontend**: una SPA de React 19 + Vite 8 con una sola vista, el
dashboard `Financial Overview`. No hay sitio corporativo ni rutas adicionales, así que la
auditoría cubre esa vista en los dos modos de Lighthouse:

| Página | Modo | Motivo |
|---|---|---|
| `/` (dashboard) | Escritorio | Es la única vista; contiene los 4 KPIs y los 2 gráficos |
| `/` (dashboard) | Móvil | El modo exigente: red 4G lenta y CPU ×4 más lenta simuladas |

## 2. Cómo se midió

Todas las ejecuciones (antes y después) se hicieron contra el **build de producción**, nunca
contra `npm run dev`.

- **Servidor:** `npm run build` y después `vite preview` (puerto 4173). El proyecto es Vite,
  no Next.js, así que `vite preview` es el equivalente a `npm run start`.
- **API:** backend FastAPI en el puerto 8000, alcanzado por el proxy `/api` del propio repo
  (mismo origen), igual que en Docker Compose. Para ello el nombre `backend` se resolvió a
  `127.0.0.1` en la máquina de medición.
- **Herramienta:** Lighthouse 13.7.0 por línea de comandos con Chrome en modo headless.
  Escritorio con `--preset=desktop`; móvil con la configuración por defecto.
- **Repeticiones:** 5 ejecuciones por modo. Se guarda el informe de la ejecución mediana
  según la puntuación de Performance, y se anotan las 5 puntuaciones para ver la variación.
- **Aviso sobre Docker:** `docker compose up` arranca el frontend con `npm run dev`, por lo
  que no sirve para medir.

Limitaciones a tener en cuenta al leer las cifras:

- Son datos de **laboratorio** en `localhost`. No hay datos de usuarios reales (CrUX), y el
  TTFB no es representativo de un despliegue real porque no hay red entre cliente y servidor.
- **INP** no se puede medir en laboratorio sin interacción. Se usa **TBT** (Total Blocking
  Time) como indicador aproximado, que es lo que hace Lighthouse.
- Las capturas salen del informe HTML que genera Lighthouse CLI, no de la pestaña Lighthouse
  de DevTools. El contenido es el mismo.

Evidencia: `audit/before/` contiene, por cada modo, la captura (`.png`), el informe completo
(`.html`) y un `summary.json` con las cifras.

## 3. Puntuaciones iniciales

| Modo | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| Escritorio | 100 | 100 | 100 | 82 |
| Móvil | 89 | 100 | 100 | 82 |

Performance en las 5 ejecuciones: escritorio 100, 100, 100, 100, 100; móvil 90, 89, 88, 87, 90.

Lighthouse 13 muestra además una quinta categoría, *Agentic Browsing* (2 de 4). Queda fuera
de las cuatro puntuaciones del ejercicio y no se ha trabajado.

### Métricas principales

| Métrica | Objetivo | Escritorio | Móvil | Estado |
|---|---|---|---|---|
| TTFB (documento) | < 800 ms | ~0 ms | ~0 ms | Correcto, pero no representativo en `localhost` |
| FCP | < 1,8 s | 0,2 s | 0,8 s | Correcto |
| LCP | < 2,5 s | 0,5 s | 2,3 s | Correcto en escritorio; **al límite en móvil** |
| TBT (aproxima INP) | < 200 ms | 60 ms | **410 ms** | **Fuera de rango en móvil** |
| CLS | < 0,1 | 0,011 | 0,014 | Correcto, pero hay un salto evitable |
| Speed Index | < 3,4 s | 0,5 s | 1,3 s | Correcto |

El escritorio parte de 100 en Performance. El trabajo de rendimiento se concentra en
**móvil** (TBT y LCP) y el de SEO afecta a los dos modos.

## 4. Problemas identificados y causa raíz

Ordenados por impacto sobre los KPI principales.

### P1 — El hilo principal se bloquea al renderizar los gráficos (TBT 410 ms en móvil)

- **Qué marca Lighthouse:** *Total Blocking Time* 410 ms, *Reduce JavaScript execution time*
  1,9 s, *Minimize main-thread work* 2,9 s. Hay una tarea larga de ~400 ms y otras dos de
  ~90 ms, todas atribuidas al bundle.
- **Causa raíz:** los dos gráficos de Recharts se montan nada más llegar los datos, aunque
  en móvil quedan **fuera de pantalla**, debajo de las cuatro tarjetas de KPI. El coste tiene
  dos partes:
  1. El primer render de cada gráfico (medir el contenedor, calcular escalas y generar el
     SVG) es síncrono y produce la tarea larga.
  2. La animación de entrada de las líneas vuelve a renderizar el gráfico en cada fotograma
     durante ~1,5 s. Eso explica cerca de 1 s de los 1,9 s de ejecución de JavaScript.
- **Por qué importa:** mientras dura, la página no responde a toques ni scroll. Es el
  factor que más baja la puntuación en móvil.

### P2 — Todo el JavaScript viaja en un único archivo de 584 kB

- **Qué marca Lighthouse:** *Reduce unused JavaScript* (71 KiB ahorrables); Vite avisa en el
  build de un chunk mayor de 500 kB.
- **Causa raíz:** `App.tsx` importa de forma estática los dos componentes de gráfico, que
  importan Recharts. Como no hay ningún `import()` dinámico, Vite no puede partir el bundle.
  Resultado: 584 kB (175 kB comprimido) que hay que descargar y evaluar antes de pintar
  nada, incluida la cabecera y los KPIs, que no usan Recharts.
- **Por qué importa:** retrasa el primer render en redes lentas y obliga a descargar la
  librería de gráficos aunque el usuario no llegue a verlos.

### P3 — El contenido principal depende de una cadena de peticiones en serie (LCP 2,3 s en móvil)

- **Qué marca Lighthouse:** *Network dependency tree*; el elemento LCP es la cifra del primer
  KPI (`$1,258,147`).
- **Causa raíz:** es una SPA renderizada en cliente. El HTML llega vacío, y la petición a
  `/api/metrics` solo se descubre cuando el bundle se ha descargado y ejecutado (dentro de un
  `useEffect`). La cadena es HTML → JS → API → render. El LCP no puede ocurrir antes de que
  terminen los tres pasos.
- **Por qué importa:** el LCP móvil (2,3 s) está a 0,2 s del umbral de 2,5 s.

### P4 — Salto de layout al llegar los datos (CLS 0,014)

- **Qué marca Lighthouse:** *Layout shift culprits* señala las tarjetas de KPI.
- **Causa raíz:** el esqueleto de carga de `kpi-card.tsx` no ocupa lo mismo que el contenido
  real. Las barras del esqueleto miden 16, 32 y 12 px, mientras que las líneas de texto
  reales miden 20, 36 y ~20 px (o el doble cuando el texto de ayuda ocupa dos líneas en
  pantallas estrechas). Al sustituir el esqueleto, las tarjetas crecen y empujan lo de abajo.
- **Por qué importa:** el valor está dentro del umbral, pero es un salto real y evitable:
  la etiqueta, el icono y el texto de ayuda son estáticos y no necesitan esqueleto.

### P5 — `robots.txt` no es válido (SEO)

- **Qué marca Lighthouse:** *robots.txt is not valid* con 14 errores.
- **Causa raíz:** el archivo no existe. Al pedir `/robots.txt`, el servidor aplica el
  *fallback* de SPA y responde con `index.html`. Los 14 "errores" son las 14 líneas de HTML
  que el rastreador intenta leer como directivas.

### P6 — El documento no tiene meta descripción y el título es `frontend` (SEO)

- **Qué marca Lighthouse:** *Document does not have a meta description*.
- **Causa raíz:** `index.html` conserva los valores de la plantilla de Vite. El título
  `frontend` no falla la auditoría (solo comprueba que exista), pero no describe la página
  en la pestaña ni en un resultado de búsqueda.

### Observaciones sin acción

Se anotan para no perderlas, pero no se corrigen en esta auditoría:

| Observación | Motivo para no actuar |
|---|---|
| CSS bloqueante (ahorro estimado 150 ms en móvil) | Son 4,6 kB comprimidos. Evitarlo exige extraer CSS crítico, un cambio de arquitectura de build desproporcionado para la ganancia |
| Faltan *source maps* | Diagnóstico de Best Practices que no puntúa. Publicarlos es una decisión de despliegue |
| Categoría *Agentic Browsing* (`llms.txt`, manifiesto ARD) | Fuera de las cuatro puntuaciones del ejercicio |
| La fuente `Inter` está declarada pero no se carga | No hay `@font-face` ni petición de fuente; se usa la del sistema. No hay coste ni salto por fuentes |
| No hay imágenes en la página | `src/assets/hero.png` existe pero no se usa en ningún sitio, así que no llega al bundle |

## 5. Análisis de refactorización

Casos en los que un componente o un bloque de lógica se repite y puede extraerse. Las líneas
se refieren al código original (commit `eb049dc`).

### R1 — El "marco" de los gráficos está copiado en los dos gráficos

- **Dónde aparece:** `income-outcome-chart.tsx` (líneas 50–78) y `profit-percent-chart.tsx`
  (líneas 51–79).
- **Qué se repite:** la tarjeta con cabecera, el esqueleto de carga (mismas tres barras) y
  el estado vacío con el texto `No data available to display`. Solo cambian el título y la
  descripción.
- **Por qué es candidato:** son ~30 líneas idénticas por gráfico. Cualquier cambio de diseño
  o de comportamiento (por ejemplo, el salto de layout de P4 o la carga diferida de P1) hay
  que hacerlo dos veces y es fácil que diverjan.
- **Abstracción propuesta:** un componente `ChartCard` con las props `title`, `description`,
  `loading` e `isEmpty`, que recibe el gráfico como `children`.

### R2 — El tooltip y sus tipos están duplicados

- **Dónde aparece:** `income-outcome-chart.tsx` (líneas 21–47) y `profit-percent-chart.tsx`
  (líneas 20–48).
- **Qué se repite:** las interfaces `TooltipPayload` y `CustomTooltipProps`, idénticas, y un
  componente `CustomTooltip` con el mismo contenedor y la misma fila (punto de color, nombre,
  valor). Solo cambia cómo se formatea el valor y el nombre de la serie.
- **Por qué es candidato:** dos componentes con el mismo nombre y casi el mismo cuerpo en
  archivos distintos. La diferencia real cabe en dos funciones de formato.
- **Abstracción propuesta:** un componente `ChartTooltip` con las props `formatValue` y
  `formatName`.

### R3 — La configuración visual de ejes, rejilla y líneas se repite

- **Dónde aparece:** `income-outcome-chart.tsx` (líneas 80–117) y `profit-percent-chart.tsx`
  (líneas 81–106).
- **Qué se repite:** las props de `CartesianGrid`, las de `XAxis`, parte de las de `YAxis` y
  la definición de cada `Line` (tres veces: grosor, puntos y punto activo, cambiando solo el
  color).
- **Abstracción propuesta:** un módulo `chart-config.ts` con constantes compartidas y una
  función `lineProps(color)`.

### R4 — La lógica de carga de datos vive dentro de `App`

- **Dónde aparece:** `App.tsx` (líneas 13–44): la función `fetchFinancialData`, cuatro
  `useState` y un `useEffect`.
- **Por qué es candidato:** no está duplicada todavía, pero mezcla en el componente raíz la
  obtención de datos con la presentación, y no se puede reutilizar ni probar por separado.
  Además no cancela la petición si el componente se desmonta.
- **Abstracción propuesta:** un Custom Hook `useFinancialData()` que devuelve
  `{ metrics, monthlyData, loading, error }`.

### R5 — La tarjeta de KPI repite su estructura para el estado de carga

- **Dónde aparece:** `kpi-card.tsx` (líneas 37–50 frente a 52–67).
- **Qué se repite:** la tarjeta completa se escribe dos veces, una con esqueletos y otra con
  contenido. Es además el origen de P4.
- **Abstracción propuesta:** una sola estructura en la que solo el valor alterna entre
  esqueleto y cifra.

### Detectados y no aplicados

Quedan documentados como deuda; no afectan al rendimiento y se salen del objetivo.

- `financial-utils.ts` calcula el margen con la misma fórmula en `computeKPIs` (línea 31) y
  en `computeMonthlyData` (línea 59). Se podría extraer a una función `profitMargin`.
- En `kpi-card.tsx`, las variantes `profit` y `profitPercent` de `variantStyles` son
  idénticas.
- El periodo de la cabecera es un texto fijo (`2024 - Full Year`) que no coincide con los
  datos que devuelve la API (diciembre de 2025 a noviembre de 2026).
- `src/lib/mock-data.ts` y `src/assets/hero.png` no se importan en ningún sitio.
