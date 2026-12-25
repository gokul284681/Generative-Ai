from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy.orm import Session

from packages.core.config import settings
from packages.core.exceptions import AuthenticationError
from packages.core.security import (
    create_access_token,
    current_tenant_id,
    current_user_id,
    current_user_role,
    decode_access_token,
)
from packages.db.models import User
from packages.db.repositories.tenant_repo import TenantRepository
from packages.db.session import get_db

router = APIRouter(prefix="/v1", tags=["Authentication"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/v1/auth/token")


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    tenant_id: str
    role_id: str
    user_name: str


class UserProfileResponse(BaseModel):
    user_id: str
    email: str
    full_name: str
    tenant_id: str
    role_id: str


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    try:
        payload = decode_access_token(token)
        user_id = payload.get("sub")
        tenant_id = payload.get("tenant_id")
        if not user_id or not tenant_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload",
            )
    except AuthenticationError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
        )

    user = db.query(User).filter(User.id == user_id, User.tenant_id == tenant_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    # Set context variables for the current request
    current_user_id.set(user.id)
    current_tenant_id.set(user.tenant_id)
    current_user_role.set(user.role_id)
    return user


@router.post("/auth/token", response_model=TokenResponse)
def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    repo = TenantRepository(db)
    try:
        user = repo.authenticate_user(email=form_data.username, plain_password=form_data.password)
    except AuthenticationError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(
        data={"sub": user.id, "tenant_id": user.tenant_id, "role_id": user.role_id}
    )
    return TokenResponse(
        access_token=token,
        tenant_id=user.tenant_id,
        role_id=user.role_id,
        user_name=user.full_name,
    )


@router.get("/me", response_model=UserProfileResponse)
def get_my_profile(current_user: User = Depends(get_current_user)):
    return UserProfileResponse(
        user_id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        tenant_id=current_user.tenant_id,
        role_id=current_user.role_id,
    )


class DemoLoginRequest(BaseModel):
    persona: str  # priya, raj, sam, dana, admin
    tenant_id: str = "tenant-1"


@router.post("/auth/demo-switch", response_model=TokenResponse)
def demo_switch_user(req: DemoLoginRequest, db: Session = Depends(get_db)):
    """Development/Demo role switcher for fast evaluation."""
    if not settings.ENABLE_DEMO_LOGIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo login is disabled in this environment",
        )

    email_map = {
        "admin": "admin@insureiq.local",
        "priya": "priya@insureiq.local" if req.tenant_id == "tenant-1" else "priya2@insureiq.local",
        "raj": "raj@insureiq.local" if req.tenant_id == "tenant-1" else "raj2@insureiq.local",
        "sam": "sam@insureiq.local",
        "dana": "dana@insureiq.local",
    }
    email = email_map.get(req.persona.lower())
    if not email:
        raise HTTPException(status_code=400, detail=f"Unknown demo persona: {req.persona}")

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(
            status_code=404, detail=f"Demo user {email} not found. Please run seed script."
        )

    token = create_access_token(
        data={"sub": user.id, "tenant_id": user.tenant_id, "role_id": user.role_id}
    )
    return TokenResponse(
        access_token=token,
        tenant_id=user.tenant_id,
        role_id=user.role_id,
        user_name=user.full_name,
    )
