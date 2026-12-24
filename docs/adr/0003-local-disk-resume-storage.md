# Store resume PDFs on local disk for the MVP

JobConnect must accept resume uploads via Multer without requiring cloud accounts, payment methods, or network access during development and evaluation. We will store resume PDFs in a private `UPLOAD_DIR` on the server filesystem under random UUID names, keep only metadata in MongoDB, and hide file operations behind a `ResumeStorage` adapter (save, open stream, remove, exists). Multer uses memory storage so files can be validated (MIME, `.pdf` extension, `%PDF-` signature, 5 MB limit) before the adapter writes them; files are served only through authorized, non-cached download endpoints.

**Considered Options**

- **Cloud object storage (S3, Cloudinary):** the right long-term choice for scale and ephemeral hosts, but adds credentials, costs, network dependence, and setup friction for a BCA demo.
- **MongoDB GridFS:** keeps files in the database and works across hosts, but adds bucket/chunk handling and less obvious backups; overkill for a single-server MVP.
- **Base64 in MongoDB documents:** bloats documents, hits the 16 MB limit quickly, and complicates streaming and validation.

**Consequences**

- The MVP is a single-server deployment with a persistent disk; serverless/ephemeral hosts lose uploads on restart/redeploy, which must be documented for the demo.
- Database and upload directory must be backed up together to keep Submitted Resume references valid.
- Moving to object storage later replaces the storage adapter and adds provider/key fields to ResumeMeta without changing application rules, URLs, or tests at the module interface.
- Uploaded files have no malware scanning in the MVP; production deployment needs scanning and retention policies.
