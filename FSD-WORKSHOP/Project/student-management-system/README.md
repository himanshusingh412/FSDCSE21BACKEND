# Student Management System

A MERN app for keeping student records. Covers FSD Workshop-I experiment 12 and the final MERN project (assignment 5).

- **Live link:** _not deployed yet_
- **Repository:** _add the link here_

![Dashboard](docs/dashboard.png)

## Features

- Admin login with an 8-hour session and a limit on failed attempts
- Add, edit and delete students
- Search by name, roll number or email, and filter by branch
- Student count and average CGPA for each branch
- Input checks on the server, including unique roll numbers

## Technology

| Part | Used |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Login | JSON Web Tokens |
| Deployment | Docker, Render, MongoDB Atlas |

## Run locally

Needs Node.js 22 or newer and MongoDB running on port 27017.

```bash
npm run install:all
cp server/.env.example server/.env   # then fill in JWT_SECRET and ADMIN_PASSWORD
npm run build
npm start
```

Open http://localhost:5001.

While changing the frontend, run `npm run dev --prefix server` and `npm run dev --prefix client` in two terminals and open http://localhost:5173.

## Run with Docker

```bash
docker-compose up --build
```

Open http://localhost:5001 and log in with `admin` / `admin123`. That login is only for local use.

## Tests

```bash
npm test
```

The tests use a separate `sms_test` database and delete it afterwards.

## API

Every `/api/students` route needs an `Authorization: Bearer <token>` header.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/login` | Get a token |
| GET | `/api/students?search=&branch=&page=` | List students, 10 per page |
| GET | `/api/students/stats` | Count and average CGPA by branch |
| GET | `/api/students/:id` | Get one student |
| POST | `/api/students` | Add a student |
| PUT | `/api/students/:id` | Update a student |
| DELETE | `/api/students/:id` | Delete a student |
| GET | `/api/health` | Server and database status |

## Deploy

1. Create a free cluster on MongoDB Atlas. Add a database user, allow network access from Render, and copy the connection string.
2. Push this folder to GitHub as its own repository, so `render.yaml` is at the root.
3. In Render, choose **New > Blueprint** and select the repository.
4. Enter `MONGO_URI`, `ADMIN_USERNAME` and a strong `ADMIN_PASSWORD`. Render creates `JWT_SECRET`.
5. Put the live link at the top of this file.
