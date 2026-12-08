# ATÅL Collection

Portal interactivo de evaluación de ATÅL Collection (v21): un modelo financiero a diez años para arrendar y operar haciendas y villas privadas en Yucatán, con venta de estancias, experiencias y bodas de destino.

Este LÉEME es un documento vivo. Se irá ampliando conforme agreguemos contexto del proyecto.

## Cómo abrirlo

Abre `index.html` (redirige a `html/index.html`). No necesita instalación ni servidor: es HTML, CSS y JavaScript sin dependencias externas.

## Estructura del repositorio

| Carpeta | Contenido |
| --- | --- |
| `index.html` | Entrada del sitio. Redirige a `html/index.html` conservando la sección del enlace. |
| `html/` | Estructura de la página: encabezado, filtros, contenedor de la aplicación y la plantilla del piloto Sac Chich. |
| `css/` | `estilos.css`, con toda la hoja de estilos del portal. |
| `js/` | `app.js`, con el modelo de cálculo y el dibujado de cada vista. |
| `datos/` | `catalogo.js` (fichas de las ocho propiedades) y `escenarios.js` (supuestos de los escenarios conservador, base y expansión). |
| `recursos/fuentes/` | Tipografía Galano Grotesque (regular, semibold y bold). |
| `recursos/imagenes/` | Logotipo y fotos de cada propiedad, nombradas `<propiedad>-<n>.webp`. |
| `DESIGN.md` | Sistema de diseño: color, tipografía, componentes y estados. |
| `CLAUDE.md`, `AGENTS.md` | Instrucciones para agentes de código. |
| `.claude/skills/` | Skills de diseño: `desruptivo-design` (propia) y `frontend-design` (Anthropic). |

## Secciones del portal

- **Resumen** (`#resumen`): indicadores del escenario elegido, riesgo de demanda y segunda apertura.
- **Propiedades** (`#propiedades`): catálogo de cinco haciendas y tres villas. Cada ficha tiene Vista general, Comercial, Operación y Resultados.
- **Plataforma** (`#plataforma`): simulador de aperturas por sede y mes, caja acumulada y flujo mensual.
- **Decisiones** (`#decisiones`): Prioridad, Renta y equilibrio, Segunda sede y Sensibilidad.

Los filtros superiores (escenario, año 1 a 10 y configuración de sedes) aplican a todas las secciones.

## Propiedades modeladas

| Clave | Propiedad | Tipo | Ubicación |
| --- | --- | --- | --- |
| `sac-chich` | Hacienda Sac Chich | Hacienda | Acanceh |
| `tamchen` | Hacienda Tamchén | Hacienda | Kinchil |
| `tixnuc` | Hacienda Tixnuc | Hacienda | Samahil |
| `cuzumal` | Hacienda Cuzumal | Hacienda | Samahil |
| `tacubaya` | Hacienda Tacubaya | Hacienda | Hunucmá |
| `azul` | Casa Azul | Villa | Izamal |
| `madera` | Casa de Madera | Villa | Izamal |
| `artistas` | Casa de los Artistas | Villa | Izamal |

## Cómo funcionan los datos

- `datos/catalogo.js` define `window.ATAL_CATALOGO` y `datos/escenarios.js` define `window.ATAL_ESCENARIOS`. `js/app.js` los lee al cargar.
- Los cambios hechos en modo edición se guardan en el navegador (`localStorage`), no en el repositorio. Para que un cambio quede en el proyecto hay que editar `datos/escenarios.js` o importar un JSON exportado desde el menú Datos.
- Sac Chich se costea en USD y las demás sedes en MXN. El consolidado convierte con el tipo de cambio de `escenarios.js` (`fx`).

## Origen

El proyecto parte del archivo único `ATAL_Collection_v21.html`. Se separó en carpetas sin cambiar cifras ni textos; las vistas se compararon contra el original y coinciden.

Dos diferencias respecto al archivo único:

- La "copia HTML" del menú Datos ya no es autosuficiente: guarda los supuestos, pero carga estilos, fotos y código desde el sitio publicado.
- `css/estilos.css` y `js/app.js` conservan el formato compacto del original.

## Licencias

La tipografía Galano Grotesque y las fotos de las propiedades se usan con licencia.

## Pendientes

- Dar formato legible a `css/estilos.css` y dividir `js/app.js` por módulos (modelo, vistas, formularios).
- Documentar aquí el contexto de negocio conforme se vaya definiendo.
