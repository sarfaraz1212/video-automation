import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function SupportCard() {
  return (
    <Card size="sm" className="overflow-hidden shadow-none group-data-[collapsible=icon]:hidden">
      <CardHeader className="min-w-0 px-4">
        <CardTitle className="truncate text-sm">Local database</CardTitle>
        <CardDescription className="line-clamp-3">
          SQLite file <span className="text-foreground">pipeline/tmp/admin-local.db</span> on this PC. FastAPI on port 8000.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
