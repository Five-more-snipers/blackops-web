import { getSupabaseClient } from "@/lib/supabase";
import type {
  BlackopsSnapshot,
  ClassType,
  Country,
  Faction,
  FactionGroup,
  Gadget,
  GadgetView,
  Manufacturer,
  Personnel,
  PersonnelView,
  RankLevel,
  SubGroup,
  Weapon,
  WeaponView,
} from "@/types/database";

function toMap<T extends { code: string }>(rows: T[]): Map<string, T> {
  return new Map(rows.map((row) => [row.code, row]));
}

function assertNoError(
  label: string,
  error: { message: string } | null
): void {
  if (error) {
    throw new Error(`Supabase query failed (${label}): ${error.message}`);
  }
}

export async function getDashboardData(): Promise<BlackopsSnapshot> {
  const supabase = getSupabaseClient();

  const [
    countriesRes,
    factionsRes,
    classTypesRes,
    factionGroupsRes,
    subGroupsRes,
    rankLevelsRes,
    manufacturersRes,
    weaponsRes,
    gadgetsRes,
    personnelRes,
  ] = await Promise.all([
    supabase
      .from("country")
      .select("code, name, description")
      .order("code", { ascending: true }),
    supabase
      .from("faction")
      .select(
        "code, name, description, primary_color, secondary_color, tertiary_color"
      )
      .order("code", { ascending: true }),
    supabase
      .from("class_type")
      .select("code, name, description, color")
      .order("code", { ascending: true }),
    supabase
      .from("faction_group")
      .select(
        "code, name, faction_code, description, primary_color, secondary_color, tertiary_color"
      )
      .order("code", { ascending: true }),
    supabase
      .from("sub_group")
      .select(
        "code, name, group_code, description, primary_color, secondary_color, tertiary_color"
      )
      .order("code", { ascending: true }),
    supabase
      .from("rank_level")
      .select("code, name, faction_code, description")
      .order("code", { ascending: true }),
    supabase
      .from("manufacturer")
      .select("code, name, country_code, description")
      .order("code", { ascending: true }),
    supabase
      .from("weapon")
      .select("code, name, manufacturer_code, description")
      .order("code", { ascending: true }),
    supabase
      .from("gadget")
      .select("code, name, manufacturer_code, class_code, description")
      .order("code", { ascending: true }),
    supabase
      .from("personnel")
      .select(
        "code, full_name, nickname, country_code, faction_code, group_code, sub_group_code, rank_code, class_code, weapon_1_code, weapon_2_code, gadget_1_code, gadget_2_code, description, created_at"
      )
      .order("created_at", { ascending: false }),
  ]);

  assertNoError("country", countriesRes.error);
  assertNoError("faction", factionsRes.error);
  assertNoError("class_type", classTypesRes.error);
  assertNoError("faction_group", factionGroupsRes.error);
  assertNoError("sub_group", subGroupsRes.error);
  assertNoError("rank_level", rankLevelsRes.error);
  assertNoError("manufacturer", manufacturersRes.error);
  assertNoError("weapon", weaponsRes.error);
  assertNoError("gadget", gadgetsRes.error);
  assertNoError("personnel", personnelRes.error);

  const countries = countriesRes.data ?? [];
  const factions = factionsRes.data ?? [];
  const classTypes = classTypesRes.data ?? [];
  const factionGroups = factionGroupsRes.data ?? [];
  const subGroups = subGroupsRes.data ?? [];
  const rankLevels = rankLevelsRes.data ?? [];
  const manufacturers = manufacturersRes.data ?? [];
  const weapons = weaponsRes.data ?? [];
  const gadgets = gadgetsRes.data ?? [];
  const rawPersonnel = personnelRes.data ?? [];

  const countryMap = toMap(countries);
  const factionMap = toMap(factions);
  const classMap = toMap(classTypes);
  const groupMap = toMap(factionGroups);
  const subGroupMap = toMap(subGroups);
  const rankMap = toMap(rankLevels);
  const weaponMap = toMap(weapons);
  const gadgetMap = toMap(gadgets);

  const personnel: PersonnelView[] = rawPersonnel.map((p) => ({
    ...p,
    country: p.country_code ? (countryMap.get(p.country_code) ?? null) : null,
    faction: p.faction_code ? (factionMap.get(p.faction_code) ?? null) : null,
    group: p.group_code ? (groupMap.get(p.group_code) ?? null) : null,
    sub_group: p.sub_group_code
      ? (subGroupMap.get(p.sub_group_code) ?? null)
      : null,
    rank: p.rank_code ? (rankMap.get(p.rank_code) ?? null) : null,
    class_type: p.class_code ? (classMap.get(p.class_code) ?? null) : null,
    weapon_1: p.weapon_1_code
      ? (weaponMap.get(p.weapon_1_code) ?? null)
      : null,
    weapon_2: p.weapon_2_code
      ? (weaponMap.get(p.weapon_2_code) ?? null)
      : null,
    gadget_1: p.gadget_1_code
      ? (gadgetMap.get(p.gadget_1_code) ?? null)
      : null,
    gadget_2: p.gadget_2_code
      ? (gadgetMap.get(p.gadget_2_code) ?? null)
      : null,
  }));

  return {
    countries,
    factions,
    classTypes,
    factionGroups,
    subGroups,
    rankLevels,
    manufacturers,
    weapons,
    gadgets,
    personnel,
  };
}

