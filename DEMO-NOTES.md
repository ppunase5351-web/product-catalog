# Demo notes (7–8 minutes)

## Before the demo
- `npm run dev` is running, and MongoDB Compass is open.
- `npm run seed` has been run, so products exist.
- Postman desktop app is open with the collection imported.
- Logged out in the browser.

## 1. Intro (30 sec)
"A product catalog where shoppers browse, search and send inquiries, and admins manage products. I focused on the back end: Node.js, Express, MongoDB and Mongoose, with sessions, authorization and validation."

## 2. The app as a shopper (1.5 min)
- **Home:** click a category, move the price slider and click Apply, tick In stock only, change Sort, go to page 2, click **View** (modal opened with jQuery), search "mouse" in the navbar.
- **Inquire** on a product: the contact form opens with that product selected. Submit with a short message to show the validation box, then send a valid one.
- **Register:** submit empty to show client-side validation, then create an account. The navbar now says "Hi, name".
- **Mobile:** F12 → device toolbar. The layout stacks and the menu collapses to ☰.

## 3. The app as admin (1 min)
- Logout, then log in as admin. You go straight to `/admin`.
- Add a product, edit its stock to 0 (it shows "Out of stock" on Home), delete it.
- **Inquiries tab:** the inquiry you just sent, with the product name (Mongoose `populate`).

## 4. Code walkthrough (2 min) – VS Code
- **Structure (MVC):** `models/`, `routes/`, `middleware/`, `config/`, `public/`, `scss/`, `tests/`.
- `models/User.js`: `pre('save')` hashes the password with bcrypt; `select: false` and `toJSON` hide it.
- `config/passport.js`: local strategy. The same message for a wrong email or password, for security.
- `middleware/auth.js`: **401** = not logged in, **403** = logged in but not admin.
- `routes/products.js`: query filters (`$regex`, `$gte`/`$lte`), `escapeRegex`, pagination with `skip`/`limit`.
- `routes/inquiries.js`: express-validator rules. "Never trust the client."
- `app.js`: session cookie settings (`httpOnly`, `sameSite`, `secure` in production), HTTPS redirect.

## 5. Testing (1.5 min)
- Terminal: `npm test`. All Jest suites pass (models, middleware, API).
- Postman: **Run collection**, all green. Open "User: create product (should be 403)".
- Compass: `users` (hashed password `$2b$...`), `sessions`, `inquiries` (product stored as an ObjectId).

## 6. PWA + SSL (30 sec)
- DevTools → **Application** → Manifest and Service Workers.
- Network tab → tick **Offline** → reload: the page still opens from the cache.
- Live site on Render: `https://` with a padlock (SSL), so the cookie is HTTPS-only.

## Likely questions
- **Why sessions instead of JWT?** Sessions were covered in class; the server can end a session on logout, and the cookie is httpOnly.
- **Why validate twice?** The browser check is for user experience; anyone can skip it with Postman, so the server must check too.
- **Why no categories collection?** Categories are a field on each product, and `distinct()` lists them. A separate collection would be the next step.
- **Why doesn't the service worker cache the API?** Product data must be live, and inquiry or user data is private.
