---
name: joblink-figma
description: Use when the user wants to review a Figma frame against JobLink, implement a Figma design in JobLink, or compare a code change with its design.
---

# JobLink for Figma

1. Identify the JobLink screen and the Figma frame from the request. If the frame is missing or ambiguous, ask for the link to the intended selection. Use the Figma connection to get the frame's screenshot, layout, styles, and assets as available. If access fails, explain the sign-in or file access step and mark design details that you could not verify.
2. Inspect the current checkout. JobLink uses React and Vite under `client/`, feature components under `client/features/`, and Tailwind utilities with shared CSS in `client/shared/style.css`. Start jobs-page work in `client/features/jobs/JobsPage.jsx`. Use `client/shared/api.js` to understand the PHP API contract where relevant.
3. For a review, compare the frame with the running page or source and report concrete differences in layout, typography, spacing, assets, and interaction. Identify which differences you verified in the browser when you have one. Edit the project only when the user requests implementation.
4. For implementation, reuse the current components and styles where practical. Match the frame's visual details and use its assets when available. Preserve Vietnamese copy unless the requested design changes it. Keep the existing API-backed content and loading, empty, error, and retry states unless the requested change affects those behaviors. When the design shows a single viewport, infer responsive behavior from the existing page and report that assumption.
5. Run `npm.cmd run build` on Windows or `npm run build` on other platforms from `client/`. When a browser is available, compare the rendered page with the frame at its viewport size and spot-check a narrow viewport. Report changed files and any verification gaps. Modify a Figma file only when the user explicitly requests a canvas change.
