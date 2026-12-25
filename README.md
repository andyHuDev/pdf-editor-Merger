# PDF Master — Pure PDF Editor & Merger

**No Ads. No Sign-up. 100% Free & Private.**
**https://andyhudev.github.io/pdf-editor-Merger/**  
A pure, lightweight browser-based PDF editor. Everything runs locally in your browser—your files never leave your device.

## Features
- **Open & Drag-and-Drop**: Open any PDF via file picker or simply drag and drop it into the workspace.
- **Insert Text, Signatures & Images**:
  - **Text**: Click anywhere to type inline, with automatic font-size matching to nearby PDF text (supports English, Chinese, and more).
  - **Signature**: Draw your signature and insert it directly onto the page.
  - **Image**: Insert PNG, JPEG, or WebP images with aspect ratio preserved.
- **Move, Resize & Edit**: Drag to reposition any text, signature, or image; resize with `+` / `-`; double-click text to edit; or delete anytime.
- **Highlight & Undo**: Drag to highlight regions and undo recent edits per page.
- **Merge PDFs in Order**: Add or drag & drop multiple PDFs in the exact order you want and merge them into one file.
- **Save As Export**: Export with a native Save As dialog to choose your own filename and folder.

## Project Structure
```text
pdf-editor/
├── .agents/
│   └── skills/
│       └── engineering-changelog/
│           └── SKILL.md       # Project-level engineering & changelog skill
├── .gitignore                 # Git ignore rules
├── index.html                 # Main application shell, toolbar, and signature modal
├── styles.css                 # Layout, toolbar, canvas container, and modal styling
├── app.js                     # PDF.js rendering, annotation state, interaction, and pdf-lib export
└── README.md                  # Project documentation, architecture, and changelog
```

## Architecture & Key Concepts
1. **Dual-Canvas Layering**:
   - `#pdfCanvas` renders the PDF page via `PDF.js`.
   - `#overlayCanvas` sits directly on top for interactive drawing, dragging, and live previews without re-rendering the underlying PDF page on every mouse event.
2. **Normalized Coordinates (`0..1`)**:
   - Annotations are stored as normalized ratios (`x`, `y`, `w`, `h` between `0` and `1`) relative to page dimensions, so they stay aligned across zoom levels.
3. **Canvas vs. PDF Coordinate Mapping**:
   - HTML Canvas uses a **top-left** origin (`y` increases downward).
   - PDF uses a **bottom-left** origin (`y` increases upward).
   - On export, coordinates are converted via: `pdfY = pageHeight - (y * pageHeight) - elementHeight`.

## Running Locally
Simply open `index.html` in any modern browser, or serve the folder with any static server:
```bash
npx serve .
```
Or with Python:
```bash
python -m http.server 8080
```

## Engineering Standards
This project includes a project-level Antigravity skill at `.agents/skills/engineering-changelog/SKILL.md`. Every feature, bug fix, or refactor must follow its workflow: plan, implement, verify, document in `README.md`, and commit with conventional commit messages.

## Changelog / Development Log

### 2026-12-25 — Improve Image Upload Reliability (JPG/PNG/WebP)
- **Summary**: Switched `imageInput` loading from `FileReader` to `URL.createObjectURL()` with `try/catch` and `onerror` handling for more reliable JPG/image insertion.
- **Files Changed**:
  - `app.js` (updated): Updated `imageInput` change handler to use `URL.createObjectURL()` and added error alerts on failure.
- **Verification**: Verified code syntax and pushed to GitHub.

### 2026-12-25 — Update Title to Include PDF Merger
- **Summary**: Updated the application title to **PDF Master — Pure PDF Editor & Merger** to highlight both editing and merging capabilities.
- **Files Changed**:
  - `index.html` (updated): Updated `<title>` to `PDF Master — Pure PDF Editor & Merger`.
  - `README.md` (updated): Updated main heading and added changelog entry.
- **Verification**: Verified HTML title and README heading, then pushed to GitHub.

### 2026-12-25 — Rebrand to PDF Master & User-Friendly README
- **Summary**: Rebranded the web app to **PDF Master — Pure PDF editor** and rewrote the top of `README.md` to highlight user-facing benefits (no ads, no sign-up, drag-and-drop, text/signature/image insertion, resizing, and merging).
- **Files Changed**:
  - `index.html` (updated): Updated `<title>` to `PDF Master — Pure PDF editor` and header `<h1>` to `PDF Master`.
  - `README.md` (updated): Rewrote title, intro, and Features list for end users while preserving technical architecture and changelog sections.
