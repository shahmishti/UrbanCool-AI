# UrbanCool AI — AI-Powered Urban Heat Mitigation & Cooling Strategy Platform

UrbanCool AI is an intelligent geospatial platform designed to analyze urban heat island (UHI) effects, detect heat hotspots, and simulate effective cooling interventions (such as urban greening, reflective cool roofs, and shade structures) using machine learning and spatial intelligence.

---

## 🏗️ Project Architecture

UrbanCool AI follows a decoupled architecture composed of:
1. **Frontend**: Next.js (React) application providing an interactive decision support dashboard.
2. **Backend**: FastAPI (Python) web service handling geospatial analysis workflows, RESTful endpoints, and ML inference pipelines.
3. **Data Layer**: Structured directories separating raw, processed geospatial datasets, and offline demonstration caches.
4. **ML Module**: Machine learning components for hotspot detection, feature engineering, predictive thermal modeling, and SHAP explainability.

---

## 📁 Folder Structure

```
UrbanCool-AI/
├── frontend/             # Next.js UI Application
├── backend/              # FastAPI Python Web Backend
│   └── app/
│       ├── api/          # API route definitions
│       ├── services/     # Business logic & geospatial services
│       ├── models/       # Data schemas and Pydantic models
│       └── core/         # Core config & app settings
├── data/                 # Data directory
│   ├── raw/              # Original satellite & raw geospatial datasets
│   ├── processed/        # Standardized, processed spatial layers
│   └── demo/             # Offline cached data for presentations
├── ml/                   # Machine learning models, training scripts & SHAP pipelines
├── docs/                 # Documentation & architectural diagrams
├── README.md             # Project documentation (this file)
└── .gitignore            # Git exclusion rules
```

---

## 🚀 How to Run the Project

### 1. Starting the Backend (FastAPI)

1. Open a terminal and navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Activate the Python virtual environment:
   - **Windows**:
     ```powershell
     .\.venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux**:
     ```bash
     source .venv/bin/activate
     ```
3. Start the FastAPI development server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
4. Verify backend health:
   - Endpoint: `http://127.0.0.1:8000/api/health`

---

### 2. Starting the Frontend (Next.js)

1. Open a separate terminal and navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Start the Next.js development server:
   ```bash
   npm run dev
   ```
3. Access the application in your browser:
   - URL: `http://localhost:3000`

---

## 📌 Project Status

- **Current Stage**: Stage 1 — Project Foundation Established.
- **Backend**: Minimal FastAPI server running on port 8000.
- **Frontend**: Minimal Next.js page running on port 3000.

---

## 🛣️ Planned Development Stages

1. **Stage 1**: Foundation setup (FastAPI + Next.js + structure). *(Current)*
2. **Stage 2**: Data layer integration (geospatial data pipelines, Earth Engine / Landsat data preparation).
3. **Stage 3**: ML models for thermal hotspot detection & microclimate prediction.
4. **Stage 4**: SHAP explainability & decision support intervention simulation engine.
5. **Stage 5**: Full interactive dashboard UI integration & user workflows.
