"""Centralized Character Registry, Screen Mapping, Licensing & Export routes."""

from __future__ import annotations

import json
from pathlib import Path
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from ..config import settings
from ..database import CharacterMappingOverride, User, get_db
from ..services.audit_service import record_audit
from ..services.auth_service import get_current_user, require_roles

router = APIRouter(prefix="/characters", tags=["Character Experience Engine"])


class ScreenMappingUpdate(BaseModel):
    franchise: str
    primary_characters: list[str]
    placement: str


def _load_json(filename: str):
    path = settings.character_data_dir / filename
    if not path.exists():
        raise HTTPException(status_code=404, detail=f"{filename} not generated")
    return json.loads(path.read_text(encoding="utf-8"))


@router.get("")
def list_characters(
    franchise: str | None = None,
    series: str | None = None,
    category: str | None = None,
    q: str | None = None,
    limit: int = 400,
):
    data: list[dict] = _load_json("character_inventory.json")
    if franchise and franchise != "all":
        data = [c for c in data if c["franchise"] == franchise]
    if series and series != "all":
        data = [c for c in data if series.lower() in c["series"].lower()]
    if category and category != "all":
        data = [c for c in data if category.lower() in c["category"].lower()]
    if q:
        ql = q.lower()
        data = [
            c for c in data
            if ql in c["character_name"].lower()
            or ql in c["description"].lower()
            or ql in c["series"].lower()
            or ql in c["franchise"].lower()
        ]
    return {"total": len(data), "items": data[:limit]}


@router.get("/talismans")
def list_talismans():
    return _load_json("talismans_catalogue.json")


@router.get("/mappings")
def get_mappings(db: Session = Depends(get_db)):
    base = _load_json("character_mapping.json")
    overrides = {o.screen_id: o for o in db.query(CharacterMappingOverride).all()}
    screens = []
    for s in base["screens"]:
        ov = overrides.get(s["screen_id"])
        if ov:
            screens.append({
                **s,
                "franchise": ov.franchise,
                "primary_characters": json.loads(ov.primary_characters_json),
                "placement": ov.placement,
                "customized": True,
            })
        else:
            screens.append({**s, "customized": False})
    return {**base, "screens": screens}


@router.put("/mappings/{screen_id}")
def update_screen_mapping(
    screen_id: str,
    body: ScreenMappingUpdate,
    user: User = Depends(require_roles("admin", "underwriter")),
    db: Session = Depends(get_db),
):
    ov = db.query(CharacterMappingOverride).filter(CharacterMappingOverride.screen_id == screen_id).first()
    if not ov:
        ov = CharacterMappingOverride(
            screen_id=screen_id,
            franchise=body.franchise,
            primary_characters_json=json.dumps(body.primary_characters),
            placement=body.placement,
            updated_by=user.full_name,
        )
        db.add(ov)
    else:
        ov.franchise = body.franchise
        ov.primary_characters_json = json.dumps(body.primary_characters)
        ov.placement = body.placement
        ov.updated_by = user.full_name
    db.commit()
    record_audit(db, user.id, user.full_name, "character_mapping_updated", "screen_mapping", screen_id, body.model_dump())
    return {"screen_id": screen_id, "updated": True}


@router.get("/animations")
def get_animation_registry():
    return _load_json("animation_registry.json")


@router.get("/licensing")
def get_licensing_registry():
    return _load_json("licensing_registry.json")


@router.get("/export/{artifact_name}")
def download_inventory_artifact(artifact_name: str):
    allowed = {
        "character_inventory.csv": settings.character_data_dir / "character_inventory.csv",
        "character_inventory.json": settings.character_data_dir / "character_inventory.json",
        "character_completeness_report.md": settings.character_data_dir.parent / "documentation" / "character-completeness" / "character_completeness_report.md",
    }
    path = allowed.get(artifact_name)
    if not path or not path.exists():
        raise HTTPException(status_code=404, detail="Requested character artifact not found")
    return FileResponse(path, filename=artifact_name)
