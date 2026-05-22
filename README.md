# NexCart E-Commerce Starter

This project has a NestJS + MongoDB backend and a React frontend for a simple e-commerce website.

## Features

- Admin can create, update, delete, and list products.
- Customers can browse active products.
- Customers can create orders.
- Admin can view and update order status.
- MongoDB storage using Mongoose.
- Simple admin protection with an `x-admin-key` header.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create backend environment file:

```bash
copy backend\.env.example backend\.env
```

3. Update `backend/.env` if needed:

```env
MONGO_URI=mongodb://127.0.0.1:27017/nexcart
ADMIN_API_KEY=change-me
PORT=3000
```

4. Start MongoDB locally, then run:

```bash
npm run dev:backend
npm run dev:frontend
```

Backend: `http://localhost:3000/api`

Frontend: `http://localhost:5173`

## Admin API Key

The frontend admin screen uses the default key from `.env.example`: `change-me`.
For real projects, replace this with proper authentication and never expose admin secrets in a public frontend.

## Main API Routes

- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/products` with `x-admin-key`
- `PATCH /api/products/:id` with `x-admin-key`
- `DELETE /api/products/:id` with `x-admin-key`
- `POST /api/orders`
- `GET /api/orders` with `x-admin-key`
- `PATCH /api/orders/:id/status` with `x-admin-key`
