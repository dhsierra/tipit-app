from decimal import Decimal, ROUND_HALF_UP

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.entities import Tip, TipMode, TipSplit, TipStatus, Venue


def create_tip_transaction(
    db: Session,
    *,
    tipper_id: int,
    venue_id: int,
    tipee_id: int | None,
    amount: Decimal,
    currency: str = "ARS",
    message: str | None = None,
) -> Tip:
    venue = (
        db.query(Venue)
        .options(joinedload(Venue.tipees))
        .filter(Venue.id == venue_id, Venue.is_active.is_(True))
        .first()
    )
    if not venue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Venue not found")

    active_tipees = [t for t in venue.tipees if t.is_active]
    if not active_tipees:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Venue has no active staff to receive tips",
        )

    tip = Tip(
        tipper_id=tipper_id,
        venue_id=venue.id,
        tipee_id=tipee_id,
        amount=amount,
        currency=currency,
        tip_mode=venue.tip_mode,
        status=TipStatus.COMPLETED,
        message=message,
    )
    db.add(tip)
    db.flush()

    if venue.tip_mode == TipMode.PER_PERSON:
        if tipee_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="tipee_id is required for per-person tip mode",
            )
        tipee = next((t for t in active_tipees if t.id == tipee_id), None)
        if not tipee:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tipee not found")
        db.add(
            TipSplit(
                tip_id=tip.id,
                tipee_id=tipee.id,
                amount=amount,
                payout_method_type=tipee.payout_method_type,
                payout_account=tipee.payout_account,
            )
        )
    else:
        # Team mode: split equally among all active tipees immediately.
        share = (amount / Decimal(len(active_tipees))).quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        )
        allocated = Decimal("0.00")
        for index, tipee in enumerate(active_tipees):
            split_amount = share
            if index == len(active_tipees) - 1:
                split_amount = amount - allocated
            allocated += split_amount
            db.add(
                TipSplit(
                    tip_id=tip.id,
                    tipee_id=tipee.id,
                    amount=split_amount,
                    payout_method_type=tipee.payout_method_type,
                    payout_account=tipee.payout_account,
                )
            )
        # Keep optional selected tipee as the "trigger" person for UX.
        if tipee_id is not None:
            tip.tipee_id = tipee_id

    db.commit()
    db.refresh(tip)
    return (
        db.query(Tip)
        .options(joinedload(Tip.splits), joinedload(Tip.venue), joinedload(Tip.tipee))
        .filter(Tip.id == tip.id)
        .first()
    )


def serialize_tip(tip: Tip) -> dict:
    tipee_name = None
    if tip.tipee:
        tipee_name = f"{tip.tipee.first_name} {tip.tipee.last_name}"
    return {
        "id": tip.id,
        "tipper_id": tip.tipper_id,
        "venue_id": tip.venue_id,
        "tipee_id": tip.tipee_id,
        "amount": tip.amount,
        "currency": tip.currency,
        "tip_mode": tip.tip_mode,
        "status": tip.status,
        "message": tip.message,
        "created_at": tip.created_at,
        "venue_name": tip.venue.name if tip.venue else None,
        "tipee_name": tipee_name,
        "splits": tip.splits,
    }
