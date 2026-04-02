from fastapi import APIRouter, Query
from app.data import make_week, make_forecast

router = APIRouter()


@router.get("/weekly")
def get_weekly(base: float = Query(...)):
    week = make_week(base)
    return {
        "week": week,
        "best_day": max(week, key=lambda x: x["rate"])["day"],
        "worst_day": min(week, key=lambda x: x["rate"])["day"],
    }


@router.get("/forecast")
def get_forecast(base: float = Query(...)):
    return make_forecast(base)
