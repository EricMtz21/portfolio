// Maps the tech names used in profile.stack / project.tags (src/i18n) to
// their simple-icons slug. Names with no real brand mark (e.g. "Diseño" /
// "Design") are simply absent — callers fall back to text-only.
export const techIcons: Record<string, string> = {
  HTML: "simple-icons:html5",
  CSS: "simple-icons:css3",
  JavaScript: "simple-icons:javascript",
  React: "simple-icons:react",
  "Next.js": "simple-icons:nextdotjs",
  "Tailwind CSS": "simple-icons:tailwindcss",
  Tailwind: "simple-icons:tailwindcss",
  "Node.js": "simple-icons:nodedotjs",
  Supabase: "simple-icons:supabase",
  PostgreSQL: "simple-icons:postgresql",
  Git: "simple-icons:git",
  Figma: "simple-icons:figma",
  Vercel: "simple-icons:vercel",
  Framer: "simple-icons:framer",
  Rust: "simple-icons:rust",
  Python: "simple-icons:python",
  GitHub: "simple-icons:github",
  Express: "simple-icons:express",
};
