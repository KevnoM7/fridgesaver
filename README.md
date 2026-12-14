# FridgeSaver

FridgeSaver is a MERN course project for tracking food expiry dates and suggesting recipes to reduce food waste.

## Project structure

- `client/` — React with Vite, React Router, Axios, and Bootstrap.
- `server/` — Express REST API with MongoDB Atlas and Mongoose.
- `server/.env.example` — Backend environment variable names only. Keep real values in a local `.env` file, never in Git.

## Current status: Phase 9

The `User` and `Item` models define MongoDB document fields, validation, defaults, and timestamps. Registration, login, food items, and food-saved stats are available.

The Express API starts after connecting to MongoDB Atlas. Use Node.js 22.12+ (a maintained Node.js LTS release is recommended).

1. Create an Atlas cluster and database user. In Atlas Network Access, allow your machine's IP. Copy the Node.js connection URI from **Connect → Drivers**.
2. In VS Code, copy `server/.env.example` to `server/.env`. Set `PORT=5000`, `FRONTEND_URL=http://localhost:5173`, and set `MONGODB_URI` to your Atlas URI. Set `JWT_SECRET` to an independently generated secret of at least 32 bytes. Set the Gemini variables to enable Rescue Recipe (see below). Percent-encode any reserved characters in the database password when inserting it into the URI.
3. From the `fridgesaver` folder, run:

   ```bash
   cd server
   npm ci
   npm test
   npm start
   ```

4. In Postman, send `GET http://localhost:5000/api/health` with no body or token. Expected: `200 OK` and `{"status":"ok"}`.

`npm test` checks the health route, CORS, and model validation without using Atlas. `npm start` requires a working Atlas connection.

### Test authentication

Generate a local signing secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and save it in `server/.env` as `JWT_SECRET`. Keep the secret private.

- `POST /api/register`: send JSON with `name`, `email`, and `password`. Expect `201` and public user details.
- `POST /api/login`: send the same `email` and `password`. Expect `200`, public user details, and a JWT that expires after one hour. A well-formed but incorrect password returns `401`.

Use the same host and port as the health route. The automated auth tests use an in-memory stand-in for MongoDB; use Postman to verify your real Atlas setup.

### Test items and stats

Use the login JWT as a Bearer token for every request below. Item creation accepts `name`, `category`, `expiryDate` (`YYYY-MM-DD`), and optional `quantity` (defaults to `1`). Include all four fields for `PUT`. Expiry is the end of the given day in UTC; the expiring list includes unused items already expired or within the next 72 hours.

- `POST /api/items`: create an item (`201`). Copy its `_id`.
- `GET /api/items?search=milk&category=Dairy`: filter your items by name and category.
- `GET /api/items/expiring`: list expired and soon-to-expire unused items.
- `PUT /api/items/:id`: replace editable fields on an unused item.
- `PATCH /api/items/:id/used`: mark an item used before expiry (no body).
- `GET /api/stats`: get `{ "foodSaved": 1 }` after marking one item used in an otherwise empty account.
- `DELETE /api/items/:id`: delete an item. Deleting a saved item removes it from the count.

### Run the React client

Keep the backend running in a separate terminal. Copy `client/.env.example` to `client/.env` and set `VITE_API_URL=http://localhost:5000` (or the actual backend port). Do not add `/api` to this value; Axios adds it. The backend should keep `FRONTEND_URL=http://localhost:5173`. Only put public configuration in Vite env variables.

From the repository root, run:

```bash
cd client
npm ci
npm run build
npm run dev
```

Open `http://localhost:5173`. Try visiting `/dashboard` signed out (redirects to login), registering a fresh account, logging in, and logging out. Open the dashboard to add, edit, filter, mark used, or delete items. `npm test` in `client/` checks the expiry colour boundaries. The Food saved count comes from the backend.

### Test Rescue Recipe

In `server/.env`, set `GEMINI_API_KEY` to a private Google AI Studio API key and `GEMINI_MODEL=gemini-3.6-flash`. See the [official Gemini model card](https://ai.google.dev/gemini-api/docs/models/gemini-3.6-flash). Restart the backend. These variables never belong in `client/.env`.

Add an unused, unexpired item that expires within the next 72 hours. From the dashboard, open **Rescue Recipe** and click **Generate recipe**. In Postman, send `POST /api/recipe` with Bearer authorization and no body. Expect `{ "title": "…", "ingredients": ["…"], "steps": ["…"] }`. No token returns `401`; no eligible items returns `400` without a Gemini call. The backend and frontend tests do not use a live Gemini key.

### Phase 9 acceptance checks

- Run `npm test` in both `server/` and `client/`, then `npm run build` in `client/`. Automated tests cover expiry boundaries, invalid inputs, cross-account item access, and missing, invalid, or expired tokens. They do not need a live Atlas connection or Gemini key.
- In a browser at 375px wide, check login, fridge cards, item forms, and recipe lists for horizontal scrolling and usable buttons. Check the layout again at desktop width.
- Register a fresh test account. Its dashboard should show “Your fridge is empty” and Food saved should show `0` after loading. Rescue Recipe should explain that no foods qualify.
- With an active test account, compare an expired item, a near-expiry item, and a fresh item. Check that an expired item cannot be marked used. In Postman, invalid dates and quantities should return `400`; missing or expired Bearer tokens should return `401`.
- Visit `/dashboard` signed out. It should redirect to Login. Leaving a tab open until the token expires and then revisiting `/dashboard` should display the session-ended notice.

## Coming in later phases

- Frontend deployment on Vercel and backend deployment on Render
