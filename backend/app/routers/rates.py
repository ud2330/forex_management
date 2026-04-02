from fastapi import APIRouter, Query
from app.data import PAIRS, make_history, get_signal

router = APIRouter()


@router.get("/pairs")
def get_pairs():
    return PAIRS


@router.get("/history")
def get_history(base: float = Query(..., description="Base rate for the pair")):
    history = make_history(base)
    signal = get_signal(history)
    return {
        "history": history,
        "signal": signal,
        "current_rate": history[-1]["rate"],
        "high_30d": max(h["rate"] for h in history),
        "low_30d": min(h["rate"] for h in history),
    }
