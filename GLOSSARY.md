# JobConnect

JobConnect is a job portal where **Job Seekers** discover and apply to **Published Job Postings** and **Recruiters** manage hiring for their **Company Profile**. This glossary is the canonical language for documentation, interface copy, and code; it contains no implementation details.

## Language

### People and accounts

**User**:
An account with exactly one role: **Job Seeker**, **Recruiter**, or **Administrator**.
_Avoid_: Member, account (when referring to the domain concept)

**Job Seeker**:
A **User** who searches for and applies to **Published Job Postings**.
_Avoid_: Candidate, talent

**Applicant**:
A **Job Seeker** who has submitted an **Application** to a specific **Job Posting**.
_Avoid_: Candidate

**Recruiter**:
A **User** who represents one **Company Profile** and manages its **Job Postings** and **Applications**.
_Avoid_: Employer, hiring manager

**Administrator**:
A **User** who oversees accounts, **Job Postings**, and platform activity; an **Administrator** cannot be created through public registration.
_Avoid_: Admin user, superuser

**Active Account**:
A **User** account that is permitted to sign in and use the platform according to its role.
_Avoid_: Enabled user

**Suspended Account**:
A **User** account blocked from signing in until an **Administrator** reactivates it.
_Avoid_: Banned, disabled

### Hiring

**Company Profile**:
The organization information owned and maintained by one **Recruiter** in this version of JobConnect.
_Avoid_: Employer page, company account

**Job Posting**:
A vacancy created by a **Recruiter** for their **Company Profile**.
_Avoid_: Job, listing, vacancy

**Draft Job Posting**:
A **Job Posting** in preparation that is visible only to its owning **Recruiter** and accepts no **Applications**.

**Published Job Posting**:
A **Job Posting** that is publicly visible and open to **Applications** and **Saved Jobs**.
_Avoid_: Active job, live listing

**Closed Job Posting**:
A **Job Posting** that accepts no new **Applications** but keeps its existing **Applications**.
_Avoid_: Expired, archived

**Removed Job Posting**:
A **Job Posting** hidden from the public by an **Administrator** that its **Recruiter** cannot edit or publish unless it is restored.
_Avoid_: Deleted job

**Saved Job**:
A **Published Job Posting** bookmarked by a **Job Seeker** for later viewing.
_Avoid_: Favorite, bookmark

### Resume and applications

**Resume**:
A PDF document uploaded by a **Job Seeker**; a **Job Seeker** has at most one active **Resume**.
_Avoid_: CV, attachment

**Submitted Resume**:
The version of a **Resume** attached to an **Application** when it was submitted; later changes to the active **Resume** do not change it.
_Avoid_: Resume snapshot, old resume

**Application**:
The record of a **Job Seeker** applying to a **Published Job Posting** with a **Submitted Resume** and an optional **Cover Note**.
_Avoid_: Submission

**Cover Note**:
An optional short message from an **Applicant** included with an **Application**.
_Avoid_: Cover letter

**Application Status**:
One of the stages of an **Application**: Submitted, Under Review, Shortlisted, Hired, Rejected, or Withdrawn.
_Avoid_: State, result, pending

**Application History**:
The dated sequence of **Application Status** changes for an **Application**, including the **User** who made each change.
_Avoid_: Activity log

**Withdrawn**:
The **Application Status** of an **Application** that its **Applicant** has voluntarily removed from consideration.
_Avoid_: Cancelled
