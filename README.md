<div align="center">

# Eric Martínez

**Desarrollador Frontend · React / Next.js · México**

Construyo productos digitales *cuidados en el detalle*, del diseño al código.

[**ericmartinez.dev**](https://ericmartinez.dev) &nbsp;·&nbsp; [English](https://ericmartinez.dev/en/) &nbsp;·&nbsp; [LinkedIn](https://linkedin.com/in/eric-martínez-1a94a2277) &nbsp;·&nbsp; [X](https://x.com/EricMtzDev) &nbsp;·&nbsp; [ericmage2001@gmail.com](mailto:ericmage2001@gmail.com)

</div>

<br>

![Portada del sitio](docs/preview-light.jpg)

<br>

Este repositorio es mi portafolio: un sitio de una sola página, bilingüe, donde presento seis proyectos que llevé de la idea a producción. Abajo está el recorrido — primero el trabajo, después cómo está construido el sitio en sí.

---

## Los proyectos

Seis productos reales, cada uno con su desglose completo dentro del sitio: el problema del cliente, la decisión técnica que tomé y el resultado medible.

### 01 · Arqademy — Plataforma e-learning &nbsp;·&nbsp; 2024–2026

Plataforma de cursos en línea de arquitectura e ingeniería, migrada de WordPress a Next.js. Reconstruí el frontend con arquitectura SSR orientada a SEO, la diseñé para operar venta individual y membresía al mismo tiempo, reemplacé la creación manual de landings por una plantilla dinámica, e integré un chatbot con OpenAI conectado a Vimeo para responder dudas con contexto del video. Las páginas de eventos en vivo sostienen entre 2,000 y 3,000 espectadores concurrentes vía Vimeo y realtime de Supabase.

`Next.js` `Tailwind` `Supabase`

> **+650% de crecimiento en usuarios** (4,000 → ~30,000) · **~80% menos tiempo de carga** (de 7-8 s a 1-2 s) · **40% menos consultas a soporte**

[arqademy.com.mc](https://arqademy.com.mc)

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

<table>
<tr>
<td width="50%"><img src="docs/preview-light.jpg" alt="Tema claro"></td>
<td width="50%"><img src="docs/preview-dark.jpg" alt="Tema oscuro"></td>
</tr>
</table>

Está hecho con **Astro**, sin ningún framework de UI: el HTML se genera estático y toda la interactividad son módulos TypeScript propios (~700 líneas) más GSAP y Lenis. No hay React en el bundle, ni Tailwind — los estilos son CSS puro con custom properties.

![Sección de proyectos con scroll horizontal](docs/preview-projects.jpg)

Algunas decisiones que me interesaron resolver bien:

**Scroll horizontal con snap.** La sección de proyectos se fija en pantalla y el track se desplaza lateralmente conforme haces scroll vertical, deteniéndose en el proyecto más cercano al soltar. Abre y cierra con una pausa deliberada, para que el primer tick de scroll no arrastre el proyecto 01 antes de que alcances a verlo. Funciona igual con rueda de mouse que con swipe táctil.

**Cambio de tema con crossfade real.** Corre sobre la View Transitions API, de modo que toda la página transiciona como dos instantáneas coherentes. Con transiciones CSS por elemento no funcionaba: el texto que *hereda* su color persigue el valor animado de cada ancestro cuadro por cuadro, y el texto anidado profundo terminaba desfasado del resto por el doble de tiempo. Un script inline en el `<head>` reaplica el tema guardado antes del primer paint, así que nadie ve un destello blanco al recargar.

**Cambio de idioma sin recargar.** Español en `/`, inglés en `/en/`, con `ClientRouter` de Astro: cambiar de idioma conserva tu posición de scroll, el estado de los pins y las animaciones que ya se reprodujeron — se siente como un intercambio en el lugar, no como una navegación.

**Restauración de scroll a prueba de pins.** Los pin-spacers de GSAP casi duplican la altura del documento, y el navegador restauraba el scroll antes de que existieran, recortándolo y pintando la sección equivocada durante unos cuadros. Ahora la página se mantiene oculta hasta que los pins se reconstruyen y el scroll vuelve a su lugar: el primer cuadro visible es exactamente lo que estabas viendo.

**Contenido completamente tipado y bilingüe.** Ni un solo texto está escrito dentro de un componente. Todo vive en dos diccionarios que implementan el mismo tipo `Dictionary`, así que agregar un campo en español obliga a TypeScript a exigirlo también en inglés — es imposible desincronizar los idiomas sin que falle el build.

**Detalles.** Cursor personalizado, chispas al hacer clic, botones magnéticos, reloj local en vivo, revelados al hacer scroll y modales de proyecto sobre `<dialog>` nativo. Todo respeta `prefers-reduced-motion`: el scroll suave se desactiva, los revelados se aplican de inmediato y el crossfade se vuelve instantáneo.

| | |
| :-- | :-- |
| **Framework** | [Astro 7](https://astro.build), salida estática |
| **Animación** | [GSAP](https://gsap.com) + ScrollTrigger |
| **Scroll** | [Lenis](https://lenis.darkroom.engineering), solo en punteros finos |
| **Estilos** | CSS con custom properties |
| **Tipografías** | Fraunces, Nunito y Rowdies (self-hosted) |
| **Iconos** | [astro-icon](https://www.astroicon.dev) + Simple Icons |
| **Lenguaje** | TypeScript |

---

<details>
<summary><b>Correr el proyecto localmente</b></summary>

<br>

Requiere Node.js 22.12 o superior.

```sh
npm install
npm run dev      # localhost:4321
npm run build    # sitio estático en dist/
npm run preview  # sirve el build de producción
```

El contenido vive en [`src/i18n/es.ts`](src/i18n/es.ts) y [`src/i18n/en.ts`](src/i18n/en.ts), ambos bajo el tipo de [`src/i18n/types.ts`](src/i18n/types.ts). Los tokens de diseño están al inicio de [`src/styles/global.css`](src/styles/global.css), con el set completo duplicado bajo `[data-theme="dark"]`. La URL canónica, los `hreflang` y el JSON-LD salen de `site` en [`astro.config.mjs`](astro.config.mjs).

</details>

---

<div align="center">

**¿Trabajamos juntos?**

[ericmage2001@gmail.com](mailto:ericmage2001@gmail.com)

<sub>El código es libre de usar y adaptar. El contenido — textos, mockups, CVs y datos personales — es propiedad de Eric Martínez.</sub>

</div>
