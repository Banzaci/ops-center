import { Suspense } from "react";
import { ProjectDetails } from "@/features/projects/components/project-details";

type Props = {
  params: Promise<{ id: string }>;
};

// Resolve the dynamic project identifier.
async function ProjectContent({ params }: Props) {
  const { id } = await params;

  return <ProjectDetails projectId={id} />;
}

// Render the project page with a runtime boundary.
export default function ProjectPage({ params }: Props) {
  return (
    <Suspense fallback={<p>Loading project...</p>}>
      <ProjectContent params={params} />
    </Suspense>
  );
}