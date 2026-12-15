import { getFactionsPageData } from "@/lib/queries";
import { FactionsClient } from "@/components/factions/FactionsClient";

export const revalidate = 120;

export default async function FactionsPage() {
  const data = await getFactionsPageData();

  return (
    <FactionsClient
      factions={data.factions}
      factionGroups={data.factionGroups}
      subGroups={data.subGroups}
      rankLevels={data.rankLevels}
      classTypes={data.classTypes}
      personnelRefs={data.personnelRefs}
    />
  );
}