- **Verification**: Verified HTML title/header and README formatting, then pushed to GitHub.

### 2026-12-25 — Direct Signature Insertion & Insert Image Feature
- **Summary**: Updated signature insertion to place the signature directly onto the page upon clicking `Insert` (no extra click needed), and added an `Image` button to insert PNG/JPEG/WebP images onto the PDF.
- **Files Changed**:
  - `index.html` (updated): Added `#imageBtn` and `#imageInput` in the toolbar.
  - `app.js` (updated): Updated `saveSigBtn` to insert and select the signature immediately; added `imageInput` handler to convert uploaded images to PNG, preserve aspect ratio, and insert them as draggable/resizable overlays.
- **Verification**: Verified code syntax and pushed to GitHub.

### 2026-12-25 — Non-Intrusive GitHub Star Link & Post-Save Toast
- **Summary**: Added a subtle `⭐ GitHub` link in the toolbar and a one-time, auto-dismissing toast notification after a successful PDF export or merge.
- **Files Changed**:
  - `index.html` (updated): Added `⭐ GitHub` link to the toolbar.
  - `styles.css` (updated): Added `.star-link` and `.star-toast` styles.
  - `app.js` (updated): Added `maybeShowStarToast()` using `localStorage` (`pdf_editor_star_prompted`) so the toast only appears once after saving.
- **Verification**: Verified code syntax and pushed to GitHub.

### 2026-12-24 — Drag & Drop Support for Open PDF and Merge PDF
- **Summary**: Added drag-and-drop file support for both opening a PDF in the main workspace and adding PDFs to the Merge PDF queue.
- **Files Changed**:
  - `index.html` (updated): Updated empty-state hint and added `#mergeDropZone` inside `#mergeModal`.
  - `styles.css` (updated): Added `.workspace.drag-over` and `.merge-drop-zone` visual feedback styles.
  - `app.js` (updated): Extracted `openPdfFile()` for shared file-input/drop handling, added workspace drag/drop listeners, and added `#mergeDropZone` drag/drop listeners.
- **Verification**: Verified code syntax and pushed to GitHub.

### 2026-12-24 — Save As Dialog for Export & Merge PDF
- **Summary**: Added a "Save As" experience for both `Export PDF` and `Merge PDF` so users can choose a custom filename and save location.
- **Files Changed**:
  - `app.js` (updated): Added `savePdfWithPrompt()` using `window.showSaveFilePicker()` with a filename-prompt fallback for unsupported browsers, and wired it into both `exportBtn` and `confirmMergeBtn`.
- **Verification**: Verified code syntax and pushed to GitHub.

### 2026-12-24 — Ordered Sequential File Selection for Merge PDF
- **Summary**: Updated `Merge PDF` to open an ordered queue modal where users add PDFs one by one in the exact desired merge order.
- **Files Changed**:
  - `index.html` (updated): Replaced direct multi-file input with `#mergeBtn` and `#mergeModal` (`+ Add PDF`, `Clear`, `Cancel`, `Merge & Download`).
  - `styles.css` (updated): Added `.merge-hint` and `.merge-file-list` styles.
  - `app.js` (updated): Added `mergeQueue` state and `renderMergeList()` to preserve exact selection order before merging.
- **Verification**: Verified code syntax and pushed to GitHub.

### 2026-12-24 — Add Merge PDF Feature
- **Summary**: Added a `Merge PDF` button to combine multiple selected PDF files (or append a selected PDF to the currently open document) and download `merged.pdf`.
- **Files Changed**:
  - `index.html` (updated): Added `Merge PDF` label button and `#mergeFileInput` (`multiple`) file input in the toolbar.
  - `app.js` (updated): Added `mergeFileInput` change handler using `PDFLib.PDFDocument.create()` and `copyPages()` to merge PDFs and trigger download.
  - `README.md` (updated): Added **Merge PDF** to Features and Changelog.
- **Verification**: Verified code syntax and pushed to GitHub.

### 2026-12-24 — Support Non-ASCII / Chinese Text in PDF Export
- **Summary**: Fixed `WinAnsi cannot encode` error when exporting PDFs containing Chinese or other non-ASCII characters.
- **Files Changed**:
  - `app.js` (updated): Added `renderTextToPng()` helper to render non-ASCII text onto a high-DPI (3x) transparent canvas and embed it via `pdfDoc.embedPng()`, while keeping ASCII text as vector `page.drawText()`.
- **Verification**: Verified code syntax and pushed to GitHub.

