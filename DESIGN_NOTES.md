# FridgeSaver interface redesign

## What the repository does

FridgeSaver helps people who manage groceries at home notice expiring food, record what they used, and request a recipe based on items they should use next. It is also a course project that demonstrates a working React/Express/MongoDB/Gemini flow. The repository does not contain evidence of user research or analytics, so audience observations here are based on the actual tasks the product supports.

## What I found before changing it

- **Frontend:** Vite, React JavaScript, React Router, Axios, Bootstrap, a shared CSS file, a local produce photograph, and small SVG icons.
- **Pages:** Login and registration share a form. A protected shell contains the fridge dashboard, add/edit form, and recipe page. The public root previously redirected to the dashboard, which redirected signed-out users to login.
- **Data:** Axios sets the backend origin via `VITE_API_URL`, attaches the JWT from session storage, and clears the session when a protected request returns 401. Express checks authentication and ownership, MongoDB stores the records, and the server alone calls Gemini. The browser’s token-expiry check is for usability, not access control.
- **Strengths:** Clear task flow, useful expiry labels, an existing mobile navigation pattern, explicit errors, and a distinct action for food that is still safe to consider for recipes based on its entered date.
- **Opportunities:** No public explanation before sign-in, mostly static interface feedback, and filter input that refetched inventory and stats unnecessarily. The food photography supported the theme but did not explain the workflow by itself.

## Design and implementation

The creative direction uses dark pine, warm off-white, soft food-status colours, and editorial serif headings paired with system UI text. The public landing page teaches the product through a sample fridge, three workflow steps, a Rescue Recipe section, and a footer. The same identity carries through sign-in, inventory, item forms, and recipe results.

The refrigerator uses CSS perspective, depth planes, and a hinged door. The door is operated by a semantic button and works without a mouse. Pointer movement tilts the scene on a mouse-equipped device. The model displays labelled sample items; it never reads or changes real inventory. Decorative planes are hidden from assistive technology and the sample contents have a text equivalent. Section reveals use IntersectionObserver with a normal visible fallback. Motion follows `prefers-reduced-motion`. There is no WebGL render loop, animation library, or new npm dependency.

The signed-in workflow keeps existing API routes and backend contracts. Filter changes request matching items without refetching stats; an inventory mutation refreshes the summary. Auth forms support password visibility, recipes show a loading indicator, and cards and controls use restrained motion instead of distracting from expiry information.

## Validation and limits

- Frontend tests and production build ran locally.
- Chromium validated the landing page, menu, fridge interaction, registration, login, protected navigation, dashboard search, item creation/editing/use/deletion, recipe display, and logout using mocked API responses with Bearer-header checks. Layouts were checked for horizontal overflow at mobile/tablet/desktop sizes. This does not replace a live test against the user's Atlas and Gemini accounts.
- No backend code or environment variable names changed. Development still uses a backend terminal (`npm start` in `server`) and a frontend terminal (`npm run dev` in `client`). Open `http://localhost:5173/` for the public landing page.

## Cinematic extension

The tour borrows the reference's pinned, scroll-driven storytelling rather than its environmental setting or remote media. It uses two original, compressed stills, CSS camera transforms, a progress line, and three selectable chapters: Inventory, Expiry, and Rescue. Mobile and reduced-motion modes use ordinary chapter navigation without pinning. The public CSS 3D door interaction remains separate from this visual tour. Item cards and item forms select a bundled illustrative photo by recognized name or category, with a general produce fallback. No external image service, upload, schema change, user data transfer, or video frame cache is needed.
