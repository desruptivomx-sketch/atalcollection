# Movimiento

## Cuándo sí

- Para mostrar de dónde viene o a dónde va algo: abrir un cajón, desplegar un detalle.
- Para confirmar una acción: guardar, cambiar de año o de escenario.
- Para mantener continuidad cuando una cifra o una gráfica cambia de valor.

## Cuándo no

- Entradas con desvanecido en cada sección al cargar.
- Efectos al pasar el cursor sobre cada tarjeta.
- Cualquier movimiento que retrase la lectura de una cifra.

## Valores

- Duración: 120 a 200 ms para respuestas a una acción; hasta 250 ms para un cajón.
- Curva: salida rápida y llegada suave (`ease-out`) al entrar; `ease-in` al salir.
- Anima solo `transform` y `opacity`.
- Lo que el usuario dispara responde de inmediato; nunca esperes a que termine una animación para aceptar otra acción.

## Movimiento reducido

Con `prefers-reduced-motion: reduce`, quita desplazamientos y escalas y deja, como mucho, un cambio de opacidad breve.

## Comprobación

Prueba cada transición a velocidad normal y con movimiento reducido activo. Si al quitarla no se pierde comprensión, no hacía falta.
