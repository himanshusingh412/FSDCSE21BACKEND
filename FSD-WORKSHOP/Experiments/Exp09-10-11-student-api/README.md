# Student REST API

FSD Workshop-I, experiments 9 (REST API), 10 (GitHub project) and 11 (Docker).
Built with Node.js, Express and MongoDB (Mongoose).

## Structure

```
src/
  server.js          app setup, database connection, error handling
  student.routes.js  the four endpoints
  student.model.js   Mongoose schema
Dockerfile
docker-compose.yml
```

## Run locally

MongoDB must be running on port 27017.

```bash
npm install
npm start
```

## Run with Docker

```bash
docker-compose up --build
```

The API is at http://localhost:5001 either way.

## Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/students` | Add a student |
| GET | `/students` | Get all students |
| PUT | `/students/:id` | Update a student |
| DELETE | `/students/:id` | Delete a student |

Example body for POST and PUT:

```json
{ "name": "Aarav Sharma", "age": 21, "branch": "CSE" }
```

## Environment variables

| Name | Default |
|---|---|
| `PORT` | `5001` |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/studentDB` |
