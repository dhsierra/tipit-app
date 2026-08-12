from datetime import datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, require_owner, require_tipper
from app.core.database import get_db
from app.models.entities import Tip, TipSplit, Tipee, User, Venue
from app.schemas.common import ReportSummary, StaffPerformanceItem, TipCreate, TipOut
from app.services.tips import create_tip_transaction, serialize_tip

router = APIRouter(prefix="/tips", tags=["tips"])


@router.post("", response_model=TipOut, status_code=201)
def create_tip(
    payload: TipCreate,
    db: Session = Depends(get_db),
    tipper: User = Depends(require_tipper),
):
    tip = create_tip_transaction(
        db,
        tipper_id=tipper.id,
        venue_id=payload.venue_id,
        tipee_id=payload.tipee_id,
        amount=payload.amount,
        currency=payload.currency,
        message=payload.message,
    )
    return serialize_tip(tip)


@router.get("/history", response_model=list[TipOut])
def tip_history(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    tips = (
        db.query(Tip)
        .options(joinedload(Tip.splits), joinedload(Tip.venue), joinedload(Tip.tipee))
        .filter(Tip.tipper_id == user.id)
        .order_by(Tip.created_at.desc())
        .all()
    )
    return [serialize_tip(t) for t in tips]


@router.get("/venue/{venue_id}/history", response_model=list[TipOut])
def venue_tip_history(
    venue_id: int,
    db: Session = Depends(get_db),
    owner: User = Depends(require_owner),
):
    venue = db.query(Venue).filter(Venue.id == venue_id, Venue.owner_id == owner.id).first()
    if not venue:
        raise HTTPException(status_code=404, detail="Venue not found")
    tips = (
        db.query(Tip)
        .options(joinedload(Tip.splits), joinedload(Tip.venue), joinedload(Tip.tipee))
        .filter(Tip.venue_id == venue_id)
        .order_by(Tip.created_at.desc())
        .all()
    )
    return [serialize_tip(t) for t in tips]


@router.get("/venue/{venue_id}/reports", response_model=ReportSummary)
def venue_reports(
    venue_id: int,
    date_from: datetime = Query(...),
    date_to: datetime = Query(...),
    db: Session = Depends(get_db),
    owner: User = Depends(require_owner),
):
    venue = db.query(Venue).filter(Venue.id == venue_id, Venue.owner_id == owner.id).first()
    if not venue:
        raise HTTPException(status_code=404, detail="Venue not found")

    tips = (
        db.query(Tip)
        .filter(
            Tip.venue_id == venue_id,
            Tip.created_at >= date_from,
            Tip.created_at <= date_to,
        )
        .all()
    )
    total = sum((Decimal(str(t.amount)) for t in tips), Decimal("0.00"))

    by_tipee_rows = (
        db.query(
            Tipee.id,
            Tipee.first_name,
            Tipee.last_name,
            func.coalesce(func.sum(TipSplit.amount), 0).label("total_amount"),
            func.count(TipSplit.id).label("tip_count"),
        )
        .outerjoin(TipSplit, TipSplit.tipee_id == Tipee.id)
        .outerjoin(Tip, Tip.id == TipSplit.tip_id)
        .filter(Tipee.venue_id == venue_id)
        .filter((Tip.created_at >= date_from) | (Tip.id.is_(None)))
        .filter((Tip.created_at <= date_to) | (Tip.id.is_(None)))
        .group_by(Tipee.id, Tipee.first_name, Tipee.last_name)
        .all()
    )

    by_hour_rows = (
        db.query(
            Tipee.id,
            Tipee.first_name,
            Tipee.last_name,
            func.hour(Tip.created_at).label("hour"),
            func.coalesce(func.sum(TipSplit.amount), 0).label("total_amount"),
            func.count(TipSplit.id).label("tip_count"),
        )
        .join(TipSplit, TipSplit.tipee_id == Tipee.id)
        .join(Tip, Tip.id == TipSplit.tip_id)
        .filter(Tipee.venue_id == venue_id)
        .filter(Tip.created_at >= date_from, Tip.created_at <= date_to)
        .group_by(Tipee.id, Tipee.first_name, Tipee.last_name, func.hour(Tip.created_at))
        .order_by(Tipee.id, func.hour(Tip.created_at))
        .all()
    )

    return ReportSummary(
        total_tips=total,
        tip_count=len(tips),
        by_tipee=[
            {
                "tipee_id": row.id,
                "tipee_name": f"{row.first_name} {row.last_name}",
                "total_amount": Decimal(str(row.total_amount)),
                "tip_count": row.tip_count,
            }
            for row in by_tipee_rows
        ],
        by_hour=[
            StaffPerformanceItem(
                tipee_id=row.id,
                tipee_name=f"{row.first_name} {row.last_name}",
                hour=int(row.hour or 0),
                total_amount=Decimal(str(row.total_amount)),
                tip_count=row.tip_count,
            )
            for row in by_hour_rows
        ],
    )
