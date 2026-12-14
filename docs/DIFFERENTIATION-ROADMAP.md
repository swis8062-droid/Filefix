# FILEFIX OS: Differentiation Roadmap

This roadmap separates current capabilities from future ideas. Planned items are not advertised as implemented.

## Next high-value additions
1. **Archive Inspector:** browse ZIP contents, preview supported entries, selectively extract files.
2. **Duplicate Finder:** compare SHA-256 fingerprints across a selected batch and group identical files.
3. **PDF Intelligence:** page thumbnails, drag-and-drop page ordering, rotate individual pages, export selected pages.
4. **Image Compare:** side-by-side and overlay comparison with dimension and file-size deltas.
5. **Smart Batch Rules:** rename templates with counters, dates and original-name tokens; preview before export.
6. **File Repair Desk:** validate JSON/CSV, detect common encoding issues and report recoverable problems without silently changing originals.
7. **Workflow Recipes:** shareable JSON recipes that describe a sequence of supported operations.
8. **Privacy Inspector:** explain which operations are local and which third-party assets are fetched by the page.
9. **Format Compatibility Matrix:** show which formats are supported by each tool before users select files.
10. **Job History:** optional on-device history of completed operations, with clear controls to erase it.

## Product principles
- Local-first processing; upload only if a future feature clearly requires it and the user explicitly chooses it.
- Never overwrite source files. Export a new result.
- Preview settings and output names before batch operations.
- Clear limits, supported formats and error messages.
- Mobile-friendly performance, especially on low-memory Android devices.
- Keep the static GitHub Pages deployment path available; introduce a backend only for features that genuinely need one.
