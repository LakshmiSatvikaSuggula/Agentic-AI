# Campus Placement Operations & Interview Coordination

A web app that helps placement officers turn job descriptions into eligibility criteria, rank students, plan and schedule interviews, and record outcomes.

## Features

- **Job description analysis:** Gemini extracts minimum CGPA, maximum backlogs, branches, skills with weights, graduation year and selection rounds.
- **Human review:** the officer checks and edits the extracted criteria before a job is opened.
- **Eligibility check:** rule-based, on CGPA, backlogs, branch and graduation year, with reasons.
- **Candidate ranking:** weighted skill match, with CGPA as the tie-breaker and a short explanation.
- **Interview planning agent:** Gemini uses tools to pick ranked candidates and clash-free times. Nothing is booked or emailed until the officer approves.
- **Conflict detection:** blocks overlapping bookings for a student, room or panelist.
- **Email:** interview reminders and outcome messages through Gmail.
- **Dashboard:** pending actions, exceptions, skill gaps and readiness scores.
- **Officer login:** password-protected access.
- **CSV student upload:** available through the API (`POST /api/students/bulk-upload`).

AI is used only for job description analysis and interview planning. Eligibility, ranking and conflict checks are rule-based.

## Tech stack

React, Vite, Node.js, Express, MongoDB (Mongoose), Gemini API, Nodemailer and Vercel.

## Setup

Requires Node.js 22.12 or later and a MongoDB database.

Create `backend/.env`:

```
MONGODB_URI=
GEMINI_API_KEY=
GMAIL_USER=
GMAIL_APP_PASSWORD=
OFFICER_PASSWORD=
AUTH_SECRET=
```

Run the backend and frontend in separate terminals:

```
cd backend && npm install && npm run dev
cd frontend && npm install && npm run dev
```

The frontend runs on http://localhost:5173 and proxies `/api` to port 5000.

## Usage

1. Log in and add students.
2. Post a job description.
3. Review and approve the criteria on the Agent page.
4. Make an interview plan, check it and approve it.
5. Record outcomes on the Interviews page.

## Tests

```
cd backend && npm test
```

## Known limitations

- One shared officer password, with no student or panelist accounts.
- Jobs cannot be deleted from the app.
- Panelist email matching is case-sensitive.
- No pagination, so large datasets will be slow.
- AI extraction accuracy has not been measured.

## Future work

- Separate user roles
- Edit and delete options for jobs
- AI accuracy evaluation
- Certifications, projects and internships in matching
