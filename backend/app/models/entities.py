import enum
from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class UserRole(str, enum.Enum):
    TIPPER = "tipper"
    OWNER = "owner"
    ADMIN = "admin"


class AuthProvider(str, enum.Enum):
    EMAIL = "email"
    GOOGLE = "google"
    APPLE = "apple"
    X = "x"


class VenueCategory(str, enum.Enum):
    RESTAURANT = "restaurant"
    BAR = "bar"
    CAFE = "cafe"
    PARKING = "parking"
    HOTEL = "hotel"
    OTHER = "other"


class TipMode(str, enum.Enum):
    PER_PERSON = "per_person"
    PER_TEAM = "per_team"


class PayoutMethodType(str, enum.Enum):
    MERCADOPAGO = "mercadopago"
    BANK = "bank"
    CARD = "card"


class TipStatus(str, enum.Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(255))
    hashed_password: Mapped[str | None] = mapped_column(String(255), nullable=True)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.TIPPER)
    auth_provider: Mapped[AuthProvider] = mapped_column(
        Enum(AuthProvider), default=AuthProvider.EMAIL
    )
    location_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    notifications_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    neighborhood: Mapped[str | None] = mapped_column(String(255), nullable=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    onboarding_complete: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    venues: Mapped[list["Venue"]] = relationship(back_populates="owner")
    favorites: Mapped[list["FavoriteVenue"]] = relationship(back_populates="user")
    payment_methods: Mapped[list["PaymentMethod"]] = relationship(back_populates="user")
    tips_sent: Mapped[list["Tip"]] = relationship(back_populates="tipper")


class Venue(Base):
    __tablename__ = "venues"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    name: Mapped[str] = mapped_column(String(255), index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[VenueCategory] = mapped_column(Enum(VenueCategory), default=VenueCategory.OTHER)
    logo_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    address: Mapped[str] = mapped_column(String(512))
    neighborhood: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    city: Mapped[str | None] = mapped_column(String(255), nullable=True)
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    tip_mode: Mapped[TipMode] = mapped_column(Enum(TipMode), default=TipMode.PER_PERSON)
    payout_method_type: Mapped[PayoutMethodType | None] = mapped_column(
        Enum(PayoutMethodType), nullable=True
    )
    payout_account: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    owner: Mapped["User"] = relationship(back_populates="venues")
    photos: Mapped[list["VenuePhoto"]] = relationship(
        back_populates="venue", cascade="all, delete-orphan"
    )
    tipees: Mapped[list["Tipee"]] = relationship(
        back_populates="venue", cascade="all, delete-orphan"
    )
    favorites: Mapped[list["FavoriteVenue"]] = relationship(back_populates="venue")
    tips: Mapped[list["Tip"]] = relationship(back_populates="venue")


class VenuePhoto(Base):
    __tablename__ = "venue_photos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    venue_id: Mapped[int] = mapped_column(ForeignKey("venues.id"), index=True)
    url: Mapped[str] = mapped_column(String(512))
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    venue: Mapped["Venue"] = relationship(back_populates="photos")


class Tipee(Base):
    __tablename__ = "tipees"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    venue_id: Mapped[int] = mapped_column(ForeignKey("venues.id"), index=True)
    first_name: Mapped[str] = mapped_column(String(120))
    last_name: Mapped[str] = mapped_column(String(120))
    photo_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    payout_method_type: Mapped[PayoutMethodType] = mapped_column(Enum(PayoutMethodType))
    payout_account: Mapped[str] = mapped_column(String(255))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    venue: Mapped["Venue"] = relationship(back_populates="tipees")
    tips_received: Mapped[list["Tip"]] = relationship(back_populates="tipee")
    tip_splits: Mapped[list["TipSplit"]] = relationship(back_populates="tipee")


class FavoriteVenue(Base):
    __tablename__ = "favorite_venues"
    __table_args__ = (UniqueConstraint("user_id", "venue_id", name="uq_user_venue_fav"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    venue_id: Mapped[int] = mapped_column(ForeignKey("venues.id"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    user: Mapped["User"] = relationship(back_populates="favorites")
    venue: Mapped["Venue"] = relationship(back_populates="favorites")


class PaymentMethod(Base):
    __tablename__ = "payment_methods"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    method_type: Mapped[PayoutMethodType] = mapped_column(Enum(PayoutMethodType))
    label: Mapped[str] = mapped_column(String(120))
    account_ref: Mapped[str] = mapped_column(String(255))
    is_default: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    user: Mapped["User"] = relationship(back_populates="payment_methods")


class Tip(Base):
    __tablename__ = "tips"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    tipper_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    venue_id: Mapped[int] = mapped_column(ForeignKey("venues.id"), index=True)
    tipee_id: Mapped[int | None] = mapped_column(ForeignKey("tipees.id"), nullable=True, index=True)
    amount: Mapped[float] = mapped_column(Numeric(12, 2))
    currency: Mapped[str] = mapped_column(String(8), default="ARS")
    tip_mode: Mapped[TipMode] = mapped_column(Enum(TipMode))
    status: Mapped[TipStatus] = mapped_column(Enum(TipStatus), default=TipStatus.COMPLETED)
    message: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )

    tipper: Mapped["User"] = relationship(back_populates="tips_sent")
    venue: Mapped["Venue"] = relationship(back_populates="tips")
    tipee: Mapped["Tipee | None"] = relationship(back_populates="tips_received")
    splits: Mapped[list["TipSplit"]] = relationship(
        back_populates="tip", cascade="all, delete-orphan"
    )


class TipSplit(Base):
    __tablename__ = "tip_splits"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    tip_id: Mapped[int] = mapped_column(ForeignKey("tips.id"), index=True)
    tipee_id: Mapped[int] = mapped_column(ForeignKey("tipees.id"), index=True)
    amount: Mapped[float] = mapped_column(Numeric(12, 2))
    payout_method_type: Mapped[PayoutMethodType] = mapped_column(Enum(PayoutMethodType))
    payout_account: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    tip: Mapped["Tip"] = relationship(back_populates="splits")
    tipee: Mapped["Tipee"] = relationship(back_populates="tip_splits")
