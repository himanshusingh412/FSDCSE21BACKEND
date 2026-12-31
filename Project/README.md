# Then & There

A MERN app for leaving messages at real places. You pin a capsule to a spot on the map and choose a date. It opens only for someone who is within 50 metres of that spot, on or after that date.

- **Live URL:** https://app-production-93c11668.up.railway.app
- **Repository:** https://github.com/himanshusingh412/FSDCSE21BACKEND/tree/main/Project

![Capsules on the map](docs/map.png)
![An opened capsule](docs/opened.png)

## Features

- Two locks on every capsule, both checked on the server: distance with MongoDB's `$geoNear`, and the date with the server's clock
- Public capsules, or private ones that only people with the link can find
- Live map: new, deleted and opened capsules appear without a refresh (Socket.IO)
- My vault: capsules waiting for you, opened by you and dropped by you
- A link for each capsule, such as `/c/<id>`, plus walking directions to it
- Search and filters for nearby capsules
- Edit a capsule until someone opens it, and see who has opened it
- No login: each browser is its own guest, and can change its name or delete its data
- Simulate location, to demo the app without walking anywhere

## How to read a postmark

| Part | Meaning |
|---|---|
| Dashed ring | You are more than 50 m away |
| Solid ring | You are close enough |
| Hollow date bar | The date has not arrived |
| Filled date bar | The date has arrived |
| Red | Both locks are off, so you can open it |

## Run it locally

You need Node.js 22.12 or later and MongoDB.

```bash
npm run install:all
cp server/.env.example server/.env   # then set JWT_SECRET
npm run build
npm run seed                          # optional demo capsules
npm start
```

Open http://localhost:5007.

While changing the frontend, run `npm run dev --prefix server` and `npm run dev --prefix client` in two terminals and open http://localhost:5175.

With Docker: `docker compose up --build`, then open http://localhost:5007.

## Tests

`npm test` runs the server and client tests. The server tests need MongoDB running. They use their own database, `then_and_there_test`, and delete it afterwards.

## API

Every route except the first two needs the header `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Database status |
| POST | `/api/guest` | Create a guest and get its token |
| GET | `/api/capsules?lat=&lng=` | Up to 200 capsules you may see, nearest first |
| POST | `/api/capsules` | Drop a capsule |
| GET | `/api/capsules/:id` | One capsule. The message is included only if you wrote it or have opened it |
| POST | `/api/capsules/:id/open` | Open it by sending your `lat` and `lng` |
| PUT | `/api/capsules/:id` | Edit your own capsule before anyone opens it |
| GET | `/api/capsules/:id/openings` | Who opened your capsule |
| DELETE | `/api/capsules/:id` | Delete your own capsule |
| GET | `/api/vault` | Your received, opened and dropped capsules |
| PUT | `/api/me` | Change your name |
| DELETE | `/api/me` | Delete your guest and capsules |

## Deploy on Railway

The live site runs here, with the app and MongoDB in one project.

1. `railway init`, then `railway add --database mongo` and `railway add --service app`.
2. On the `app` service, set `JWT_SECRET`, `PORT=5007`, `CLIENT_IP_HEADER=x-real-ip` and `MONGO_URI=${{MongoDB.MONGO_URL}}/then_and_there?authSource=admin`.
3. Trial volumes are 500 MB, and MongoDB refuses to build indexes with less than 500 MB free. Add `--setParameter indexBuildMinAvailableDiskSpaceMB=50` to the MongoDB start command and deploy it again.
4. Run `railway up --service app`, then `railway domain --service app --port 5007`.

To publish an update to the live site, run these from this folder:

```bash
npm test
railway up --service app
```

Then check that `/api/health` on the live URL returns `{"database":"connected"}`.

## Deploy on Render

1. Put this folder in its own GitHub repository.
2. Create a free MongoDB Atlas cluster and copy its connection string.
3. In Render, choose **New > Blueprint**, select the repository and paste the connection string as `MONGO_URI`.

Browsers share a location only on HTTPS or `localhost`. Render provides HTTPS.

## Known limits

- The browser reports the location, so someone technical can fake it. Simulate location uses the same route.
- Your guest lives in one browser. Clearing its site data loses your vault, and capsules you dropped can no longer be edited or deleted.
- Anyone who gets a private capsule's link can find it, though both locks still apply.
- Messages are stored as plain text in the database.

## Credit

The idea comes from GeoDrop, a student project shared on LinkedIn. The code and design here were written separately.
