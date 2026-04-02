from fastapi import APIRouter
from app.data import make_strength

router = APIRouter()


@router.get("/")
def get_strength():
    return make_strength()
