import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function SupportCard() {
  return (
    <Card size="sm" className="overflow-hidden shadow-none group-data-[collapsible=icon]:hidden">
      <CardHeader className="min-w-0 px-4">
        <CardTitle className="truncate text-sm">D1</CardTitle>
        <CardDescription className="line-clamp-3">
          Database <span className="text-foreground">video-automation</span>. FastAPI on port 8000. This panel does not
          start a render.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
