from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.security import create_access_token, get_password_hash, verify_password
from app.models.entities import AuthProvider, User
from app.schemas.common import (
    OnboardingUpdate,
    SSOLogin,
    TokenResponse,
    UserCreate,
    UserLogin,
    UserOut,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    user = User(
        email=payload.email.lower(),
        full_name=payload.full_name,
        hashed_password=get_password_hash(payload.password),
        role=payload.role,
        auth_provider=payload.auth_provider,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, {"role": user.role.value})
    return TokenResponse(access_token=token, user=user)


@router.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not user.hashed_password or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    token = create_access_token(user.id, {"role": user.role.value})
    return TokenResponse(access_token=token, user=user)


@router.post("/sso", response_model=TokenResponse)
def sso_login(payload: SSOLogin, db: Session = Depends(get_db)):
    """Mock SSO endpoint for Google / Apple / X. Production would verify provider tokens."""
    if payload.auth_provider == AuthProvider.EMAIL:
        raise HTTPException(status_code=400, detail="Use /register or /login for email auth")

    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user:
        user = User(
            email=payload.email.lower(),
            full_name=payload.full_name,
            hashed_password=None,
            role=payload.role,
            auth_provider=payload.auth_provider,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    token = create_access_token(user.id, {"role": user.role.value})
    return TokenResponse(access_token=token, user=user)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.patch("/me/onboarding", response_model=UserOut)
def update_onboarding(
    payload: OnboardingUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(user, key, value)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
