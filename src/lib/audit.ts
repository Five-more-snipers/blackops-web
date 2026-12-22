import { isGadgetValidForClass } from "@/lib/relations";
import type { BlackopsSnapshot } from "@/types/database";

export type AuditTableKey =
  | "personnel"
  | "faction"
  | "faction_group"
  | "sub_group"
  | "rank_level"
  | "class_type"
  | "manufacturer"
  | "weapon"
  | "gadget"
  | "country";

export type AuditSeverity = "high" | "medium";
export type AuditCategory = "description" | "relation" | "loadout" | "mismatch";

export interface AuditGap {
  field: string;
  label: string;
  category: AuditCategory;
  severity: AuditSeverity;
}

export interface AuditRecordItem {
  table: AuditTableKey;
  tableLabel: string;
  code: string;
  name: string;
  severity: AuditSeverity;
  gaps: AuditGap[];
  sourceHref: string;
}

export interface TableAuditSummary {
  table: AuditTableKey;
  label: string;
  total: number;
  incompleteCount: number;
  highCount: number;
  mediumCount: number;
  completenessPercent: number;
}

export interface AuditReport {
  items: AuditRecordItem[];
  tableSummaries: TableAuditSummary[];
  overall: {
    totalRecords: number;
    completeRecords: number;
    incompleteRecords: number;
    highCount: number;
    mediumCount: number;
    completenessPercent: number;
  };
}

const PLACEHOLDER_RE = /^(deskripsi(\s+\w+)?|placeholder|tbd|todo|n\/a|-)$/i;

function checkDescription(desc: string | null | undefined): AuditGap | null {
  if (!desc || desc.trim() === "") {
    return {
      field: "description",
      label: "Missing description",
      category: "description",
      severity: "high",
    };
  }
  if (PLACEHOLDER_RE.test(desc.trim())) {
    return {
      field: "description",
      label: "Placeholder description",
      category: "description",
      severity: "high",
    };
  }
  return null;
}

function makeItem(
  table: AuditTableKey,
  tableLabel: string,
  code: string,
  name: string,
  gaps: AuditGap[],
  sourceHref: string
): AuditRecordItem | null {
  if (gaps.length === 0) return null;
  const severity: AuditSeverity = gaps.some((g) => g.severity === "high")
    ? "high"
    : "medium";
  return {
    table,
    tableLabel,
    code,
    name,
    severity,
    gaps,
    sourceHref,
  };
}

function summarizeTable(
  table: AuditTableKey,
  label: string,
  total: number,
  items: AuditRecordItem[]
): TableAuditSummary {
  const highCount = items.filter((i) => i.severity === "high").length;
  const mediumCount = items.filter((i) => i.severity === "medium").length;
  const incompleteCount = items.length;
  const complete = Math.max(0, total - incompleteCount);
  const completenessPercent =
    total === 0 ? 100 : Math.round((complete / total) * 100);

  return {
    table,
    label,
    total,
    incompleteCount,
    highCount,
    mediumCount,
    completenessPercent,
  };
}

