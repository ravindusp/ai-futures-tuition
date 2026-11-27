import { Database } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** Shown instead of the app when the database isn't connected yet. */
export function SetupNeeded() {
  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="size-5" /> Almost there: connect a database
          </CardTitle>
          <CardDescription>Your app deployed. It just needs a database.</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            <li>Open your project on <strong>vercel.com</strong></li>
            <li>Go to the <strong>Storage</strong> tab → <strong>Create</strong> → <strong>Neon</strong></li>
            <li>Connect it to this project (all environments)</li>
            <li>Go to <strong>Deployments</strong> → ⋯ → <strong>Redeploy</strong></li>
          </ol>
          <p className="mt-4 text-xs text-muted-foreground">
            The redeploy creates the tables and adds sample data automatically.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
