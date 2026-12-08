# DESIGN.md · ATÅL Collection

Sistema de diseño del portal. Es la fuente de verdad para cualquier cambio visual. Los valores salen de `css/estilos.css` tal como está hoy; si cambias uno allí, actualízalo aquí en el mismo commit.

## Producto y lector

Portal de evaluación para decidir qué haciendas y villas arrendar y operar. Lo leen socios e inversionistas (Río Capital) que comparan escenarios y buscan cifras, no adornos. La pantalla debe dejar ver primero la cifra que decide y después el detalle que la sustenta.

## Carácter

Hospitalidad de hacienda yucateca llevada a un documento financiero: papel cálido, tinta café, títulos en serif y cifras tabulares. Sobrio y editorial. Las fotos de las propiedades son el único elemento expresivo; todo lo demás se mantiene callado.

## Color

| Token | Valor | Uso |
| --- | --- | --- |
| `--paper` | `#f4f0ec` | Fondo de página y de cajones |
| `--card` | `#f4f0ec` | Reservado; hoy igual al papel |
| `--surface` | `#fffdf9` | Paneles, tarjetas, tablas y campos |
| `--ink` | `#392d26` | Texto principal |
| `--dim` | `#765f51` | Texto secundario, notas y encabezados de tabla |
| `--brown` | `#834b2a` | Acción primaria, enlaces, pestaña activa y filas destacadas |
| `--sand` | `#c6a68d` | Subrayados, bordes de llamada y series secundarias |
| `--line` | `#ded0c3` | Bordes y divisores |
| `--soft` | `#eae2da` | Encabezados de tabla, etiquetas y fondos de barra |
| `--good` | `#485c40` | Cifras a favor (`.good`) |
| `--bad` | `#9b3e26` | Déficit y alertas (`.bad`) |

Reglas:

- El café (`--brown`) marca una sola cosa por zona: la acción o el dato que importa.
- Verde y rojo se usan solo para signo de cifras y alertas, nunca como decoración.
- El indicador principal de cada fila (`.metric.principal`, hoy la caja anual) es el único que va en café.

## Tipografía

| Rol | Familia | Tamaño | Notas |
| --- | --- | --- | --- |
| Títulos y cifras grandes | Georgia (`--serif`) | h1 42px, h2 28px, h3 21px | Peso normal, interlineado 1.1, tracking −0.025em |
| Título del hero | Georgia | `clamp(32px, 3.5vw, 53px)` | |
| Cifra de indicador | Georgia | `clamp(22px, 2vw, 30px)` | Tracking −0.035em |
| Texto | Galano Grotesque (`--sans`) | 15px / 1.55 | Cifras tabulares en todo el documento |
| Notas y tablas | Galano Grotesque | 13px; encabezados de tabla 12px | |
| Antetítulo (`.eyebrow`) | Galano Grotesque 600 | 11px | Mayúsculas, tracking 0.15em, color café |

Pesos disponibles de Galano Grotesque: 400, 600 y 700. Párrafos con ancho máximo de 85 caracteres.

## Espaciado y forma

- Contenedor: `min(1280px, 93%)`; 92% en móvil.
- Paneles: relleno 23px, radio 8px, borde de 1px `--line`. Hero: radio 9px.
- Botones y campos: radio 5px. Etiquetas (`.tag`): radio 12px.
- Rejillas: separación de 20px; tarjetas en 3 columnas, paneles en 2.
- Sombras: casi ninguna. Solo al pasar por una tarjeta y en el pie del cajón.

No hay escala de espaciado formal: los valores (7, 12, 13, 16, 20, 23, 28px) están sueltos en el CSS. Pendiente: definir una escala y migrar.

## Componentes

| Componente | Clase | Para qué |
| --- | --- | --- |
| Encabezado | `header .top`, `.brand`, `nav` | Logotipo, cuatro secciones y acciones |
| Filtros | `.filters`, `.seg`, `select` | Escenario, año y configuración de sedes; fijos arriba en escritorio |
| Hero | `.hero`, `.story`, `.photo` | Texto y foto en dos columnas |
| Indicadores | `.metrics`, `.metric`, `.metric.principal` | Fila de cifras clave; una sola lleva `.principal` |
| Panel | `.panel`, `details` | Bloque de contenido; `details` para lo desplegable |
| Tarjeta | `.cards`, `.card` | Catálogo de propiedades |
| Tabla | `.scroll table` | Siempre sobre superficie, con borde fuera de un panel; primera columna fija; fila destacada con `.em` |
| Pestañas | `.tabs` | Vistas dentro de una ficha o de Decisiones |
| Llamada | `.call`, `.call.bad` | Conclusión o alerta |
| Gráficas | `.trend`, `.key`, `.months`, `.plot` | Barras por año con leyenda de color, uso de inventario y línea de caja sin puntos (aparecen al pasar el cursor) |
| Cajón | `dialog`, `.drawerhead`, `.drawerbody`, `.drawerfoot` | Formularios y detalle, anclado a la derecha |
| Aviso | `#toast` | Confirmación breve abajo al centro |
| Formulario | `.fields`, `.picks`, `.pick` | Campos en dos columnas |

Antes de crear un componente, revisa si alguno de estos ya resuelve el caso.

## Estados

- Foco: contorno de 2px café con separación de 3px en botones, enlaces, campos y selectores. No se quita.
- Hover: botones se oscurecen (`brightness(.92)`); filas de tabla cambian a `#f6f1ec`.
- Deshabilitado: los campos conservan tinta completa sobre fondo papel (modo ejecutivo, solo lectura).
- Error: `.call.bad` con el motivo concreto. Vacío o sin dato: raya larga (`—`).

## Comportamiento

- Al cambiar escenario, año o sedes, la vista conserva los desplegables abiertos y el foco del teclado.
- El modo edición se anuncia con una franja café arriba y un aviso en la barra de filtros.
- El cajón se cierra con Escape, con Cancelar o con un clic fuera.
- Las tablas de 40 renglones o más se desplazan dentro de su caja con el encabezado fijo.
- Las acciones que borran datos se confirman en la página: el botón cambia a "Confirmar…" y pide un segundo clic.
- Cada vista pone su nombre en el título de la pestaña del navegador.

## Adaptación

- Hasta 990px: navegación en renglón propio, tarjetas en 2 columnas, paneles en 1.
- Hasta 650px: todo en 1 columna, foto del hero arriba, indicadores en 2 columnas.
- Las tablas anchas se desplazan dentro de `.scroll`; la página nunca se desplaza de lado.

## Movimiento

La única animación es la entrada del cajón (180 ms desde la derecha), que se desactiva con movimiento reducido. Las que se agreguen deben responder a una acción del usuario (abrir el cajón, cambiar de año), durar menos de 250 ms y desactivarse con `prefers-reduced-motion`.

## Voz

Español de México, frases cortas y verbos concretos. Las cifras llevan moneda (MXN o USD) y periodo. Los botones dicen lo que hacen ("Guardar y volver", "Comparar fechas y riesgos").

## Pendientes del sistema

- Definir escala de espaciado y de radios.
- Comprobar contraste de `--dim` sobre `--soft` en encabezados de tabla.
