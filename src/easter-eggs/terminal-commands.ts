export interface TerminalProject {
  name: string;
  subtitle: string;
}

export function terminalResponse(line: string, projects: readonly TerminalProject[]): string | "exit" | "clear" {
  const command = line.trim().toLowerCase();
  switch (command) {
    case "help":
      return "help    list commands\nprojects    works in the exhibition\nabout    what this place is\nsecret    a note from the hall\nclear\nexit";
    case "projects":
      return projects.map((project) => `${project.name} — ${project.subtitle}`).join("\n");
    case "about":
      return "An exhibition of open-source software by mzbrau. The works live on their own websites.";
    case "secret":
      return "The bronze study in the hall is not a project. It is the shape of one that has not started.";
    case "clear":
      return "clear";
    case "exit":
      return "exit";
    case "":
      return "";
    default:
      return `Unknown command. Try help.`;
  }
}
