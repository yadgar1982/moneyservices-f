import { useMemo, useState, useEffect } from "react";
import AfghanistanTripleCalendar from "./AfghanistanTripleCalendar";
import { http } from "../Modules/http";
const EMPTY_REPORT = [];

const formatGregorianDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const formatReportDate = (value) => {
  if (!value) return "";

  const text = String(value);

  // Preserve date-only values such as 2026-11-30
  const dateOnly = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (dateOnly) {
    const [, year, month, day] = dateOnly;
    return `${month}/${day}/${year}`;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return text;

  return new Intl.DateTimeFormat("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
    timeZone: "America/New_York",
  }).format(date);
};

const formatReportTime = (value) => {
  if (!value) return "";

  const text = String(value);

  // Handles time-only values such as 20:59:09.081
  const timeOnly = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?$/);

  if (timeOnly) {
    const hour = Number(timeOnly[1]);
    const minute = timeOnly[2];

    const hour12 = hour % 12 || 12;
    const period = hour >= 12 ? "PM" : "AM";

    return `${hour12}:${minute} ${period}`;
  }

  // Handles complete date-time values
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return text;

  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "America/New_York",
  }).format(date);
};

const escapeCsv = (value) => {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
};

const excelText = (value) => {
  const text = String(value ?? "").replaceAll('"', '""');
  return `="${text}"`;
};

