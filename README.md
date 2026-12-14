# FILEFIX X

**A local-first file workspace and processing toolkit.** FILEFIX X combines everyday file conversion with inspection, cleanup, data utilities and reusable workflows. Processing is designed to happen in the browser whenever supported; there is no FILEFIX upload backend.

## Run locally
Open `index.html` in a modern browser. Use HTTPS or localhost for browser security APIs such as SHA-256. Some libraries, fonts and OCR language resources load from public CDNs.

## Tool catalog
- **PDF:** merge, split/extract, rotate, reorder, page numbers, images/PDF conversion, text extraction and re-save optimization.
- **Images:** compress, resize, convert, crop, rotate, grayscale, metadata inspection, contact sheets, color palette extraction and metadata-clean export.
- **Documents:** TXT to PDF, OCR, subtitle SRT/WebVTT conversion.
- **Workspace:** ZIP creation, batch rename into ZIP, text diff, SHA-256 File DNA and ZIP archive inspection.
- **Smart inspection:** File Doctor (basic signature/extension checks), Format Advisor and Duplicate Hunter (SHA-256 exact duplicate detection).
- **Data:** JSON formatting/visualization, basic JSON Schema generation, XML ↔ JSON conversion, CSV preview/cleaning, SQL formatting and log summaries.
- **Security:** local pattern scan for possible sensitive text. Matches may be false positives; this is not a security or malware certification.
- **Workflow Studio + FileFix Copilot:** build and save local file-processing sequences. Copilot currently uses local keyword/rule matching, not a remote AI model.

## Privacy and limitations
- File processing for the listed browser tools runs locally. FILEFIX does not send selected file contents to its own server.
- External CDN libraries and OCR language data may require an internet connection.
- File Doctor performs basic format checks only. It is not antivirus software.
- Duplicate Hunter uses SHA-256 and requires HTTPS or localhost.
- Metadata Cleaner re-exports supported images through the browser canvas. It cannot guarantee removal of every possible metadata field from every format.
- CSV, XML, SQL and subtitle tools support common/simple structures; validate important output before production use.
- Large files can use substantial browser memory. Keep original copies of important files.

## Publish with GitHub Pages
1. Open repository **Settings → Pages**.
2. Choose **Deploy from a branch**.
3. Select the branch you want to publish and `/ (root)`, then save.

## Languages
English, Arabic (RTL layout) and French interface selection are present in the base interface. Some newly added tool descriptions and results are currently English.
