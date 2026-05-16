# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A Pomodoro timer as a single-file HTML app (`pomodoro.html`). Zero dependencies — just open in a browser. Dark-themed UI with SVG circular progress ring, work/break mode switching, browser notifications, and Web Audio API sounds.

## Develop

No build step, no package manager. Open `pomodoro.html` in a browser to test:

```bash
open pomodoro.html
```

Edit the file directly — all CSS and JS are inline. No linting or test framework configured.

## memo-app

A PWA memo app in `memo-app/`. Warm cream-tone design, month calendar + list dual views, auto-rollover of incomplete items, system notifications via Service Worker.

**Tech Stack:** HTML5 + CSS3 (Custom Properties) + Vanilla JS (ES Modules) + localStorage + Service Worker + Notification API + Web App Manifest. Zero dependencies.

**Develop:**
```bash
cd memo-app && python3 -m http.server 8080
# Open http://localhost:8080
```

**Key files:** `js/store.js` (data layer), `js/list.js` (list renderer), `js/calendar.js` (calendar grid), `js/form.js` (drawer form), `sw.js` (service worker).

**Design spec:** `docs/superpowers/specs/2026-05-13-memo-app-design.md`
**Implementation plan:** `docs/superpowers/plans/2026-05-13-memo-app-plan.md`
