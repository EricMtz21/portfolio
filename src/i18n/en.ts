import type { Dictionary } from "./types";

export const en: Dictionary = {
  profile: {
    name: "Eric Martínez",
    role: "Full-Stack Developer · React / Next.js",
    jobTitle: "Full-Stack Developer",
    location: "Mexico",

    tagline: "I build digital products *crafted down to the detail*, from design to code.",

    bio: [
      "Full-stack JavaScript developer specializing in Next.js, React and Tailwind. I have taken products from zero to production, and I now work at Systramer.",
      "I use Claude Code and Cursor every day, and I like learning new technologies outside my main stack.",
    ],

    email: "ericmage2001@gmail.com",
    resumeHref: "/cv-en.pdf",

    socials: [
      { label: "GitHub", href: "https://github.com/EricMtz21" },
      { label: "LinkedIn", href: "https://linkedin.com/in/eric-martínez-1a94a2277" },
      { label: "X / Twitter", href: "https://x.com/EricMtzDev" },
    ],

    // Same order as the stops in the room (src/scripts/world/config.ts).
    nav: [
      { label: "About", href: "#about" },
      { label: "Skills", href: "#skills" },
      { label: "Projects", href: "#projects" },
      { label: "Resume", href: "#resume" },
      { label: "Contact", href: "#contact" },
    ],

    values: [
      {
        index: "01",
        title: "Full cycle",
        body: "5 shipped projects, each one taken from design and architecture to deployment: not just a piece of the process.",
      },
      {
        index: "02",
        title: "Performance first",
        body: "~30,000 active users scaled and a ~80% cut in load times, without giving up SEO.",
      },
      {
        index: "03",
        title: "Design systems",
        body: "Component libraries built for 3 distinct brands, consistent and fully responsive in each one.",
      },
      {
        index: "04",
        title: "Technical leadership",
        body: "2+ years defining stack and architecture, with a product mindset from start to finish.",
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
      { company: "Systramer", role: "Full-Stack Developer", period: "Oct 2026 – present", current: true },
      { company: "Arqademy", role: "Full-Stack Developer / Tech Lead", period: "Apr 2024 – Jul 2026" },
    ],
    education: { school: "CETI Colomos", degree: "Software Development Engineering", period: "2020 – 2024" },

    resumeHighlights: [
      { label: "Active users scaled", value: "~30,000" },
      { label: "Load time reduction", value: "~80%" },
      { label: "Availability", value: "Freelance" },
    ],
  },

  projects: [
    {
      index: "01",
      title: "Arqademy",
      year: "2024–2026",
      category: "E-learning platform",
      tags: ["Next.js", "Tailwind", "Supabase"],
      description:
        "Online course platform for architecture and engineering, migrated to Next.js with a focus on speed and SEO.",
      href: "https://arqademy.com.mx",
      image: "/arqademymockup.webp",
      problems: [
        {
          problem:
            "The previous WordPress platform was slow (7-8 second page loads) and didn't scale well as the user base grew.",
          solution:
            "I rebuilt the frontend with Next.js using an SEO-oriented SSR architecture, reserving client components only for interactions that need them and optimizing images with next/image. Load times dropped to 1-2 seconds.",
        },
        {
          problem:
            "The company needed to run more than one business model at the same time, but the previous platform didn't allow it.",
          solution:
            "I designed the platform to support individual sales and memberships side by side, and built the cart and checkout flow with Redux Toolkit.",
        },
        {
          problem:
            "Every new course required manually building its own sales landing page, eating up hours of repetitive work each week.",
          solution:
            "I designed a single dynamic template that renders the course or bundle based on the link, eliminating manual landing page creation per course.",
        },
        {
          problem: "Repetitive questions about course content were overwhelming the human support team.",
          solution:
            "I integrated an OpenAI-powered chatbot connected to Vimeo to answer course questions with context from the video.",
        },
        {
          problem: "Live events needed to sustain thousands of simultaneous viewers without degrading the experience.",
          solution:
            "I built live event pages streaming via Vimeo with Supabase realtime events, sustaining 2,000-3,000 concurrent viewers.",
        },
      ],
      result:
        "+650% growth in users (4,000 → ~30,000), ~80% shorter load times, a 40% drop in human support inquiries, and a platform able to run several business models at once (individual sales and membership).",
    },
    {
      index: "02",
      title: "SICT Trámites",
      year: "2025",
      category: "Full-stack application",
      tags: ["Next.js", "Vercel", "Supabase"],
      description:
        "Multi-user system for managing permits and case files, with roles, traceability, and history.",
      href: "#",
      image: "/sictmockup.webp",
      problems: [
        {
          problem:
            "The previous system was a local program installed on a single computer, so one person had to capture every single permit, creating a bottleneck.",
          solution:
            "I built a multi-user app (Next.js, Supabase, Vercel, Resend) with roles per stage and permit status, giving the whole office access so each person works on their step of the process.",
        },
        {
          problem:
            "Looking up information on past permits meant physically searching through filing cabinets, a process that could take weeks.",
          solution:
            "I digitized the case files with fast search, traceability, and a movement history; now a simple search shows all the permit's information instantly.",
        },
      ],
      result:
        "Manages ~25,000 case files, processes ~100 real permits a day across Guadalajara, and is used by ~20 people daily. Looking up past permits went from taking weeks to seconds.",
    },
    {
      index: "03",
      title: "Distribuidora Estradas",
      year: "2025",
      category: "E-commerce catalog",
      tags: ["Next.js", "Tailwind", "Supabase"],
      description:
        "Makeup and beauty product catalog for suppliers, with a Zustand cart that sends the order via WhatsApp.",
      href: "https://distribuidoraestradas.com",
      image: "/deestradasmockup.webp",
      problems: [
        {
          problem:
            "The company had no web presence and no quick way for clients to browse products and put together orders.",
          solution:
            "I built a Next.js, Supabase, and Vercel site presenting the company and its products, with a shopping cart for fast orders; the order goes straight to the sales rep via a direct WhatsApp link.",
        },
        {
          problem:
            "They struggled to send out new catalogs whenever products changed, and sometimes offered products that were already out of stock.",
          solution:
            "I built an admin panel where they manage products, stock, and page content, keeping the catalog always up to date.",
        },
      ],
      result:
        "Ordering got faster and catalogs no longer need to be sent out by hand to each client. Clients can easily see what's available, build large orders, and see the final order price instantly.",
    },
    {
      index: "04",
      title: "El Molino",
      year: "2025",
      category: "Brand site",
      tags: ["Framer", "Design"],
      description: "Commercial site for the company: showcases its products, services, and contact details.",
      href: "https://elmolinoaditivos.com",
      image: "/elmolinomockup.webp",
      problems: [
        {
          problem: "Their site was outdated; it didn't show current products or up-to-date contact information.",
          solution:
            "I built the site on a Framer template (they wanted a more modern, tech-forward look), leveraging its CMS so they can manage products and update contact and displayed information easily.",
        },
      ],
      result: "Site in production, modern and easy for the company itself to keep updated.",
    },
    {
      index: "05",
      title: "Library system",
      year: "2026",
      category: "Desktop application",
      tags: ["Rust"],
      description: "Catalog and lending management for a community library, built in Rust for efficiency.",
      href: "#",
      image: "/bibliotecamockup.webp",
      problems: [
        {
          problem:
            "A small-town library had no way to track its books or loans, and couldn't afford a monthly SaaS or expensive infrastructure.",
          solution:
            "I developed a local application to manage the book catalog and loan records that works without needing internet access.",
        },
        {
          problem: "The system needed to be efficient and lightweight enough to run on limited resources.",
          solution:
            "I chose Rust for the resulting system's efficiency, leaning on AI-assisted development tools to work outside my usual stack.",
        },
      ],
      result:
        "They can manage books and loans without paying for a monthly SaaS, without depending on internet access or costly infrastructure.",
    },
    {
      index: "06",
      title: "Point of sale",
      year: "2026",
      category: "Desktop application",
      tags: ["Python"],
      description: "Desktop point-of-sale application for small businesses, built in Python.",
      href: "#",
      image: "/posmockup.webp",
      problems: [
        {
          problem:
            "A small business needed to record and process its sales locally and reliably, without depending on an internet connection or paid cloud services.",
          solution:
            "I built a local desktop app (Python, chosen for how easy it is to distribute as a desktop application) with easy product registration, barcode scanner reading, and custom receipt generation. All data is generated locally and can be exported or imported.",
        },
        {
          problem: "The business had no visibility into its sales trends or its real profitability over time.",
          solution:
            "I added a reporting module by period (daily, weekly, monthly, yearly) that shows sales trends and calculates gross and net profit.",
        },
      ],
      result:
        "The business runs its point of sale without depending on the internet or a paid SaaS, with scanner-based product control, custom receipts, and visibility into sales and profitability by period.",
    },
  ],

  ui: {
    meta: {
      title: "Eric Martínez | Full-Stack Developer in Mexico",
      description: "Eric Martínez, full-stack developer in Mexico: Next.js, React, Node.js and PostgreSQL. Walk around his 3D bedroom and see the products he has shipped.",
    },
    skip: "Skip to content",
    loader: "Setting up the room",
    welcome: {
      title: "Come in, make yourself at home",
      body: "This is my portfolio, and it happens to be a bedroom.",
      how: "How would you like to look around?",
      scroll: { title: "By scrolling", body: "Take it slow and I'll walk you from corner to corner." },
      explore: { title: "On my own", body: "Tap whatever object catches your eye." },
      light: "Which light?",
      simple: "I'd rather have a regular page, no 3D",
      later: "You can change all of this later in Settings.",
      loading: "Turning the room on",
    },
    nav: { label: "Sections", home: "Home", settings: "Settings", menu: "Menu" },
    settings: {
      mode: "How to look around",
      modes: { scroll: "Scroll", explore: "Free", simple: "No 3D" },
      light: "Room light",
      music: "Music",
      musicOn: "Play music",
      musicOff: "Stop music",
      language: "Language",
    },
    moods: { warm: "Warm orange", purple: "Deep purple", white: "Soft white", cyber: "Cyberpunk", off: "Lights off" },
    room: {
      controls: { tap: "Tap objects", drag: "Drag to turn", walk: "Walk", wheel: "Zoom in", pinch: "Pinch to zoom" },
      gestures: { tap: "Tap", drag: "Turn", walk: "Walk", zoom: "Zoom" },
      lights: "Lights",
      lightsHint: "Press a button to change the light",
      back: "Back to the room",
      prev: "Previous",
      next: "Next",
      alt: "Eric Martínez's room: a bed, desk, bookshelf and plants, on a field of blue agave with a dirt track and an old pickup truck",
      house: "Eric Martínez's room seen from above: a bed with two cats, a desk, a bookshelf and plants",
      inside: "Inside Eric Martínez's room: a bookcase, a bed with two sleeping cats, a desk with a monitor and a neon sign that reads fullstack",
      close: "Close",
      cat: ["prrr…", "meow", "five more minutes", "prrr prrr"],
      unavailable: "Your browser couldn't open the 3D room, so here is the regular version.",
    },
    hero: { cta: "See projects", contact: "Write to me", scroll: "Scroll to start", time: "In Mexico it's" },
    about: {
      heading: "About me",
      room: { title: "This room", body: ["It is modelled in Blender and runs in your browser with Astro and Three.js.", "The light was worked out beforehand, lamp by lamp. That is why you can change it instantly."] },
      play: { title: "Things that move", items: ["The curtains close", "The corner lamp trembles", "The record player plays music", "The cats answer back", "The shark slippers turn"] },
      next: "Turn the page",
      back: "Previous page",
    },
    skills: { heading: "What I can do", stack: "My bookshelf" },
    projects: {
      heading: "Projects",
      breakdown: "See how I solved it",
      visit: "Visit site",
      newTab: "(opens in a new tab)",
      close: "Close",
      problem: "Problem",
      solution: "Solution",
      result: "Result",
    },
    resume: { heading: "My resume", copy: "The PDF has the details of each job.", download: "Download resume" },
    contact: { heading: "Shall we work together?", copy: "Tell me what you want to build. Email is the quickest way to reach me.", copyEmail: "Copy email", copied: "Email copied" },
    lost: { title: "Page not found | Eric Martínez", heading: "Everyone here is asleep", body: "Error 404: this page doesn't exist or has moved. The rest of the house is still open.", back: "Back to the room", on: "Turn on the light", off: "Turn off the light" },
  },
};
