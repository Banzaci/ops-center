import { Suspense } from "react";
import { FolderKanban } from "lucide-react";
import { PageHeader } from "@/components/custom/page-header";
import { ProjectList } from "@/features/projects/components/project-list";
import { ProjectForm } from "@/features/projects/components/project-form";

// Render the project management page.
export default function ProjectsPage() {
  return (
    <section className="space-y-6">
      <PageHeader
        title="Projects"
        description="Manage your projects and infrastructure."
        icon={<FolderKanban className="size-6" />}
      />

      <Suspense fallback={<p>Loading form...</p>}>
        <ProjectForm />
      </Suspense>

      <Suspense fallback={<p>Loading projects...</p>}>
        <ProjectList />
      </Suspense>
    </section>
  );
}