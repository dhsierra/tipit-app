from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.security import get_password_hash
from app.models.entities import (
    PayoutMethodType,
    TipMode,
    TipStatus,
    Tipee,
    User,
    UserRole,
    Venue,
    VenueCategory,
)
from app.services.tips import create_tip_transaction


def _make_owner_venue(db: Session, tip_mode: TipMode, staff_count: int = 3) -> tuple[User, Venue, list[Tipee]]:
    owner = User(
        email=f"owner-{tip_mode.value}-{staff_count}@test.tipit",
        full_name="Owner Test",
        hashed_password=get_password_hash("tipit123"),
        role=UserRole.OWNER,
        onboarding_complete=True,
    )
    db.add(owner)
    db.flush()

    venue = Venue(
        owner_id=owner.id,
        name=f"Venue {tip_mode.value}",
        description="Test",
        category=VenueCategory.BAR,
        address="Test 123",
        neighborhood="Palermo",
        city="Buenos Aires",
        latitude=-34.58,
        longitude=-58.42,
        tip_mode=tip_mode,
        payout_method_type=PayoutMethodType.MERCADOPAGO,
        payout_account="owner@mp.app",
    )
    db.add(venue)
    db.flush()

    tipees = []
    for i in range(staff_count):
        t = Tipee(
            venue_id=venue.id,
            first_name=f"Staff{i}",
            last_name="Test",
            payout_method_type=PayoutMethodType.MERCADOPAGO,
            payout_account=f"staff{i}@mp.app",
        )
        db.add(t)
        tipees.append(t)
    db.commit()
    for t in tipees:
        db.refresh(t)
    db.refresh(venue)
    return owner, venue, tipees


def test_team_split_equal_amounts():
    db = SessionLocal()
    try:
        tipper = User(
            email="tipper-team@test.tipit",
            full_name="Tipper",
            hashed_password=get_password_hash("tipit123"),
            role=UserRole.TIPPER,
            onboarding_complete=True,
        )
        db.add(tipper)
        db.commit()
        db.refresh(tipper)

        _, venue, tipees = _make_owner_venue(db, TipMode.PER_TEAM, 3)
        tip = create_tip_transaction(
            db,
            tipper_id=tipper.id,
            venue_id=venue.id,
            tipee_id=tipees[0].id,
            amount=Decimal("100.00"),
        )
        assert tip.status == TipStatus.COMPLETED
        assert len(tip.splits) == 3
        assert sum((Decimal(str(s.amount)) for s in tip.splits), Decimal("0")) == Decimal("100.00")
    finally:
        db.close()


def test_per_person_single_split():
    db = SessionLocal()
    try:
        tipper = User(
            email="tipper-person@test.tipit",
            full_name="Tipper",
            hashed_password=get_password_hash("tipit123"),
            role=UserRole.TIPPER,
            onboarding_complete=True,
        )
        db.add(tipper)
        db.commit()
        db.refresh(tipper)

        _, venue, tipees = _make_owner_venue(db, TipMode.PER_PERSON, 2)
        tip = create_tip_transaction(
            db,
            tipper_id=tipper.id,
            venue_id=venue.id,
            tipee_id=tipees[1].id,
            amount=Decimal("50.00"),
        )
        assert tip.tipee_id == tipees[1].id
        assert len(tip.splits) == 1
        assert Decimal(str(tip.splits[0].amount)) == Decimal("50.00")
        assert tip.splits[0].tipee_id == tipees[1].id
    finally:
        db.close()
