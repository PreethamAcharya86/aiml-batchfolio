"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { FIRST_YEAR, type DayDate } from "@/lib/date";
import { cn } from "@/lib/utils";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const YEARS_PER_PAGE = 12;
/** Where the picker opens when nothing is typed: near this batch's birth years. */
const DEFAULT_VIEW = { month: 0, year: 2006 };

type View = "years" | "months" | "days";

interface DateCalendarProps {
  value: DayDate | null;
  onSelect: (date: DayDate) => void;
  onClose: () => void;
}

const slide = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 28 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -28 }),
};

/** Year → month → day, which is far quicker than paging back twenty years month by month. */
export function DateCalendar({ value, onSelect, onClose }: DateCalendarProps) {
  const lastYear = new Date().getFullYear();
  const [view, setView] = useState<View>(value ? "days" : "years");
  const [month, setMonth] = useState(value?.month ?? DEFAULT_VIEW.month);
  const [year, setYear] = useState(value?.year ?? DEFAULT_VIEW.year);
  const [page, setPage] = useState(Math.floor(((value?.year ?? DEFAULT_VIEW.year) - FIRST_YEAR) / YEARS_PER_PAGE));
  const [direction, setDirection] = useState(1);
  const rootRef = useRef<HTMLDivElement>(null);

  // Move focus into the picker whenever the view changes, so the keyboard follows.
  useEffect(() => {
    const timer = setTimeout(() => {
      const root = rootRef.current;
      if (!root || root.querySelector(".cal-head :focus")) return;
      const cells = root.querySelectorAll<HTMLButtonElement>(".cal-body [data-cell]:not(:disabled)");
      const preferred = [...cells].find((cell) => cell.dataset.selected === "true") ?? cells[0];
      preferred?.focus({ preventScroll: true });
    }, 240);
    return () => clearTimeout(timer);
  }, [view]);

  useEffect(() => {
    const timer = setTimeout(() => rootRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 280);
    return () => clearTimeout(timer);
  }, []);

  const lastPage = Math.floor((lastYear - FIRST_YEAR) / YEARS_PER_PAGE);

  function step(by: 1 | -1) {
    setDirection(by);
    if (view === "years") setPage((p) => Math.min(lastPage, Math.max(0, p + by)));
    else if (view === "months") setYear((y) => Math.min(lastYear, Math.max(FIRST_YEAR, y + by)));
    else {
      const next = new Date(year, month + by, 1);
      if (next.getFullYear() < FIRST_YEAR || next > new Date()) return;
      setMonth(next.getMonth());
      setYear(next.getFullYear());
    }
  }

  function show(next: View) {
    setDirection(1);
    if (next === "years") setPage(Math.floor((year - FIRST_YEAR) / YEARS_PER_PAGE));
    setView(next);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      // Close the picker only, not the login dialog behind it.
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    const columns = view === "days" ? 7 : 3;
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns };
    const offset = offsets[event.key];
    if (!offset) return;
    const cells = [...(rootRef.current?.querySelectorAll<HTMLButtonElement>(".cal-body [data-cell]") ?? [])];
    const index = cells.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    cells[index + offset]?.focus();
  }

  const firstPageYear = FIRST_YEAR + page * YEARS_PER_PAGE;
  const years = Array.from({ length: YEARS_PER_PAGE }, (_, i) => firstPageYear + i);
  const leading = (new Date(year, month, 1).getDay() + 6) % 7;
  const dayCount = new Date(year, month + 1, 0).getDate();
  const now = new Date();
  const slideKey = view === "years" ? `y${page}` : view === "months" ? `m${year}` : `d${year}-${month}`;
  const prompt = view === "years" ? "Pick your birth year" : view === "months" ? "Pick the month" : "Pick the day";

  return (
    <motion.div
      ref={rootRef}
      className="cal"
      role="group"
      aria-label="Choose your date of birth"
      onKeyDown={onKeyDown}
      initial={{ opacity: 0, y: 36, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 24, scale: 0.98 }}
      transition={{ type: "spring", stiffness: 320, damping: 30 }}
    >
      <div className="cal-top">
        <p aria-live="polite">{prompt}</p>
        <button type="button" className="cal-icon" onClick={onClose} aria-label="Close calendar">
          <X />
        </button>
      </div>

      <div className="cal-head">
        <button type="button" className="cal-icon" onClick={() => step(-1)} aria-label="Previous">
          <ChevronLeft />
        </button>
        <div className="cal-title">
          {view === "days" && (
            <button type="button" onClick={() => show("months")}>{MONTHS[month]}</button>
          )}
          {view === "years" ? (
            <span>{years[0]} – {Math.min(years[years.length - 1], lastYear)}</span>
          ) : (
            <button type="button" onClick={() => show("years")}>{year}</button>
          )}
        </div>
        <button type="button" className="cal-icon" onClick={() => step(1)} aria-label="Next">
          <ChevronRight />
        </button>
      </div>

      <div className="cal-body">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={slideKey}
            custom={direction}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
          >
            {view === "days" ? (
              <div className="cal-days">
                {WEEKDAYS.map((day) => <span key={day} className="cal-weekday">{day}</span>)}
                {Array.from({ length: leading }, (_, i) => <span key={`blank-${i}`} />)}
                {Array.from({ length: dayCount }, (_, i) => {
                  const day = i + 1;
                  const selected = value?.day === day && value.month === month && value.year === year;
                  return (
                    <button
                      key={day}
                      type="button"
                      data-cell
                      data-selected={selected}
                      className="cal-cell"
                      aria-pressed={selected}
                      aria-label={`${day} ${MONTHS[month]} ${year}`}
                      disabled={new Date(year, month, day) > now}
                      onClick={() => onSelect({ day, month, year })}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="cal-grid">
                {(view === "years" ? years : MONTHS.map((_, i) => i)).map((item, i) => {
                  const selected = view === "years" ? item === year : item === month;
                  const disabled = view === "years" ? item > lastYear : new Date(year, item, 1) > now;
                  return (
                    <motion.button
                      key={item}
                      type="button"
                      data-cell
                      data-selected={selected}
                      className={cn("cal-cell", "cal-cell-wide")}
                      disabled={disabled}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: disabled ? 0.35 : 1, y: 0 }}
                      transition={{ delay: i * 0.018 }}
                      onClick={() => {
                        if (view === "years") {
                          setYear(item);
                          show("months");
                        } else {
                          setMonth(item);
                          show("days");
                        }
                      }}
                    >
                      {view === "years" ? item : MONTHS[item].slice(0, 3)}
                    </motion.button>
                  );
                })}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
