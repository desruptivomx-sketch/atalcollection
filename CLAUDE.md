# ATÅL Collection · instrucciones para agentes

Portal estático (HTML, CSS y JavaScript sin dependencias ni compilación) con un modelo financiero a diez años para haciendas y villas en Yucatán. El `README.md` describe carpetas, secciones y datos.

## Reglas del proyecto

- `DESIGN.md` es la fuente de verdad visual. Léelo antes de tocar `css/` o `html/` y actualízalo en el mismo commit si cambias un valor.
- No cambies cifras, fórmulas ni supuestos (`js/app.js`, `datos/`) en una tarea de diseño. La lógica de negocio solo se toca cuando se pide de forma explícita.
- Conserva rutas (`#resumen`, `#propiedades/<id>/<pestaña>`, `#plataforma`, `#decisiones/<pestaña>`), nombres de clase usados por `js/app.js` y la clave de `localStorage`.
- Textos de interfaz en español de México.
- Sin dependencias externas: nada de CDN, frameworks ni paso de compilación sin acordarlo antes.
- La rama `main` es la que se publica. Trabaja en una rama y no la fusiones sin aprobación.

## Cómo probar

Sirve la carpeta raíz y abre `index.html`:

```bash
python3 -m http.server 8000
```

Revisa en navegador, a 1280px y 390px de ancho, al menos: Resumen, una ficha de propiedad con sus cuatro pestañas, Plataforma y las cuatro pestañas de Decisiones. Confirma que la consola no muestra errores y que las cifras no cambiaron respecto a `main`.

## Flujo de diseño

Usa la skill `desruptivo-design` (`.claude/skills/desruptivo-design/`) en cualquier tarea de diseño, rediseño o auditoría visual. Coordina a las demás:

1. Diagnóstico UX: usuarios, tarea principal y fricción.
2. Dirección de arte: `frontend-design`, dentro de la identidad que fija `DESIGN.md`.
3. Sistema: tokens y componentes en `DESIGN.md`.
4. Implementación: cambios acotados en `css/` y `html/`.
5. Refinamiento de movimiento: solo si aporta, con movimiento reducido respetado.
6. Crítica sobre capturas reales.
7. Control de calidad con la lista de `references/quality-checklist.md`.

## Skills del repositorio

| Skill | Origen | Estado |
| --- | --- | --- |
| `desruptivo-design` | Propia | Instalada |
| `frontend-design` | `anthropics/skills`, commit `c82f95b`, Apache 2.0 | Instalada |
| Impeccable | `pbakaus/impeccable` | Pendiente de revisión |
| UI UX Pro Max | `nextlevelbuilder/ui-ux-pro-max-skill` | Pendiente de revisión |
| Taste Skill, Emil Kowalski, Vercel Guidelines, Claude Design Skills | Ver guía Skills Desruptivo Web | Etapas dos y tres |
