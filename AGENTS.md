# Backend Agent Instructions

## Goal
Build and maintain the Technopneumatic Quotation System backend. The SRS is the source of truth. Keep changes minimal, secure, testable, and production-ready.

## Requirements Reference
Read relevant sections only from:
`backend/docs/Technopneumatic-Quotation-System-SRS-v1.0-EN.md`

Do not duplicate the SRS or read the entire document unless necessary.

## Stack
Node.js, Express 5, MongoDB, Mongoose 9, Zod, JWT, bcryptjs, cookie-parser, CORS, Helmet, express-rate-limit.

## Engineering Rules
- Use JavaScript ES modules and follow the existing project structure.
- Inspect the SRS and relevant code before changing anything; never guess endpoints, schemas, or requirements.
- Validate request input with Zod. Never trust client-supplied totals or calculated financial values.
- Keep controllers thin; put business logic in services and follow existing model/repository patterns.
- Use centralized error handling and existing API response conventions.
- Hash passwords with bcryptjs. Use JWT in an HttpOnly cookie; no public registration.
- Configure CORS for the exact frontend origin and credentials. Apply Helmet, rate limits, safe queries, and authorization.
- All active employees have equal access and can view all quotations. Do not add roles or permission matrices.
- Avoid new dependencies and unrelated refactors. Do not implement features outside the MVP without approval.

## Business Rules
- One company only: Technopneumatic.
- Customers are reused. Persist a new customer only when its quotation saves successfully.
- Products are searchable by Arabic/English names. Persist a new product only when its quotation saves successfully.
- Product master fields: Arabic name, English name, manufacturer, default price. Unit belongs to each quotation item, not the product.
- Existing product selection prefills default price. Editing an item price must not change the product default.
- Store customer and item snapshots in each quotation so historical quotations remain unchanged when master data changes.
- VAT is fixed at 14%; no discounts. Calculate line totals, subtotal, VAT, and grand total on the server using safe decimal arithmetic.
- Currency defaults to EGP as defined by the SRS. Do not implement currency conversion.
- Issue date defaults to today; validity defaults to 7 days and is editable.
- Number format: `TP-YYYY-NNN`, reset yearly. Generate atomically to prevent duplicates.
- Editing keeps the same quotation number. Duplicating creates a new number, today's issue date, and validity +7 days, with copied editable snapshots/terms/notes.
- Default editable terms:
  - Delivery period: `7 to 10 working days from the purchase order date.`
  - Delivery location: `Delivery to your company's warehouses.`
  - Warranty: `12 months against manufacturing defects; misuse and incorrect installation are excluded.`
  - Commercial terms: `Prices exclude VAT. This quotation is valid for 7 days from the issue date; prices may change after expiry.`
- No statuses, approvals, audit history, notifications, CRM, inventory, branches, or multi-company support.

## PDF and Public Sharing (Critical)
- Store quotation PDF metadata in MongoDB: `url`, `publicId`, and `generatedAt`.
- Store the actual generated PDF in Cloudinary.
- Generate and upload a PDF automatically after creating or updating a quotation.
- On update, upload the replacement first; only after it succeeds, update the quotation metadata and delete the previous Cloudinary file. A failed replacement must preserve the previous valid PDF.
- A duplicate receives a new quotation number and its own generated PDF.
- Opening and downloading a quotation use its existing Cloudinary PDF URL. Do not regenerate the PDF on every download.
- Public share pages render the latest saved quotation as a read-only preview. Public PDF download is not required.
- Each quotation has one public link protected by a cryptographically strong random token. Never expose a quotation using its sequential number alone.
- Public links are accessible to token holders only and must be excluded from search indexing (`noindex`, `nofollow`).
- On edit, invalidate the previous public token and generate a new one. Keep the quotation number unchanged.
- Do not log or expose public tokens unnecessarily.

## Workflow
1. Inspect relevant code and SRS.
2. For non-trivial work, provide a short plan.
3. Implement only the requested scope.
4. Add/update validation and tests for affected behavior.
5. Run relevant tests, lint, and build commands.
6. Report changed files, checks run, and remaining risks concisely.

## Token Efficiency
- Do not restate the SRS or dump whole files/logs.
- Explore only relevant modules; prefer targeted diffs over rewrites.
- Ask one focused question only if a required decision is missing.
