# Especificación del frontend

Esta página reúne los contratos de las tres funcionalidades principales del
dashboard: vistas B2B y B2C, y comparación de periodos. Las rutas y esquemas se
contrastaron con OpenAPI en `http://localhost:8000/docs`
(`http://localhost:8000/openapi.json`) y con el comportamiento actual de
`backend/app/routes.py`.

Las peticiones son `GET` y no llevan cuerpo; los filtros se envían como query
parameters. Las respuestas son JSON. Si FastAPI no puede validar un parámetro,
la ruta responde `422`.

## Tipos TypeScript compartidos

Los nombres JSON y de query parameters conservan `snake_case`, igual que la
API. `ISODate` es un alias de `string`: TypeScript no valida por sí mismo el
formato de fecha.

```typescript
export type ISODate = string;
export type OperationType = "income" | "outcome";
export type Category =
  | "suppliers"
  | "sales"
  | "operational"
  | "administrative"
  | "others";
export type BusinessType = "B2B" | "B2C";

export interface FinancialMovement {
  create_date: ISODate;
  amount: number;
  operation_type: OperationType;
  category: Category;
  business_type: BusinessType;
}

export interface MetricsComparison {
  current_period: number;
  previous_period: number;
  delta_abs: number;
  delta_pct: number | null;
}
```

`amount` es `number`; el esquema OpenAPI no declara un mínimo, máximo ni
precisión decimal. Las rutas B2B/B2C devuelven movimientos ordenados por fecha;
el valor de `business_type` de cada movimiento coincide con la ruta solicitada.

## 1. Dashboard B2B

### Endpoint y petición

`GET /api/metrics/b2b` — verificado en `/docs` como `Get B2B Metrics`.

```typescript
export interface B2BMetricsRequest {
  start_date?: ISODate;
  end_date?: ISODate;
  category?: Category;
  operation_type?: OperationType;
}
```

Todos los campos son query parameters opcionales; si se omiten, no se aplica
ese filtro.

| Parámetro | Valores y restricciones |
|---|---|
| `start_date` | Fecha válida `YYYY-MM-DD`; incluye movimientos de ese día en adelante. |
| `end_date` | Fecha válida `YYYY-MM-DD`; incluye movimientos hasta ese día. |
| `category` | Exactamente `suppliers`, `sales`, `operational`, `administrative` u `others`. |
| `operation_type` | Exactamente `income` u `outcome`. |

No hay un parámetro `business_type`: la ruta devuelve movimientos B2B.
El contrato OpenAPI acepta fechas individuales, pero no declara que
`start_date <= end_date`; la UI debe validar el orden antes de solicitar los
datos.

### Respuesta

`FinancialMovement[]` (array vacío si ningún movimiento coincide). El esquema
de cada elemento es el tipo compartido; en esta ruta
`business_type` es `"B2B"`.

### Casos límite y presentación

1. **Los filtros no encuentran movimientos** (por ejemplo, una combinación de
   categoría y tipo sin coincidencias): mostrar el estado vacío
   “No se encontraron movimientos. Prueba a cambiar los filtros”; no mostrar
   un error.
2. **El inicio es posterior al final**: la API no declara esta restricción y el
   filtro puede producir un array vacío. La UI debe detener el envío y mostrar
   una validación junto a las fechas (“La fecha inicial debe ser anterior o
   igual a la fecha final”), en vez de presentar el caso como falta de datos.

## 2. Dashboard B2C

### Endpoint y petición

`GET /api/metrics/b2c` — verificado en `/docs` como `Get B2C Metrics`.

```typescript
export interface B2CMetricsRequest {
  start_date?: ISODate;
  end_date?: ISODate;
  category?: Category;
  operation_type?: OperationType;
}
```

