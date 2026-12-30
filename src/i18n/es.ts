import type { Dictionary } from "./types";

export const es: Dictionary = {
  profile: {
    name: "Eric Martínez",
    role: "Desarrollador Fullstack · React / Next.js",
    jobTitle: "Desarrollador Fullstack",
    location: "México",

    tagline: "Construyo productos digitales *cuidados en el detalle*, del diseño al código.",

    bio: [
      "Desarrollador fullstack JavaScript con foco en Next.js, React y Tailwind. He llevado productos desde cero hasta producción, y hoy trabajo en Systramer.",
      "Uso Claude Code y Cursor en mi día a día, y me gusta aprender tecnologías nuevas fuera de mi stack principal.",
    ],

    email: "ericmage2001@gmail.com",
    resumeHref: "/cv-es.pdf",

    socials: [
      { label: "GitHub", href: "https://github.com/EricMtz21" },
      { label: "LinkedIn", href: "https://linkedin.com/in/eric-martínez-1a94a2277" },
      { label: "X / Twitter", href: "https://x.com/EricMtzDev" },
    ],

    // Same order as the stops in the room (src/scripts/world/config.ts).
    nav: [
      { label: "Sobre mí", href: "#about" },
      { label: "Habilidades", href: "#skills" },
      { label: "Proyectos", href: "#projects" },
      { label: "CV", href: "#resume" },
      { label: "Contacto", href: "#contact" },
    ],

    values: [
      {
        index: "01",
        title: "Ciclo completo",
        body: "5 proyectos en producción, cada uno llevado del diseño y la arquitectura al despliegue: no solo una pieza del proceso.",
      },
      {
        index: "02",
        title: "Rendimiento primero",
        body: "~30,000 usuarios activos escalados y ~80% de reducción en tiempos de carga, sin sacrificar SEO.",
      },
      {
        index: "03",
        title: "Sistemas de diseño",
        body: "Librerías de componentes construidas para 3 marcas distintas, consistentes y 100% responsivas en cada una.",
      },
      {
        index: "04",
        title: "Liderazgo técnico",
        body: "+2 años definiendo stack y arquitectura, con visión de producto de principio a fin.",
      },
    ],

    stack: [
      "HTML",
      "CSS",
      "JavaScript",
      "React",
      "Next.js",
      "Redux Toolkit",
      "Tailwind CSS",
      "shadcn/ui",
      "WebSockets",
      "Astro",
      "GSAP",
      "Node.js",
      "Express",
      "Supabase",
      "PostgreSQL",
      "AWS S3",
      "Resend",
      "Vercel",
      "Git",
      "GitHub",
      "Figma",
      "OpenAI API",
      "Claude Code",
      "Cursor",
    ],

    experience: [
      { company: "Systramer", role: "Desarrollador Fullstack", period: "oct 2026 – presente", current: true },
      { company: "Arqademy", role: "Desarrollador Fullstack / Tech Lead", period: "abr 2024 – jul 2026" },
    ],
    education: { school: "CETI Colomos", degree: "Ingeniería en Desarrollo de Software", period: "2020 – 2024" },

    resumeHighlights: [
      { label: "Usuarios activos escalados", value: "~30,000" },
      { label: "Reducción en tiempos de carga", value: "~80%" },
      { label: "Disponibilidad", value: "Freelance" },
    ],
  },

  projects: [
    {
      index: "01",
      title: "Arqademy",
      year: "2024–2026",
      category: "Plataforma e-learning",
      tags: ["Next.js", "Tailwind", "Supabase"],
      description:
        "Plataforma de cursos en línea de arquitectura e ingeniería, migrada a Next.js con foco en velocidad y SEO.",
      href: "https://arqademy.com.mx",
      image: "/arqademymockup.webp",
      problems: [
        {
          problem:
            "La plataforma anterior en WordPress era lenta (páginas de 7-8 segundos de carga) y no escalaba bien conforme crecía la base de usuarios.",
          solution:
            "Reconstruí el frontend con Next.js usando una arquitectura SSR orientada a SEO, reservando componentes de cliente solo para interacciones que lo requieren y optimizando imágenes con next/image. Los tiempos de carga bajaron a 1-2 segundos.",
        },
        {
          problem:
            "La empresa necesitaba operar más de un modelo de negocio al mismo tiempo, pero la plataforma anterior no lo permitía.",
          solution:
            "Diseñé la plataforma para soportar al mismo tiempo la venta individual y la membresía, e implementé el carrito y el flujo de pago con Redux Toolkit.",
        },
        {
          problem:
            "Cada curso nuevo requería crear manualmente su propia landing de venta, lo que consumía horas de trabajo repetitivo cada semana.",
          solution:
            "Diseñé una sola plantilla dinámica que muestra el curso o paquete según el enlace, eliminando la creación manual de una landing por curso.",
        },
        {
          problem:
            "Muchas dudas repetitivas sobre el contenido de los cursos saturaban al equipo de soporte humano.",
          solution:
            "Integré un chatbot con OpenAI conectado a Vimeo para responder dudas sobre los cursos con contexto del video.",
        },
        {
          problem:
            "Los eventos en vivo necesitaban sostener miles de espectadores simultáneos sin degradar la experiencia.",
          solution:
            "Construí páginas de eventos en vivo con transmisión vía Vimeo y eventos realtime de Supabase, sosteniendo 2,000-3,000 espectadores concurrentes.",
        },
      ],
      result:
        "Crecimiento de +650% en usuarios (4,000 → ~30,000), tiempos de carga ~80% menores, reducción del 40% en consultas al soporte humano y una plataforma capaz de operar varios modelos de negocio a la vez (venta individual y membresía).",
    },
    {
      index: "02",
      title: "SICT Trámites",
      year: "2025",
      category: "Aplicación fullstack",
      tags: ["Next.js", "Vercel", "Supabase"],
      description:
        "Sistema multiusuario para administrar trámites y expedientes, con roles, trazabilidad e historial.",
      href: "#",
      image: "/sictmockup.webp",
      problems: [
        {
          problem:
            "El sistema anterior era un programa local instalado en una sola computadora, por lo que una sola persona tenía que capturar absolutamente todos los trámites, creando un cuello de botella.",
          solution:
            "Construí una app multiusuario (Next.js, Supabase, Vercel, Resend) con roles por etapa y estatus del trámite, dando acceso a toda la oficina para que cada persona trabaje según su paso en el proceso.",
        },
        {
          problem:
            "Para consultar información de trámites pasados había que buscarlos físicamente en archiveros, un proceso que podía tomar semanas.",
          solution:
            "Digitalicé los expedientes con búsqueda ágil, trazabilidad e historial de movimientos; ahora con una simple búsqueda se muestra toda la información del trámite al instante.",
        },
      ],
      result:
        "Administra ~25,000 expedientes, procesa ~100 trámites reales al día a nivel Guadalajara y lo usan ~20 personas diariamente. La consulta de trámites pasó de tomar semanas a segundos.",
    },
    {
      index: "03",
      title: "Distribuidora Estradas",
      year: "2025",
      category: "Catálogo e-commerce",
      tags: ["Next.js", "Tailwind", "Supabase"],
      description:
        "Catálogo de productos de maquillaje y belleza para proveedores, con carrito Zustand que envía el pedido por WhatsApp.",
      href: "https://distribuidoraestradas.com",
      image: "/deestradasmockup.webp",
      problems: [
        {
          problem:
            "La empresa no tenía presencia web ni una forma ágil de que los clientes conocieran sus productos y armaran pedidos.",
          solution:
            "Desarrollé con Next.js, Supabase y Vercel una página que presenta a la empresa y sus productos, con carrito de compras para hacer pedidos rápidamente; el pedido llega directo al encargado de ventas vía un enlace directo de WhatsApp.",
        },
        {
          problem:
            "Se les complicaba enviar catálogos nuevos cada vez que había productos nuevos, y a veces ofrecían productos que ya no tenían en stock.",
          solution:
            "Implementé un panel de administración donde gestionan productos, stock y el contenido de la página, manteniendo el catálogo siempre actualizado.",
        },
      ],
      result:
        "Los pedidos se agilizaron y ya no es necesario enviar catálogos a mano a cada cliente. El cliente conoce fácilmente qué productos hay disponibles, arma pedidos grandes y conoce el precio final del pedido al instante.",
    },
    {
      index: "04",
      title: "El Molino",
      year: "2025",
      category: "Sitio de marca",
      tags: ["Framer", "Diseño"],
      description:
        "Sitio comercial de la empresa: presenta sus productos, servicios y datos de contacto.",
      href: "https://elmolinoaditivos.com",
      image: "/elmolinomockup.webp",
      problems: [
        {
          problem:
            "Su página estaba desactualizada; no mostraba los productos actuales ni la información de contacto vigente.",
          solution:
            "Construí el sitio sobre una plantilla de Framer (buscaban un look más moderno y tech), aprovechando su CMS para gestionar productos y actualizar contacto e información mostrada de forma sencilla.",
        },
      ],
      result: "Sitio en producción, moderno y fácil de mantener actualizado por la propia empresa.",
    },
    {
      index: "05",
      title: "Sistema de biblioteca",
      year: "2026",
      category: "Aplicación de escritorio",
      tags: ["Rust"],
      description:
        "Gestión de catálogo y préstamos para una biblioteca comunitaria, construida en Rust por eficiencia.",
      href: "#",
      image: "/bibliotecamockup.webp",
      problems: [
        {
          problem:
            "Una biblioteca pequeña de un pueblo no tenía forma de llevar el control de sus libros ni de los préstamos, y no podía costear un SaaS mensual ni infraestructura cara.",
          solution:
            "Desarrollé una aplicación local para gestionar el catálogo de libros y el registro de préstamos, que funciona sin necesidad de internet.",
        },
        {
          problem: "El sistema debía ser eficiente y ligero para correr con recursos limitados.",
          solution:
            "Elegí Rust por la eficiencia del sistema resultante, apoyándome en herramientas de desarrollo asistido por IA para trabajar fuera de mi stack habitual.",
        },
      ],
      result:
        "Pueden gestionar libros y préstamos sin pagar un SaaS mensual, sin depender de internet ni de infraestructura costosa.",
    },
    {
      index: "06",
      title: "Punto de venta",
      year: "2026",
      category: "Aplicación de escritorio",
      tags: ["Python"],
      description:
        "Aplicación de escritorio para el punto de venta de pequeños comercios, construida en Python.",
      href: "#",
      image: "/posmockup.webp",
      problems: [
        {
          problem:
            "Un pequeño comercio necesitaba registrar y cobrar sus ventas de forma local y confiable, sin depender de conexión a internet ni de servicios en la nube de pago.",
          solution:
            "Construí una app de escritorio local (Python, elegido por la sencillez de distribuirla como aplicación de escritorio) con registro fácil de productos, lectura por escáner de código de barras y generación personalizada de tickets de compra. Toda la data se genera en local y puede exportarse o importarse.",
        },
        {
          problem:
            "El comercio no tenía visibilidad de sus tendencias de venta ni de su rentabilidad real a lo largo del tiempo.",
          solution:
            "Añadí un módulo de reportes por periodo (diario, semanal, mensual, anual) que muestra tendencias de venta y calcula ganancias brutas y netas.",
        },
      ],
      result:
        "El comercio opera su punto de venta sin depender de internet ni de un SaaS de pago, con control de productos por escáner, tickets personalizados y visibilidad de sus ventas y rentabilidad por periodo.",
    },
  ],

  ui: {
    meta: {
      title: "Eric Martínez | Desarrollador Fullstack en México",
      description: "Eric Martínez, desarrollador fullstack en México: Next.js, React, Node.js y PostgreSQL. Recorre su cuarto en 3D y conoce sus proyectos en producción.",
    },
    skip: "Saltar al contenido",
    loader: "Acomodando el cuarto",
    welcome: {
      title: "Pasa, estás en tu casa",
      body: "Este es mi portafolio y tiene forma de cuarto.",
      how: "¿Cómo quieres recorrerlo?",
      scroll: { title: "Con scroll", body: "Baja con calma y yo te llevo de un rincón a otro." },
      explore: { title: "Por mi cuenta", body: "Toca los objetos que te llamen la atención." },
      light: "¿Con qué luz?",
      simple: "Prefiero una página normal, sin 3D",
      later: "Puedes cambiarlo todo después en Ajustes.",
      loading: "Encendiendo el cuarto",
    },
    nav: { label: "Secciones", home: "Inicio", settings: "Ajustes", menu: "Menú" },
    settings: {
      mode: "Recorrido",
      modes: { scroll: "Con scroll", explore: "Libre", simple: "Sin 3D" },
      light: "Luz del cuarto",
      music: "Música",
      musicOn: "Poner música",
      musicOff: "Quitar música",
      language: "Idioma",
    },
    moods: { warm: "Naranja cálido", purple: "Morado profundo", white: "Blanco claro", cyber: "Cyberpunk", off: "Luz apagada" },
    room: {
      controls: { tap: "Toca objetos", drag: "Arrastra y gira", walk: "Camina", wheel: "Acércate", pinch: "Pellizca y acércate" },
      gestures: { tap: "Toca", drag: "Gira", walk: "Camina", zoom: "Acerca" },
      lights: "Luces",
      lightsHint: "Presiona un botón para cambiar la luz",
      back: "Volver al cuarto",
      prev: "Anterior",
      next: "Siguiente",
      alt: "El cuarto de Eric Martínez: cama, escritorio, librero y plantas, sobre un campo de agave azul con un caminito y una troca vieja",
      house: "El cuarto de Eric Martínez visto desde arriba: cama con dos gatos, escritorio, librero y plantas",
      inside: "Dentro del cuarto de Eric Martínez: librero, cama con dos gatos dormidos, escritorio con monitor y un letrero de neón que dice fullstack",
      close: "Cerrar",
      cat: ["prrr…", "miau", "cinco minutos más", "prrr prrr"],
      unavailable: "Tu navegador no pudo abrir el cuarto en 3D, así que te muestro la versión normal.",
    },
    hero: { cta: "Ver proyectos", contact: "Escríbeme", scroll: "Baja para empezar", time: "En México son las" },
    about: {
      heading: "Sobre mí",
      room: { title: "Este cuarto", body: ["Está modelado en Blender y corre en tu navegador con Astro y Three.js.", "La luz se calculó antes, lámpara por lámpara. Por eso puedes cambiarla al instante."] },
      play: { title: "Cosas que se mueven", items: ["Las cortinas se cierran", "La lámpara de la esquina tiembla", "El tocadiscos pone música", "Los gatos contestan", "Las pantuflas de tiburón giran"] },
      next: "Pasar la página",
      back: "Página anterior",
    },
    skills: { heading: "Lo que sé hacer", stack: "Mi librero" },
    projects: {
      heading: "Proyectos",
      breakdown: "Ver cómo lo resolví",
      visit: "Visitar sitio",
      newTab: "(se abre en otra pestaña)",
      close: "Cerrar",
      problem: "Problema",
      solution: "Solución",
      result: "Resultado",
    },
    resume: { heading: "Mi CV", copy: "El detalle de cada puesto viene en el PDF.", download: "Descargar CV" },
    contact: { heading: "¿Trabajamos juntos?", copy: "Cuéntame qué quieres construir. El correo es la forma más rápida de encontrarme.", copyEmail: "Copiar correo", copied: "Correo copiado" },
    lost: { title: "Página no encontrada | Eric Martínez", heading: "Aquí todos están dormidos", body: "Error 404: esta página no existe o cambió de lugar. El resto de la casa sigue abierto.", back: "Volver al cuarto", on: "Prender la luz", off: "Apagar la luz" },
  },
};
