export type Route =
  | { view: "home" }
  | { view: "about" }
  | { view: "projects" }
  | { view: "museum" }
  | { view: "project"; id: string };

export function parseHash(hash: string): Route {
  const path = (hash.startsWith("#") ? hash.slice(1) : hash).replace(/\/+$/, "") || "/";
  if (path === "/" || path === "") return { view: "home" };
  if (path === "/about") return { view: "about" };
  if (path === "/projects") return { view: "projects" };
  if (path === "/museum") return { view: "museum" };
  const project = /^\/project\/([a-z0-9-]+)$/.exec(path);
  if (project) return { view: "project", id: project[1] };
  return { view: "home" };
}

export function hashFor(route: Route): string {
  switch (route.view) {
    case "home":
      return "#/";
    case "about":
      return "#/about";
    case "projects":
      return "#/projects";
    case "museum":
      return "#/museum";
    case "project":
      return `#/project/${route.id}`;
  }
}

export function routesEqual(a: Route, b: Route): boolean {
  if (a.view !== b.view) return false;
  if (a.view === "project" && b.view === "project") return a.id === b.id;
  return true;
}
