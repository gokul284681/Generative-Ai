export type AnimationStateId =
  | "idle"
  | "welcome"
  | "thinking"
  | "searching"
  | "processing"
  | "discovering"
  | "success"
  | "warning"
  | "error"
  | "assistance"
  | "celebration"
  | "inactive";

export interface CharacterRecord {
  character_id: string;
  character_name: string;
  franchise: string;
  series: string;
  season_or_film_appearance: string;
  category: string;
  character_type: string;
  relationships: string;
  is_main_character: boolean;
  is_recurring: boolean;
  is_antagonist: boolean;
  base_character: string;
  alternate_form: string | null;
  description: string;
  asset_reference: string;
  animation_profile: string;
  supported_animation_states: AnimationStateId[];
  assigned_modules: string[];
  assigned_screens: string[];
  event_mappings: string[];
  licence_status: "requires_authorized_asset" | "licensed";
  availability: "pending_asset" | "licensed_ready";
  asset_formats_supported: string[];
  source_references: string[];
  species?: string;
  base_or_ultimate?: "Base" | "Ultimate";
  official_abilities?: string;
  suggested_agent_representation?: string;
}

export interface ScreenMappingItem {
  screen_id: string;
  route: string;
  title: string;
  franchise: string;
  primary_characters: string[];
  placement: string;
  accent: string;
  customized?: boolean;
}

export interface CharacterReaction {
  event: string;
  character: string;
  franchise?: string;
  state: AnimationStateId;
  message: string;
  timestamp: string;
}

export interface TalismanRecord {
  talisman_id: string;
  name: string;
  zodiac_animal: string;
  power: string;
  description: string;
  associated_characters: string;
  classification: string;
  franchise: string;
  insureiq_metaphor: string;
}
