export type Country = {
  code: string;
  name: string;
  description: string | null;
};

export type Faction = {
  code: string;
  name: string;
  description: string | null;
  primary_color: string;
  secondary_color: string;
  tertiary_color: string;
};

export type ClassType = {
  code: string;
  name: string;
  description: string | null;
  color: string;
};

export type FactionGroup = {
  code: string;
  name: string;
  faction_code: string | null;
  description: string | null;
  primary_color: string;
  secondary_color: string;
  tertiary_color: string;
};

export type SubGroup = {
  code: string;
  name: string;
  group_code: string | null;
  description: string | null;
  primary_color: string;
  secondary_color: string;
  tertiary_color: string;
};

export type RankLevel = {
  code: string;
  name: string;
  faction_code: string | null;
  description: string | null;
};

export type Manufacturer = {
  code: string;
  name: string;
  country_code: string | null;
  description: string | null;
};

export type Weapon = {
  code: string;
  name: string;
  manufacturer_code: string | null;
  description: string | null;
};

export type Gadget = {
  code: string;
  name: string;
  manufacturer_code: string | null;
  class_code: string | null;
  description: string | null;
};

export type Personnel = {
  code: string;
  full_name: string;
  nickname: string | null;
  country_code: string | null;
  faction_code: string | null;
  group_code: string | null;
  sub_group_code: string | null;
  rank_code: string | null;
  class_code: string | null;
  weapon_1_code: string | null;
  weapon_2_code: string | null;
  gadget_1_code: string | null;
  gadget_2_code: string | null;
  description: string | null;
  created_at: string;
};

type TableDefinition<
  Row extends Record<string, unknown>,
  Insert extends Record<string, unknown> = Row,
  Update extends Record<string, unknown> = Partial<Insert>,
> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      country: TableDefinition<
        Country,
        { code: string; name: string; description?: string | null },
        { code?: string; name?: string; description?: string | null }
      >;
      faction: TableDefinition<
        Faction,
        {
          code: string;
          name: string;
          description?: string | null;
          primary_color?: string;
          secondary_color?: string;
          tertiary_color?: string;
        },
        {
          code?: string;
          name?: string;
          description?: string | null;
          primary_color?: string;
          secondary_color?: string;
          tertiary_color?: string;
        }
      >;
      class_type: TableDefinition<
        ClassType,
        {
          code: string;
          name: string;
          description?: string | null;
          color?: string;
        },
        {
          code?: string;
          name?: string;
          description?: string | null;
          color?: string;
        }
      >;
      faction_group: TableDefinition<
        FactionGroup,
        {
          code: string;
          name: string;
          faction_code?: string | null;
          description?: string | null;
          primary_color?: string;
          secondary_color?: string;
          tertiary_color?: string;
        },
        {
          code?: string;
          name?: string;
          faction_code?: string | null;
          description?: string | null;
          primary_color?: string;
          secondary_color?: string;
          tertiary_color?: string;
        }
      >;
      sub_group: TableDefinition<
        SubGroup,
        {
          code: string;
          name: string;
          group_code?: string | null;
          description?: string | null;
          primary_color?: string;
          secondary_color?: string;
          tertiary_color?: string;
        },
        {
          code?: string;
          name?: string;
          group_code?: string | null;
          description?: string | null;
          primary_color?: string;
          secondary_color?: string;
          tertiary_color?: string;
        }
      >;
      rank_level: TableDefinition<
        RankLevel,
        {
          code: string;
          name: string;
          faction_code?: string | null;
          description?: string | null;
        },
        {
          code?: string;
          name?: string;
          faction_code?: string | null;
          description?: string | null;
        }
      >;
      manufacturer: TableDefinition<
        Manufacturer,
        {
          code: string;
          name: string;
          country_code?: string | null;
          description?: string | null;
        },
        {
          code?: string;
          name?: string;
          country_code?: string | null;
          description?: string | null;
        }
      >;
      weapon: TableDefinition<
        Weapon,
        {
          code: string;
          name: string;
          manufacturer_code?: string | null;
          description?: string | null;
        },
        {
          code?: string;
          name?: string;
          manufacturer_code?: string | null;
          description?: string | null;
        }
      >;
      gadget: TableDefinition<
        Gadget,
        {
          code: string;
          name: string;
          manufacturer_code?: string | null;
          class_code?: string | null;
          description?: string | null;
        },
        {
          code?: string;
          name?: string;
          manufacturer_code?: string | null;
          class_code?: string | null;
          description?: string | null;
        }
      >;
      personnel: TableDefinition<
        Personnel,
        {
          code: string;
          full_name: string;
          nickname?: string | null;
          country_code?: string | null;
          faction_code?: string | null;
          group_code?: string | null;
          sub_group_code?: string | null;
          rank_code?: string | null;
          class_code?: string | null;
          weapon_1_code?: string | null;
          weapon_2_code?: string | null;
          gadget_1_code?: string | null;
          gadget_2_code?: string | null;
          description?: string | null;
          created_at?: string;
        },
        {
          code?: string;
          full_name?: string;
          nickname?: string | null;
          country_code?: string | null;
          faction_code?: string | null;
          group_code?: string | null;
          sub_group_code?: string | null;
          rank_code?: string | null;
          class_code?: string | null;
          weapon_1_code?: string | null;
          weapon_2_code?: string | null;
          gadget_1_code?: string | null;
          gadget_2_code?: string | null;
          description?: string | null;
        }
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export interface PersonnelView extends Personnel {
  country: Country | null;
  faction: Faction | null;
  group: FactionGroup | null;
  sub_group: SubGroup | null;
  rank: RankLevel | null;
  class_type: ClassType | null;
  weapon_1: Weapon | null;
  weapon_2: Weapon | null;
  gadget_1: Gadget | null;
  gadget_2: Gadget | null;
}

export interface WeaponView extends Weapon {
  manufacturer: Manufacturer | null;
}

export interface GadgetView extends Gadget {
  manufacturer: Manufacturer | null;
  class_type: ClassType | null;
}

export interface BlackopsSnapshot {
  countries: Country[];
  factions: Faction[];
  classTypes: ClassType[];
  factionGroups: FactionGroup[];
  subGroups: SubGroup[];
  rankLevels: RankLevel[];
  manufacturers: Manufacturer[];
  weapons: Weapon[];
  gadgets: Gadget[];
  personnel: PersonnelView[];
}

export type ReferenceTableName =
  | "country"
  | "class_type"
  | "manufacturer"
  | "faction"
  | "faction_group"
  | "sub_group"
  | "rank_level";
