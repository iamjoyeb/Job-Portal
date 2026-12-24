# Keep one active resume and immutable submitted copies

A Job Seeker's profile has one active Resume, but existing Applications must keep exactly the resume that was submitted even after the Job Seeker uploads a newer version. We will store the active Resume metadata on SeekerProfile, copy that metadata (including the stored file reference) onto each Application as its **Submitted Resume**, and on replacement delete the old stored file only when no Application references it. The submitted Resume and Cover Note are immutable; only Application status and appended history change.

**Considered Options**

- **Live reference to the active Resume:** simplest storage, but Recruiters would see a different resume than the Applicant submitted, breaking the integrity of the hiring record.
- **Multiple named Resumes per Job Seeker:** useful for tailoring applications, but adds resume selection, naming, limits, and UI that are not required by the proposal; it would grow every apply flow and test matrix.
- **Duplicating the PDF file per Application:** guarantees independence but wastes storage and complicates replacement and cleanup; file references to immutable stored files achieve the same guarantee.

**Consequences**

- Recruiters and Administrators always see the exact resume submitted with an Application; Job Seekers can update their active Resume for future Applications without affecting past ones.
- Old resume files may remain on disk while referenced; replacement cleanup must check Application references before removing a file.
- If multiple resumes are added later, Application.resume gains a resume identifier while the snapshot semantics stay the same.
