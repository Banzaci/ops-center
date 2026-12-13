import { Button } from "@/components/ui/button";

import type {
  RecoveryStatus,
  RecoveryCommand,
} from "../recovery.types";

type Props = {
  status: RecoveryStatus;
  disabled: boolean;
  resolved: boolean;
  onCommand: (command: RecoveryCommand) => void;
};

export function RecoveryControls({
  status,
  disabled,
  resolved,
  onCommand,
}: Props) {
  if (status === "PENDING") {
    return (
      <div className="flex gap-2">
        <Button
          disabled={disabled || resolved}
          onClick={() => onCommand("approve")}
        >
          Approve
        </Button>

        <Button
          variant="destructive"
          disabled={disabled}
          onClick={() => onCommand("reject")}
        >
          Reject
        </Button>
      </div>
    );
  }

  if (status === "APPROVED") {
    return (
      <Button
        disabled={disabled || resolved}
        onClick={() => onCommand("execute")}
      >
        Execute
      </Button>
    );
  }

  return null;
}