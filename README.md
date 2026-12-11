# Afterlight — Solen One

[Open the live light studio](https://solen-one-afterlight.menukaris612.workers.dev/)

An interactive launch for Solen One, a fictional camera-first smartphone. The opening scene places a real-time handset above a volcanic landscape. Drag the phone to rotate it, choose a finish, or move the studio dial from golden hour to blue hour. In the optical darkroom, switch focal lengths and release the shutter to download a framed JPEG.

## Run locally

Use Node.js 24 LTS and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Astro. Run `npm test` to build and check the page, section links, asset paths and interactive controls. Run `npm run preview` to serve the production build. The static files in `dist/` can be served at the root of any static host. The live edition uses Cloudflare Workers Static Assets.

## How it works

- **Light studio.** Three.js constructs the handset from rounded solids, optical elements and canvas textures. The renderer updates when you rotate the phone, move the light, resize the window or change the finish. A transparent studio render provides the fallback when WebGL or JavaScript is unavailable.
- **Camera bar teardown.** A scroll-scrubbed Three.js scene separates the camera bar into cover glass, titanium bar, lens elements and sensors, with leader-line labels taken from the specifications.
- **Optical darkroom.** A single coastal scene illustrates 24, 48 and 72 mm equivalent fields of view. The shutter crops the full-resolution artwork to the visible composition and creates the downloadable print in the visitor’s browser.
- **Accessibility.** Native range and radio controls support keyboard input. Rotation buttons provide an alternative to dragging. The print preview uses a native dialog, the specifications use native disclosures, and motion follows the visitor’s reduced-motion setting.

## Creation notes

Developed with OpenAI Codex assistance. Solen One, its specifications and the brand are fictional. The volcanic landscape, coastal scene and studio photography are AI-generated artwork. The 3D handset is built in code.

The supplied competition brief calls for independent development. Confirm the organizers’ policy on AI assistance before submitting this project.
