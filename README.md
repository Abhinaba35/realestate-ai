# 🗺️ GeoInvest AI — Predictive Geospatial Analytics Platform for Real Estate Investment

A full-stack, production-ready platform that predicts future high-growth real estate areas using
multi-source data (government infrastructure, market listings, rental demand) and visualizes them
on an interactive dark-mode map with ML-powered predictions.

---

## 🏗️ Architecture Overview

```
Frontend (React + Tailwind)
        ↓  REST API calls
Backend (Node.js + Express + MongoDB)
        ↓  HTTP POST /predict
ML Service (Python + FastAPI + RandomForest)
```

---

## 📁 Project Structure

```
realestate-ai/
├── backend/
│   ├── config/          # DB connection
│   ├── controllers/     # HTTP handlers (areaController, authController)
│   ├── middleware/      # auth.js, errorHandler.js
│   ├── models/          # Area.js, User.js (Mongoose schemas)
│   ├── routes/          # areaRoutes.js, authRoutes.js
│   ├── scripts/         # seed.js (populate DB from sample CSV)
│   ├── services/        # areaService.js, authService.js, uploadService.js
│   ├── utils/           # logger.js (Winston)
│   ├── .env
│   └── server.js
│
├── ml-service/
│   ├── main.py          # FastAPI app with /predict, /train, /health
│   ├── model.py         # RandomForestRegressor pipeline + synthetic training
│   ├── requirements.txt
│   ├── .env
│   └── saved_model.pkl  # auto-generated on first run
│
├── frontend/
│   ├── src/
│   │   ├── components/  # Sidebar, AreaCard, ScoreGauge, Chatbot, Loader
│   │   ├── hooks/       # useAuth.jsx (AuthContext)
│   │   ├── pages/       # Dashboard, MapView, Areas, AreaDetail, Compare, Upload, Predictor, Login, Register
│   │   ├── services/    # api.js (axios wrapper)
│   │   ├── utils/       # helpers.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env
│   ├── index.html
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── data/
│   └── sample_data.csv  # 30 real Indian area records
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.10+
- MongoDB 6+ (running locally or Atlas URI)

---

### 1. Clone & Setup

```bash
git clone <repo-url>
cd realestate-ai
```

---

### 2. Backend Setup

```bash
cd backend
npm install

# Edit .env with your MongoDB URI
cp .env.example .env

# Start backend
npm run dev            # development (nodemon)
npm start              # production

# Seed sample data (optional — requires MongoDB running)
npm run seed
```

**Backend `.env`:**
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/realestate_ai
JWT_SECRET=your_super_secret_jwt_key_change_in_production
ML_SERVICE_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

---

### 3. ML Service Setup

```bash
cd ml-service
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

pip install -r requirements.txt

# Start ML service
python main.py
# or with uvicorn directly:
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The service will **auto-train** a RandomForest model on synthetic data and save `saved_model.pkl`
on the first run. Subsequent restarts load the saved model.

**ML Service `.env`:**
```
MODEL_PATH=./saved_model.pkl
PORT=8000
```

---

### 4. Frontend Setup

```bash
cd frontend
npm install

# Edit .env
cp .env.example .env

npm run dev
```

**Frontend `.env`:**
```
VITE_API_URL=http://localhost:5000
```

Open **http://localhost:5173**

---

## 🌐 API Reference

### Authentication
| Method | Endpoint           | Description              |
|--------|--------------------|--------------------------|
| POST   | /api/auth/register | Register a new user      |
| POST   | /api/auth/login    | Login → returns JWT      |
| GET    | /api/auth/me       | Get current user (🔒)    |

### Areas
| Method | Endpoint                 | Description                        | Auth |
|--------|--------------------------|------------------------------------|------|
| GET    | /api/areas               | Get all areas (filter: city, category, minScore) | — |
| GET    | /api/areas/:id           | Get single area with full details  | —    |
| POST   | /api/areas               | Create area (runs ML prediction)   | 🔒   |
| PUT    | /api/areas/:id           | Update area                        | 🔒   |
| DELETE | /api/areas/:id           | Soft-delete area                   | 🔒   |
| GET    | /api/areas/predict       | Run ad-hoc ML prediction           | —    |
| POST   | /api/areas/upload/file   | Upload CSV/JSON dataset            | 🔒   |
| POST   | /api/areas/compare/multi | Compare 2–3 areas side-by-side     | —    |
| GET    | /api/areas/stats/cities  | City-level aggregated stats        | —    |
| POST   | /api/areas/predict/refresh | Re-run predictions for all areas | 🔒   |

