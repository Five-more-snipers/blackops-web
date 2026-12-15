import { getArsenalPageData } from "@/lib/queries";
import { ArsenalClient } from "@/components/arsenal/ArsenalClient";

export const revalidate = 120;

export default async function ArsenalPage() {
  const data = await getArsenalPageData();

  return (
    <ArsenalClient
      weapons={data.weapons}
      gadgets={data.gadgets}
      manufacturers={data.manufacturers}
      countries={data.countries}
      classTypes={data.classTypes}
    />
  );
}