export function auditBlackopsData(snapshot: BlackopsSnapshot): AuditReport {
  const tableBuckets: Array<{
    table: AuditTableKey;
    label: string;
    total: number;
    items: AuditRecordItem[];
  }> = [];

  const groupMap = new Map(snapshot.factionGroups.map((g) => [g.code, g]));
  const subGroupMap = new Map(snapshot.subGroups.map((sg) => [sg.code, sg]));
  const rankMap = new Map(snapshot.rankLevels.map((r) => [r.code, r]));
  const gadgetMap = new Map(snapshot.gadgets.map((g) => [g.code, g]));

  // 1. Personnel
  const personnelItems: AuditRecordItem[] = [];
  for (const p of snapshot.personnel) {
    const gaps: AuditGap[] = [];
    const descGap = checkDescription(p.description);
    if (descGap) gaps.push(descGap);

    if (!p.nickname || p.nickname.trim() === "") {
      gaps.push({
        field: "nickname",
        label: "Missing nickname",
        category: "relation",
        severity: "medium",
      });
    }
    if (!p.country_code) {
      gaps.push({
        field: "country_code",
        label: "Missing country",
        category: "relation",
        severity: "high",
      });
    }
    if (!p.faction_code) {
      gaps.push({
        field: "faction_code",
        label: "Missing faction",
        category: "relation",
        severity: "high",
      });
    }
    if (!p.group_code) {
      gaps.push({
        field: "group_code",
        label: "Missing group",
        category: "relation",
        severity: "high",
      });
    }
    if (!p.sub_group_code) {
      gaps.push({
        field: "sub_group_code",
        label: "Missing sub-group",
        category: "relation",
        severity: "high",
      });
    }
    if (!p.rank_code) {
      gaps.push({
        field: "rank_code",
        label: "Missing rank",
        category: "relation",
        severity: "high",
      });
    }
    if (!p.class_code) {
      gaps.push({
        field: "class_code",
        label: "Missing class",
        category: "relation",
        severity: "high",
      });
    }

    if (!p.weapon_1_code && !p.weapon_2_code) {
      gaps.push({
        field: "weapon_1_code",
        label: "No weapons assigned",
        category: "loadout",
        severity: "high",
      });
    } else if (!p.weapon_1_code) {
      gaps.push({
        field: "weapon_1_code",
        label: "Missing primary weapon",
        category: "loadout",
        severity: "high",
      });
    } else if (!p.weapon_2_code) {
      gaps.push({
        field: "weapon_2_code",
        label: "Empty secondary weapon",
        category: "loadout",
        severity: "medium",
      });
    }

    if (!p.gadget_1_code && !p.gadget_2_code) {
      gaps.push({
        field: "gadget_1_code",
        label: "No gadgets assigned",
        category: "loadout",
        severity: "high",
      });
    } else if (!p.gadget_1_code) {
      gaps.push({
        field: "gadget_1_code",
        label: "Missing gadget 1",
        category: "loadout",
        severity: "high",
      });
    } else if (!p.gadget_2_code) {
      gaps.push({
        field: "gadget_2_code",
        label: "Empty gadget 2",
        category: "loadout",
        severity: "medium",
      });
    }

    // Cascading relational mismatch checks
    if (p.group_code) {
      const grp = groupMap.get(p.group_code);
      if (!p.faction_code || !grp || grp.faction_code !== p.faction_code) {
        gaps.push({
          field: "group_mismatch",
          label: "Group does not match Faction",
          category: "mismatch",
          severity: "high",
        });
      }
    }
    if (p.sub_group_code) {
      const sg = subGroupMap.get(p.sub_group_code);
      if (!p.group_code || !sg || sg.group_code !== p.group_code) {
        gaps.push({
          field: "sub_group_mismatch",
          label: "Sub-Group does not match Group",
          category: "mismatch",
          severity: "high",
        });
      }
    }
    if (p.rank_code) {
      const rk = rankMap.get(p.rank_code);
      if (
        !p.faction_code ||
        !rk ||
        (rk.faction_code && rk.faction_code !== p.faction_code)
      ) {
        gaps.push({
          field: "rank_mismatch",
          label: "Rank does not match Faction",
          category: "mismatch",
          severity: "high",
        });
      }
    }
    if (p.gadget_1_code) {
      const g1 = gadgetMap.get(p.gadget_1_code);
      if (!isGadgetValidForClass(g1, snapshot.classTypes, p.class_code)) {
        gaps.push({
          field: "gadget_1_mismatch",
          label: "Gadget 1 does not match Class",
          category: "mismatch",
          severity: "high",
        });
      }
    }
    if (p.gadget_2_code) {
      const g2 = gadgetMap.get(p.gadget_2_code);
      if (!isGadgetValidForClass(g2, snapshot.classTypes, p.class_code)) {
        gaps.push({
          field: "gadget_2_mismatch",
          label: "Gadget 2 does not match Class",
          category: "mismatch",
          severity: "high",
        });
      }
    }

    const item = makeItem(
      "personnel",
      "Personnel",
      p.code,
      p.full_name,
      gaps,
      "/personnel"
    );
    if (item) personnelItems.push(item);
  }
  tableBuckets.push({
    table: "personnel",
    label: "Personnel",
    total: snapshot.personnel.length,
    items: personnelItems,
  });

  // 2. Factions
  const factionItems: AuditRecordItem[] = [];
  for (const f of snapshot.factions) {
    const gaps: AuditGap[] = [];
    const descGap = checkDescription(f.description);
    if (descGap) gaps.push(descGap);
    const item = makeItem(
      "faction",
      "Factions",
      f.code,
      f.name,
      gaps,
      "/factions"
    );
    if (item) factionItems.push(item);
  }
  tableBuckets.push({
    table: "faction",
    label: "Factions",
    total: snapshot.factions.length,
    items: factionItems,
  });

  // 3. Faction Groups
  const groupItems: AuditRecordItem[] = [];
  for (const g of snapshot.factionGroups) {
    const gaps: AuditGap[] = [];
    const descGap = checkDescription(g.description);
    if (descGap) gaps.push(descGap);
    if (!g.faction_code) {
      gaps.push({
        field: "faction_code",
        label: "Missing faction link",
        category: "relation",
        severity: "high",
      });
    }
    const item = makeItem(
      "faction_group",
      "Faction Groups",
      g.code,
      g.name,
      gaps,
      "/factions"
    );
    if (item) groupItems.push(item);
  }
  tableBuckets.push({
    table: "faction_group",
    label: "Faction Groups",
    total: snapshot.factionGroups.length,
    items: groupItems,
  });

  // 4. Sub-Groups
  const subGroupItems: AuditRecordItem[] = [];
  for (const sg of snapshot.subGroups) {
    const gaps: AuditGap[] = [];
    const descGap = checkDescription(sg.description);
    if (descGap) gaps.push(descGap);
    if (!sg.group_code) {
      gaps.push({
        field: "group_code",
        label: "Missing group link",
        category: "relation",
        severity: "high",
      });
    }
    const item = makeItem(
      "sub_group",
      "Sub-Groups",
      sg.code,
      sg.name,
      gaps,
      "/factions"
    );
    if (item) subGroupItems.push(item);
  }
  tableBuckets.push({
    table: "sub_group",
    label: "Sub-Groups",
    total: snapshot.subGroups.length,
    items: subGroupItems,
  });

  // 5. Rank Levels
  const rankItems: AuditRecordItem[] = [];
  for (const r of snapshot.rankLevels) {
    const gaps: AuditGap[] = [];
    const descGap = checkDescription(r.description);
    if (descGap) gaps.push(descGap);
    if (!r.faction_code) {
      gaps.push({
        field: "faction_code",
        label: "Missing faction link",
        category: "relation",
        severity: "high",
      });
    }
    const item = makeItem(
      "rank_level",
      "Rank Levels",
      r.code,
      r.name,
      gaps,
      "/factions"
    );
    if (item) rankItems.push(item);
  }
  tableBuckets.push({
    table: "rank_level",
    label: "Rank Levels",
    total: snapshot.rankLevels.length,
    items: rankItems,
  });

  // 6. Class Types
  const classItems: AuditRecordItem[] = [];
  for (const c of snapshot.classTypes) {
    const gaps: AuditGap[] = [];
    const descGap = checkDescription(c.description);
    if (descGap) gaps.push(descGap);
    const item = makeItem(
      "class_type",
      "Classes",
      c.code,
      c.name,
      gaps,
      "/reference"
    );
    if (item) classItems.push(item);
  }
  tableBuckets.push({
    table: "class_type",
    label: "Classes",
    total: snapshot.classTypes.length,
    items: classItems,
  });

  // 7. Manufacturers
  const manufacturerItems: AuditRecordItem[] = [];
  for (const m of snapshot.manufacturers) {
    const gaps: AuditGap[] = [];
    const descGap = checkDescription(m.description);
    if (descGap) gaps.push(descGap);
    if (!m.country_code) {
      gaps.push({
        field: "country_code",
        label: "Missing country link",
        category: "relation",
        severity: "high",
      });
    }
    const item = makeItem(
      "manufacturer",
      "Manufacturers",
      m.code,
      m.name,
      gaps,
      "/reference"
    );
    if (item) manufacturerItems.push(item);
  }
  tableBuckets.push({
    table: "manufacturer",
    label: "Manufacturers",
    total: snapshot.manufacturers.length,
    items: manufacturerItems,
  });

  // 8. Weapons
  const weaponItems: AuditRecordItem[] = [];
  for (const w of snapshot.weapons) {
    const gaps: AuditGap[] = [];
    const descGap = checkDescription(w.description);
    if (descGap) gaps.push(descGap);
    if (!w.manufacturer_code) {
      gaps.push({
        field: "manufacturer_code",
        label: "Missing manufacturer",
        category: "relation",
        severity: "high",
      });
    }
    const item = makeItem(
      "weapon",
      "Weapons",
      w.code,
      w.name,
      gaps,
      "/arsenal"
    );
    if (item) weaponItems.push(item);
  }
  tableBuckets.push({
    table: "weapon",
    label: "Weapons",
    total: snapshot.weapons.length,
    items: weaponItems,
  });

  // 9. Gadgets
  const gadgetItems: AuditRecordItem[] = [];
  for (const g of snapshot.gadgets) {
    const gaps: AuditGap[] = [];
    const descGap = checkDescription(g.description);
    if (descGap) gaps.push(descGap);
    if (!g.manufacturer_code) {
      gaps.push({
        field: "manufacturer_code",
        label: "Missing manufacturer",
        category: "relation",
        severity: "high",
      });
    }
    if (!g.class_code) {
      gaps.push({
        field: "class_code",
        label: "Missing class",
        category: "relation",
        severity: "high",
      });
    }
    const item = makeItem(
      "gadget",
      "Gadgets",
      g.code,
      g.name,
      gaps,
      "/arsenal"
    );
    if (item) gadgetItems.push(item);
  }
  tableBuckets.push({
    table: "gadget",
    label: "Gadgets",
    total: snapshot.gadgets.length,
    items: gadgetItems,
  });

  // 10. Countries
  const countryItems: AuditRecordItem[] = [];
  for (const c of snapshot.countries) {
    const gaps: AuditGap[] = [];
    const descGap = checkDescription(c.description);
    if (descGap) gaps.push(descGap);
    const item = makeItem(
      "country",
      "Countries",
      c.code,
      c.name,
      gaps,
      "/reference"
    );
    if (item) countryItems.push(item);
  }
  tableBuckets.push({
    table: "country",
    label: "Countries",
    total: snapshot.countries.length,
    items: countryItems,
  });

  const tableSummaries = tableBuckets.map((b) =>
    summarizeTable(b.table, b.label, b.total, b.items)
  );

  const items = tableBuckets
    .flatMap((b) => b.items)
    .sort((a, b) => {
      if (a.severity !== b.severity) {
        return a.severity === "high" ? -1 : 1;
      }
      if (b.gaps.length !== a.gaps.length) {
        return b.gaps.length - a.gaps.length;
      }
      if (a.table !== b.table) {
        return a.table.localeCompare(b.table);
      }
      return a.code.localeCompare(b.code);
    });

  const totalRecords = tableSummaries.reduce((sum, s) => sum + s.total, 0);
  const incompleteRecords = items.length;
  const completeRecords = Math.max(0, totalRecords - incompleteRecords);
  const highCount = items.filter((i) => i.severity === "high").length;
  const mediumCount = items.filter((i) => i.severity === "medium").length;
  const completenessPercent =
    totalRecords === 0 ? 100 : Math.round((completeRecords / totalRecords) * 100);

  return {
    items,
    tableSummaries,
    overall: {
      totalRecords,
      completeRecords,
      incompleteRecords,
      highCount,
      mediumCount,
      completenessPercent,
    },
  };
}
