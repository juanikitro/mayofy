# Amanecer: entrada de la landing

## Versión actual: primero el cielo

La home abre con el cielo nocturno estrellado de la última isla, sin paisaje ni interfaz. Cuando pasan al menos 250 ms desde el primer cuadro disponible y las imágenes principales de la isla están decodificadas, el cielo nocturno se funde con el amanecer habitual durante 1700 ms. La iluminación sigue mientras termina la entrada de la isla, el título, las acciones y el navbar; sus tiempos y solapamiento no cambian.

- **Para probar:** abrir o recargar `/` arriba de todo, o volver a la home desde otra página mediante «Volver al inicio». No se guarda una marca por sesión. `/#packs` y otras anclas profundas no deben tapar el destino. Una restauración del historial conserva la posición en lugar de repetir la entrada.
- **Acceso inmediato:** Tab o scroll cancelan la transición sin consumir la interacción; desde el ajuste del 2026-11-28, toques y clics solo la cortan durante la luz (ver abajo). Movimiento reducido, ahorro de datos y JavaScript desactivado muestran la página sin la intro. Si una imagen falla o no responde en 8 s, se muestra la landing sin bloquear la navegación.
- **Cómo funciona:** `intro-dawn.tsx` emite el script antes del navbar y del hero; `intro-route-entry.tsx` ejecuta el mismo controlador para transiciones internas de Next.js, donde el script insertado no se ejecuta solo. `lib/intro.ts` coordina el tiempo y la decodificación; `world.css` se encarga de la secuencia sin modificar el layout final.
- **Cielo y nubes:** se reutiliza una variante WebP del fondo nocturno de la isla 7 según el viewport (12–16 kB). Un cielo estrellado en CSS sirve de respaldo si la imagen aún no está disponible. Las nubes ambientales esperan hasta que termina la intro y entonces ejecutan su fundido normal una sola vez. No se cambian las nubes pintadas en ambos cielos.
- **Diferencia móvil:** escritorio tiene un recorte de isla separado del cielo. En móvil, ambos vienen en la misma imagen. La composición móvil se mueve y aparece sobre el cielo sin modificar el encuadre final.

**Verificación local:** build de producción en Docker, Vitest, ESLint y TypeScript. En Chrome se comprobó el primer cuadro y la secuencia en escritorio y con viewport móvil, la recarga, el regreso desde Privacidad, Tab sin pérdida de foco, movimiento reducido, enlace profundo y JavaScript desactivado. Con el recorte demorado 2 s, la intro esperó y luego arrancó. WebKit móvil y Firefox de escritorio reprodujeron la subida y el rebote. Se excluyó de la espera el recorte invisible en móvil: WebKit no terminaba de decodificar ese marcador y Firefox móvil lo rechazaba. No se usó un teléfono físico ni se hicieron mediciones de rendimiento para esta versión.

En el ajuste de cielo y nubes, Chrome verificó en ambos tamaños el arte nocturno, la fusión con el amanecer, el fundido único de las nubes ambientales, la recarga y los tiempos de entrada originales. Con el ajuste de 250 ms/1700 ms, se comprobó que el cielo sigue aclarándose después de que entran los elementos, sin alterar sus retardos. Tab siguió pasando el foco al enlace «Saltar al contenido».

## Ajuste 2026-11-28: la noche espera a la página (máx. 5 s)

**Problema.** En celulares de gama media-baja (reporte: Redmi Note 13) la noche terminaba apenas se decodificaba el arte del hero. React todavía no había hidratado y las islas (`loading="lazy"`) recién empezaban a bajar: el navbar no respondía y un scroll rápido mostraba islas vacías.

**Qué cambió.**
- La noche sigue hasta que se cumplen las tres condiciones, con 250 ms como mínimo: arte del hero decodificado, React hidratado (evento `mayofy:hydrated`, despachado por `intro-route-entry.tsx` en su `useEffect`) y las imágenes de las islas cargadas, más las fuentes.
- **Orden de carga:** primero el hero, después el JS y por último las islas. Al hidratar, el controlador cambia a `eager` las imágenes visibles de `.plate__picture` fuera del hero y espera su `decode()`. Si una falla, no se espera por ella.
- **Tope:** `INTRO_TIMING.budget = 5000`, contado desde el inicio de la navegación (`performance.now()`) o desde la entrada a la ruta en una navegación interna. Al llegar al tope, la luz arranca con lo que esté listo. Si el arte del hero tampoco llegó, se muestra la landing sin la intro (antes la espera de seguridad era de 8 s). Las islas que faltan siguen cargando en `eager` después de mostrar la página.
- **Gestos:** durante la noche, toques, clics y la rueda no la terminan. `touch-action: none` en `html` evita deslizar hacia islas ocultas. Tab/teclado, ocultar la pestaña y el scroll real siguen terminándola. Durante la luz, cualquier gesto la termina, igual que antes.

