import { getReferencePageData } from "@/lib/queries";
import { ReferenceClient } from "@/components/reference/ReferenceClient";

export const revalidate = 120;

export default async function ReferencePage() {
  const data = await getReferencePageData();

  return (
    <ReferenceClient
      countries={data.countries}
      classTypes={data.classTypes}
      manufacturers={data.manufacturers}
      factions={data.factions}
      factionGroups={data.factionGroups}
      subGroups={data.subGroups}
      rankLevels={data.rankLevels}
    />
  );
}