export async function getPersonnelPageData(): Promise<{
  personnel: PersonnelView[];
  countries: Country[];
  factions: Faction[];
  factionGroups: FactionGroup[];
  subGroups: SubGroup[];
  rankLevels: RankLevel[];
  classTypes: ClassType[];
  weapons: Weapon[];
  gadgets: Gadget[];
}> {
  const supabase = getSupabaseClient();

  const [
    personnelRes,
    countriesRes,
    factionsRes,
    factionGroupsRes,
    subGroupsRes,
    rankLevelsRes,
    classTypesRes,
    weaponsRes,
    gadgetsRes,
  ] = await Promise.all([
    supabase
      .from("personnel")
      .select(
        "code, full_name, nickname, country_code, faction_code, group_code, sub_group_code, rank_code, class_code, weapon_1_code, weapon_2_code, gadget_1_code, gadget_2_code, description, created_at"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("country")
      .select("code, name, description")
      .order("code", { ascending: true }),
    supabase
      .from("faction")
      .select(
        "code, name, description, primary_color, secondary_color, tertiary_color"
      )
      .order("code", { ascending: true }),
    supabase
      .from("faction_group")
      .select(
        "code, name, faction_code, description, primary_color, secondary_color, tertiary_color"
      )
      .order("code", { ascending: true }),
    supabase
      .from("sub_group")
      .select(
        "code, name, group_code, description, primary_color, secondary_color, tertiary_color"
      )
      .order("code", { ascending: true }),
    supabase
      .from("rank_level")
      .select("code, name, faction_code, description")
      .order("code", { ascending: true }),
    supabase
      .from("class_type")
      .select("code, name, description, color")
      .order("code", { ascending: true }),
    supabase
      .from("weapon")
      .select("code, name, manufacturer_code, description")
      .order("code", { ascending: true }),
    supabase
      .from("gadget")
      .select("code, name, manufacturer_code, class_code, description")
      .order("code", { ascending: true }),
  ]);

  assertNoError("personnel", personnelRes.error);
  assertNoError("country", countriesRes.error);
  assertNoError("faction", factionsRes.error);
  assertNoError("faction_group", factionGroupsRes.error);
  assertNoError("sub_group", subGroupsRes.error);
  assertNoError("rank_level", rankLevelsRes.error);
  assertNoError("class_type", classTypesRes.error);
  assertNoError("weapon", weaponsRes.error);
  assertNoError("gadget", gadgetsRes.error);

  const countries = countriesRes.data ?? [];
  const factions = factionsRes.data ?? [];
  const factionGroups = factionGroupsRes.data ?? [];
  const subGroups = subGroupsRes.data ?? [];
  const rankLevels = rankLevelsRes.data ?? [];
  const classTypes = classTypesRes.data ?? [];
  const weapons = weaponsRes.data ?? [];
  const gadgets = gadgetsRes.data ?? [];
  const rawPersonnel: Personnel[] = personnelRes.data ?? [];

  const countryMap = toMap(countries);
  const factionMap = toMap(factions);
  const groupMap = toMap(factionGroups);
  const subGroupMap = toMap(subGroups);
  const rankMap = toMap(rankLevels);
  const classMap = toMap(classTypes);
  const weaponMap = toMap(weapons);
  const gadgetMap = toMap(gadgets);

  const personnel: PersonnelView[] = rawPersonnel.map((p) => ({
    ...p,
    country: p.country_code ? (countryMap.get(p.country_code) ?? null) : null,
    faction: p.faction_code ? (factionMap.get(p.faction_code) ?? null) : null,
    group: p.group_code ? (groupMap.get(p.group_code) ?? null) : null,
    sub_group: p.sub_group_code
      ? (subGroupMap.get(p.sub_group_code) ?? null)
      : null,
    rank: p.rank_code ? (rankMap.get(p.rank_code) ?? null) : null,
    class_type: p.class_code ? (classMap.get(p.class_code) ?? null) : null,
    weapon_1: p.weapon_1_code
      ? (weaponMap.get(p.weapon_1_code) ?? null)
      : null,
    weapon_2: p.weapon_2_code
      ? (weaponMap.get(p.weapon_2_code) ?? null)
      : null,
    gadget_1: p.gadget_1_code
      ? (gadgetMap.get(p.gadget_1_code) ?? null)
      : null,
    gadget_2: p.gadget_2_code
      ? (gadgetMap.get(p.gadget_2_code) ?? null)
      : null,
  }));

  return {
    personnel,
    countries,
    factions,
    factionGroups,
    subGroups,
    rankLevels,
    classTypes,
    weapons,
    gadgets,
  };
}

export async function getArsenalPageData(): Promise<{
  weapons: WeaponView[];
  gadgets: GadgetView[];
  manufacturers: Manufacturer[];
  countries: Country[];
  classTypes: ClassType[];
}> {
  const supabase = getSupabaseClient();

  const [weaponsRes, gadgetsRes, manufacturersRes, countriesRes, classTypesRes] =
    await Promise.all([
      supabase
        .from("weapon")
        .select("code, name, manufacturer_code, description")
        .order("code", { ascending: true }),
      supabase
        .from("gadget")
        .select("code, name, manufacturer_code, class_code, description")
        .order("code", { ascending: true }),
      supabase
        .from("manufacturer")
        .select("code, name, country_code, description")
        .order("code", { ascending: true }),
      supabase
        .from("country")
        .select("code, name, description")
        .order("code", { ascending: true }),
      supabase
        .from("class_type")
        .select("code, name, description, color")
        .order("code", { ascending: true }),
    ]);

  assertNoError("weapon", weaponsRes.error);
  assertNoError("gadget", gadgetsRes.error);
  assertNoError("manufacturer", manufacturersRes.error);
  assertNoError("country", countriesRes.error);
  assertNoError("class_type", classTypesRes.error);

  const manufacturers = manufacturersRes.data ?? [];
  const countries = countriesRes.data ?? [];
  const classTypes = classTypesRes.data ?? [];

  const manufacturerMap = toMap(manufacturers);
  const classMap = toMap(classTypes);

  const weapons: WeaponView[] = (weaponsRes.data ?? []).map((w) => ({
    ...w,
    manufacturer: w.manufacturer_code
      ? (manufacturerMap.get(w.manufacturer_code) ?? null)
      : null,
  }));

  const gadgets: GadgetView[] = (gadgetsRes.data ?? []).map((g) => ({
    ...g,
    manufacturer: g.manufacturer_code
      ? (manufacturerMap.get(g.manufacturer_code) ?? null)
      : null,
    class_type: g.class_code ? (classMap.get(g.class_code) ?? null) : null,
  }));

  return {
    weapons,
    gadgets,
    manufacturers,
    countries,
    classTypes,
  };
}

export async function getFactionsPageData(): Promise<{
  factions: Faction[];
  factionGroups: FactionGroup[];
  subGroups: SubGroup[];
  rankLevels: RankLevel[];
  classTypes: ClassType[];
  personnelRefs: Array<{
    code: string;
    full_name: string;
    nickname: string | null;
    faction_code: string | null;
    group_code: string | null;
    sub_group_code: string | null;
    class_code: string | null;
  }>;
}> {
  const supabase = getSupabaseClient();

  const [
    factionsRes,
    factionGroupsRes,
    subGroupsRes,
    rankLevelsRes,
    classTypesRes,
    personnelRes,
  ] = await Promise.all([
    supabase
      .from("faction")
      .select(
        "code, name, description, primary_color, secondary_color, tertiary_color"
      )
      .order("code", { ascending: true }),
    supabase
      .from("faction_group")
      .select(
        "code, name, faction_code, description, primary_color, secondary_color, tertiary_color"
      )
      .order("code", { ascending: true }),
    supabase
      .from("sub_group")
      .select(
        "code, name, group_code, description, primary_color, secondary_color, tertiary_color"
      )
      .order("code", { ascending: true }),
    supabase
      .from("rank_level")
      .select("code, name, faction_code, description")
      .order("code", { ascending: true }),
    supabase
      .from("class_type")
      .select("code, name, description, color")
      .order("code", { ascending: true }),
    supabase
      .from("personnel")
      .select(
        "code, full_name, nickname, faction_code, group_code, sub_group_code, class_code"
      )
      .order("full_name", { ascending: true }),
  ]);

  assertNoError("faction", factionsRes.error);
  assertNoError("faction_group", factionGroupsRes.error);
  assertNoError("sub_group", subGroupsRes.error);
  assertNoError("rank_level", rankLevelsRes.error);
  assertNoError("class_type", classTypesRes.error);
  assertNoError("personnel", personnelRes.error);

  return {
    factions: factionsRes.data ?? [],
    factionGroups: factionGroupsRes.data ?? [],
    subGroups: subGroupsRes.data ?? [],
    rankLevels: rankLevelsRes.data ?? [],
    classTypes: classTypesRes.data ?? [],
    personnelRefs: personnelRes.data ?? [],
  };
}

export async function getReferencePageData(): Promise<{
  countries: Country[];
  classTypes: ClassType[];
  manufacturers: Manufacturer[];
  factions: Faction[];
  factionGroups: FactionGroup[];
  subGroups: SubGroup[];
  rankLevels: RankLevel[];
}> {
  const supabase = getSupabaseClient();

  const [
    countriesRes,
    classTypesRes,
    manufacturersRes,
    factionsRes,
    factionGroupsRes,
    subGroupsRes,
    rankLevelsRes,
  ] = await Promise.all([
    supabase
      .from("country")
      .select("code, name, description")
      .order("code", { ascending: true }),
    supabase
      .from("class_type")
      .select("code, name, description, color")
      .order("code", { ascending: true }),
    supabase
      .from("manufacturer")
      .select("code, name, country_code, description")
      .order("code", { ascending: true }),
    supabase
      .from("faction")
      .select(
        "code, name, description, primary_color, secondary_color, tertiary_color"
      )
      .order("code", { ascending: true }),
    supabase
      .from("faction_group")
      .select(
        "code, name, faction_code, description, primary_color, secondary_color, tertiary_color"
      )
      .order("code", { ascending: true }),
    supabase
      .from("sub_group")
      .select(
        "code, name, group_code, description, primary_color, secondary_color, tertiary_color"
      )
      .order("code", { ascending: true }),
    supabase
      .from("rank_level")
      .select("code, name, faction_code, description")
      .order("code", { ascending: true }),
  ]);

  assertNoError("country", countriesRes.error);
  assertNoError("class_type", classTypesRes.error);
  assertNoError("manufacturer", manufacturersRes.error);
  assertNoError("faction", factionsRes.error);
  assertNoError("faction_group", factionGroupsRes.error);
  assertNoError("sub_group", subGroupsRes.error);
  assertNoError("rank_level", rankLevelsRes.error);

  return {
    countries: countriesRes.data ?? [],
    classTypes: classTypesRes.data ?? [],
    manufacturers: manufacturersRes.data ?? [],
    factions: factionsRes.data ?? [],
    factionGroups: factionGroupsRes.data ?? [],
    subGroups: subGroupsRes.data ?? [],
    rankLevels: rankLevelsRes.data ?? [],
  };
}
