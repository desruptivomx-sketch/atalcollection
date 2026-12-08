# Lista de control de calidad

Marca cada punto con evidencia (captura, prueba o motivo por el que no aplica). No declares aprobado lo que no se comprobó.

## Visual

- [ ] El objetivo de la pantalla es evidente y la acción o cifra principal tiene jerarquía.
- [ ] Tipografía, color, espaciado y componentes respetan `DESIGN.md`.
- [ ] No hay valores sueltos nuevos que deberían ser tokens.
- [ ] Capturas reales revisadas a 1280px y a 390px de ancho.

## Funcional

- [ ] Las rutas siguen abriendo: Resumen, Propiedades y sus cuatro pestañas, Plataforma, Decisiones y sus cuatro pestañas.
- [ ] Las cifras no cambiaron respecto a `main` en una tarea de diseño.
- [ ] Filtros de escenario, año y configuración siguen actualizando la vista.
- [ ] El cajón de edición abre, muestra vista previa, guarda y cancela.
- [ ] La consola del navegador no muestra errores ni recursos sin cargar.

## Estados

- [ ] Foco visible en botones, enlaces, campos y selectores.
- [ ] Error, vacío y deshabilitado resueltos donde aplican.

## Acceso

- [ ] Todo se alcanza y se opera con teclado, incluido el cajón.
- [ ] Campos con etiqueta e imágenes con texto alternativo.
- [ ] Contraste revisado con WCAG 2.2 AA como objetivo. No se declara conformidad sin auditoría completa.
- [ ] Las animaciones respetan `prefers-reduced-motion`.

## Adaptación

- [ ] Sin desplazamiento lateral de la página en móvil; las tablas se desplazan dentro de su contenedor.
- [ ] Objetivos táctiles de al menos 40px en móvil.

## Entrega

- [ ] `DESIGN.md` actualizado si cambió algún valor o componente.
- [ ] Reporte con cambios, pruebas hechas, limitaciones y decisiones asumidas.
