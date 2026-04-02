from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import rates, timing, calculator, strength, news

app = FastAPI(title="Forex Intelligence Suite API", version="1.0.0")

# Allow requests from the React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(rates.router,      prefix="/api/rates",      tags=["Rates"])
app.include_router(timing.router,     prefix="/api/timing",     tags=["Timing"])
app.include_router(calculator.router, prefix="/api/calculator", tags=["Calculator"])
app.include_router(strength.router,   prefix="/api/strength",   tags=["Strength"])
app.include_router(news.router,       prefix="/api/news",       tags=["News"])


@app.get("/")
def root():
    return {"status": "ok", "message": "Forex Intelligence Suite API is running"}
