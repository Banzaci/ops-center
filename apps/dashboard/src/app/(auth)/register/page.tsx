import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

import { RegisterForm } from "@/features/auth/components/register-form";

// Render the registration page.
export default function RegisterPage() {
  return (
    <Card className="shadow-lg shadow-primary/5">
      <CardHeader className="space-y-1 text-center">
        <CardTitle className="text-xl font-semibold tracking-tight">Create your account</CardTitle>
        <CardDescription>
          Get started with Ops Center.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <RegisterForm />
      </CardContent>
    </Card>
  );
}