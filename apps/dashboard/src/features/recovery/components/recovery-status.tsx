import type { RecoveryStatus as Status } from "../recovery.types";

const colors: Record<Status, string> = {
  PENDING: "text-yellow-600",
  APPROVED: "text-blue-600",
  REJECTED: "text-destructive",
  EXECUTING: "text-blue-600",
  SUCCEEDED: "text-green-600",
  FAILED: "text-destructive",
};

export function RecoveryStatus({ status }: { status: Status }) {
  return (
    <span className={`text-xs font-medium ${colors[status]}`}>
      {status}
    </span>
  );
}