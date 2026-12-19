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

## Deployment (done)

**Plan:** database on MongoDB Atlas, server on Render (HTTPS).

### 1. MongoDB Atlas
1. Create a free M0 cluster.
2. Add a database user (Database Access).
3. Network Access: allow `0.0.0.0/0` (Render has no fixed IP).
4. Copy the connection string and add the database name:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/productCatalog`

### 2. Load data into Atlas (from your computer)
Set `MONGO_URI` to the Atlas URI for this terminal only, then run:
    npm run create-admin
    npm run seed -- --reset
    npm run seed:users
    npm run images-to-db
Close the terminal afterwards so local development uses the local database again.

### 3. Render
1. New → Web Service → connect the GitHub repository.
2. Build command: `npm install` · Start command: `npm start`
3. Environment variables: `MONGO_URI` (Atlas), `SESSION_SECRET`, `NODE_ENV=production`

### 4. Security in production
- Render provides HTTPS (SSL). The app redirects HTTP to HTTPS.
- Session cookies are `secure` and `httpOnly` when `NODE_ENV=production`.
- Secrets are stored in Render's environment settings, never in GitHub.

**Live URL:** `https://product-catalog-36lo.onrender.com/`
