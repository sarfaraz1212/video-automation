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

/** The (i) next to "Not connected": what the platform said and what to set. */
export function ConnectionInfo({
  name,
  detail,
  hint,
}: {
  readonly name: string;
  readonly detail: string;
  readonly hint: string;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-6"
          aria-label={`Why is ${name} not connected?`}
        >
          <Info className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        <PopoverHeader>
          <PopoverTitle>{name} is not connected</PopoverTitle>
          <PopoverDescription>{detail}</PopoverDescription>
        </PopoverHeader>
        <p className="text-muted-foreground text-xs">{hint}</p>
      </PopoverContent>
    </Popover>
  );
}
