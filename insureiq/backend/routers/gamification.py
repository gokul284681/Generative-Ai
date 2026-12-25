"""Gamification, Quality Missions, Achievements & Ethical Rewards routes."""

from __future__ import annotations

import json
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import LearningMission, User, get_db
from ..services.audit_service import record_audit
from ..services.auth_service import get_current_user
from ..services.event_bus import event_bus

router = APIRouter(prefix="/gamification", tags=["Gamification & Learning"])


class MissionAttemptRequest(BaseModel):
    selected_option_index: int


@router.get("/dashboard")
def gamification_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    missions = db.query(LearningMission).all()
    users = db.query(User).order_by(User.xp.desc()).all()

    badges = [
        {"id": "bdg_quality", "name": "Evidence Guardian", "character": "Bulbasaur", "principle": "Accuracy", "earned": user.xp >= 500},
        {"id": "bdg_collab", "name": "Aura Collaborator", "character": "Lucario", "principle": "Collaboration", "earned": user.xp >= 1000},
        {"id": "bdg_master", "name": "Charizard Compliance Ace", "character": "Charizard", "principle": "Compliance", "earned": user.xp >= 1400},
        {"id": "bdg_wellness", "name": "Balanced Pace", "character": "Snorlax", "principle": "Wellness & Zero-Rush", "earned": True},
    ]

    return {
        "policy_notice": "InsureIQ rewards accuracy, evidence verification, learning, and compliance — never risky underwriting or unverified speed.",
        "profile": {"id": user.id, "full_name": user.full_name, "xp": user.xp, "level": user.level, "next_level_xp": (user.level + 1) * 300},
        "badges": badges,
        "missions": [
            {
                "id": m.id,
                "title": m.title,
                "category": m.category,
                "reward_principle": m.reward_principle,
                "xp_reward": m.xp_reward,
                "assigned_character": m.assigned_character,
                "description": m.description,
                "quiz_question": m.quiz_question,
                "quiz_options": json.loads(m.quiz_options_json or "[]"),
                "completed": user.id in json.loads(m.completed_by_json or "[]"),
            }
            for m in missions
        ],
        "leaderboard": [
            {"id": u.id, "full_name": u.full_name, "role": u.role, "xp": u.xp, "level": u.level}
            for u in users
        ],
    }


@router.post("/missions/{mission_id}/complete")
def complete_mission(mission_id: str, body: MissionAttemptRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    mission = db.query(LearningMission).filter(LearningMission.id == mission_id).first()
    if not mission:
        raise HTTPException(status_code=404, detail="Learning mission not found")

    if body.selected_option_index != mission.correct_option_index:
        return {
            "passed": False,
            "message": "Not quite! Review the InsureIQ quality & governance rule and try again.",
            "xp_awarded": 0,
        }

    completed_by = json.loads(mission.completed_by_json or "[]")
    xp_awarded = 0
    if user.id not in completed_by:
        completed_by.append(user.id)
        mission.completed_by_json = json.dumps(completed_by)
        user.xp += mission.xp_reward
        user.level = max(1, (user.xp // 300) + 1)
        xp_awarded = mission.xp_reward
        db.commit()
        record_audit(db, user.id, user.full_name, "learning_mission_completed", "mission", mission.id, {"xp_awarded": xp_awarded})

    event_bus.publish_sync(
        "learning_mission_completed",
        "Pikachu",
        "celebration",
        f"Pikachu celebrates! {user.full_name} completed '{mission.title}' (+{xp_awarded} XP).",
        {"mission_id": mission.id},
    )
    return {"passed": True, "xp_awarded": xp_awarded, "total_xp": user.xp, "level": user.level}
