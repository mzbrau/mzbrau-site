import type { Project } from "./types";

export const projects: Project[] = [
  {
    id: "fig",
    name: "Fig",
    website: "https://www.figsettings.com/",
    github: "https://github.com/mzbrau/fig",
    category: "Developer tools",
    subtitle: "Centralised configuration management for .NET applications.",
    synopsis:
      "Fig provides a centralised way to manage configuration across distributed .NET applications and microservices. Applications register their strongly typed settings, which can then be viewed, managed and audited through a central web interface.",
    whyItExists:
      "Managing configuration across multiple services and environments becomes difficult as systems grow. Fig makes configuration easier to understand, manage and change without requiring application restarts or redeployments.",
    features: [
      "Typed settings registration",
      "Validation and auditing",
      "Live updates without a redeploy",
    ],
    artwork: "fig.webp",
    screenshots: [
      {
        file: "fig-settings.webp",
        alt: "Fig settings page with categorized editors for a connected service",
      },
      {
        file: "fig-editors.webp",
        alt: "Fig setting editors generated from the typed settings class",
      },
      {
        file: "fig-history.webp",
        alt: "Client history comparing setting values across versions",
      },
    ],
  },
  {
    id: "timetrove",
    name: "TimeTrove",
    website: "https://www.timetrove.dev/",
    github: "https://github.com/mzbrau/timetrove",
    category: "Productivity",
    subtitle: "Local-first time tracking for developers.",
    synopsis:
      "TimeTrove is a desktop time tracker that makes it easy to track tasks throughout the working day. It helps recover idle time, organise work and generate timesheets without relying on cloud storage.",
    whyItExists:
      "Time tracking is often tedious and disruptive. TimeTrove aims to make tracking almost effortless while keeping data under the user's control.",
    features: ["Local-first storage", "Idle time recovery", "Timesheets and yearly insights"],
    artwork: "timetrove.webp",
    screenshots: [
      {
        file: "timetrove-tasks.webp",
        alt: "TimeTrove main window showing the task list and a task linked to Jira",
      },
      {
        file: "timetrove-timesheet.webp",
        alt: "Weekly timesheet with tasks as rows and days as columns",
      },
      {
        file: "timetrove-year.webp",
        alt: "Insights for the last year: totals, averages and hours by weekday",
      },
    ],
  },
  {
    id: "gitdelta",
    name: "GitDelta",
    website: "https://www.gitdelta.com/",
    github: "https://github.com/mzbrau/git-delta",
    category: "Developer tools",
    subtitle: "Review code. Not just diffs.",
    synopsis:
      "GitDelta is a fast, cross-platform Git client focused on code review. It helps developers understand local changes and pull requests through powerful diff visualisation, review tools and optional AI-assisted briefings.",
    whyItExists:
      "Reviewing code changes can be difficult, particularly in large repositories and increasingly AI-generated changes. GitDelta aims to make changes easier to understand so developers can focus on reviewing the actual code.",
    features: ["Diff visualisation", "Pull request review", "Optional AI briefings"],
    artwork: "gitdelta.webp",
    screenshots: [
      {
        file: "gitdelta-diff.webp",
        alt: "GitDelta side-by-side diff viewer",
      },
      {
        file: "gitdelta-review.webp",
        alt: "GitDelta pull request review",
      },
      {
        file: "gitdelta-briefing.webp",
        alt: "GitDelta AI change briefing",
      },
    ],
  },
  {
    id: "actions-insights",
    name: "Actions Insights",
    website: "https://www.ghactionsinsights.com/",
    github: "https://github.com/mzbrau/actions-insights",
    category: "Developer tools",
    subtitle: "Turn messy test results into actionable insights.",
    synopsis:
      "Actions Insights is an open-source GitHub Action that transforms test results into useful feedback. It parses test output from formats such as TRX, JUnit, NUnit and xUnit, providing summaries, pull request comments and detailed reports.",
    whyItExists:
      "Finding failures in large CI logs is frustrating and time-consuming. Actions Insights makes test results easier to understand and helps developers identify failures without digging through thousands of lines of output.",
    features: ["TRX, JUnit, NUnit and xUnit", "Pull request comments", "Summaries and detailed reports"],
    artwork: "actions-insights.webp",
    screenshots: [
      {
        file: "actions-comment.webp",
        alt: "Pull request comment showing failed test details and a stack trace",
      },
      {
        file: "actions-results.webp",
        alt: "Detailed test results list",
      },
      {
        file: "actions-dashboard.webp",
        alt: "Organisation-wide health dashboard with repository trends",
      },
    ],
  },
  {
    id: "listpilot",
    name: "ListPilot",
    website: "https://www.listpilotapp.com/",
    github: "https://github.com/mzbrau/list-pilot",
    category: "Productivity",
    subtitle: "A shopping list that learns your store.",
    synopsis:
      "ListPilot is a smart shopping list application that automatically groups groceries by category and learns the order in which items are checked off. Over time, it organises future shopping lists around the user's natural route through the store.",
    whyItExists:
      "Shopping lists often require unnecessary backtracking through a supermarket. ListPilot learns how a person shops and makes future trips more efficient.",
    features: ["Category grouping", "Learns check-off order", "Lists shaped by your route"],
    artwork: "listpilot.webp",
    screenshots: [
      {
        file: "listpilot-list.webp",
        alt: "List Pilot shopping list in light mode",
      },
      {
        file: "listpilot-lists.webp",
        alt: "Multiple shopping lists for different shops",
      },
      {
        file: "listpilot-search.webp",
        alt: "Adding items with catalog autocomplete",
      },
    ],
  },
  {
    id: "notey",
    name: "Notey",
    website: "https://www.notey-notes.com/",
    github: "https://github.com/mzbrau/notey",
    category: "Productivity",
    subtitle: "Minimal note capture for structured, linked Obsidian vaults.",
    synopsis:
      "Notey is a focused note-capture application that helps users capture ideas and turn them into structured Obsidian notes. It supports slash commands, AI-assisted formatting, screenshots, task tracking and native Obsidian links.",
    whyItExists:
      "Capturing information should be effortless. Organising and structuring notes manually interrupts the process of thinking. Notey aims to make capturing and organising information part of the same workflow.",
    features: ["Slash commands", "AI-assisted formatting", "Native Obsidian links"],
    artwork: "notey.webp",
    screenshots: [
      {
        file: "notey-editor.webp",
        alt: "Notey main editor showing a topic note with slash commands",
      },
      {
        file: "notey-slash.webp",
        alt: "Notey slash command autocomplete",
      },
      {
        file: "notey-assistant.webp",
        alt: "Notey AI assistant proposing structured changes",
      },
    ],
  },
];

export function projectById(id: string): Project | undefined {
  return projects.find((project) => project.id === id);
}
