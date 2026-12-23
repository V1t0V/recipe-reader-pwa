# Vendored browser libraries

Executable OCR and HEIC-conversion libraries, along with Tesseract language models, are served from this app's own origin instead of a third-party CDN.

- `tesseract/`: Tesseract.js and Tesseract.js Core 5.1.1, plus self-hosted `lang/slk.traineddata.gz` and `lang/eng.traineddata.gz` model data. The bundled license notices are alongside the files.
- `heic2any/`: heic2any 0.0.4, with its license alongside the file.

No recipe photos, OCR results, or language-model requests are sent to external servers by this app.
