import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

import { LoginForm } from "@/features/auth/components/login-form";

// Render the login page.
export default function LoginPage() {
  return (
    <Card className="shadow-lg shadow-primary/5">
      <CardHeader className="space-y-1 text-center">
        <CardTitle className="text-xl font-semibold tracking-tight">Welcome back</CardTitle>
        <CardDescription>
          Sign in to Ops Center.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <LoginForm />
      </CardContent>
    </Card>
  );
}