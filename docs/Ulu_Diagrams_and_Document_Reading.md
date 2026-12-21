# Ulu: diagrams and document reading
21 December 2026

Addendum to [Ulu Complete Prompt Architecture](Ulu_Complete_Prompt_Architecture.docx). The original charter is preserved unchanged.

## Diagram requests
Diagrams are opt-in. The server checks the current question, not archive or attachment content. Chat and research retain their ordinary behavior otherwise. The client validates a constrained JSON description and renders it as a vector diagram in the chat. The voice reads the explanation, not the structural JSON.

The exact additional prompts are maintained in [diagram.mjs](../netlify/lib/diagram.mjs) and [api.mjs](../netlify/functions/api.mjs). An explicit request temporarily allows a larger output budget.

## Document reading
The composer accepts a PDF or a modern Word (.docx) document in addition to images. The authenticated server extracts text; the document is presented as evidence in the next question. The current dialogue can refer to this document for up to eight turns. The original file and full extracted text are not independently persisted in the research memory. The ordinary saved conversation, including its answer and the attachment name, follows the existing memory rules.

Limits: one document per message, 3 MB, up to 75,000 extracted characters and 80 PDF pages. Scanned PDFs require OCR beforehand. Embedded graphics, formatting and old .doc files are not interpreted by this text extraction feature. The complete document may be longer than the extracted portion.

The exact document-reading instructions are maintained in [ulu-context.mjs](../netlify/lib/ulu-context.mjs). The parser is in [documents.mjs](../netlify/lib/documents.mjs).

## Verification
Local tests extracted the original architecture DOCX and its PDF export, verified authentication and the mock-model request, and checked that a normal question does not activate diagram output. Live provider and hosting behavior requires a deployment check.