Todos los parámetros son opcionales y tienen las mismas reglas de valores y
fechas que en B2B: fechas `YYYY-MM-DD` inclusivas, `category` en el enum
indicado y `operation_type` igual a `income` u `outcome`. No se acepta un filtro
`business_type`; esta ruta devuelve movimientos B2C. La UI debe impedir rangos
invertidos, ya que el esquema OpenAPI no los rechaza.

### Respuesta

`FinancialMovement[]`; `business_type` es `"B2C"` en los elementos de esta
ruta. Si no hay coincidencias, la respuesta es `[]`.

### Casos límite y presentación

1. **Respuesta vacía después de filtrar**: mostrar el estado vacío con una
   indicación para ajustar o limpiar filtros; ocultar totales basados en datos
   inexistentes o presentarlos como cero según el diseño del dashboard.
2. **Fecha con formato/calendario inválido o valor fuera de un enum**: FastAPI
   responde `422`. La UI debe validar las fechas y limitar las opciones de
   categoría/tipo a sus valores permitidos; si aun así recibe el error, mostrar
   un mensaje de validación visible y conservar la selección para corregirla.

## 3. Comparación de periodos

### Endpoint y petición

`GET /api/metrics/comparison` — verificado en `/docs` como
`Get Metrics Comparison`.

```typescript
export interface ComparisonRequest {
  start_date: ISODate;
  end_date: ISODate;
  business_type?: BusinessType;
}
```

| Parámetro | Valores y restricciones |
|---|---|
| `start_date` | Obligatorio; fecha válida `YYYY-MM-DD`; inicio inclusivo del periodo actual. |
| `end_date` | Obligatorio; fecha válida `YYYY-MM-DD`; final inclusivo del periodo actual. |
| `business_type` | Opcional; `B2B` o `B2C`. Si se omite, incluye ambos tipos. |

Si falta una fecha o el valor no es válido, la API responde `422`. OpenAPI no
declara una restricción de orden entre fechas; la UI debe exigir
`start_date <= end_date` antes de enviar.

El backend compara el saldo neto del periodo actual con el periodo anterior
calculado a partir de la duración: `delta_abs = current_period -
previous_period`. `delta_pct` se calcula usando el valor absoluto del periodo
anterior y es `null` cuando ese valor es cero.

### Respuesta

Un objeto `MetricsComparison` (no un array):

```typescript
{
  current_period: number;
  previous_period: number;
  delta_abs: number;
  delta_pct: number | null;
}
```

### Casos límite y presentación

1. **`delta_pct` es `null`** porque `previous_period` es cero: mostrar los
   valores actuales/anterior y el cambio absoluto; en lugar de un porcentaje,
   indicar “Sin base previa para calcular el porcentaje”. No mostrar `null`,
   `NaN` ni infinito.
2. **Falta una fecha, es inválida o el rango está invertido**: los dos primeros
   casos producen `422`; el rango invertido no está rechazado explícitamente
   por el contrato de la API. Validar antes de solicitar y mostrar el mensaje
   en el campo correspondiente; no renderizar una comparación como si fuera
   válida.
3. **El cambio es negativo**: mostrar el signo negativo y el porcentaje tal
   como los devuelve la API, con un indicador visual de descenso; no convertir
   el valor en crecimiento por usar `abs(previous_period)` en el cálculo.

## Rutas relacionadas, fuera de estas tres llamadas

`/docs` también publica `/api/metrics`, `/api/metrics/facets`,
`/api/metrics/summary`, `/api/metrics/categories/top` y
`/api/metrics/alerts`. No son las rutas principales de las tres funcionalidades
descritas arriba; no asumir que sus modelos o parámetros forman parte de estas
peticiones.

## Referencias del proyecto

- [Mapa detallado de endpoints](./api/ENDPOINTS-MAPPING.md)
- [Tipos de respuesta documentados](./api-types.ts)
- [Especificaciones de componentes](./components/COMPONENT-SPECS.md)
- [Backend: rutas y modelos](../../backend/app/routes.py)
- [OpenAPI interactivo](http://localhost:8000/docs) (requiere que el backend
  esté en ejecución)
