import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-center">
      <h1 className="text-4xl font-bold">Access Denied</h1>
      <p className="text-muted-foreground">
        You do not have admin privileges to access this page.
      </p>
      <Link href="/login">
        <Button variant="outline">Back to Login</Button>
      </Link>
    </div>
  );
}
