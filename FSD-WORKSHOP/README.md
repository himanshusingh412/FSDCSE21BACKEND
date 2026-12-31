# FSD Workshop-I (25VA351)

Name: Himanshu Singh
Roll number: _add here_

## Experiments

For experiments 1 to 8, run `npm install` once in `Experiments/`, then use the command shown.

| No. | Experiment | Folder | Command |
|---|---|---|---|
| 1 | EventEmitter, DOM-like events, event loop | `Exp01-events` | `npm run exp1a`, `exp1b`, `exp1c` |
| 2 | File CRUD with `fs` | `Exp02-fs-crud` | `npm run exp2` |
| 3 | HTTP server with headers and status code | `Exp03-http-server` | `npm run exp3` |
| 4 | GraphQL API | `Exp04-graphql` | `npm run exp4` |
| 5 | GET, POST, PUT, DELETE routes in Node.js | `Exp05-http-routes` | `npm run exp5` |
| 6 | Express server with HTML pages | `Exp06-express-html` | `npm run exp6` |
| 7 | Create `studentDB` and `students` | `Exp07-mongodb-setup` | `npm run exp7` |
| 8 | MongoDB CRUD | `Exp08-mongodb-crud` | `npm run exp8` |
| 9, 10, 11 | REST API, GitHub project, Docker | `Exp09-10-11-student-api` | see its README |
| 12 | Student Management System | `../Project/student-management-system` | see its README |

Experiment 8 replaces the records with `rollNo` 1 to 5 in `studentDB.students` each time it runs.

## Assignments

In each folder run `npm install`, then `npm start`.

| No. | Assignment | Folder | Address |
|---|---|---|---|
| 1 | Student registration form | `A1-studentapp` | http://localhost:5003 |
| 2 | Student CRUD API | `A2-student-rest-api` | http://localhost:5004/students |
| 3 | GraphQL API with `addStudent` | `A3-graphql-api` | http://localhost:4000/graphql |
| 4 | Notes portal | `A4-notes-portal` | http://localhost:5173 |
| 5 | Final MERN project, Then & There | [separate repository](https://github.com/himanshusingh412/then-and-there) | https://app-production-93c11668.up.railway.app |

Assignment 4 also needs its React app: in `A4-notes-portal/client`, run `npm install` and `npm run dev`.

The handout uses port 5000, but macOS AirPlay often takes that port, so each app has its own port and they can all run together. Use `PORT=5010 npm start` to change one. The notes portal API must stay on 5006, because its React app looks for it there.
