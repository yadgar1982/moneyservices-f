import { useEffect, useState } from "react";
import { http } from "../Modules/http";
import { Button, Card, Input, message } from "antd";

const EmployeeAttendance = () => {
  const [employeeCode, setEmployeeCode] = useState("");
  const [password, setPassword] = useState("");
  const [attendanceToken, setAttendanceToken] = useState("");
  const [verified, setVerified] = useState(false);
  const [attendance, setAttendance] = useState(null);
  const [status, setStatus] = useState("not-clocked-in");
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // greetings
  const greeting =
    currentTime.getHours() < 12
      ? "Good morning"
      : currentTime.getHours() < 17
        ? "Good afternoon"
        : "Good evening";

 const liveTime = currentTime.toLocaleTimeString("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

  const liveDate = currentTime.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const verifyEmployee = async () => {
    if (!employeeCode.trim() || !password) {
      message.warning("Enter Employee ID and password");
      return;
    }

    try {
      setLoading(true);

      const { data } = await http().post("/api/attendance/verify-employee", {
        employeeId: employeeCode.trim(),
        password,
      });

      if (!data.attendanceToken) {
        message.error("Attendance token was not received");
        return;
      }

      setAttendanceToken(data.attendanceToken);
      setVerified(true);
      setAttendance(data.attendance || null);
      setStatus(data.status || "not-clocked-in");

      message.success(`Welcome ${data.employee.fullname}`);
    } catch (error) {
      message.error(
        error.response?.data?.msg || "Employee verification failed",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAttendanceAction = async (endpoint) => {
    if (!attendanceToken) {
      message.error("Please verify the employee first");
      return;
    }

    try {
      setActionLoading(true);

      const config = {
        headers: {
          Authorization: `Bearer ${attendanceToken}`,
        },
      };

      const now = new Date();

      const pad = (value) => String(value).padStart(2, "0");

      const clientLocalDate = [
        now.getFullYear(),
        pad(now.getMonth() + 1),
        pad(now.getDate()),
      ].join("-");

      const clientLocalTime =
        [
          pad(now.getHours()),
          pad(now.getMinutes()),
          pad(now.getSeconds()),
        ].join(":") + `.${String(now.getMilliseconds()).padStart(3, "0")}`;

      const requestData = {
        ...(endpoint === "break/start" ? { type: "lunch" } : {}),
        clientTime: now.toISOString(),
        clientLocalDate,
        clientLocalTime,
        clientTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        clientUtcOffsetMinutes: -now.getTimezoneOffset(),
      };

      const { data } = await http().post(
        `/api/attendance/${endpoint}`,
        requestData,
        config,
      );

      message.success(data.msg || "Attendance updated");

      const { data: todayData } = await http().get(
        "/api/attendance/today",
        config,
      );

      setAttendance(todayData.attendance || null);
      setStatus(todayData.status || "not-clocked-in");
    } catch (error) {
      message.error(error.response?.data?.msg || "Attendance action failed");
    } finally {
      setActionLoading(false);
    }
  };
const formatTime = (date) => {
  if (!date) return "--";

  return new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
};

  const resetVerification = () => {
    setEmployeeCode("");
    setPassword("");
    setAttendanceToken("");
    setVerified(false);
    setAttendance(null);
    setStatus("not-clocked-in");
  };

  const openBreak = attendance?.breaks?.find(
    (item) => item.startTime && !item.endTime,
  );

  //  analog clock
  const hours = currentTime.getHours();
  const minutes = currentTime.getMinutes();
  const seconds = currentTime.getSeconds();

  const hourAngle = (hours % 12) * 30 + minutes * 0.5;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const secondAngle = seconds * 6;

  return (
    <div className="h-[95vh] w-full flex justify-cneter items-center  overflow-x-hidden bg-white  ">
      <div className="flex h-[97vh] w-full items-center justify-center px-4 py-3 sm:px-6 lg:px-0 ">
        {/* Main attendance layout */}
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-5 border border-slate-300 rounded shadow-xl p-6">
          {/* LEFT SIDE: Clock and welcome */}
          <section className="flex flex-col items-center justify-center text-center lg:items-center lg:text-center  bg-transparent rounded-lg">
            <div className="mb-5 flex h-44 w-44 items-center justify-center rounded-full bg-gradient-to-br from-slate-300 via-white to-slate-400 p-[5px] shadow-[0_18px_45px_rgba(100,116,139,0.24)] transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_24px_55px_rgba(100,116,139,0.32)] sm:h-60 sm:w-60 md:h-65 md:w-65 lg:h-[340px] lg:w-[340px]">
              <div className="relative mx-auto w-full max-w-[340px] aspect-square">
                {/* Soft metallic glow */}
                <div className="absolute inset-8 rounded-full bg-amber-200/30 blur-3xl" />

                <svg
                  viewBox="0 0 240 240"
                  className="relative h-full w-full drop-shadow-[0_18px_24px_rgba(148,163,184,0.25)]"
                  role="img"
                  aria-label="Live analog attendance clock"
                >
                  <defs>
                    {/* Shiny silver outer frame */}
                    <linearGradient
                      id="silverFrame"
                      x1="0"
                      y1="0"
                      x2="1"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="16%" stopColor="#9ca3af" />
                      <stop offset="32%" stopColor="#f8fafc" />
                      <stop offset="50%" stopColor="#cbd5e1" />
                      <stop offset="70%" stopColor="#ffffff" />
                      <stop offset="86%" stopColor="#94a3b8" />
                      <stop offset="100%" stopColor="#e2e8f0" />
                    </linearGradient>

                    {/* Elegant gold bezel */}
                    <linearGradient id="goldBezel" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#fff7cc" />
                      <stop offset="22%" stopColor="#d6a84b" />
                      <stop offset="42%" stopColor="#fff1a8" />
                      <stop offset="65%" stopColor="#b8862b" />
                      <stop offset="82%" stopColor="#f8df82" />
                      <stop offset="100%" stopColor="#9f741e" />
                    </linearGradient>

                    {/* Ivory clock face */}
                    <radialGradient id="clockFace" cx="35%" cy="25%" r="80%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="75%" stopColor="#fffdf5" />
                      <stop offset="100%" stopColor="#f5ead0" />
                    </radialGradient>

                    {/* Gold hands */}
                    <linearGradient id="goldHands" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#8a5d16" />
                      <stop offset="45%" stopColor="#f8df82" />
                      <stop offset="100%" stopColor="#b8862b" />
                    </linearGradient>
                  </defs>

                  {/* Silver body */}
                  <circle
                    cx="120"
                    cy="120"
                    r="116"
                    fill="url(#silverFrame)"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />

                  {/* Gold bezel */}
                  <circle
                    cx="120"
                    cy="120"
                    r="104"
                    fill="url(#goldBezel)"
                    stroke="#b88935"
                    strokeWidth="1.5"
                  />

                  {/* Clock face */}
                  <circle
                    cx="120"
                    cy="120"
                    r="96"
                    fill="url(#clockFace)"
                    stroke="#e7d5a4"
                    strokeWidth="1.5"
                  />

                  {/* Minute markers */}
                  {Array.from({ length: 60 }, (_, i) => (
                    <line
                      key={i}
                      x1="120"
                      y1={i % 5 === 0 ? 31 : 35}
                      x2="120"
                      y2={i % 5 === 0 ? 43 : 39}
                      stroke={i % 5 === 0 ? "#9b762f" : "#c9b98f"}
                      strokeWidth={i % 5 === 0 ? "2.2" : "1"}
                      strokeLinecap="round"
                      transform={`rotate(${i * 6} 120 120)`}
                    />
                  ))}

                  {/* Hour numbers */}
                  {Array.from({ length: 12 }, (_, i) => {
                    const number = i === 0 ? 12 : i;
                    const angle = (i * 30 - 90) * (Math.PI / 180);
                    const x = 120 + 66 * Math.cos(angle);
                    const y = 120 + 66 * Math.sin(angle);

                    return (
                      <text
                        key={i}
                        x={x}
                        y={y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="13"
                        fontWeight="600"
                        fill="#6b5126"
                      >
                        {number}
                      </text>
                    );
                  })}

                  {/* Hour hand */}
                  <line
                    x1="120"
                    y1="120"
                    x2="120"
                    y2="90"
                    stroke="url(#goldHands)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    transform={`rotate(${hourAngle} 120 120)`}
                  />

                  {/* Minute hand */}
                  <line
                    x1="120"
                    y1="120"
                    x2="120"
                    y2="60" // was 60 — longer minute hand
                    stroke="url(#goldHands)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    transform={`rotate(${minuteAngle} 120 120)`}
                  />

                  {/* Second hand */}
                  <line
                    x1="120"
                    y1="135"
                    x2="120"
                    y2="45"
                    stroke="#b45309"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    transform={`rotate(${secondAngle} 120 120)`}
                  />

                  {/* Extra decorative gold hand */}
                  <line
                    x1="120"
                    y1="120"
                    x2="120"
                    y2="160"
                    stroke="#c49a45"
                    strokeWidth="4"
                    strokeLinecap="round"
                    transform={`rotate(${hourAngle + 180} 120 120)`}
                    opacity="0.9"
                  />

                  {/* Extra fine silver hand */}
                  <line
                    x1="120"
                    y1="120"
                    x2="120"
                    y2="175"
                    stroke="#265daa"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    transform={`rotate(${minuteAngle + 180} 120 120)`}
                    opacity="0.95"
                  />
                  {/* Gold center */}
                  <circle
                    cx="120"
                    cy="120"
                    r="9"
                    fill="url(#goldBezel)"
                    stroke="#9f741e"
                    strokeWidth="1.5"
                  />
                  <circle cx="120" cy="120" r="3" fill="#fff8dc" />

                  {/* Glass shine */}
                  <path
                    d="M 52 66 A 92 92 0 0 1 170 43"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="5"
                    strokeLinecap="round"
                    opacity="0.65"
                  />
                </svg>
              </div>
            </div>

            <h1 className="max-w-lg text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              {status === "clocked-out"
                ? "See you tomorrow!"
                : status === "on-break"
                  ? "Enjoy your lunch"
                  : status === "working"
                    ? "Have a productive day"
                    : "Employee Attendance"}
            </h1>

            <p className="mt-0 text-sm font-medium text-slate-400">
              {liveDate}
            </p>

            <div className="mt-2 hidden items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-xs text-slate-500 shadow-sm lg:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Your time, your workday
            </div>
          </section>

          {/* RIGHT SIDE: Attendance form and actions */}
          <div className=" lg:h-full lg:min-h-0 lg:overflow-y-auto lg:pr-1  bg-transparent rounded-lg transition-all duration-300 flex w-full justify-between items-center ">
            <Card
              className="!overflow-hidden  !border-none !p-3 w-full "
              styles={{
                body: {
                  padding: "clamp(18px, 2.2vw, 30px)",
                },
              }}
            >
              {!verified && (
                <div className="space-y-5">
                  <div className="mb-2">
                    <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                      Welcome back
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Sign in to manage your attendance.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      Employee ID
                    </label>
                    <Input
                      size="medium"
                      placeholder="Enter your employee ID"
                      value={employeeCode}
                      onChange={(e) => setEmployeeCode(e.target.value)}
                      disabled={loading}
                      className="!rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      Password
                    </label>
                    <Input.Password
                      size="medium"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={loading}
                      className="!rounded-xl"
                    />
                  </div>

                  <Button
                    type="primary"
                    block
                    size="large"
                    loading={loading}
                    onClick={verifyEmployee}
                    className="!mt-2 !h-12 !rounded-xl !bg-[#2563eb] !font-medium !shadow-md !shadow-blue-600/15 transition-all duration-300 hover:!-translate-y-0.5 hover:!bg-[#1d4ed8] hover:!shadow-lg"
                  >
                    Verify & Continue
                  </Button>

                  <p className="pt-1 text-center text-xs text-slate-400">
                    Secure employee access
                  </p>
                </div>
              )}

              {verified && (
                <div className="space-y-5">
                  {/* Employee status */}
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-5">
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                        Employee ID
                      </p>
                      <p className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
                        {employeeCode}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Verified successfully
                      </p>
                    </div>

                    <div
                      className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-medium ${
                        status === "working"
                          ? "bg-emerald-50 text-emerald-700"
                          : status === "on-break"
                            ? "bg-amber-50 text-amber-700"
                            : status === "clocked-out"
                              ? "bg-slate-100 text-slate-600"
                              : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          status === "working"
                            ? "bg-emerald-500"
                            : status === "on-break"
                              ? "bg-amber-500"
                              : status === "clocked-out"
                                ? "bg-slate-400"
                                : "bg-blue-500"
                        }`}
                      />
                      {status === "working"
                        ? "Working"
                        : status === "on-break"
                          ? "On Break"
                          : status === "clocked-out"
                            ? "Completed"
                            : "Ready"}
                    </div>
                  </div>

                  {/* Clock times */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 transition-all duration-300 hover:-translate-y-1 hover:border-blue-100 hover:bg-white hover:shadow-md sm:p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Clock In
                      </p>
                      <p className="mt-2 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                        {formatTime(attendance?.checkIn)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 transition-all duration-300 hover:-translate-y-1 hover:border-blue-100 hover:bg-white hover:shadow-md sm:p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Clock Out
                      </p>
                      <p className="mt-2 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                        {formatTime(attendance?.checkOut)}
                      </p>
                    </div>
                  </div>

                  {/* Work summary */}
                  <div className="grid grid-cols-2 divide-x divide-slate-100 rounded-xl border border-slate-100 bg-white">
                    <div className="p-3 transition-colors duration-300 hover:bg-blue-50/40 sm:p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Total Work
                      </p>
                      <p className="mt-2 text-xl font-semibold text-slate-900">
                        {attendance?.totalWorkMinutes || 0}
                        <span className="ml-1 text-sm font-normal text-slate-400">
                          min
                        </span>
                      </p>
                    </div>

                    <div className="p-3 transition-colors duration-300 hover:bg-amber-50/40 sm:p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Break Time
                      </p>
                      <p className="mt-2 text-xl font-semibold text-slate-900">
                        {attendance?.totalBreakMinutes || 0}
                        <span className="ml-1 text-sm font-normal text-slate-400">
                          min
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Existing attendance actions - unchanged */}

                  <div className="border-t border-slate-100 pt-5 flex flex-col gap-3">
                    {status === "not-clocked-in" && (
                      <Button
                        type="primary"
                        block
                        size="large"
                        loading={actionLoading}
                        onClick={() => handleAttendanceAction("clock-in")}
                        className="!h-12 !rounded-xl !bg-[#2563eb] !font-medium !shadow-md !shadow-blue-600/15 transition-all duration-300 hover:!-translate-y-0.5 hover:!bg-[#1d4ed8] hover:!shadow-lg"
                      >
                        Clock In
                      </Button>
                    )}

                    {status === "working" && (
                      <>
                        {/* Start Lunch Break stays full width */}
                        <Button
                          type="primary"
                          block
                          size="large"
                          loading={actionLoading}
                          onClick={() => handleAttendanceAction("break/start")}
                          className="!h-10 !rounded-xl !bg-[#2563eb] !font-medium !shadow-md !shadow-blue-600/15 transition-all duration-300 hover:!-translate-y-0.5 hover:!bg-[#1d4ed8] hover:!shadow-lg"
                        >
                          Start Lunch Break
                        </Button>

                        {/* Clock Out and Log Out in one row */}
                        <div className="grid grid-cols-2 gap-3">
                          <Button
                            block
                            size="large"
                            loading={actionLoading}
                            onClick={() => handleAttendanceAction("clock-out")}
                            className="!h-10 !rounded-xl !font-medium !text-slate-100 !bg-red-500 transition-all duration-300 hover:!bg-red-300 hover:!shadow-md"
                          >
                            Clock Out
                          </Button>

                          <Button
                            block
                            disabled={actionLoading}
                            onClick={resetVerification}
                            className="!h-10 !rounded-xl !border-slate-200 !text-slate-100 !font-bold !bg-green-500  transition-all duration-300 hover:!border-slate-300 hover:!bg-green-200 hover:!text-slate-700"
                          >
                            Log Out
                          </Button>
                        </div>
                      </>
                    )}

                    {status === "on-break" && (
                      <>
                        {/* End Lunch Break stays full width */}
                        <Button
                          type="primary"
                          block
                          size="large"
                          loading={actionLoading}
                          onClick={() => handleAttendanceAction("break/end")}
                          className="!h-10 !rounded-xl !bg-emerald-600 !font-medium !shadow-md !shadow-emerald-600/15 transition-all duration-300 hover:!-translate-y-0.5 hover:!bg-emerald-700 hover:!shadow-lg"
                        >
                          End Lunch Break
                        </Button>

                        {/* Clock Out and Log Out remain visible */}
                        <div className="grid grid-cols-2 gap-3">
                          <Button
                            block
                            size="large"
                            loading={actionLoading}
                            onClick={() => handleAttendanceAction("clock-out")}
                            className="!h-10 !rounded-xl !font-medium !text-green-900 !bg-green-200 transition-all duration-300 hover:!bg-green-300 hover:!shadow-md"
                          >
                            Clock Out
                          </Button>

                          <Button
                            block
                            disabled={actionLoading}
                            onClick={resetVerification}
                            className="!h-10 !rounded-xl !border-slate-200 !text-slate-500 transition-all duration-300 hover:!border-slate-300 hover:!bg-slate-50 hover:!text-slate-700"
                          >
                            Log Out
                          </Button>
                        </div>
                      </>
                    )}

                    {status === "clocked-out" && (
                      <>
                        <div className="flex h-10 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 text-center">
                          <p className="text-sm font-medium text-emerald-700">
                            Attendance completed for today
                          </p>
                        </div>

                        <Button
                          block
                          disabled={actionLoading}
                          onClick={resetVerification}
                          className="!h-10 !rounded-xl !border-slate-200 !text-slate-500 transition-all duration-300 hover:!border-slate-300 hover:!bg-slate-50 hover:!text-slate-700"
                        >
                          Log Out
                        </Button>
                      </>
                    )}

                    {openBreak && (
                      <p className="mt-1 text-center text-xs font-medium text-amber-700">
                        Current break: {openBreak.type}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeAttendance;
