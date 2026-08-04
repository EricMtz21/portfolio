import type Lenis from "lenis";
import { bringCursorToFront } from "./cursor";

interface ProjectDialogData {
  index: string;
  title: string;
  category: string;
  description: string;
  href: string | null;
  image: string | null;
  problems: { problem: string; solution: string }[];
  result: string | null;
}

/**
 * Wires the project cards' "view breakdown" triggers to the single shared
 * <dialog> in Projects.astro. Content for the dialog travels as a JSON blob
 * (data-project-data) rather than per-card data attributes since each
 * breakdown includes a variable-length problems list.
 */
export function initProjectModal(lenis: Lenis | null): () => void {
  const dialog = document.querySelector<HTMLDialogElement>("[data-project-dialog]");
  const dataScript = document.querySelector<HTMLScriptElement>("[data-project-data]");
  const triggers = document.querySelectorAll<HTMLButtonElement>("[data-project-trigger]");
  if (!dialog || !dataScript || !triggers.length) return () => {};

  let projects: ProjectDialogData[] = [];
  try {
    projects = JSON.parse(dataScript.textContent || "[]");
  } catch {
    return () => {};
  }

  const imageEl = dialog.querySelector<HTMLImageElement>("[data-project-dialog-image]");
  const linkEl = dialog.querySelector<HTMLAnchorElement>("[data-project-dialog-link]");
  const categoryEl = dialog.querySelector<HTMLElement>("[data-project-dialog-category]");
  const titleEl = dialog.querySelector<HTMLElement>("[data-project-dialog-title]");
  const summaryEl = dialog.querySelector<HTMLElement>("[data-project-dialog-summary]");
  const problemsEl = dialog.querySelector<HTMLElement>("[data-project-dialog-problems]");
  const resultWrap = dialog.querySelector<HTMLElement>("[data-project-dialog-result]");
  const resultTextEl = dialog.querySelector<HTMLElement>("[data-project-dialog-result-text]");
  const closeBtn = dialog.querySelector<HTMLButtonElement>("[data-project-dialog-close]");

  function openProject(project: ProjectDialogData) {
    if (imageEl) {
      imageEl.hidden = !project.image;
      imageEl.src = project.image ?? "";
      imageEl.alt = project.image ? project.title : "";
    }
    if (categoryEl) categoryEl.textContent = project.category;
    if (linkEl) {
      linkEl.hidden = !project.href;
      linkEl.href = project.href ?? "";
    }
    if (titleEl) titleEl.textContent = project.title;
    if (summaryEl) summaryEl.textContent = project.description;

    if (problemsEl) {
      problemsEl.replaceChildren(
        ...project.problems.map(({ problem, solution }) => {
          const item = document.createElement("div");
          item.className = "work__dialog-problem";

          const q = document.createElement("p");
          q.className = "work__dialog-problem-q";
          q.textContent = problem;

          const a = document.createElement("p");
          a.className = "work__dialog-problem-a";
          a.textContent = solution;

          item.append(q, a);
          return item;
        })
      );
    }

    if (resultWrap && resultTextEl) {
      resultWrap.hidden = !project.result;
      resultTextEl.textContent = project.result ?? "";
    }

    lenis?.stop();
    dialog!.showModal();
    bringCursorToFront();
  }

  function close() {
    dialog!.close();
  }

  const onTriggerClick = (e: Event) => {
    const trigger = e.currentTarget as HTMLButtonElement;
    const project = projects.find((p) => p.index === trigger.dataset.projectTrigger);
    if (project) openProject(project);
  };
  triggers.forEach((trigger) => trigger.addEventListener("click", onTriggerClick));

  // Native <dialog> close/cancel (Escape) both fire "close" — resuming Lenis
  // there covers every exit path (X button, backdrop click, Escape) in one
  // place instead of duplicating lenis.start() per handler.
  dialog.addEventListener("close", () => lenis?.start());
  closeBtn?.addEventListener("click", close);

  // A click lands on the <dialog> element itself (not its content box) only
  // when it hits the backdrop area, since the dialog's padding box is sized
  // to its content — that's what makes this a reliable "outside click" test.
  const onDialogClick = (e: MouseEvent) => {
    if (e.target === dialog) close();
  };
  dialog.addEventListener("click", onDialogClick);

  return () => {
    triggers.forEach((trigger) => trigger.removeEventListener("click", onTriggerClick));
    dialog.removeEventListener("click", onDialogClick);
    if (dialog.open) dialog.close();
  };
}
