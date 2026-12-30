<div align="center">

# Eric Martínez

**Desarrollador Fullstack · React / Next.js · México**

Construyo productos digitales *cuidados en el detalle*, del diseño al código.

[**ericmartinez.dev**](https://ericmartinez.dev) &nbsp;·&nbsp; [English](https://ericmartinez.dev/en/) &nbsp;·&nbsp; [LinkedIn](https://linkedin.com/in/eric-martínez-1a94a2277) &nbsp;·&nbsp; [X](https://x.com/EricMtzDev) &nbsp;·&nbsp; [ericmage2001@gmail.com](mailto:ericmage2001@gmail.com)

</div>

<br>

![Portada del sitio](docs/preview-room.jpg)

<br>

Este repositorio es mi portafolio: un cuarto en 3D, bilingüe, donde presento seis proyectos que llevé de la idea a producción. Abajo está el recorrido — primero el trabajo, después cómo está construido el sitio en sí.

---

## Los proyectos

Seis productos reales, cada uno con su desglose completo dentro del sitio: el problema del cliente, la decisión técnica que tomé y el resultado medible.

### 01 · Arqademy — Plataforma e-learning &nbsp;·&nbsp; 2024–2026

Plataforma de cursos en línea de arquitectura e ingeniería, migrada de WordPress a Next.js. Reconstruí el frontend con arquitectura SSR orientada a SEO, la diseñé para operar venta individual y membresía al mismo tiempo (carrito y pago con Redux Toolkit), reemplacé la creación manual de landings por una plantilla dinámica, e integré un chatbot con OpenAI conectado a Vimeo para responder dudas con contexto del video. Las páginas de eventos en vivo sostienen entre 2,000 y 3,000 espectadores concurrentes vía Vimeo y realtime de Supabase.

`Next.js` `Tailwind` `Supabase`

> **+650% de crecimiento en usuarios** (4,000 → ~30,000) · **~80% menos tiempo de carga** (de 7-8 s a 1-2 s) · **40% menos consultas a soporte**

[arqademy.com.mx](https://arqademy.com.mx)

### 02 · SICT Trámites — Aplicación fullstack &nbsp;·&nbsp; 2025

El sistema anterior era un programa instalado en una sola computadora, así que una única persona capturaba todos los trámites de la oficina. Lo reemplacé por una app multiusuario con roles por etapa del proceso, y digitalicé los expedientes que antes se buscaban a mano en archiveros.

`Next.js` `Supabase` `Vercel` `Resend`

> **~25,000 expedientes** administrados · **~100 trámites diarios** a nivel Guadalajara · **~20 personas** usándolo cada día · la consulta de un trámite pasó de **semanas a segundos**

### 03 · Distribuidora Estradas — Catálogo e-commerce &nbsp;·&nbsp; 2025

La empresa no tenía presencia web y enviaba catálogos a mano, a veces ofreciendo producto agotado. Construí el catálogo con carrito (Zustand) que envía el pedido armado directo al encargado de ventas por WhatsApp, más un panel de administración para gestionar productos, stock y contenido.

`Next.js` `Tailwind` `Supabase`

> El cliente arma pedidos grandes viendo stock real y conoce el precio final al instante; se eliminó el envío manual de catálogos.

### 04 · El Molino — Sitio de marca &nbsp;·&nbsp; 2025

Sitio comercial construido sobre Framer, aprovechando su CMS para que la propia empresa mantenga productos e información de contacto actualizados sin depender de mí.

`Framer` `Diseño`

[elmolinoaditivos.com](https://elmolinoaditivos.com)

### 05 · Sistema de biblioteca — Aplicación de escritorio &nbsp;·&nbsp; 2026

Una biblioteca comunitaria pequeña no podía costear un SaaS mensual ni infraestructura. Desarrollé una aplicación local de catálogo y préstamos que funciona sin internet, en Rust por la eficiencia del binario resultante — fuera de mi stack habitual, apoyándome en herramientas de desarrollo asistido por IA.

`Rust`

### 06 · Punto de venta — Aplicación de escritorio &nbsp;·&nbsp; 2026

Punto de venta local para pequeños comercios: registro de productos, lectura por escáner de código de barras, tickets personalizados y un módulo de reportes por periodo que calcula tendencias de venta y ganancias brutas y netas. Toda la data vive en local y puede exportarse.

`Python`

---

## El sitio, por dentro

El portafolio es un cuarto en 3D, con objetos redondeados tipo arcilla, que descansa sobre un campo de agave azul, con un caminito de tierra y una troca vieja. Al entrar, el visitante elige cómo recorrerlo (**con scroll** o **por su cuenta**, tocando objetos) y con qué luz. También hay una versión normal **sin 3D**, que es la misma página HTML y la que se muestra si el navegador no tiene WebGL o JavaScript.

**Casi todo responde.** Las cortinas se cierran, la hoja del cuaderno se pasa, los gatos mueven la cola, el teclado se teclea solo y la lámpara de la esquina tiembla con todo y su luz. Cada pieza móvil es un grupo aparte en Blender con su propio pivote; las telas, las colas y la hoja se doblan en el vertex shader. En modo libre, la rueda (o pellizcar) acerca la cámara hacia donde apuntas y con WASD te mueves. Los controles vienen en tablitas de madera que cuelgan de la nube y son parte de la escena, así que giran con ella y la pared las tapa (`world/boards.ts`; si la pantalla es angosta cuelgan del menú); cada una se tacha cuando la pruebas y al final se recogen solas. En celular hay una barra con las secciones abajo, cada deslizamiento avanza una hoja (scroll snap) y el detalle de cada proyecto se abre en una hoja a pantalla completa. Con `prefers-reduced-motion` no hay movimiento continuo.

**Iluminación global horneada que se puede teñir.** No hay luces en tiempo real. Cycles calcula seis mapas de luz en escala de grises, uno por grupo de lámparas (techo, piso, buró, LED, cielo y series), y se empacan de tres en tres en los canales RGB de una textura. El shader multiplica cada canal por el color y la potencia de su lámpara: cambiar de naranja a cyberpunk es mover seis uniforms, sin sombras dinámicas ni recalcular nada.

**Los textos viven en los objetos.** El diario de la cama, las notas del corcho, el monitor, la hoja del CV y la carta son HTML real: Blender exporta el plano de cada superficie y en cada cuadro se proyecta con `matrix3d`, así que se puede leer, seleccionar, traducir y recorrer con teclado. Sin 3D, ese mismo HTML es una página común. Three.js se descarga aparte y nunca bloquea el contenido.

**La cámara se adapta a la pantalla.** Cada parada define los metros que deben verse, no un campo de visión. A partir de eso se calcula el encuadre para cualquier proporción. En el celular se lee una hoja a la vez y los proyectos pasan del monitor a la tableta.

**Rendimiento.** Caras que ninguna cámara ve eliminadas, geometría con Meshopt, mapas de luz en AVIF 4:4:4 con versión ligera para móvil, resolución dinámica si el equipo no alcanza la velocidad y pausa total cuando la pestaña no está visible.

**Accesibilidad.** Los objetos del cuarto también son botones reales, el foco viaja con las hojas, `Esc` regresa y `prefers-reduced-motion` cambia los viajes de cámara por cortes.

**Detalles.** El reloj de pared marca la hora real de México, con segundero; los dos gatos duermen, respiran y contestan, cada foto del panel perforado abre su proyecto, una lámpara de atardecer proyecta en la pared un halo que cambia con la luz elegida, la PC se ilumina con la luz elegida, el tocadiscos pone lo-fi generado con WebAudio, las lámparas se apagan al tocarlas y el monitor muestra el proyecto que estás leyendo.

| | |
| :-- | :-- |
| **Framework** | [Astro 7](https://astro.build), salida estática |
| **3D** | [Three.js](https://threejs.org), escena y horneado en [Blender](https://www.blender.org) |
| **Animación** | [GSAP](https://gsap.com) |
| **Tipografías** | Sniglet en los textos y Press Start 2P en títulos y menús (self-hosted) |
| **Lenguaje** | TypeScript |

### Cambiar algo del cuarto

| Quiero cambiar | Archivo | Después |
| :-- | :-- | :-- |
| Colores de cada luz | `src/scripts/world/config.ts` (`MOODS` y `SUNSETS`) | nada |
| Encuadres de cámara | `src/scripts/world/config.ts` (`VIEWS` y `TOUR`) | nada |
| Fotos del panel, teclas, libros | `art/textures/atlas.html` | `bun run room:atlas` y `bun run room:assets` |
| Vidrio, lámparas y halos | `src/scripts/world/materials.ts` | nada |
| Muebles, objetos y campo | `art/blender/build_room.py`, `props.py` y `garden.py` | ejecutarlo en Blender, hornear y `bun run room:assets` |
| Fotos de la página sin 3D | `art/blender/stills.py` | ejecutarlo en Blender con `room.blend` abierto (no guarda nada en él) y `bun scripts/stills.mjs <carpeta>` |
| Objetos del menú del celular | `art/blender/icons.py` | igual, y `bun scripts/icons.mjs <carpeta>` |

Para hornear, con la escena guardada en `art/blender/room.blend`:

```sh
blender -b art/blender/room.blend -P art/blender/bake_export.py -- art/bake art/bake 256
```

---

<details>
<summary><b>Correr el proyecto localmente</b></summary>

<br>

Requiere [Bun](https://bun.sh) 1.5 o superior.

```sh
bun install
bun run dev      # localhost:4321
bun run build    # sitio estático en dist/
bun run preview  # sirve el build de producción
```

El contenido vive en [`src/i18n/es.ts`](src/i18n/es.ts) y [`src/i18n/en.ts`](src/i18n/en.ts), ambos bajo el tipo de [`src/i18n/types.ts`](src/i18n/types.ts). Los colores de la interfaz están al inicio de [`src/styles/global.css`](src/styles/global.css). Con el servidor de desarrollo encendido, `bun run test:e2e` prueba los recorridos en Chrome.

</details>

---

<div align="center">

**¿Trabajamos juntos?**

[ericmage2001@gmail.com](mailto:ericmage2001@gmail.com)

<sub>El código es libre de usar y adaptar. El contenido — textos, mockups, CVs y datos personales — es propiedad de Eric Martínez.</sub>

</div>
