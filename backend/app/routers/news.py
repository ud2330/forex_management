from fastapi import APIRouter
from app.data import make_news, make_events

router = APIRouter()


@router.get("/")
def get_news():
    return make_news()


@router.get("/events")
def get_events():
    return make_events()
