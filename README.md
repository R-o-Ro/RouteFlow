# SDMS — Smart Delivery Management System

A full-stack web application for managing delivery operations, built with React on the frontend and Node.js/Express on the backend. Features role-based access, real-time delivery tracking, priority-aware route optimization, and a delivery simulation engine.

---

## Features

- **Role-based access control** — Three roles: `admin`, `manager`, and `agent`, each with scoped views and permissions
- **Delivery management** — Create, assign, and track deliveries with priority levels (low / medium / high) and deadline support
- **Route optimizer** — Priority-aware Nearest Neighbor algorithm with 2-opt refinement to minimize travel distance while respecting delivery priorities
- **Interactive map** — Live delivery map using Leaflet and react-leaflet with address geocoding
- **Analytics dashboard** — Charts showing delivery stats (total, completed, in-progress, pending), average delivery time, and agent count
- **Agent panel** — Dedicated view for agents to see their assigned deliveries and update statuses
- **Delivery simulation** — Simulate delivery runs to test routing and assignment logic
- **Settings** — Admin-only system configuration (warehouse location, etc.)
- **JWT authentication** — Secure login/register flow with bcrypt password hashing

---

## Tech Stack

### Frontend
| Library | Version |
|---|---|
| React | 18 |
| React Router | v6 |
| Vite | 4 |
| Tailwind CSS | 3 |
| Leaflet + react-leaflet | 1.9 / 4.2 |
| Chart.js + react-chartjs-2 | 4 / 5 |
| Axios | 1.4 |

### Backend
| Library | Version |
|---|---|
| Node.js | — |
| Express | 4.18 |
| MongoDB + Mongoose | 7.4 |
| JSON Web Token | 9.0 |
| bcryptjs | 2.4 |
| dotenv | 16 |

---

## Project Structure

```
├── src/                        # Frontend (React + Vite)
│   ├── components/
│   │   ├── AddressSearch.jsx   # Geocoding input component
│   │   ├── DeliveryMap.jsx     # Leaflet map with delivery pins
│   │   └── Sidebar.jsx         # Dashboard navigation sidebar
│   ├── context/
│   │   └── AuthContext.jsx     # Auth state + JWT storage
│   ├── layouts/
│   │   └── DashboardLayout.jsx # Shared layout for dashboard routes
│   ├── lib/
│   │   ├── axios.js            # Axios instance with base URL + auth header
│   │   └── warehouse.js        # Warehouse coordinates helper
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── AgentPanel.jsx      # Agent-facing delivery view
│   │   └── dashboard/
│   │       ├── Home.jsx        # Analytics overview
│   │       ├── Deliveries.jsx  # Delivery CRUD table
│   │       ├── RouteOptimizer.jsx
│   │       ├── Simulation.jsx
│   │       ├── Settings.jsx
│   │       └── Users.jsx       # Admin-only user management
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
│
├── config/
│   └── db.js                   # MongoDB connection
├── middleware/
│   └── auth.js                 # JWT protect + role restriction middleware
├── models/
│   ├── Delivery.js
│   ├── User.js
│   └── Settings.js
├── routes/
│   ├── auth.js
│   ├── users.js
│   ├── deliveries.js
│   ├── assign.js
│   ├── optimize.js             # Route optimization logic
│   ├── analytics.js
│   ├── simulation.js
│   └── settings.js
└── server.js
```

---

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB (local instance or MongoDB Atlas)

### 1. Clone the repository

```bash
git clone https://github.com/your-username/sdms.git
cd sdms
```

### 2. Backend setup

```bash
# From the project root
npm install
```

Create a `.env` file in the root:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/sdms
JWT_SECRET=your_super_secret_key_change_this
NODE_ENV=development
```

> ⚠️ Change `JWT_SECRET` to a long, random string before deploying.

Start the backend:

```bash
npm run dev      # development (nodemon)
npm start        # production
```

### 3. Frontend setup

```bash
cd src
npm install
npm run dev
```

The frontend dev server runs on `http://localhost:5173` and proxies API requests to `http://localhost:5000`.

---

## API Routes

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Register a new user |
| POST | `/api/auth/login` | — | Login and receive JWT |
| GET | `/api/users` | admin | List all users |
| GET/POST | `/api/deliveries` | manager/admin | List or create deliveries |
| PUT | `/api/deliveries/:id` | agent/manager/admin | Update delivery status |
| POST | `/api/assign` | manager/admin | Assign delivery to agent |
| POST | `/api/optimize-route` | manager/admin | Get optimized route for deliveries |
| GET | `/api/analytics` | manager/admin | Delivery statistics |
| POST | `/api/simulation` | manager/admin | Run a delivery simulation |
| GET/PUT | `/api/settings` | admin | Read/update system settings |

---

## User Roles

| Role | Access |
|---|---|
| `admin` | Full access including user management and settings |
| `manager` | Dashboard, deliveries, route optimizer, simulation, analytics |
| `agent` | Agent panel only — view and update assigned deliveries |

---

## Route Optimization Algorithm

The optimizer (`routes/optimize.js`) uses a two-phase approach:

1. **Priority-aware Nearest Neighbor** — Greedily selects the next stop by minimizing `distance - priority_penalty`. High-priority stops are given a negative penalty (making them appear "closer"), so they naturally get pulled earlier in the route.
2. **2-opt refinement** — After the initial greedy pass, iteratively reverses route segments to reduce total distance.

Priority penalties (in km equivalent):

| Priority | Penalty |
|---|---|
| High | 5 km |
| Medium | 2 km |
| Low | 0 km |

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Backend server port | `5000` |
| `MONGO_URI` | MongoDB connection string | — |
| `JWT_SECRET` | Secret for signing JWTs | — |
| `NODE_ENV` | `development` or `production` | `development` |
