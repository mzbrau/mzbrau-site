import "../styles/global.css";
import "../landing/landing.css";
import "../projects/project-panel.css";
import "../museum/museum.css";
import { renderFallback, renderPage } from "../landing/render-page";
import { projectById } from "../projects/project-data";
import { openProjectPanel, type PanelHandle } from "../projects/project-panel";
import { hashFor, parseHash, routesEqual, type Route } from "./router";
import { prefersReducedMotion, webglAvailable } from "../ui/dom";
import type { MuseumHandle } from "../museum/museum";

export function startApp(root: HTMLElement): void {
  root.innerHTML = `${renderPage()}<div class="museum-root" id="museum"></div><div id="loader" class="loading" hidden><div><p>Opening the gallery</p><div class="bar" aria-hidden="true"><span></span></div></div></div>`;
  const content = root.querySelector<HTMLElement>("#content")!;
  const museum = root.querySelector<HTMLElement>("#museum")!;
  const loader = root.querySelector<HTMLElement>("#loader")!;
  let museumHandle: MuseumHandle | null = null;
  let panel: PanelHandle | null = null;
  let entering = false;
  let entryGeneration = 0;
  let suppressRestore = false;
  let active: Route = { view: "home" };
  let returnHash = "#/";

  const scrollTo = (id: string) => {
    const target = document.getElementById(id);
    target?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  };

  const closePanel = (restoreCamera = false) => {
    if (!panel) return;
    suppressRestore = !restoreCamera;
    panel.close();
    suppressRestore = false;
    panel = null;
  };

  const showPanel = (id: string) => {
    const project = projectById(id);
    if (!project) {
      location.hash = "#/projects";
      return;
    }
    if (panel) return;
    panel = openProjectPanel(project, () => {
      panel = null;
      if (museumHandle && !suppressRestore) museumHandle.restore();
      if (parseHash(location.hash).view === "project") {
        history.replaceState(null, "", returnHash);
        active = parseHash(returnHash);
      }
    });
  };

  const leaveMuseum = () => {
    entryGeneration += 1;
    entering = false;
    museumHandle?.destroy();
    museumHandle = null;
    document.body.classList.remove("museum-open");
    loader.hidden = true;
    if (parseHash(location.hash).view === "museum") location.hash = "#/";
  };

  const enterMuseum = async () => {
    if (museumHandle || entering) return;
    if (!webglAvailable()) {
      if (!content.querySelector("[data-testid=fallback]")) {
        content.insertAdjacentHTML(
          "afterbegin",
          renderFallback("This browser could not start the 3D gallery. The projects are still listed below."),
        );
      }
      location.hash = "#/projects";
      return;
    }
    const generation = ++entryGeneration;
    entering = true;
    loader.hidden = false;
    document.body.classList.add("museum-open");
    try {
      const module = await import("../museum/museum");
      if (generation !== entryGeneration) return;
      const handle = await module.startMuseum(museum, {
        onOpenProject: (id) => {
          returnHash = "#/museum";
          if (location.hash !== `#/project/${id}`) location.hash = `#/project/${id}`;
          else showPanel(id);
        },
        onLeave: leaveMuseum,
      });
      if (generation !== entryGeneration) {
        handle.destroy();
        return;
      }
      museumHandle = handle;
    } catch (error) {
      if (generation !== entryGeneration) return;
      console.error(error);
      document.body.classList.remove("museum-open");
      content.insertAdjacentHTML(
        "afterbegin",
        renderFallback("The gallery could not be created on this device. You can still browse every project."),
      );
      location.hash = "#/projects";
    } finally {
      if (generation === entryGeneration) {
        loader.hidden = true;
        entering = false;
      }
    }
  };

  const apply = (route: Route) => {
    active = route;
    if (route.view === "museum" && panel) closePanel(true);
    else if (route.view !== "project") closePanel(false);
    if (route.view !== "museum" && route.view !== "project") leaveMuseum();
    if (route.view === "home") scrollTo("top");
    if (route.view === "about") scrollTo("about");
    if (route.view === "projects") scrollTo("collection");
    if (route.view === "museum") void enterMuseum();
    if (route.view === "project") {
      if (!museumHandle && !document.body.classList.contains("museum-open")) returnHash = "#/projects";
      showPanel(route.id);
    }
  };

  window.addEventListener("hashchange", () => {
    const next = parseHash(location.hash);
    if (routesEqual(next, active) && next.view !== "project") return;
    apply(next);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !panel) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const back = returnHash;
    closePanel(true);
    if (parseHash(location.hash).view === "project") history.replaceState(null, "", back);
    active = parseHash(back);
  });

  if (!location.hash) history.replaceState(null, "", hashFor({ view: "home" }));
  apply(parseHash(location.hash));
}
