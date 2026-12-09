"use client";

import { useEffect, useState } from "react";

import { ChevronDown, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { PostSort, PostType } from "@/lib/api";

import { DateRangeFilter } from "./date-range-filter";
import { type Filters, hasActiveFilter, SORT_LABELS, TYPE_LABELS, typesFor } from "./filters";

const SEARCH_DELAY_MS = 400;

export function PostFilters({
  filters,
  onChange,
  onClear,
}: {
  readonly filters: Filters;
  readonly onChange: (change: Partial<Filters>) => void;
  readonly onClear: () => void;
}) {
  // The box keeps what is typed; the address only follows once typing pauses.
  const [text, setText] = useState(filters.q);
  useEffect(() => setText(filters.q), [filters.q]);
  useEffect(() => {
    if (text === filters.q) return;
    const timer = setTimeout(() => onChange({ q: text }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, filters.q, onChange]);

  const toggle = (type: PostType, on: boolean) =>
    onChange({ types: on ? [...filters.types, type] : filters.types.filter((t) => t !== type) });
  const typeLabel = filters.types.length ? filters.types.map((t) => TYPE_LABELS[t]).join(", ") : "Type";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="max-w-56 font-normal">
            <span className="truncate">{typeLabel}</span>
            <ChevronDown className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {typesFor(filters.platform).map((type) => (
            <DropdownMenuCheckboxItem
              key={type}
              checked={filters.types.includes(type)}
              onCheckedChange={(on) => toggle(type, on)}
              onSelect={(e) => e.preventDefault()}
            >
              {TYPE_LABELS[type]}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <DateRangeFilter from={filters.from} to={filters.to} onChange={(from, to) => onChange({ from, to })} />
      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search"
          aria-label="Search posts"
          className="w-56 pl-8"
        />
      </div>
      <Select value={filters.sort} onValueChange={(sort) => onChange({ sort: sort as PostSort })}>
        <SelectTrigger aria-label="Sort" className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(SORT_LABELS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hasActiveFilter(filters) || text.trim() !== "" ? (
        <Button variant="ghost" onClick={onClear}>
          <X className="size-4" />
          Clear
        </Button>
      ) : null}
    </div>
  );
}
