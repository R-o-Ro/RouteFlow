# RouteFlow — Smart Delivery Management System

A full-stack web application for managing delivery operations, built with React on the frontend and Node.js/Express on the backend. It includes role-based access control, real-time delivery tracking, priority-aware route optimization, and a delivery simulation engine.

---

## Features

* Role-based access control (admin, manager, agent)
* Delivery management with priority levels and deadlines
* Route optimization using Nearest Neighbor + 2-opt algorithm
* Interactive map with Leaflet and address geocoding
* Analytics dashboard with delivery statistics and charts
* Agent panel for managing assigned deliveries
* Delivery simulation engine for testing routing logic
* Admin settings for system configuration
* JWT authentication with bcrypt password hashing

---

## Tech Stack

### Frontend

* React (Vite)
* React Router v6
* Tailwind CSS
* Axios
* Leaflet + react-leaflet
* Chart.js + react-chartjs-2

### Backend

* Node.js
* Express.js
* MongoDB (Mongoose)
* JSON Web Token (JWT)
* bcryptjs
* dotenv

---

## Project Structure

```bash
root/
├── client/                 # Frontend (React + Vite)
│   ├── src/
│   └── package.json
│
└── server/                 # Backend (Node + Express)
    ├── models/
    ├── routes/
    ├── middleware/
    ├── config/
    └── server.js
```

---

## Getting Started

### Prerequisites

* Node.js (v18+ recommended)
* MongoDB (local or MongoDB Atlas)

---

### 1. Clone the repository

```bash
git clone https://github.com/R-o-Ro/RouteFlow.git
cd RouteFlow
```

---

### 2. Backend setup

```bash
cd server
npm install
```

Create a `.env` file in `server/`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
NODE_ENV=development
```

Start backend:

```bash
npm run dev
```

---

### 3. Frontend setup

```bash
cd client
npm install
npm run dev
```

Frontend runs on:

```
http://localhost:5173
```

---

## API Routes

| Method   | Endpoint            | Access        | Description       |
| -------- | ------------------- | ------------- | ----------------- |
| POST     | /api/auth/register  | Public        | Register user     |
| POST     | /api/auth/login     | Public        | Login user        |
| GET      | /api/users          | Admin         | Get all users     |
| GET/POST | /api/deliveries     | Manager/Admin | Manage deliveries |
| PUT      | /api/deliveries/:id | All roles     | Update delivery   |
| POST     | /api/assign         | Manager/Admin | Assign delivery   |
| POST     | /api/optimize-route | Manager/Admin | Optimize route    |
| GET      | /api/analytics      | Manager/Admin | Get analytics     |
| POST     | /api/simulation     | Manager/Admin | Run simulation    |
| GET/PUT  | /api/settings       | Admin         | System settings   |

---

## User Roles

| Role    | Access                                |
| ------- | ------------------------------------- |
| Admin   | Full system access                    |
| Manager | Manage deliveries, analytics, routing |
| Agent   | View/update assigned deliveries       |

---

## Route Optimization Algorithm

The system uses a two-step optimization approach:

1. **Priority-aware Nearest Neighbor**

   * Selects next delivery based on distance - priority penalty
   * High priority deliveries are prioritized automatically

2. **2-opt refinement**

   * Improves route by reducing total travel distance

### Priority Penalty

| Priority | Penalty |
| -------- | ------- |
| High     | 5 km    |
| Medium   | 2 km    |
| Low      | 0 km    |

---

## Environment Variables

| Variable   | Description               |
| ---------- | ------------------------- |
| PORT       | Backend server port       |
| MONGO_URI  | MongoDB connection string |
| JWT_SECRET | Secret for authentication |
| NODE_ENV   | Environment mode          |

---

## Future Improvements

* Deployment (Vercel / Render)
* Real-time tracking (WebSockets)
* Mobile responsiveness improvements
* Advanced route optimization algorithms

---

## Author

Rakshit Rathee

---

## Notes

This project demonstrates full-stack development, system design, and algorithm implementation for real-world logistics applications.

