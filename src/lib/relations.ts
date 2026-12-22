import type {
  ClassType,
  FactionGroup,
  Gadget,
  RankLevel,
  SubGroup,
} from "@/types/database";

export function isUniversalGadgetClass(
  classType: { code: string; name: string } | null | undefined
): boolean {
  if (!classType) return false;
  return (
    classType.code.trim().toUpperCase() === "C006" ||
    classType.name.trim().toLowerCase() === "commando"
  );
}

export function getValidGroupsForFaction(
  groups: FactionGroup[],
  factionCode: string | null | undefined
): FactionGroup[] {
  if (!factionCode) return [];
  return groups.filter((g) => g.faction_code === factionCode);
}

export function getValidSubGroupsForGroup(
  subGroups: SubGroup[],
  groupCode: string | null | undefined
): SubGroup[] {
  if (!groupCode) return [];
  return subGroups.filter((sg) => sg.group_code === groupCode);
}

export function getValidRanksForFaction(
  ranks: RankLevel[],
  factionCode: string | null | undefined
): RankLevel[] {
  if (!factionCode) return [];
  return ranks.filter((r) => !r.faction_code || r.faction_code === factionCode);
}

export function getValidGadgetsForClass(
  gadgets: Gadget[],
  classTypes: ClassType[],
  classCode: string | null | undefined
): Gadget[] {
  if (!classCode) return [];
  const selectedClass = classTypes.find((c) => c.code === classCode) ?? null;
  if (isUniversalGadgetClass(selectedClass)) {
    return gadgets;
  }
  return gadgets.filter((g) => !g.class_code || g.class_code === classCode);
}

export function isGadgetValidForClass(
  gadget: Gadget | null | undefined,
  classTypes: ClassType[],
  classCode: string | null | undefined
): boolean {
  if (!gadget) return true;
  if (!classCode) return false;
  const selectedClass = classTypes.find((c) => c.code === classCode) ?? null;
  if (isUniversalGadgetClass(selectedClass)) {
    return true;
  }
  return !gadget.class_code || gadget.class_code === classCode;
}
