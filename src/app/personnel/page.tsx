import { getPersonnelPageData } from "@/lib/queries";
import { PersonnelClient } from "@/components/personnel/PersonnelClient";

export const revalidate = 120;

export default async function PersonnelPage() {
  const data = await getPersonnelPageData();

  return (
    <PersonnelClient
      personnel={data.personnel}
      countries={data.countries}
      factions={data.factions}
      factionGroups={data.factionGroups}
      subGroups={data.subGroups}
      rankLevels={data.rankLevels}
      classTypes={data.classTypes}
      weapons={data.weapons}
      gadgets={data.gadgets}
    />
  );
}
