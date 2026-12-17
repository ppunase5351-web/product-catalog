# Product Catalog Management System

WEB 602 Back-End Web Development, Project 2, by Pradnyashree Punase.

Shoppers browse, search and filter products and send inquiries. Admins add, edit and delete products and read inquiries.

## Technologies

- **Back end:** Node.js, Express, MongoDB, Mongoose
- **Security:** Passport (local strategy), bcrypt password hashing, express-session with sessions stored in MongoDB (connect-mongo), httpOnly cookies, admin-only authorization, HTTPS on Render
- **Validation:** express-validator (server), Vue (client), Mongoose schemas
- **Front end:** HTML5, SASS, Bootstrap 4, jQuery, Ajax (fetch and `$.getJSON`), Vue 3 components
- **Quality:** Jest + Supertest unit tests, Postman collection, PWA (manifest + service worker), GitHub

## Run locally

```bash
npm install
cp .env.example .env          # Windows PowerShell: copy .env.example .env
npm run create-admin          # creates the admin account from .env
npm run seed                  # adds 12 sample products
npm run dev                   # http://localhost:5000
```

To edit styles, run `npm run sass` in a second terminal. It rebuilds `public/css/style.css` on every save.

## Tests

```bash
npm test
```

- `tests/models.test.js`: schema validation, password hashing and comparison (no database needed)
- `tests/middleware.test.js`: 401 and 403 authorization rules (no database needed)
- `tests/api.test.js`: full API tests with Supertest. These need MongoDB running locally and use a separate `productCatalog_test` database, which is deleted after the tests.

The Postman collection is in `postman/`. Import it into the Postman desktop app and run it while the server is running.

## API

| Method | Route | Access |
|---|---|---|
| GET | `/api/products?search=&category=&minPrice=&maxPrice=&inStock=&sort=&page=&limit=` | Everyone |
| GET | `/api/products/categories` | Everyone |
| GET | `/api/products/:id` | Everyone |
| POST, PUT, DELETE | `/api/products`, `/api/products/:id` | Admin |
| POST | `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout` | Everyone |
| GET | `/api/auth/me` | Logged in |
| POST | `/api/inquiries` | Everyone |
| GET, DELETE | `/api/inquiries`, `/api/inquiries/:id` | Admin |

## Pages

`/` (catalog), `/register`, `/login`, `/contact`, `/admin` (admins only)

## Deployment (Render + MongoDB Atlas)

1. **Atlas:** create a free cluster, a database user, and under **Network Access** add `0.0.0.0/0` so Render can connect. Copy the connection string and add the database name: `.../productCatalog?retryWrites=true&w=majority`.
2. **Render:** New → **Web Service** → connect the GitHub repo.
   - Build command: `npm install`
   - Start command: `npm start`
   - Environment variables: `MONGO_URI` (Atlas), `SESSION_SECRET` (long random text), `NODE_ENV=production`
3. Create the admin and sample products in Atlas from your computer, using the Atlas URI for one command:
   ```powershell
   $env:MONGO_URI="your-atlas-uri"; npm run create-admin; npm run seed
   ```
   Then **close that terminal**, so `npm run dev` goes back to your local database. Use a stronger `ADMIN_PASSWORD` for the live site.
4. Open the `https://...onrender.com` URL. Render provides the SSL certificate. In production the app redirects HTTP to HTTPS and sends the session cookie only over HTTPS (`secure: true`).
