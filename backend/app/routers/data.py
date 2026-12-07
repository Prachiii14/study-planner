"""Save and load one planner per logged-in user."""
import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import config
from ..database import get_db
from ..deps import get_current_user
from ..models import User, UserData
from ..schemas import DataIn

router = APIRouter(prefix="/data", tags=["data"])


@router.get("")
def read_data(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.get(UserData, user.id)
    if row is None:
        return {"data": None}
    try:
        return {"data": json.loads(row.content)}
    except ValueError:
        return {"data": None}


@router.put("")
def write_data(body: DataIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(body.data.get("subjects"), list):
        raise HTTPException(422, "The saved data is not in the expected shape.")
    content = json.dumps(body.data, separators=(",", ":"))
    if len(content.encode()) > config.MAX_DATA_BYTES:
        raise HTTPException(413, "Your planner is too big to save online.")
    row = db.get(UserData, user.id)
    if row is None:
        db.add(UserData(user_id=user.id, content=content))
    else:
        row.content = content
    db.commit()
    return {"ok": True}