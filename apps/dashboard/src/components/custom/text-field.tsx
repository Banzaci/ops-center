import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldLabel,
  FieldError,
} from "@/components/ui/field";

type Props = ComponentProps<typeof Input> & {
  id: string;
  label: string;
  error?: string;
};

// Compose a reusable and accessible form field.
export function TextField({
  id,
  label,
  error,
  ...props
}: Props) {
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>

      <Input
        {...props}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />

      {error && (
        <FieldError id={`${id}-error`}>
          {error}
        </FieldError>
      )}
    </Field>
  );
}