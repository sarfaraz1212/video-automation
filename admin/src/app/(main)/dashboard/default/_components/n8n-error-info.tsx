"use client";

import { Info } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";

export function N8nErrorInfo({ url, detail }: { readonly url: string; readonly detail: string }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="size-6" aria-label="Why is n8n not connected?">
          <Info className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72">
        <PopoverHeader>
          <PopoverTitle>n8n is not connected</PopoverTitle>
          <PopoverDescription>{detail}</PopoverDescription>
        </PopoverHeader>
        <p className="text-muted-foreground text-xs">
          Checked <span className="text-foreground">{url}</span>. If n8n runs on another machine, start the API with{" "}
          <code className="text-foreground">N8N_URL</code> set to its address.
        </p>
      </PopoverContent>
    </Popover>
  );
}
