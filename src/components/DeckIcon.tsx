import {
  Baby,
  BatteryCharging,
  BookOpen,
  Droplets,
  Flame,
  Handshake,
  ShieldAlert,
  ThermometerSnowflake,
  type LucideIcon,
} from "lucide-react";
import type { DeckCardId, GaugeKey } from "@/lib/types";

export const CARD_ICONS: Record<DeckCardId, LucideIcon> = {
  water_12l: Droplets,
  diapers_starter: Baby,
  powerbank_10k: BatteryCharging,
  portable_toilets: ShieldAlert,
  cassette_stove: Flame,
  thermal_kit: ThermometerSnowflake,
  kids_comfort: BookOpen,
  neighbor_buddy: Handshake,
};

export const GAUGE_ICONS: Record<GaugeKey, LucideIcon> = {
  warmth: ThermometerSnowflake,
  water: Droplets,
  sanitation: ShieldAlert,
  power: BatteryCharging,
  calm: BookOpen,
};
