import { useMemo, useState } from "react";

const SOLAR_MONTHS = ["حمل", "ثور", "جوزا", "سرطان", "اسد", "سنبله", "میزان", "عقرب", "قوس", "جدی", "دلو", "حوت"];
const LUNAR_MONTHS = ["محرم", "صفر", "ربیع‌الاول", "ربیع‌الثانی", "جمادی‌الاول", "جمادی‌الثانی", "رجب", "شعبان", "رمضان", "شوال", "ذوالقعده", "ذوالحجه"];
const WEEKDAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const TYPES = {
  solar: { label: "هجری شمسی", calendar: "persian" },
  gregorian: { label: "میلادی", calendar: "gregory" },
  lunar: { label: "هجری قمری", calendar: "islamic-umalqura" },
};

function partsOf(date, calendar) {
  const parts = new Intl.DateTimeFormat(`en-u-ca-${calendar}-nu-latn`, {
    timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(date);
  return Object.fromEntries(parts.filter(p => p.type !== "literal").map(p => [p.type, Number(p.value)]));
}

function localDateAnchor(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-u-ca-gregory-nu-latn", {
    timeZone, year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(date);
  const p = Object.fromEntries(parts.filter(x => x.type !== "literal").map(x => [x.type, Number(x.value)]));
  return new Date(Date.UTC(p.year, p.month - 1, p.day, 12));
}

function keyOf(date, timeZone) {
  const p = partsOf(localDateAnchor(date, timeZone), "gregory");
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

function solarLabel(p) {
  return `${p.day} ${SOLAR_MONTHS[p.month - 1]} ${p.year}`;
}
function lunarLabel(p) {
  return `${p.day} ${LUNAR_MONTHS[p.month - 1]} ${p.year}`;
}
function gregorianLabel(p, date) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "2-digit", month: "short", year: "numeric" }).format(date);
}
function monthTitle(type, p) {
  if (type === "solar") return `${SOLAR_MONTHS[p.month - 1]} ${p.year}`;
  if (type === "lunar") return `${LUNAR_MONTHS[p.month - 1]} ${p.year}`;
  return `${new Intl.DateTimeFormat("en", { timeZone: "UTC", month: "long" }).format(new Date(Date.UTC(2000, p.month - 1, 1, 12)))} ${p.year}`;
}