### 2026-12-24 — Black Text Color & Reliable PDF Export Download
- **Summary**: Changed text annotation color to black (`#000000`) and fixed `Export PDF` download reliability with proper DOM anchor attachment, delayed URL revocation, and error handling.
- **Files Changed**:
  - `styles.css` (updated): Changed `.inline-text-input` text color to `#000000`.
  - `app.js` (updated): Changed text annotation color and `pdf-lib` `drawText` color to black, appended the temporary download `<a>` element to `document.body` with delayed `URL.revokeObjectURL`, and wrapped export in `try/catch`.
- **Verification**: Verified code syntax and pushed to GitHub.

### 2026-12-24 — Auto-Show Selection Toolbar & Click-to-Place Signature
- **Summary**: Fixed the floating selection toolbar not appearing immediately after inserting text, and updated signature insertion to place the signature at the user's clicked cursor position.
- **Files Changed**:
  - `app.js` (updated): Auto-switched to `Select` mode after inserting new text, removed the `state.tool !== "select"` restriction in `updateSelectionToolbar()`, and added `state.pendingSignature` so clicking `Insert` in the signature modal lets the user click anywhere on the page to place the signature at the cursor.
- **Verification**: Verified code syntax and pushed to GitHub.

### 2026-12-24 — Interactive Selection, Resize, Edit & Delete for Text and Signatures
- **Summary**: Added interactive selection bounding boxes and a floating action toolbar for both text annotations and signatures, allowing users to move, resize, edit text inline, and delete items.
- **Files Changed**:
  - `styles.css` (updated): Added `.selection-toolbar` and button styles.
  - `app.js` (updated): Added `state.selectedItem`, `getAnnotationBounds()` for accurate hit-testing, `dblclick` inline text editing, `updateSelectionToolbar()` (`A-` / `A+` / `Edit` / `Delete` for text; `-` / `+` / `Delete` for signatures), `Delete`/`Backspace` keyboard shortcut, and dashed selection outlines in `renderOverlay()`.
- **Verification**: Verified code syntax and local preview server serving updated assets.

### 2026-12-24 — Inline Text Input & Automatic Nearby Font Size Matching
- **Summary**: Replaced the blocking `window.prompt()` text dialog with an inline text input placed directly at the clicked cursor position, and added automatic font-size detection from nearby PDF text via `PDF.js` `getTextContent()`.
- **Files Changed**:
  - `styles.css` (updated): Added `.inline-text-input` styling for positioning the inline input inside `#canvasWrapper`.
  - `app.js` (updated): Cached per-page PDF text items in `renderPage()`, added `estimateNearbyFontSize()` to match the nearest PDF text's point size, added `openInlineTextInput()` at `(normX * rect.width, normY * rect.height)`, updated `renderOverlay()` scaling, and used `item.fontSize` during `pdf-lib` export.
- **Verification**: Verified code syntax and local preview server serving updated assets.

### 2026-12-24 — Fix PDF File Picker Selection
- **Summary**: Fixed an issue where `.pdf` files appeared grayed out / unselectable in the system file picker dialog.
- **Files Changed**:
  - `index.html` (updated): Changed `#fileInput` `accept` attribute from `application/pdf` to `.pdf,application/pdf` so both file extensions and MIME types are recognized.
- **Verification**: Verified updated `accept` attribute in `index.html` and confirmed local preview server serves the updated page.

### 2026-12-24 — Engineering Skill & Documentation Upgrade
- **Summary**: Added a project-level Antigravity skill (`engineering-changelog`) to enforce structured engineering workflows and detailed change tracking, and upgraded `README.md` with full project structure and development logging.
- **Files Changed**:
  - `.agents/skills/engineering-changelog/SKILL.md` (created): Defined mandatory 5-step engineering workflow (Plan, Implement, Verify, Document, Commit & Push).
  - `README.md` (updated): Added **Project Structure**, **Engineering Standards**, and **Changelog / Development Log** sections.
- **Verification**: Verified skill file placement under `.agents/skills/engineering-changelog/SKILL.md` and reviewed `README.md` formatting.

### 2026-12-14 — Initial Implementation & Architecture Docs
- **Summary**: Built the core browser-based PDF Editor with viewing, navigation, zoom, text/highlight/signature annotations, undo, and `pdf-lib` export.
- **Files Changed**:
  - `index.html`, `styles.css`, `app.js`, `README.md`, `.gitignore` (created/updated across initial feature commits).
- **Verification**: Tested local rendering and annotation export in browser.
