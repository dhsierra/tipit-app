from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, require_owner
from app.core.database import get_db
from app.models.entities import FavoriteVenue, Tipee, User, Venue, VenuePhoto
from app.schemas.common import (
    TipeeCreate,
    TipeeOut,
    TipeeUpdate,
    VenueCreate,
    VenueOut,
    VenueUpdate,
)
from app.services.geo import haversine_km

router = APIRouter(prefix="/venues", tags=["venues"])


def _venue_to_out(
    venue: Venue,
    *,
    user: User | None = None,
    favorite_ids: set[int] | None = None,
) -> VenueOut:
    distance = None
    if user and user.latitude is not None and user.longitude is not None:
        distance = round(
            haversine_km(user.latitude, user.longitude, venue.latitude, venue.longitude),
            2,
        )
    out = VenueOut.model_validate(venue)
    out.distance_km = distance
    if favorite_ids is not None:
        out.is_favorite = venue.id in favorite_ids
    return out


@router.get("", response_model=list[VenueOut])
def list_venues(
    category: str | None = None,
    neighborhood: str | None = None,
    nearby: bool = Query(False),
    favorites_only: bool = Query(False),
    radius_km: float = Query(5.0, ge=0.1, le=50),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = (
        db.query(Venue)
        .options(joinedload(Venue.photos), joinedload(Venue.tipees))
        .filter(Venue.is_active.is_(True))
    )
    if category:
        query = query.filter(Venue.category == category)
    if neighborhood:
        query = query.filter(Venue.neighborhood == neighborhood)

    favorite_ids = {
        f.venue_id for f in db.query(FavoriteVenue).filter(FavoriteVenue.user_id == user.id).all()
    }

    venues = query.all()
    if favorites_only:
        venues = [v for v in venues if v.id in favorite_ids]

    results = [_venue_to_out(v, user=user, favorite_ids=favorite_ids) for v in venues]

    if nearby:
        if user.latitude is None or user.longitude is None:
            return []
        results = [v for v in results if v.distance_km is not None and v.distance_km <= radius_km]
        results.sort(key=lambda v: v.distance_km or 999)

    # Favorites first unless nearby sorting already applied.
    if not nearby:
        results.sort(key=lambda v: (not v.is_favorite, v.name.lower()))

    return results


@router.get("/owner/mine", response_model=list[VenueOut])
def my_venues(db: Session = Depends(get_db), owner: User = Depends(require_owner)):
    venues = (
        db.query(Venue)
        .options(joinedload(Venue.photos), joinedload(Venue.tipees))
        .filter(Venue.owner_id == owner.id)
        .all()
    )
    return [_venue_to_out(v, user=owner) for v in venues]


@router.get("/{venue_id}", response_model=VenueOut)
def get_venue(venue_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    venue = (
        db.query(Venue)
        .options(joinedload(Venue.photos), joinedload(Venue.tipees))
        .filter(Venue.id == venue_id)
        .first()
    )
    if not venue:
        raise HTTPException(status_code=404, detail="Venue not found")
    favorite_ids = {
        f.venue_id for f in db.query(FavoriteVenue).filter(FavoriteVenue.user_id == user.id).all()
    }
    return _venue_to_out(venue, user=user, favorite_ids=favorite_ids)


@router.post("", response_model=VenueOut, status_code=status.HTTP_201_CREATED)
def create_venue(
    payload: VenueCreate,
    db: Session = Depends(get_db),
    owner: User = Depends(require_owner),
):
    venue = Venue(
        owner_id=owner.id,
        name=payload.name,
        description=payload.description,
        category=payload.category,
        logo_url=payload.logo_url,
        address=payload.address,
        neighborhood=payload.neighborhood,
        city=payload.city,
        latitude=payload.latitude,
        longitude=payload.longitude,
        tip_mode=payload.tip_mode,
        payout_method_type=payload.payout_method_type,
        payout_account=payload.payout_account,
    )
    db.add(venue)
    db.flush()

    for photo in payload.photos:
        db.add(VenuePhoto(venue_id=venue.id, url=photo.url, sort_order=photo.sort_order))
    for tipee in payload.tipees:
        db.add(
            Tipee(
                venue_id=venue.id,
                first_name=tipee.first_name,
                last_name=tipee.last_name,
                photo_url=tipee.photo_url,
                payout_method_type=tipee.payout_method_type,
                payout_account=tipee.payout_account,
            )
        )

    db.commit()
    return get_venue(venue.id, db, owner)


@router.patch("/{venue_id}", response_model=VenueOut)
def update_venue(
    venue_id: int,
    payload: VenueUpdate,
    db: Session = Depends(get_db),
    owner: User = Depends(require_owner),
):
    venue = db.query(Venue).filter(Venue.id == venue_id, Venue.owner_id == owner.id).first()
    if not venue:
        raise HTTPException(status_code=404, detail="Venue not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(venue, key, value)
    db.add(venue)
    db.commit()
    return get_venue(venue_id, db, owner)


@router.post("/{venue_id}/favorites", response_model=VenueOut)
def add_favorite(
    venue_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    venue = db.get(Venue, venue_id)
    if not venue:
        raise HTTPException(status_code=404, detail="Venue not found")
    existing = (
        db.query(FavoriteVenue)
        .filter(FavoriteVenue.user_id == user.id, FavoriteVenue.venue_id == venue_id)
        .first()
    )
    if not existing:
        db.add(FavoriteVenue(user_id=user.id, venue_id=venue_id))
        db.commit()
    return get_venue(venue_id, db, user)


@router.delete("/{venue_id}/favorites", status_code=status.HTTP_204_NO_CONTENT)
def remove_favorite(
    venue_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    fav = (
        db.query(FavoriteVenue)
        .filter(FavoriteVenue.user_id == user.id, FavoriteVenue.venue_id == venue_id)
        .first()
    )
    if fav:
        db.delete(fav)
        db.commit()


@router.post("/{venue_id}/tipees", response_model=TipeeOut, status_code=201)
def add_tipee(
    venue_id: int,
    payload: TipeeCreate,
    db: Session = Depends(get_db),
    owner: User = Depends(require_owner),
):
    venue = db.query(Venue).filter(Venue.id == venue_id, Venue.owner_id == owner.id).first()
    if not venue:
        raise HTTPException(status_code=404, detail="Venue not found")
    tipee = Tipee(venue_id=venue_id, **payload.model_dump())
    db.add(tipee)
    db.commit()
    db.refresh(tipee)
    return tipee


@router.patch("/{venue_id}/tipees/{tipee_id}", response_model=TipeeOut)
def update_tipee(
    venue_id: int,
    tipee_id: int,
    payload: TipeeUpdate,
    db: Session = Depends(get_db),
    owner: User = Depends(require_owner),
):
    venue = db.query(Venue).filter(Venue.id == venue_id, Venue.owner_id == owner.id).first()
    if not venue:
        raise HTTPException(status_code=404, detail="Venue not found")
    tipee = db.query(Tipee).filter(Tipee.id == tipee_id, Tipee.venue_id == venue_id).first()
    if not tipee:
        raise HTTPException(status_code=404, detail="Tipee not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(tipee, key, value)
    db.add(tipee)
    db.commit()
    db.refresh(tipee)
    return tipee
