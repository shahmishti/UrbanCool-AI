from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.earth_engine import router as earth_engine_router
from app.api.lst import router as lst_router
from app.api.indices import router as indices_router
from app.api.hotspots import router as hotspots_router
from app.api.drivers import router as drivers_router
from app.api.simulate import router as simulate_router
from app.api.interventions import router as interventions_router

app = FastAPI(
    title="UrbanCool AI API",
    description="Backend API for Urban Heat Mitigation & Cooling Strategy Platform",
    version="0.1.0"
)

# Enable CORS for local frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(earth_engine_router)
app.include_router(lst_router)
app.include_router(indices_router)
app.include_router(hotspots_router)
app.include_router(drivers_router)
app.include_router(simulate_router)
app.include_router(interventions_router)


@app.get("/")
def read_root():
    return {
        "name": "UrbanCool AI API",
        "status": "running"
    }


@app.get("/api/health")
def check_health():
    return {
        "status": "healthy"
    }
