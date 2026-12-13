# FILEFIX

A browser-first file toolbox. The website is served as a static page and performs supported processing locally in your browser.

## Run locally

Open `index.html` in a modern browser. Some browser APIs, including SHA-256, require HTTPS or localhost.

## Publish with GitHub Pages

1. Open the repository Settings.
2. Select Pages.
3. Under Build and deployment, choose Deploy from a branch.
4. Select `main` and `/ (root)`, then Save.

## Included features

- Image resize, format conversion and compression
- Contact sheet generation
- ZIP creation and archive inspection
- Batch rename into a ZIP archive
- SHA-256 file fingerprints and duplicate detection
- Text comparison, CSV preview, JSON formatting
- Base64, URL, case and word-count utilities
- Basic file metadata inspection

Some catalog entries are placeholders and do not yet have a processor. PDF merge/split and additional tools are planned, not currently implemented.

## Privacy

Supported processing runs in the browser. FILEFIX does not provide an upload backend. JSZip and fonts are loaded from public CDNs, so an internet connection is needed for those resources.

## Limits

This is an early static release, not a security-certified production service. Do not use it as the only copy of important files. Browser memory, file size and device performance limit processing.