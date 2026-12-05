import { api } from "@/lib/api";
import { incidentsSchema } from "./incidents.schemas";

// Retrieve and validate incident history for a project.
export async function getIncidents(
  projectId: string,
  signal?: AbortSignal,
) {
  const data = await api.get<unknown>(
    `/projects/${projectId}/incidents`,
    signal,
  );

  return incidentsSchema.parse(data);
}