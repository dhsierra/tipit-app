from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.entities import (
    AuthProvider,
    PayoutMethodType,
    TipMode,
    TipStatus,
    UserRole,
    VenueCategory,
)


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str
    role: UserRole = UserRole.TIPPER
    auth_provider: AuthProvider = AuthProvider.EMAIL


class SSOLogin(BaseModel):
    email: EmailStr
    full_name: str
    role: UserRole = UserRole.TIPPER
    auth_provider: AuthProvider
    provider_token: str | None = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(ORMModel):
    id: int
    email: EmailStr
    full_name: str
    role: UserRole
    auth_provider: AuthProvider
    location_enabled: bool
    notifications_enabled: bool
    neighborhood: str | None
    latitude: float | None
    longitude: float | None
    onboarding_complete: bool
    created_at: datetime


class OnboardingUpdate(BaseModel):
    location_enabled: bool | None = None
    notifications_enabled: bool | None = None
    neighborhood: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    onboarding_complete: bool | None = None


class PaymentMethodCreate(BaseModel):
    method_type: PayoutMethodType
    label: str
    account_ref: str
    is_default: bool = True


class PaymentMethodOut(ORMModel):
    id: int
    method_type: PayoutMethodType
    label: str
    account_ref: str
    is_default: bool
    created_at: datetime


class VenuePhotoCreate(BaseModel):
    url: str
    sort_order: int = 0


class VenuePhotoOut(ORMModel):
    id: int
    url: str
    sort_order: int


class TipeeCreate(BaseModel):
    first_name: str
    last_name: str
    photo_url: str | None = None
    payout_method_type: PayoutMethodType
    payout_account: str


class TipeeUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    photo_url: str | None = None
    payout_method_type: PayoutMethodType | None = None
    payout_account: str | None = None
    is_active: bool | None = None


class TipeeOut(ORMModel):
    id: int
    venue_id: int
    first_name: str
    last_name: str
    photo_url: str | None
    payout_method_type: PayoutMethodType
    payout_account: str
    is_active: bool
    created_at: datetime


class VenueCreate(BaseModel):
    name: str
    description: str | None = None
    category: VenueCategory = VenueCategory.OTHER
    logo_url: str | None = None
    address: str
    neighborhood: str | None = None
    city: str | None = None
    latitude: float
    longitude: float
    tip_mode: TipMode = TipMode.PER_PERSON
    payout_method_type: PayoutMethodType | None = None
    payout_account: str | None = None
    photos: list[VenuePhotoCreate] = []
    tipees: list[TipeeCreate] = []


class VenueUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    category: VenueCategory | None = None
    logo_url: str | None = None
    address: str | None = None
    neighborhood: str | None = None
    city: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    tip_mode: TipMode | None = None
    payout_method_type: PayoutMethodType | None = None
    payout_account: str | None = None
    is_active: bool | None = None


class VenueOut(ORMModel):
    id: int
    owner_id: int
    name: str
    description: str | None
    category: VenueCategory
    logo_url: str | None
    address: str
    neighborhood: str | None
    city: str | None
    latitude: float
    longitude: float
    tip_mode: TipMode
    payout_method_type: PayoutMethodType | None
    payout_account: str | None
    is_active: bool
    created_at: datetime
    photos: list[VenuePhotoOut] = []
    tipees: list[TipeeOut] = []
    distance_km: float | None = None
    is_favorite: bool = False


class TipCreate(BaseModel):
    venue_id: int
    tipee_id: int | None = None
    amount: Decimal = Field(gt=0)
    currency: str = "ARS"
    message: str | None = None


class TipSplitOut(ORMModel):
    id: int
    tipee_id: int
    amount: Decimal
    payout_method_type: PayoutMethodType
    payout_account: str


class TipOut(ORMModel):
    id: int
    tipper_id: int
    venue_id: int
    tipee_id: int | None
    amount: Decimal
    currency: str
    tip_mode: TipMode
    status: TipStatus
    message: str | None
    created_at: datetime
    venue_name: str | None = None
    tipee_name: str | None = None
    splits: list[TipSplitOut] = []


class StaffPerformanceItem(BaseModel):
    tipee_id: int
    tipee_name: str
    hour: int
    total_amount: Decimal
    tip_count: int


class ReportSummary(BaseModel):
    total_tips: Decimal
    tip_count: int
    by_tipee: list[dict]
    by_hour: list[StaffPerformanceItem]


TokenResponse.model_rebuild()