**Por qué este orden.** En la primera versión las islas se cargaban en paralelo con el JS. Con un celular emulado (Chromium 390 × 844, CPU 4×, 1,6 Mbps, 150 ms, sin caché), React hidrató a los 6,4–7,1 s, después de que se mostrara la página. Con JS primero, hidrató a los 4,1–4,7 s: antes de la luz, así que el navbar ya funciona cuando aparece (2 corridas por variante).

**Verificación.** Vitest (12 tests de la intro: hidratación, islas, fallo de isla, tope de 5 s desde la navegación, toques ignorados, teclado y arte trabado), TypeScript, ESLint y el build de producción en Docker. En Chrome, sin throttling, la noche duró 0,45–0,9 s en 390 y 1440 px. Con throttling, un clic durante la noche no la cortó y Tab sí. No se probó en un teléfono físico.

**Límites.** En conexiones muy lentas el tope llega antes de la hidratación: la página se muestra a los ~5 s y el navbar responde cuando termina de hidratar. Durante la noche no se puede hacer zoom con los dedos.

## Historial: versión anterior (no corresponde a esta entrada)

La home presenta el paso de la hora azul al amanecer. Se abren las nubes y la isla sube un poco; el título y las acciones quedan visibles y utilizables. No es una pantalla de carga.

## Cómo reproducirla

- Abrir la home desde una sesión nueva, arriba de todo y con movimiento normal. La entrada espera que se decodifique el arte de la isla. La fase de luz azul dura 140 ms y la transición, 900 ms.
- Volver en la misma pestaña, abrir `/#packs` desde una sesión nueva o activar movimiento reducido: se muestra la escena final sin la intro.
- Pulsar Tab, hacer scroll o iniciar un clic durante la entrada: el efecto termina y el navegador conserva la interacción normal.

## Implementación y límites

- `intro-dawn.tsx` renderiza capas decorativas, con `aria-hidden` y sin captura de eventos. La cortina reutiliza un puff de la caída en AVIF o WebP. Hay dos nubes en celular y tres en escritorio. No se agregaron imágenes ni dependencias.
- `intro.ts` decide una vez por pestaña con `sessionStorage`, sin esperar la hidratación. Si el navegador bloquea el almacenamiento, puede repetir en una navegación nueva. Ahorro de datos, pestaña oculta, recarga, navegación de historial y enlaces a otras secciones omiten la intro. Si el arte no llega antes de 1,8 s desde la navegación, no aparece el tinte azul.
- `world.css` usa opacidad y transformaciones para el efecto. El tinte usa gradientes con transparencia en vez de modos de mezcla: el prototipo con mezcla aumentó el bloqueo del hilo principal. La calidez final viene de la ilustración existente.
- Para desactivar globalmente, quitar `IntroScript` e `IntroLayers` de `HeroIsland` y la excepción de hidratación de la sección. No hace falta tocar el ambiente, el sprite ni la política de seguridad.

## Verificación de la vista previa local

Base: la revisión local `9bca3fd` tiene el mismo árbol de archivos que `afa944c`. Se usaron builds de producción independientes y corridas intercaladas en la misma máquina. Las pruebas bloquearon servicios externos en los dos builds.

| Medición mediana | Base | Amanecer |
|---|---:|---:|
| Lighthouse móvil, 5 corridas | 79 | 78 |
| LCP simulado por Lighthouse | 4,54 s | 4,63 s |
| Bloqueo total del hilo principal (TBT) | 205 ms | 221 ms |
| CLS en Lighthouse | 0 | 0 |
| Speed Index en Lighthouse | 3,00 s | 3,40 s |
| Celular simulado, LCP | 2,46 s | 2,41 s |
| Celular simulado, evento `load` | 6,357 s | 6,371 s |

El celular simulado usó Chromium a 390 × 844, escala 3×, CPU 4×, 1,6 Mbps y 150 ms, sin caché; se hicieron tres corridas por build. En las tres corridas del candidato se omitió la intro. La carga completa cambió 14 ms; el Speed Index sí fue 0,40 s más lento en Lighthouse. Estas corridas no sustituyen datos de dispositivos de usuarios.

El build, TypeScript, ESLint y Vitest pasaron. Playwright ejercitó Tab, el clic en el enlace a Packs, el scroll, demora artificial del arte y volver a la home desde otra página en la misma pestaña. No se verificó en un teléfono físico. Si el puff todavía no está disponible al empezar la transición, se mantienen la luz y el movimiento de la isla sin la cortina de nubes.
La matriz incluyó Chromium (1440, 1366, 390 y 360 px), WebKit (390 px) y Firefox (1440 px), además de los descartes por segunda visita, enlace a Packs, movimiento reducido, ahorro de datos y JavaScript desactivado. No hubo errores de la página ni avisos de hidratación. Firefox no expuso el observador de CLS del script de pruebas.