export default function AdminAttendanceReport() {
  const [reportType, setReportType] = useState("daily");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [search, setSearch] = useState("");
  const [attendanceRows, setAttendanceRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const selectedPeriod =
    reportType === "daily" ? formatGregorianDate(selectedDate) : selectedMonth;

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return attendanceRows;
    return attendanceRows.filter((row) =>
      `${row.employeeCode ?? ""} ${row.employeeName ?? ""}`
        .toLowerCase()
        .includes(query),
    );
  }, [attendanceRows, search]);

  const totalEmployees = new Set(attendanceRows.map((row) => row.employeeCode))
    .size;

  const totalPresent = attendanceRows.filter((row) => {
    const status = row.status?.toLowerCase();

    return (
      status === "present" ||
      status === "checked-in" ||
      status === "checked-out"
    );
  }).length;

  const totalWorkMinutes = attendanceRows.reduce(
    (total, row) => total + (Number(row.totalWorkMinutes) || 0),
    0,
  );

  const totalWorkHours = Math.floor(totalWorkMinutes / 60);
  const remainingWorkMinutes = totalWorkMinutes % 60;

  useEffect(() => {
    const loadAttendanceReport = async () => {
      try {
        setLoading(true);
        setReportError("");

        const params =
          reportType === "daily"
            ? {
                type: "daily",
                date: selectedPeriod,
              }
            : {
                type: "monthly",
                month: selectedPeriod,
              };

        const { data } = await http().get("/api/attendance/report", { params });

        setAttendanceRows(data.records || []);
      } catch (error) {
        console.error(
          "Attendance report error:",
          error.response?.data || error.message,
        );

        setAttendanceRows([]);

        setReportError(
          error.response?.data?.msg ||
            error.response?.data?.message ||
            error.message ||
            "Failed to load attendance report",
        );
      } finally {
        setLoading(false);
      }
    };

    loadAttendanceReport();
  }, [reportType, selectedPeriod]);

  const exportExcelCsv = () => {
    const reportDate = formatReportDate(new Date());

    const title = `ATTENDANCE REPORT - ${reportDate}`;

    const headers = [
      "Employee",
      "Date",
      "Status",
      "Clock In",
      "Clock Out",
      "Break Time (minutes)",
      "Work Time (minutes)",
    ];

    const rows = filteredRows.map((row) => [
      excelText(
        `${row.employeeName ?? ""} - ${
          row.employeeCode ?? row.employeeId ?? row.employeeID ?? ""
        }`,
      ),
      excelText(formatReportDate(row.date)),
      row.status ?? "",
      excelText(formatReportTime(row.checkInLocalTime ?? row.checkIn)),
      excelText(formatReportTime(row.checkOutLocalTime ?? row.checkOut)),
      Number(row.totalBreakMinutes) || 0,
      Number(row.totalWorkMinutes) || 0,
    ]);

    const csv = [[excelText(title)], [], headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `attendance-report-${reportType}-${selectedPeriod}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const exportPdf = () => {
    const report = document.querySelector(".attendance-print-area");

    if (!report) {
      console.error("Attendance report area not found");
      return;
    }

    const printWindow = window.open("", "_blank", "width=1100,height=800");

    if (!printWindow) {
      alert("Please allow pop-ups to print the report.");
      return;
    }

    const clonedReport = report.cloneNode(true);

    // Remove calendar, filters, buttons, and other print-hidden elements
    clonedReport
      .querySelectorAll('[class~="print:hidden"]')
      .forEach((element) => element.remove());

    // Remove the old component print CSS from the clone
    clonedReport.querySelectorAll("style").forEach((style) => {
      style.remove();
    });

    // Copy the application's styles into the print window
    const styles = Array.from(
      document.head.querySelectorAll('link[rel="stylesheet"], style'),
    )
      .map((element) => element.outerHTML)
      .join("\n");

    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();

      printWindow.onafterprint = () => {
        printWindow.close();
      };
    };

    printWindow.document.open();

    printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <base href="${document.baseURI}" />
        <title>Attendance Report</title>

        ${styles}

        <style>
          @page {
            size: A4 landscape;
            margin: 8mm;
          }

          * {
            box-sizing: border-box;
          }

          html,
          body {
            width: 100%;
            height: auto;
            min-height: 0;
            margin: 0;
            padding: 0;
            overflow: visible;
            background: white;
          }

          .attendance-print-area {
            position: static !important;
            width: 100% !important;
            max-width: none !important;
            height: auto !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            color: black !important;
          }

          .attendance-print-area > div {
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            gap: 8px !important;
          }

          header {
            background: white !important;
            color: black !important;
            box-shadow: none !important;
          }

          header * {
            color: black !important;
          }

          .overflow-x-auto {
            overflow: visible !important;
          }

          table {
            width: 100% !important;
            min-width: 0 !important;
            border-collapse: collapse !important;
            font-size: 10px !important;
          }

          th,
          td {
            border: 1px solid #ccc !important;
            padding: 6px !important;
            color: black !important;
          }

          tr,
          section {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .shadow-sm,
          .shadow-lg {
            box-shadow: none !important;
          }
        </style>
      </head>

      <body>
        ${clonedReport.outerHTML}
      </body>
    </html>
  `);

    printWindow.document.close();
  };

  return (
  <main className="attendance-print-area min-h-screen w-full min-w-0 max-w-full bg-slate-50 px-3 py-4 text-slate-800 sm:px-6 sm:py-6 print:bg-white print:p-0">
      <div className="mx-auto w-full min-w-0 max-w-7xl space-y-5">
        <header className="rounded-2xl bg-gradient-to-r from-slate-950 via-slate-800 to-emerald-950 p-5 text-white shadow-lg sm:p-7 print:rounded-none print:bg-white print:text-black print:shadow-none">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-emerald-200 print:text-slate-600">
                Money Servies
              </p>
              <h1 className="mt-2 text-2xl font-bold sm:text-3xl text-white">
                Attendance Report
              </h1>
            </div>
            <div className="flex flex-wrap gap-2 print:hidden">
              <button
                type="button"
                onClick={exportPdf}
                className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
              >
                Export PDF
              </button>
              <button
                type="button"
                onClick={exportExcelCsv}
                className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600"
              >
                Export Excel (CSV)
              </button>
            </div>
          </div>
        </header>

        <section className="flex min-w-0 flex-col gap-4">
          <div className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 print:hidden">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-bold">Choose report period</h2>
              <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1 print:hidden">
                {[
                  { value: "daily", label: "Daily" },
                  { value: "monthly", label: "Monthly" },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setReportType(option.value)}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                      reportType === option.value
                        ? "bg-emerald-700 text-white shadow-sm"
                        : "text-slate-600 hover:bg-white"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 print:hidden">
              {reportType === "daily" ? (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-600">
                    Gregorian date
                  </span>
                  <input
                    type="date"
                    value={formatGregorianDate(selectedDate)}
                    onChange={(event) => {
                      if (!event.target.value) return;
                      const [year, month, day] = event.target.value
                        .split("-")
                        .map(Number);
                      setSelectedDate(new Date(year, month - 1, day, 12));
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
              ) : (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-600">
                    Gregorian month
                  </span>
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(event) => setSelectedMonth(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
              )}
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-600">
                  Search employee
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Employee ID or name"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </label>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={() => setIsCalendarOpen((previous) => !previous)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 print:hidden"
              >
                <span>Afghanistan calendar</span>

                <span>{isCalendarOpen ? "Close ▲" : "Open ▼"}</span>
              </button>

              {isCalendarOpen && (
                <div className="mt-3 w-full">
                  <AfghanistanTripleCalendar />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <section className="w-full rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4 print:border-0 print:shadow-none">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Report summary</h2>

                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  {reportType === "daily" ? "Daily" : "Monthly"}
                </span>
              </div>

              <p className="mt-2 text-sm text-slate-500">
                Selected period:{" "}
                <span className="font-semibold text-slate-800" dir="ltr">
                  {selectedPeriod}
                </span>
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Employees", totalEmployees],
                  ["Present", totalPresent],
                  ["Absent", "—"],
                  [
                    "Work hours",
                    `${totalWorkHours} hr ${remainingWorkMinutes} min`,
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-2"
                  >
                    <p className="text-xs font-medium text-slate-500">
                      {label}
                    </p>

                    <p className="mt-1 text-xl font-bold text-slate-800">
                      {value}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 mb-20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Employee attendance</h2>
                <span className="text-xs text-slate-500">
                  {filteredRows.length} records
                </span>
              </div>
              <div className="mt-3 w-full min-w-0 overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="px-3 py-3 font-semibold">Date</th>
                      <th className="px-3 py-3 font-semibold">Employee</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-3 py-3 font-semibold">Clock In</th>
                      <th className="px-3 py-3 font-semibold">Clock Out</th>
                      <th className="px-3 py-3 font-semibold">Work</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center">
                          Loading attendance...
                        </td>
                      </tr>
                    ) : reportError ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-red-600"
                        >
                          {reportError}
                        </td>
                      </tr>
                    ) : filteredRows.length ? (
                      filteredRows.map((row) => (
                        <tr
                          key={row._id ?? row.employeeId}
                          className="border-t border-slate-100"
                        >
                            <td className="px-3 py-3 whitespace-nowrap">
  {row.date
    ? new Date(`${row.date}T12:00:00`).toLocaleDateString("en-US")
    : "—"}
</td>
                          <td className="px-3 py-3">
                            <span className="font-semibold">
                              {row.employeeName} - {row.employeeCode}
                            </span>
                          </td>
                          <td className="px-3 py-3">{row.status}</td>
                          <td className="px-3 py-3">
                            {formatReportTime(
                              row.checkInLocalTime ?? row.checkIn,
                            )}
                          </td>
                          <td className="px-3 py-3">
                            {formatReportTime(
                              row.checkOutLocalTime ?? row.checkOut,
                            )}
                          </td>
                          <td className="px-3 py-3">
                            {row.totalWorkMinutes ?? 0} min
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center">
                          <p className="font-semibold text-slate-700">
                            No attendance records loaded
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Connect the report API to show employees for this
                            period.
                          </p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </section>
      </div>

      <style>{`
  @media print {
    @page {
      size: A4 landscape;
      margin: 8mm;
    }

    html,
    body,
    #root {
      width: 100% !important;
      height: auto !important;
      min-height: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: visible !important;
    }

    body * {
      visibility: hidden !important;
    }

    .attendance-print-area,
    .attendance-print-area * {
      visibility: visible !important;
    }

    .attendance-print-area {
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  width: 100% !important;
  max-width: none !important;
  min-height: 0 !important;
  height: auto !important;
  max-height: none !important;
  overflow: visible !important;
  margin: 0 !important;
  padding: 0 !important;
  background: white !important;
  color: black !important;
}

    .attendance-print-area .print\\:hidden {
      display: none !important;
    }

    .attendance-print-area header {
      background: white !important;
      background-image: none !important;
      color: black !important;
      box-shadow: none !important;
    }

    .attendance-print-area header * {
      color: black !important;
    }

    .attendance-print-area .overflow-x-auto {
      overflow: visible !important;
    }

    .attendance-print-area table {
      width: 100% !important;
      min-width: 0 !important;
      border-collapse: collapse !important;
      font-size: 10px !important;
    }

    .attendance-print-area th,
    .attendance-print-area td {
      border: 1px solid #ccc !important;
      padding: 6px !important;
      color: black !important;
    }

    .attendance-print-area tr,
    .attendance-print-area section {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }

    .attendance-print-area .shadow-sm,
    .attendance-print-area .shadow-lg {
      box-shadow: none !important;
    }

    .attendance-print-area > div {
      width: 100% !important;
      max-width: 100% !important;
      gap: 8px !important;
    }
  }




}
`}</style>
    </main>
  );
}
