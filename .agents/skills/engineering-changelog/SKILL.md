---
name: engineering-changelog
description: >-
  Enforce complete, production-grade engineering documentation and detailed
  change tracking for the PDF Editor project. Use whenever adding features,
  fixing bugs, refactoring, or updating project configuration.
---

# Engineering Documentation & Change Tracking Skill

Treat this repository as a complete, production-grade open-source engineering project. Every modification must be traceable, well-documented, and reflected in `README.md`.

## Mandatory Workflow for Every Change

1. **Plan & Scope**
   - Identify which files will be created, modified, or deleted (`index.html`, `app.js`, `styles.css`, `README.md`, etc.).
   - Clarify the goal, edge cases, and verification method before editing.

2. **Implement Cleanly**
   - Keep code modular, readable, and consistent with existing conventions.
   - Preserve existing comments and docstrings unless they are directly invalidated by the change.

3. **Verify**
   - Test the change in the browser or via automated checks.
   - Confirm there are no console errors or regressions in existing features (rendering, navigation, zoom, annotations, undo, export).

4. **Document in `README.md`**
   - Update **Features**, **Project Structure**, or **Architecture & Key Concepts** if any user-facing behavior, file, or module changed.
   - Append a detailed entry under **Changelog / Development Log** in `README.md` with:
     - **Date** (`YYYY-MM-DD`)
     - **Summary**: Concise description of what was accomplished
     - **Files Changed**: Exact file paths and what was added/modified/removed in each
     - **Verification**: How the change was tested

5. **Commit & Push**
   - Use clear, conventional commit messages (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`).
   - Push to `origin/main` when requested or at the end of a completed milestone.
