import { Suspense } from "react";

import { ProjectDetails } from "@/features/projects/components/project-details";
import { ProjectIncidents } from "@/features/incidents/components/project-incidents";

type Props = {
  params: Promise<{ id: string }>;
};

// Resolve the project identifier and render its operational data.
async function ProjectContent({ params }: Props) {
  const { id } = await params;

  return (
    <div className="space-y-8">
      <ProjectDetails projectId={id} />
      <ProjectIncidents projectId={id} />
    </div>
  );
}

// Render the project page with a runtime boundary.
export default function ProjectPage({ params }: Props) {
  return (
    <Suspense fallback={<p>Loading project...</p>}>
      <ProjectContent params={params} />
    </Suspense>
  );
}