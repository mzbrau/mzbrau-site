import { trapFocus } from "../ui/dom";
import { escapeHtml } from "../ui/dom";
import { isCoarsePointer } from "../ui/dom";
import type { Project } from "./types";
import { createScreenshotGallery } from "./screenshot-gallery";
import { screenshotUrl } from "./screenshot-urls";

export interface PanelHandle {
  close: () => void;
}

export function openProjectPanel(project: Project, onClose: () => void): PanelHandle {
  const layer = document.createElement("div");
  layer.className = "panel-layer";
  layer.dataset.testid = "project-panel";
  const shots = project.screenshots.map((shot) => ({ ...shot, src: screenshotUrl(shot.file) }));
  const gallery = createScreenshotGallery(shots);
  const github = project.github
    ? `<a class="button quiet" href="${escapeHtml(project.github)}" target="_blank" rel="noopener noreferrer">GitHub</a>`
    : "";

  layer.innerHTML = `
    <div class="panel" role="dialog" aria-modal="true" aria-labelledby="panel-title">
      <header class="panel-head">
        <div>
          <p class="eyebrow">${escapeHtml(project.category)}</p>
          <h2 id="panel-title">${escapeHtml(project.name)}</h2>
          <p class="panel-sub">${escapeHtml(project.subtitle)}</p>
        </div>
        <button type="button" class="icon-button" data-testid="panel-close" aria-label="Close project">×</button>
      </header>
      <div class="panel-gallery"></div>
      <p class="synopsis">${escapeHtml(project.synopsis)}</p>
      <h3>Why it exists</h3>
      <p>${escapeHtml(project.whyItExists)}</p>
      <ul class="features">
        ${project.features.map((feature) => `<li>${escapeHtml(feature)}</li>`).join("")}
      </ul>
      <div class="panel-links">
        <a class="button" href="${escapeHtml(project.website)}" target="_blank" rel="noopener noreferrer">Visit website</a>
        ${github}
      </div>
    </div>
  `;

  const dialog = layer.querySelector<HTMLElement>(".panel")!;
  dialog.querySelector(".panel-gallery")!.append(gallery.element);
  document.body.append(layer);
  const release = trapFocus(dialog);
  const closeButton = dialog.querySelector<HTMLButtonElement>("[data-testid=panel-close]")!;
  closeButton.focus();

  const close = () => {
    release();
    gallery.destroy();
    layer.remove();
    onClose();
  };

  closeButton.addEventListener("click", close);
  layer.addEventListener("click", (event) => {
    if (event.target === layer && !isCoarsePointer()) close();
  });

  return { close };
}
