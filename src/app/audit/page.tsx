import { getDashboardData } from "@/lib/queries";
import { auditBlackopsData } from "@/lib/audit";
import { AuditClient } from "@/components/audit/AuditClient";

export const revalidate = 120;

export default async function AuditPage() {
  const snapshot = await getDashboardData();
  const report = auditBlackopsData(snapshot);

  return <AuditClient snapshot={snapshot} report={report} />;
}
