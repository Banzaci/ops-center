"use client";

import Link from "next/link";
import { ArrowLeft, FolderKanban } from "lucide-react";

import { useProject } from "@/features/projects/hooks/use-project";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { ServiceList } from "@/features/services/components/service-list";
import { ServiceForm } from "@/features/services/components/service-form";
import { PageHeader } from "@/components/custom/page-header";

type Props = {
  projectId: string;
};

// Display project details and related services.
export function ProjectDetails({ projectId }: Props) {
  const { data: user } = useCurrentUser();
  const { data, isPending, isError, error } = useProject(projectId);

  const canManage =
    user?.role === "ADMIN" ||
    (user?.role === "OWNER" && data?.ownerId === user.id);

  return (
    <section className="space-y-6">
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to projects
      </Link>

      {isPending ? (
        <p role="status">Loading project...</p>
      ) : isError ? (
        <p role="alert" className="text-destructive">
          {error.message}
        </p>
      ) : (
        <>
          <PageHeader
            title={data.name}
            description="Project overview"
            icon={<FolderKanban className="size-6" />}
          />

          {canManage && (
            <ServiceForm projectId={projectId} />
          )}

          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Services</h2>

            <ServiceList
              projectId={projectId}
              canManage={canManage}
            />
          </section>
        </>
      )}
    </section>
  );
}