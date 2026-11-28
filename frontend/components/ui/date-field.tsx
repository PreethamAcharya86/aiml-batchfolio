"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { CalendarDays } from "lucide-react";
import { DateCalendar } from "@/components/ui/date-calendar";
import { formatDate, maskDate, parseDate, toIso } from "@/lib/date";

interface DateFieldProps {
  id: string;
  /** Name under which the form receives the value, as YYYY-MM-DD. */
  name: string;
  defaultValue?: string | null;
  required?: boolean;
  "aria-describedby"?: string;
}

/** A form date field: type DD/MM/YYYY, or pick year, month and day from the popover. */
export function DateField({ id, name, defaultValue, required, ...aria }: DateFieldProps) {
  const [text, setText] = useState(() => {
    const [year, month, day] = (defaultValue ?? "").split("-");
    return day ? `${day}/${month}/${year}` : "";
  });
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const date = parseDate(text);

  // Let the browser's own form validation block an unreadable or impossible date.
  useEffect(() => {
    const invalid = text !== "" && !parseDate(text);
    inputRef.current?.setCustomValidity(invalid ? "Enter a real date as DD/MM/YYYY." : "");
  }, [text]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus({ preventScroll: true });
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="date-field"
        ref={rootRef}
        onBlur={(event) => {
          // Tabbing out of the field closes the popover. A null target is a cell re-rendering.
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}
      >
        <input type="hidden" name={name} value={date ? toIso(date) : ""} />
        <div className="date-field-control">
          <input
            ref={inputRef}
            id={id}
            className="input mono"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="DD/MM/YYYY"
            maxLength={10}
            required={required}
            value={text}
            onChange={(event) => setText(maskDate(event.target.value))}
            {...aria}
          />
          <motion.button
            ref={buttonRef}
            type="button"
            className="date-field-button"
            aria-label="Open calendar"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            whileHover={{ scale: 1.08, rotate: -6 }}
            whileTap={{ scale: 0.9 }}
          >
            <CalendarDays />
          </motion.button>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {date && (
            <motion.p
              key={text}
              className="date-field-readout"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.16 }}
            >
              {new Date(date.year, date.month, date.day).toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </motion.p>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {open && (
            <div key="calendar" className="date-field-popover">
              <DateCalendar
                value={date}
                onClose={close}
                onSelect={(picked) => {
                  setText(formatDate(picked));
                  close();
                }}
              />
            </div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
