import type { Screenshot } from "./types";

export interface GalleryHandle {
  element: HTMLElement;
  destroy: () => void;
}

export function createScreenshotGallery(
  shots: Array<Screenshot & { src?: string }>,
): GalleryHandle {
  const root = document.createElement("div");
  root.className = "shots";
  let index = 0;

  const stage = document.createElement("div");
  stage.className = "shot-stage";
  const image = document.createElement("img");
  image.dataset.testid = "screenshot-main";
  image.alt = shots[0]?.alt ?? "";
  image.decoding = "async";
  stage.append(image);

  const previous = document.createElement("button");
  previous.type = "button";
  previous.className = "shot-nav prev";
  previous.setAttribute("aria-label", "Previous screenshot");
  previous.textContent = "←";
  const next = document.createElement("button");
  next.type = "button";
  next.className = "shot-nav next";
  next.setAttribute("aria-label", "Next screenshot");
  next.textContent = "→";
  stage.append(previous, next);

  const thumbs = document.createElement("div");
  thumbs.className = "shot-thumbs";
  thumbs.setAttribute("role", "tablist");
  thumbs.setAttribute("aria-label", "Screenshots");

  const buttons: HTMLButtonElement[] = [];

  const show = (nextIndex: number) => {
    if (shots.length === 0) return;
    index = (nextIndex + shots.length) % shots.length;
    const shot = shots[index];
    image.alt = shot.alt;
    if (shot.src) {
      image.src = shot.src;
      image.hidden = false;
    } else {
      image.removeAttribute("src");
      image.hidden = true;
    }
    buttons.forEach((button, buttonIndex) => {
      const current = buttonIndex === index;
      button.setAttribute("aria-selected", current ? "true" : "false");
      button.tabIndex = current ? 0 : -1;
    });
  };

  image.addEventListener("error", () => {
    image.alt = `${image.alt} (image unavailable)`;
    image.classList.add("missing");
  });

  for (const [shotIndex, shot] of shots.entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.testid = "screenshot-thumb";
    button.setAttribute("role", "tab");
    button.setAttribute("aria-label", `Show screenshot ${shotIndex + 1} of ${shots.length}: ${shot.alt}`);
    if (shot.src) {
      const thumb = document.createElement("img");
      thumb.src = shot.src;
      thumb.alt = "";
      thumb.decoding = "async";
      button.append(thumb);
    } else {
      button.textContent = String(shotIndex + 1);
    }
    button.addEventListener("click", () => show(shotIndex));
    buttons.push(button);
    thumbs.append(button);
  }

  previous.addEventListener("click", () => show(index - 1));
  next.addEventListener("click", () => show(index + 1));

  let touchX = 0;
  stage.addEventListener(
    "touchstart",
    (event) => {
      touchX = event.changedTouches[0]?.clientX ?? 0;
    },
    { passive: true },
  );
  stage.addEventListener(
    "touchend",
    (event) => {
      const end = event.changedTouches[0]?.clientX ?? touchX;
      const delta = end - touchX;
      if (Math.abs(delta) > 40) show(index + (delta < 0 ? 1 : -1));
    },
    { passive: true },
  );

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const fromThumb = event.target instanceof HTMLElement && thumbs.contains(event.target);
    event.preventDefault();
    show(index + (event.key === "ArrowRight" ? 1 : -1));
    if (fromThumb) buttons[index]?.focus();
  };
  root.addEventListener("keydown", onKey);

  root.append(stage, thumbs);
  show(0);
  if (shots.length < 2) {
    previous.hidden = true;
    next.hidden = true;
    thumbs.hidden = true;
  }

  return {
    element: root,
    destroy: () => root.remove(),
  };
}
