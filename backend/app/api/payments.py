from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.entities import PaymentMethod, User
from app.schemas.common import PaymentMethodCreate, PaymentMethodOut

router = APIRouter(prefix="/payments", tags=["payments"])


@router.get("/methods", response_model=list[PaymentMethodOut])
def list_methods(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(PaymentMethod).filter(PaymentMethod.user_id == user.id).all()


@router.post("/methods", response_model=PaymentMethodOut, status_code=201)
def add_method(
    payload: PaymentMethodCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if payload.is_default:
        for method in db.query(PaymentMethod).filter(PaymentMethod.user_id == user.id).all():
            method.is_default = False
            db.add(method)

    method = PaymentMethod(user_id=user.id, **payload.model_dump())
    db.add(method)
    db.commit()
    db.refresh(method)
    return method
