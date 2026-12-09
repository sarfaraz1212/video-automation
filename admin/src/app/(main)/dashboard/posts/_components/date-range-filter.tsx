"use client";

import { format, isValid, parse } from "date-fns";
import { CalendarDays } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const DAY = "yyyy-MM-dd";

const toDate = (value: string) => {
  const date = parse(value, DAY, new Date());
  return value && isValid(date) ? date : undefined;
};

const pretty = (date: Date) => format(date, "d MMM yyyy");

function rangeLabel(start: Date | undefined, end: Date | undefined) {
  if (start && end) return `${pretty(start)} - ${pretty(end)}`;
  if (start) return `From ${pretty(start)}`;
  if (end) return `Until ${pretty(end)}`;
  return "Date";
}

export function DateRangeFilter({
  from,
  to,
  onChange,
}: {
  readonly from: string;
  readonly to: string;
  readonly onChange: (from: string, to: string) => void;
}) {
  const start = toDate(from);
  const end = toDate(to);
  const range: DateRange | undefined = start || end ? { from: start, to: end } : undefined;
  const label = rangeLabel(start, end);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="font-normal">
          <CalendarDays className="size-4" />
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto overflow-hidden p-0" align="start">
        <Calendar
          mode="range"
          numberOfMonths={2}
          defaultMonth={start ?? end}
          selected={range}
          onSelect={(next) => onChange(next?.from ? format(next.from, DAY) : "", next?.to ? format(next.to, DAY) : "")}
        />
      </PopoverContent>
    </Popover>
  );
}
