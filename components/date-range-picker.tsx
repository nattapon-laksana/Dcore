"use client";
import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface DateRangePickerProps {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}

export function DateRangePicker({ from, to, onChange }: DateRangePickerProps) {
  const [open, setOpen] = useState(false);

  const selected: DateRange = {
    from: from ? new Date(from) : undefined,
    to: to ? new Date(to) : undefined,
  };

  function handleSelect(range: DateRange | undefined) {
    const f = range?.from ? format(range.from, "yyyy-MM-dd") : "";
    const t = range?.to ? format(range.to, "yyyy-MM-dd") : "";
    onChange(f, t);
  }

  let label = "Pick date range";
  if (selected.from && selected.to) {
    label = `${format(selected.from, "MMM d")} — ${format(selected.to, "MMM d, yyyy")}`;
  } else if (selected.from) {
    label = format(selected.from, "MMM d, yyyy");
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="flex h-9 w-full items-center gap-2 rounded-md border border-input bg-transparent px-3 text-sm text-left hover:bg-accent">
        <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className={`truncate ${from ? "" : "text-muted-foreground"}`}>{label}</span>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          selected={selected}
          onSelect={handleSelect}
          numberOfMonths={2}
        />
      </PopoverContent>
    </Popover>
  );
}
