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
            <li>Open the <strong>AI Futures Lab Hub</strong></li>
            <li>Check your fork URL in <strong>step 1</strong></li>
            <li>In <strong>step 2</strong>, click <strong>Deploy latest from GitHub</strong></li>
            <li>Running locally? Paste the step 3 block into <strong>.env.local</strong> and restart <code>npm run dev</code></li>
          </ol>
          <p className="mt-4 text-xs text-muted-foreground">
            The deploy creates the tables and adds sample data automatically. Still stuck? Raise a hand.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