export default function AfghanistanTripleCalendar({
  initialDate = new Date(),
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  onDateSelect,
}) {
  const [type, setType] = useState("solar");
  const [selectedDate, setSelectedDate] = useState(() => new Date(initialDate));
  const selectedKey = keyOf(selectedDate, timeZone);
  const todayKey = keyOf(new Date(), timeZone);

  const view = useMemo(() => {
    const anchor = localDateAnchor(selectedDate, timeZone);
    const current = partsOf(anchor, TYPES[type].calendar);
    const first = new Date(anchor);
    first.setUTCDate(first.getUTCDate() - current.day + 1);

    const days = [];
    for (let i = 0; i < 32; i++) {
      const date = new Date(first);
      date.setUTCDate(first.getUTCDate() + i);
      const primary = partsOf(date, TYPES[type].calendar);
      if (i > 0 && (primary.month !== current.month || primary.year !== current.year)) break;

      const solar = partsOf(date, "persian");
      const gregorian = partsOf(date, "gregory");
      const lunar = partsOf(date, "islamic-umalqura");
      days.push({
        date, primary, solar, gregorian, lunar,
        key: `${gregorian.year}-${String(gregorian.month).padStart(2, "0")}-${String(gregorian.day).padStart(2, "0")}`,
      });
    }

    const offset = (first.getUTCDay() + 1) % 7; // Saturday-first
    const cells = [...Array(offset).fill(null), ...days];
    while (cells.length % 7) cells.push(null);
    return { first, days, cells, title: monthTitle(type, current) };
  }, [selectedDate, timeZone, type]);

  const selectDay = (day) => {
    const date = new Date(day.date);
    setSelectedDate(date);
    onDateSelect?.(date);
  };

  const changeMonth = (direction) => {
    const date = new Date(view.first);
    date.setUTCDate(direction < 0 ? date.getUTCDate() - 1 : date.getUTCDate() + view.days.length);
    setSelectedDate(date);
  };

  const anchor = localDateAnchor(selectedDate, timeZone);
  const solar = partsOf(anchor, "persian");
  const gregorian = partsOf(anchor, "gregory");
  const lunar = partsOf(anchor, "islamic-umalqura");

  return (
    <section dir="rtl" className="mx-auto w-full max-w-5xl rounded-2xl border border-[#c5a45e]/60 bg-[#fffdf7] p-3 text-[#174b3a] shadow-xl sm:p-5">
      <header className="rounded-xl bg-gradient-to-br from-[#082f26] via-[#14513d] to-[#082f26] px-4 py-5 text-center text-[#fff4d7]">
        <p className="text-xs font-semibold text-[#e8c879] sm:text-xl">تقویم افغانستان</p>
               <p className="mt-2 text-sm text-[#f4e7c6]">شمسی · میلادی · قمری</p>
      </header>

      <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-[#d8c69d] bg-[#faf5e8] p-1 sm:gap-2">
        {Object.entries(TYPES).map(([id, item]) => (
          <button key={id} type="button" onClick={() => setType(id)}
            className={`rounded-lg px-2 py-2 text-xs font-semibold transition sm:text-sm ${type === id ? "bg-[#174b3a] text-[#fff4d7] shadow" : "text-[#765b2e] hover:bg-white"}`}>
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-xl border border-[#e7d5a4] bg-white p-3 sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          <button type="button" onClick={() => changeMonth(-1)} className="rounded-lg border border-[#d8c69d] px-3 py-2 text-sm font-semibold hover:bg-[#faf5e8]">ماه قبل ←</button>
          <h3 className="text-center text-lg font-bold sm:min-w-44 sm:text-xl">{view.title}</h3>
          <button type="button" onClick={() => changeMonth(1)} className="rounded-lg border border-[#d8c69d] px-3 py-2 text-sm font-semibold hover:bg-[#faf5e8]">→ ماه بعد</button>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-2">
          {WEEKDAYS.map(day => <div key={day} className="flex min-h-8 items-center justify-center text-[9px] font-bold text-[#98733c] sm:text-xs">{day}</div>)}
          {view.cells.map((day, i) => {
            if (!day) return <div key={`blank-${i}`} className="min-h-[76px] sm:min-h-28" />;
            const today = day.key === todayKey;
            const selected = day.key === selectedKey;
            return (
              <button key={day.key} type="button" onClick={() => selectDay(day)}
                className={`min-w-0 rounded-lg border p-1 text-center transition sm:p-2 ${selected ? "border-[#174b3a] bg-[#174b3a] text-[#fff4d7] shadow-md" : today ? "border-[#c5a45e] bg-[#faf1d8]" : "border-[#eee5d1] bg-white hover:border-[#c5a45e] hover:bg-[#faf5e8]"}`}>
                <span className="block text-base font-bold leading-5 sm:text-xl">{day.primary.day}</span>
                <span className="mt-1 block truncate text-[8px] leading-3 sm:text-[10px]">{day.solar.day} {SOLAR_MONTHS[day.solar.month - 1]}</span>
                <span
  dir="ltr"
  className="block truncate text-[8px] leading-3 sm:text-[10px]"
>
  {new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(day.date)}
</span>
                <span className="block truncate text-[8px] leading-3 sm:text-[10px]">{day.lunar.day} {LUNAR_MONTHS[day.lunar.month - 1]}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={() => { const d = new Date(); setSelectedDate(d); onDateSelect?.(d); }}
            className="rounded-lg bg-[#174b3a] px-4 py-2 text-sm font-semibold text-[#fff4d7] hover:bg-[#0f3b2d]">امروز</button>
          <span className="text-xs text-[#98733c]">روز جاری با رنگ طلایی مشخص است</span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-[#d8c69d] bg-[#faf5e8] p-3 text-center">
          <p className="text-xs font-semibold text-[#98733c]">هجری شمسی</p><p className="mt-1 font-bold">{solarLabel(solar)}</p>
        </div>
        <div className="rounded-xl border border-[#d8c69d] bg-[#faf5e8] p-3 text-center">
          <p className="text-xs font-semibold text-[#98733c]">میلادی</p><p dir="ltr" className="mt-1 font-bold">{gregorianLabel(gregorian, anchor)}</p>
        </div>
        <div className="rounded-xl border border-[#d8c69d] bg-[#faf5e8] p-3 text-center">
          <p className="text-xs font-semibold text-[#98733c]">هجری قمری</p><p className="mt-1 font-bold">{lunarLabel(lunar)}</p>
        </div>
      </div>

      <p className="mt-3 text-center text-[10px] leading-5 text-slate-500">
        تاریخ قمری بر اساس تقویم محاسباتی Umm al-Qura است و ممکن است با رؤیت هلال در افغانستان یک روز تفاوت داشته باشد.
      </p>
    </section>
  );
}
