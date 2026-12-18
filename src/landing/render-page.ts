import { thumbUrl } from "../projects/asset-urls";
import { projects } from "../projects/project-data";
import { escapeHtml } from "../ui/dom";

const drawing = `
<svg class="hero-drawing" viewBox="0 0 760 420" role="img" aria-label="Line drawing of a gallery with six frames">
  <g fill="none" stroke="currentColor" stroke-width="1.25">
    <path d="M48 48 H712 V372 H48 Z" />
    <path d="M48 332 H712" />
    <path d="M168 48 V332" />
    <path d="M592 48 V332" />
    <path d="M168 118 H300" opacity="0.45" />
    <path d="M460 118 H592" opacity="0.45" />
    <rect x="86" y="96" width="58" height="78" />
    <rect x="92" y="102" width="46" height="66" stroke="#A68C65" />
    <rect x="214" y="86" width="92" height="64" />
    <rect x="222" y="94" width="76" height="48" stroke="#A68C65" />
    <rect x="454" y="86" width="92" height="64" />
    <rect x="462" y="94" width="76" height="48" stroke="#A68C65" />
    <rect x="616" y="96" width="58" height="78" />
    <rect x="622" y="102" width="46" height="66" stroke="#A68C65" />
    <rect x="336" y="150" width="88" height="120" />
    <rect x="346" y="160" width="68" height="100" stroke="#A68C65" />
    <rect x="250" y="214" width="70" height="52" />
    <rect x="440" y="214" width="70" height="52" />
    <path d="M80 348 H150" />
    <path d="M80 348 v8 M150 348 v8" />
    <path d="M380 348 v14" />
  </g>
</svg>
`;

function cards(): string {
  return projects
    .map((project) => {
      const thumb = thumbUrl(project.screenshots[0]?.file ?? "");
      const image = thumb
        ? `<img src="${escapeHtml(thumb)}" alt="${escapeHtml(project.screenshots[0].alt)}" loading="lazy" decoding="async" width="720" height="480" />`
        : `<span class="card-fallback">${escapeHtml(project.name)}</span>`;
      const github = project.github
        ? `<a href="${escapeHtml(project.github)}" target="_blank" rel="noopener noreferrer">Source</a>`
        : "";
      return `
        <article class="card" id="work-${escapeHtml(project.id)}">
          <a class="card-media" href="#/project/${escapeHtml(project.id)}">${image}</a>
          <p class="card-cat">${escapeHtml(project.category)}</p>
          <h3><a href="#/project/${escapeHtml(project.id)}">${escapeHtml(project.name)}</a></h3>
          <p>${escapeHtml(project.subtitle)}</p>
          <p class="card-links">
            <a href="${escapeHtml(project.website)}" target="_blank" rel="noopener noreferrer">Visit website</a>
            <a href="#/project/${escapeHtml(project.id)}">Details</a>
            ${github}
          </p>
        </article>
      `;
    })
    .join("");
}

export function renderPage(): string {
  return `
    <a class="skip" href="#collection">Skip to projects</a>
    <header class="site-header">
      <a class="mark" href="#/">mzbrau</a>
      <nav aria-label="Primary">
        <a href="https://github.com/mzbrau" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="#/about">About</a>
        <a href="#/projects">Projects</a>
      </nav>
    </header>
    <main id="content">
      <section class="hero" id="top">
        <div class="hero-copy">
          <p class="eyebrow">Open source · six works</p>
          <h1>An exhibition of things I've built.</h1>
          <p class="lead">A collection of open-source software, experiments and tools. Explore the museum to discover what's inside.</p>
          <div class="hero-actions">
            <a class="button" data-testid="enter-museum" href="#/museum">Enter the museum</a>
            <a class="button quiet" href="#/projects">Browse the projects</a>
          </div>
        </div>
        <div class="hero-aside">
          ${drawing}
          <ol class="wall-list">
            ${projects
              .map(
                (project) =>
                  `<li><a href="#/project/${escapeHtml(project.id)}"><span>${escapeHtml(project.name)}</span><span>${escapeHtml(project.category)}</span></a></li>`,
              )
              .join("")}
          </ol>
        </div>
      </section>
      <section class="section" id="collection">
        <div class="section-head">
          <h2>Projects</h2>
          <p>The same six works hang in the gallery. You can read them here without entering.</p>
        </div>
        <div class="cards">${cards()}</div>
      </section>
      <section class="section about" id="about">
        <div class="section-head">
          <h2>About</h2>
        </div>
        <div class="about-copy">
          <p>This is a personal exhibition of open-source software by <a href="https://github.com/mzbrau">mzbrau</a>.</p>
          <p>The gallery is a way to walk among the work: configuration, time, code review, test results, shopping and notes. Each piece links out to the project itself. The museum does not keep accounts, and it does not remember you when you leave.</p>
          <p>If the gallery is unavailable, the list above still leads to every project.</p>
        </div>
      </section>
      <footer class="site-footer">
        <p>A static exhibition. The work lives on the project sites.</p>
      </footer>
    </main>
  `;
}

export function renderFallback(message: string): string {
  return `
    <section class="fallback" data-testid="fallback">
      <h2>The gallery could not open</h2>
      <p>${escapeHtml(message)}</p>
      <p><a href="#/projects">Browse the projects instead</a></p>
    </section>
  `;
}
