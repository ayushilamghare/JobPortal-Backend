# Job Portal API

REST API for a MERN job portal. It supports job seeker and employer accounts,
job listings, applications, resume uploads, and application status updates.

## Tech stack

- Node.js
- Express 5
- MongoDB and Mongoose
- JWT authentication
- Multer for PDF resume uploads

## Requirements

- Node.js 20 or newer
- MongoDB local or MongoDB Atlas

## Local setup

```bash
npm install
cp .env.example .env
npm run dev
```

Update `server/.env` with your MongoDB connection string and JWT secret.
The API runs on `http://localhost:5000` by default.

## Environment variables

| Variable | Description | Example |
|---|---|---|
| `PORT` | HTTP server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/job-portal` |
| `JWT_SECRET` | Secret used to sign JWTs | A long random string |

## Running

Development mode with automatic restarts:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

## API overview

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Authenticated |
| GET | `/api/jobs?q=` | Public |
| POST, DELETE | `/api/jobs`, `/api/jobs/:id` | Employer |
| POST | `/api/jobs/:id/apply` | Seeker |
| GET | `/api/jobs/:id/applications` | Employer |
| GET | `/api/applications/:id/resume` | Employer |
| GET | `/api/applications/mine` | Seeker |
| PATCH | `/api/applications/:id` | Employer |

Resume uploads must be PDF files no larger than 5 MB.
