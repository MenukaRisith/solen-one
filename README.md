# Solen One

[Visit the launch site](https://menukarisith.github.io/solen-one/)

![Solen One in Champagne, front and back](public/media/solen-one-small.webp)

Solen One is a fictional camera-first smartphone. The launch page pairs a warm studio portrait with a focal-length simulator and a three-dimensional handset. Switch between 24, 48 and 72 mm equivalent framing on the same coastal scene. Drag the handset or use its rotation buttons to inspect three finishes.

## Run locally

Use Node.js 24 LTS and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Astro, including `/solen-one/`. Run `npm test` to build the site and check its published asset paths, section links and controls. Use `npm run preview` to serve the production build.

## Implementation

Astro renders a static page. Native radio inputs and disclosure elements provide keyboard controls. The Three.js viewer loads as the design section approaches the viewport and renders on interaction or resize. A studio photograph stays available when JavaScript or WebGL is unavailable. Reduced-motion preferences disable smooth scrolling and lens transitions.

The GitHub Actions workflow tests pushes to `main` and deploys the resulting static files to GitHub Pages. [Astro deployment guide](https://docs.astro.build/en/guides/deploy/github/)

## Creation notes

Developed with OpenAI Codex assistance for a smartphone launch brief. The handset, specifications and brand are fictional. The studio portrait and coastal scene are AI-generated artwork. The camera demo illustrates framing using one image. The 3D model is constructed directly in Three.js.

The supplied competition brief calls for independent development. Confirm the organizers’ policy on AI assistance before submitting this project.
