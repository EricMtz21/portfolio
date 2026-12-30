import type { APIRoute } from "astro";

/** The two versions of the only page, each one pointing at the other. */
const pages = { es: "/", en: "/en/" };

export const GET: APIRoute = ({ site }) => {
  const url = (path: string) => new URL(path, site).href;
  const links = [...Object.entries(pages), ["x-default", "/"]].map(([lang, path]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${url(path)}"/>`).join("");
  const urls = Object.values(pages).map((path) => `<url><loc>${url(path)}</loc>${links}</url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`, { headers: { "Content-Type": "application/xml" } });
};
