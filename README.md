# SURI | AI-Assisted Freshness Assessment for Fruits and Meat

SURI is an AI-assisted web application that helps consumers assess the visible freshness of fruits and meat before purchase. It uses image-based analysis to classify products, estimate remaining freshness, and provide handling recommendations.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS, Zustand, React Router, Axios |
| Backend | Node.js, Express, Prisma ORM, SQLite |
| Auth | JWT, bcryptjs, Nodemailer (OTP via email) |
| Export | jsPDF (PDF reports) |

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- A Gmail account with an [App Password](https://support.google.com/accounts/answer/185833) for OTP emails

---

## Setup

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd Capstone-Project-SURI
```

### 2. Configure environment variables

Copy the example file and fill in your values:

```bash
copy .env.example .env
```

Open `.env` and set at minimum:
- `JWT_SECRET` — any random string (e.g. `openssl rand -hex 32`)
- `SMTP_USER` / `SMTP_PASS` — your Gmail address and App Password
- Leave `AI_IMAGE_API_URL` blank to use mock assessment results

### 3. Terminal 1 — Client

From the **project root**:

```bash
npm install
npm run dev
```

Frontend runs at → **http://localhost:5173**

### 4. Terminal 2 — Server

From the **`server/` folder**:

```bash
cd server
npx prisma generate --schema ../prisma/schema.prisma
npm run dev
```

API runs at → **http://localhost:5000**

> **First time only:** if the database doesn't exist yet, run the migration before starting:
> ```bash
> npx prisma migrate deploy --schema ../prisma/schema.prisma
> ```

---

## Project Structure

```
Capstone-Project-SURI/
├── src/                  # React frontend
│   ├── pages/            # Route-level page components
│   ├── components/       # Shared UI components
│   ├── store/            # Zustand state (auth, theme, a11y)
│   └── lib/              # API client, utilities, report generator
├── server/               # Express API
│   ├── routes/           # auth, assessment, feedback routes
│   ├── middleware/        # JWT auth middleware
│   └── config/           # Prisma client instance
├── prisma/               # Schema, migrations, seed
├── shared/               # Validation logic shared by client + server
├── uploads/              # Uploaded assessment images
├── .env.example          # Environment variable template
└── vite.config.js        # Vite + proxy config
```

---

## Features

- 🔐 Two-step authentication (email OTP on login and registration)
- 📸 Image upload freshness assessment (fruit & meat)
- 📊 Confidence score, freshness estimate, and tips per result
- 📄 PDF report generation
- 📈 Personal statistics dashboard
- 🔁 Assessment comparison side-by-side
- 💬 Feedback / correction system
- 🌙 Dark mode & color blind mode

---

## Notes

- `.env` and `dev.db` are **not committed** — each tester needs their own copy
- OTP codes are **only sent via email** and never shown on screen in production
- The AI endpoint is optional — leave `AI_IMAGE_API_URL` empty for mock results
