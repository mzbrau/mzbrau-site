# mzbrau — an exhibition of things I've built

A static personal site. The landing page lists six open-source projects, and entering the museum opens a Babylon.js gallery where each project is a painting.

## Develop

```bash
npm install
npm run dev
```

The 3D scene is loaded only after **Enter the museum**. Project text lives in `src/projects/project-data.ts`. Screenshots are real captures from the project sites, saved under `src/assets`. Artwork is drawn by `npm run assets`.

## Check

```bash
npm run lint
npm test
npm run build
npm run validate
npm run test:e2e
```

## Deploy

GitHub Actions builds the site and deploys `dist` to GitHub Pages on pushes to `main`. Pull requests build and test without deploying. The Vite base is relative, so the site works at a project URL such as `https://mzbrau.github.io/mzbrau-site/` and at a custom domain.

Pages needs to be set to deploy from GitHub Actions the first time.
