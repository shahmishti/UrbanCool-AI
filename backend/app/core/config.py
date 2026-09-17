import os
from dotenv import load_dotenv

load_dotenv()

# Application Settings
PROJECT_NAME = os.getenv("PROJECT_NAME", "UrbanCool AI API")
PORT = int(os.getenv("PORT", "8000"))
ENVIRONMENT = os.getenv("ENVIRONMENT", "development")

# Google Earth Engine Settings
GEE_PROJECT_ID = os.getenv("GEE_PROJECT_ID", "urbancool-ai-personal")

# Study Area AOI - Mumbai MVP Bounding Box
# Coordinates: [west_lon, south_lat, east_lon, north_lat]
MUMBAI_AOI_BOUNDS = [72.75, 18.88, 73.00, 19.30]
MUMBAI_STUDY_AREA_NAME = "Mumbai"
