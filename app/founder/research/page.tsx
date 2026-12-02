import { FounderPhasePlaceholder } from "@/components/dashboard/founder-phase-placeholder";

export default function FounderResearchPage() {
  return (
    <FounderPhasePlaceholder
      title="Lead Research"
      phaseLabel="Phase 4 · Demo Placeholder"
      description="Automated website availability verification and candidate Instagram / Facebook discovery."
      plannedFeatures={[
        "Website availability & HTTP status verification",
        "Candidate Instagram & Facebook discovery via supported search API",
        "Found / Not Found / Multiple Matches / Needs Review statuses",
      ]}
    />
  );
}
