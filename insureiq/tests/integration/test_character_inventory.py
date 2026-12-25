"""Integration tests auditing character registry completeness, Ultimate forms, Talismans, and licensing honesty."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
DATA_DIR = ROOT / "character-data"


def test_nine_franchises_and_licensing_honesty():
    chars = json.loads((DATA_DIR / "character_inventory.json").read_text(encoding="utf-8"))
    franchises = {c["franchise"] for c in chars}
    expected = {
        "Tom & Jerry",
        "Ben 10",
        "Jackie Chan Adventures",
        "Marvel",
        "Mickey Mouse and Friends",
        "Pink Panther",
        "Pokémon",
        "Aladdin",
        "Sinbad: Legend of the Seven Seas",
    }
    assert franchises == expected
    assert len(chars) >= 300

    # Every record must honestly declare requires_authorized_asset / pending_asset
    for c in chars:
        assert c["licence_status"] == "requires_authorized_asset"
        assert c["availability"] == "pending_asset"
        assert c["asset_reference"].startswith("/shared-assets/licensed-characters/")


def test_ben10_ultimate_forms_separate():
    chars = json.loads((DATA_DIR / "character_inventory.json").read_text(encoding="utf-8"))
    ultimates = [c for c in chars if c["franchise"] == "Ben 10" and c.get("base_or_ultimate") == "Ultimate"]
    names = {u["character_name"] for u in ultimates}
    for req in (
        "Ultimate Swampfire",
        "Ultimate Echo Echo",
        "Ultimate Humungousaur",
        "Ultimate Spidermonkey",
        "Ultimate Big Chill",
        "Ultimate Cannonbolt",
        "Ultimate Wildmutt",
        "Ultimate Way Big",
    ):
        assert req in names


def test_jackie_chan_talismans_separate():
    talismans = json.loads((DATA_DIR / "talismans_catalogue.json").read_text(encoding="utf-8"))
    assert len(talismans) == 12
    for t in talismans:
        assert t["classification"] == "Mystical Artifact (Not a Character)"
