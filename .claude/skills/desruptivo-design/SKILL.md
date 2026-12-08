---
name: desruptivo-design
description: Evalúa, diseña y refina interfaces web con criterio de dirección creativa, UX, UI, accesibilidad y consistencia de marca. Usar en tareas de diseño, rediseño, auditoría visual y desarrollo frontend.
---

# Desruptivo Design Intelligence

Antes de diseñar, lee `DESIGN.md` y las instrucciones del proyecto (`CLAUDE.md`). Identifica el objetivo de negocio, el usuario, la tarea principal y las restricciones existentes.

Principio rector: no hay una sola manera. Cada producto debe sentirse propio y resolver un problema real.

## Principios

- Justifica decisiones por su función, intención estética y relación con la identidad.
- Diseña jerarquía, ritmo visual, composición, tipografía y espacios negativos antes de decorar.
- Diferencia las necesidades de una landing editorial de las de una aplicación operativa.
- Evita patrones genéricos de IA: exceso de tarjetas, gradientes arbitrarios, sombras decorativas, iconos repetitivos y textos vacíos. No prohíbas un recurso si tiene una justificación real.
- Reutiliza componentes, tokens y patrones existentes; evita rediseñar módulos ajenos a la tarea.
- Prioriza legibilidad, accesibilidad, navegación intuitiva y reducción de carga cognitiva.
- Conserva APIs, datos, permisos, rutas y funcionalidades durante un rediseño, salvo solicitud explícita.
- Evalúa el resultado renderizado en navegador; no apruebes estética únicamente leyendo código.
- Usa las referencias especializadas cuando sean pertinentes y estén disponibles.

## Procedimiento

1. Inspecciona la interfaz actual y el código relevante.
2. Identifica problemas y define prioridades.
3. Propón una dirección visual coherente con el producto.
4. Implementa cambios acotados y reversibles.
5. Comprueba escritorio y móvil, estados de interacción y casos extremos.
6. Critica el resultado, corrige problemas y repite la verificación cuando sea necesario.
7. Reporta cambios, pruebas realizadas, limitaciones y decisiones asumidas.

## Referencias

Lee solo las que la tarea necesite:

| Archivo | Cuándo |
| --- | --- |
| `references/design-judgment.md` | Evaluar una pantalla o elegir entre alternativas |
| `references/ux-principles.md` | Diagnóstico de flujos, navegación y formularios |
| `references/art-direction.md` | Definir o ajustar el carácter visual |
| `references/typography.md` | Escala, legibilidad y cifras |
| `references/visual-hierarchy.md` | Foco, densidad y alineación |
| `references/motion-design.md` | Agregar o revisar transiciones |
| `references/anti-ai-slop.md` | Detectar patrones genéricos |
| `references/quality-checklist.md` | Antes de dar por terminado un cambio |

## Otras skills

Úsalas como especialistas, una responsabilidad cada una. Si se contradicen, decide por el objetivo del usuario, luego `DESIGN.md`, luego las instrucciones del proyecto.

- `frontend-design`: dirección de arte e implementación. En un producto con identidad definida, su libertad estética se limita a lo que `DESIGN.md` deja abierto.

## Criterio de aceptación

No declares una interfaz aprobada si no se ha comprobado visual y funcionalmente. Si no hay navegador o datos de prueba, declara qué queda pendiente.