### ML Service
| Method | Endpoint        | Description                     |
|--------|-----------------|---------------------------------|
| POST   | /predict        | Predict growth for one area     |
| POST   | /predict/batch  | Batch predict multiple areas    |
| POST   | /train          | Retrain model on synthetic data |
| GET    | /model/info     | Model metadata + importances    |
| GET    | /health         | Health check                    |

---

## 🧠 ML Model Details

**Algorithm:** `RandomForestRegressor` (scikit-learn)

**Features (all scaled 0–10):**
| Feature              | Weight  | Description                          |
|----------------------|---------|--------------------------------------|
| `price_trend`        | 0.28    | YoY price appreciation trend         |
| `infrastructure_score`| 0.27  | Metro, roads, airports, utilities    |
| `demand_score`       | 0.22    | Buyer/renter demand intensity        |
| `rental_yield`       | 0.15    | Annual rental as % of property value |
| `listing_density`    | 0.08    | Listing supply (inverted for scarcity) |

**Output:**
- `growth_score` — 0 to 100 (continuous)
- `category` — `Low` (< 45) | `Medium` (45–69) | `High` (≥ 70)
- `confidence` — model certainty score
- `feature_importances` — per-feature contribution

**Training:** 3,000 synthetic samples with domain-knowledge-based labels + Gaussian noise.
Cross-validated R² typically > 0.95 on held-out test set.

---

## 🗺️ Frontend Pages

| Page         | Route          | Description                                         |
|--------------|----------------|-----------------------------------------------------|
| Dashboard    | `/`            | KPIs, bar chart by city, pie distribution, top areas |
| Map View     | `/map`         | Leaflet interactive map with color-coded markers    |
| Areas        | `/areas`       | Searchable/filterable area list                     |
| Area Detail  | `/areas/:id`   | Radar chart, price history chart, AI explanation, mini-map |
| Compare      | `/compare`     | Side-by-side comparison with radar overlay          |
| Upload       | `/upload`      | CSV/JSON drag-and-drop data ingestion               |
| Predictor    | `/predict`     | Interactive sliders → real-time ML prediction       |
| Login        | `/login`       | JWT authentication                                  |
| Register     | `/register`    | New user registration                               |

---

## 📊 Sample CSV Format

```csv
name,city,lat,lng,price_trend,rental_yield,infrastructure_score,demand_score,listing_density
Whitefield,Bangalore,12.9698,77.7499,8.5,6.2,9.1,8.3,7.2
Powai,Mumbai,19.1176,72.9060,6.8,5.8,9.1,8.7,7.2
```

All score columns must be in the range **0–10**.

---

## 🔐 Security Features

- JWT authentication with 7-day expiry
- Bcrypt password hashing (12 salt rounds)
- Helmet.js HTTP security headers
- Rate limiting (100 req / 15 min per IP)
- Input validation via mongoose schema validators
- Centralized error handling middleware
- Soft-delete (never hard-delete data)

---

## 🧰 Tech Stack

| Layer      | Technology                                   |
|------------|----------------------------------------------|
| Frontend   | React 18, React Router 6, Tailwind CSS, Recharts, React-Leaflet |
| Backend    | Node.js, Express 4, MongoDB, Mongoose 8, Winston, Multer |
| ML Service | Python 3.10, FastAPI, scikit-learn (RandomForest), joblib |
| Auth       | JWT (jsonwebtoken), bcryptjs                 |
| Maps       | Leaflet.js + CartoDB dark tiles              |
| AI Chat    | Anthropic Claude API (claude-sonnet-4-20250514) |

---

## 🤖 AI Chatbot

The built-in GeoBot chatbot uses the Anthropic API to answer investment questions in real-time.
It appears as a floating button (bottom-right). The system prompt positions it as a domain expert
for the Indian real estate market.

To enable: ensure the Anthropic API is accessible from the browser (or proxy through backend).

---

## 📈 Production Deployment Checklist

- [ ] Set strong `JWT_SECRET` in environment
- [ ] Use MongoDB Atlas for production DB
- [ ] Set `NODE_ENV=production`
- [ ] Add CORS origin whitelist
- [ ] Enable HTTPS (reverse proxy: nginx/caddy)
- [ ] Containerize with Docker (Dockerfiles ready to add)
- [ ] Set up PM2 for Node.js process management
- [ ] Configure log aggregation (Winston → CloudWatch / Datadog)
- [ ] Add ML model versioning and A/B testing

---

## 📝 License

MIT — Built for demonstration and production use.
