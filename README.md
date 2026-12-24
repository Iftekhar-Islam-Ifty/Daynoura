# Glow Planner

An offline-first personal planner inspired by the supplied reference videos. It is a plain HTML, CSS and JavaScript app. No server, account, framework or network connection is required.

## Run it

Double-click `Glow-Planner.html` or `index.html` and open it in Chrome or Edge. Your entries are saved in the browser's local storage.

The repository page on GitHub is a code browser. It does not execute an HTML file in the file list. To open the app through a web link, enable GitHub Pages.

1. Push the contents of this folder to the repository root.
2. Make sure `index.html` is in the repository root.
3. Open the repository's Settings → Pages.
4. Under Build and deployment, choose `Deploy from a branch`, select `main` and `/ (root)`, then save.
5. After deployment, open `https://iftekhar-islam-ifty.github.io/Glow-Routine-Tracker/`.

If you put the app inside a subfolder, GitHub Pages will not use that file as the home page. Move `index.html` to the repository root or use the subfolder's direct URL.

## Edit and build

The editable source is in `src/`.

1. Install Node.js 18 or newer.
2. Open PowerShell in this folder.
3. Run `node build.cjs`.
4. Open the generated `dist/Glow-Planner.html`.

The build script concatenates the six source parts, applies the small finishing rules used by the app, validates the JavaScript syntax, and writes one self-contained HTML file.

## Source files

- `src/shell` contains the page shell and CSS.
- `src/core` contains storage, navigation, forms and common helpers.
- `src/widgets` contains habits, water, sleep, journal, library and breathing widgets.
- `src/pages` contains calendar, planner views, settings and backup/restore.
- `src/extras` contains the guided setup, search, reminders and extra views.
- `src/art` contains the canvas scenes and animations.

## Data and backups

Use Settings → Backup to download a JSON backup. Restore the same file from Settings → Backup. Keep a backup before clearing browser data or moving between browsers.

## Scope note

The visuals are original canvas/CSS recreations based on the videos. They are designed to stay self-contained and offline, so the artwork is not loaded from an external CDN.
