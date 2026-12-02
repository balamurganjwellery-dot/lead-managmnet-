import { FounderPhasePlaceholder } from "@/components/dashboard/founder-phase-placeholder";

export default function FounderReportsPage() {
  return (
    <FounderPhasePlaceholder
      title="Excel Reports"
      phaseLabel="Phase 6 · Demo Placeholder"
      description="Export filtered and formatted Excel spreadsheets using ExcelJS."
      plannedFeatures={[
        "All Leads & Operator-wise Leads exports",
        "Follow-ups & Converted Leads reports",
        "Website Verification & Social Discovery exports",
      ]}
    />
  );
}
