# CampusCare — University Maintenance & Complaint Management System

## Group N submission

| | |
| --- | --- |
| Course | Software Construction and Development |
| Semester / Section | 5th Semester / Section 1M |
| Submitted to | M. Rizwan Afzal |
| Prepared by | Group N |
| Group members | Abdul Samad, Abdul Sami, Azaan Abbas, Numan Akram |

## Project overview

CampusCare is a role-based web application for reporting university facility
issues and coordinating their resolution. Students, faculty, and staff can
submit and follow complaints; administrators triage requests and assign
maintenance staff; assigned staff update work progress and record resolutions.
The system also supports image attachments, duplicate review, notifications,
feedback, and administrative reporting.

## Architecture

The application follows a five-layer modular architecture:

```text
Presentation -> API -> Business Logic Services -> Data Access Models -> MongoDB
```

1. **Presentation** — Next.js App Router pages and reusable React components
   under `app/` and `components/`; role-specific portals provide the user
   interface.
2. **API** — Route handlers under `app/api/` validate requests, enforce
   authentication and role access, and return JSON responses.
3. **Business Logic Services** — The nine domain modules in `modules/` implement
   workflows and coordinate related operations.
4. **Data Access Models** — Mongoose schemas in `models/` define persisted
   records and their relationships.
5. **MongoDB** — Stores users, complaints, categories and locations, feedback,
   notifications, status history, and sequence counters.

### Module and SRS traceability

The table groups the functional requirements by their primary implementation
module. FR-20 through FR-22 cover the administrative CSV report export.

| Module | Main responsibility | SRS functional requirements | Business rules |
| --- | --- | --- | --- |
| Authentication (`modules/auth/`) | Sign-in, session handling, and role-protected access | FR-01–02 | BR-01 |
| User management (`modules/users/`) | Account administration and category/location configuration | FR-03–04 | BR-01 |
| Complaint management (`modules/complaint/`) | Submit, list, view, and track maintenance complaints | FR-05–08 | BR-02 |
| Image upload (`modules/upload/`) | Validate and store maintenance photos | FR-09 | BR-03 |
| Assignment and workflow (`modules/assignment/`) | Assign work, update priority/status, and record status history | FR-10–12 | BR-04 |
| Duplicate detection (`modules/duplicate/`) | Identify and review possible duplicate complaints | FR-13–14 | BR-05 |
| Notifications (`modules/notification/`) | Notify users about complaint and workflow updates | FR-15–16 | BR-04 |
| Feedback (`modules/feedback/`) | Collect post-resolution ratings and close completed requests | FR-17–18 | BR-06 |
| Reports (`modules/reports/`) | Dashboard summaries, filtered complaints, and CSV export | FR-19–22 | BR-02 |

Business-rule coverage includes role-based authorization (BR-01), required
complaint information (BR-02), supported image types and upload limits
(BR-03), authorized workflow transitions and active staff assignment (BR-04),
duplicate flagging without automatic merging (BR-05), and one owner feedback
submission after resolution (BR-06).

## Local setup

### Requirements

- Node.js with npm
- A reachable MongoDB instance (local MongoDB or MongoDB Atlas)

### Run the application

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local`. For PowerShell:

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Set `MONGODB_URI` to your database connection string and replace
   `JWT_SECRET` with a private random value of at least 32 bytes. Keep
   `.env.local` private and out of version control.
4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000). Use the **Seed / Reset
   Demo Data** action on the login screen to initialize the local demo accounts
   and sample records.

The seed action is for development only and is unavailable in production.
In local development, images are saved under `public/uploads/`. For production,
configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
`CLOUDINARY_API_SECRET` to store images in Cloudinary. Without those settings,
production uploads are stored as data URLs; this compatibility fallback keeps
uploads working on read-only serverless filesystems, while Cloudinary is
recommended for long-term storage.

### Pre-seeded demo accounts

| Account | Role | Email | Password |
| --- | --- | --- | --- |
| Administrator | Administrator | `admin@campuscare.edu.pk` | `Admin@123` |
| Electrical & IT Maintenance | Maintenance Staff | `staff.electric@campuscare.edu.pk` | `Staff@123` |
| Plumbing & Civil Maintenance | Maintenance Staff | `staff.plumbing@campuscare.edu.pk` | `Staff@123` |
| Student | Student / Faculty / Staff | `samad@campuscare.edu.pk` | `Student@123` |
| Faculty | Student / Faculty / Staff | `faculty@campuscare.edu.pk` | `Student@123` |

These credentials are intended only for local demonstration. Do not reuse them
or the example environment values in a production deployment.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Create and type-check a production build |
| `npm run start` | Serve the production build |

The application uses Next.js App Router, TypeScript, Tailwind CSS, and
Mongoose. Authentication currently uses local email/password credentials; a
production deployment should integrate the university identity provider.
