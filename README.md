# Morrow Market

Morrow Market is a multi-vendor shopping website. The project has two
separate parts: a React frontend in `client` and an Express API in
`server`. MongoDB is used to store users, products, carts, orders and
other data.

## What you need

-   Node.js 22.12 or newer
-   npm
-   MongoDB running locally, or a MongoDB Atlas connection

Check Node and npm versions:

``` powershell
node --version
npm --version
```

## 1. Set up the backend

Start MongoDB first. If you are using MongoDB locally, the default
connection string for this project is:

``` text
mongodb://127.0.0.1:27017/morrow_market
```

Open `server/.env` and add your local settings. You can use
`server/.env.example` as a reference.

At minimum, set these values:

``` dotenv
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/morrow_market
JWT_SECRET=put_a_long_random_secret_here
ADMIN_NAME=Store Admin
ADMIN_EMAIL=
ADMIN_PASSWORD=
CLIENT_URL=http://localhost:5173
CLIENT_ORIGIN=http://localhost:5173
```

If you use MongoDB Atlas, replace `MONGODB_URI` with your Atlas
connection string.

Keep this file private. Do not upload `.env` files or real passwords and
API keys to GitHub.

Now open a terminal in the project folder and run:

``` powershell
cd server
npm ci
npm run seed:admin
npm run dev
```

The API should start at:

``` text
http://localhost:5000
```

Leave this terminal running.

## 2. Set up the frontend

Open a second terminal in the project folder:

``` powershell
cd client
npm ci
npm run dev
```

Vite will show the local website address. By default, open:

``` text
http://localhost:5173
```

Keep both terminals running while using the website.

For local development, `client/.env` can stay empty. The Vite config
sends `/api` requests to the local backend.

## 3. Admin login

If `ADMIN_EMAIL` and `ADMIN_PASSWORD` are left empty in `server/.env`,
the local seed command creates the demo admin account:

-   Email: `admin@morrow.store`
-   Password: `Morrow-Admin!2026`

These credentials are only for local testing. Before deploying the
project, set your own admin email and a strong password in
`server/.env`, then run this from the `server` folder:

``` powershell
npm run seed:admin
```

## 4. Optional services

The basic project can be run without payment gateway or Cloudinary
credentials. Cash on Delivery is available by default.

To enable the other options, add the relevant credentials to
`server/.env`:

-   Cloudinary: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
    `CLOUDINARY_API_SECRET`
-   Razorpay: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
-   Stripe: `STRIPE_SECRET_KEY`

Use test credentials while testing payments. Never put private keys in
the `client` folder or in variables beginning with `VITE_`.

## 5. Useful commands

Run these commands from the folder shown:

  Folder     Command                Purpose
  ---------- ---------------------- --------------------------------------
  `server`   `npm run dev`          Start the backend for development
  `server`   `npm start`            Start the backend normally
  `server`   `npm run seed:admin`   Create or update the admin account
  `server`   `npm test`             Run backend tests
  `server`   `npm audit`            Check backend dependencies
  `client`   `npm run dev`          Start the frontend
  `client`   `npm test`             Run frontend tests
  `client`   `npm run build`        Create the production frontend build
  `client`   `npm audit`            Check frontend dependencies

The frontend build is created in `client/dist`.

## If something does not work

-   **Database is disconnected:** Check that MongoDB is running and that
    `MONGODB_URI` in `server/.env` is correct.
-   **Port already in use:** Another process may already be using port
    `5000` or `5173`. Stop that process or change the backend `PORT`.
-   **Login or orders are not saving:** Make sure the database is
    connected and restart the backend after changing `.env`.
-   **Payment options are disabled:** Add the relevant gateway test keys
    to `server/.env` and restart the backend.

That's it. Start the backend first, then the frontend, and open
`http://localhost:5173` in your browser.
