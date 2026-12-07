import React, { lazy, Suspense } from "react";
import { Route, Routes, BrowserRouter as Router } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "./redux/store";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Authentication
const Home = lazy(() => import("./components/home"));

// Shared dashboards
const Homedash = lazy(() => import("./components/Shared/dashboard/Home-dash"));
const AdminDash = lazy(
  () => import("./components/Shared/dashboard/Admin-dash"),
);
const CustomerDash = lazy(
  () => import("./components/Shared/dashboard/Customer-dash"),
);
const PowerDash = lazy(
  () => import("./components/Shared/dashboard/Power-dash"),
);
const EmpDash = lazy(
  () => import("./components/Shared/dashboard/Emp-dash"),
);

// User pages
const Transactions = lazy(() => import("./components/User/transactions"));
const Accounts = lazy(() => import("./components/User/account"));
const Commissions = lazy(() => import("./components/User/Comission"));
const Vault = lazy(() => import("./components/User/Vault"));

// Admin pages
const Register = lazy(() => import("./components/Admin/register"));
const Branding = lazy(() => import("./components/Admin/branding"));
const Currency = lazy(() => import("./components/Admin/currency"));
const Branches = lazy(() => import("./components/Admin/branches"));
const Backup = lazy(() => import("./components/Shared/Backup/Backup"));
const EmployeeAttendance = lazy(
  () => import("./components/Admin/EmployeeAttendance"),
);
const AttendanceReport = lazy(
  () => import("./components/Shared/AttendanceReport"),
);

// Layouts
import ProtectedLayout from "./components/Shared/Layouts/ProtectedLayout";
import ProtectedAdminLayout from "./components/Shared/Layouts/ProtectedAdminLayout";
import ProtectedPowerLayout from "./components/Shared/Layouts/ProtectedPowerLayout";
import ProtectedEmployeeLayout from "./components/Shared/Layouts/ProtectedEmployeeLayout";
import ProtectedEmpLayout from "./components/Shared/Layouts/ProtectedEmpLayout";

const NotFound = lazy(() => import("./components/Shared/NotFound"));

const PageLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-slate-50">
    <div className="text-center">
      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-700" />
      <p className="mt-3 text-sm font-medium text-slate-600">
        Loading application...
      </p>
    </div>
  </div>
);

const App = () => {
  return (
    <Provider store={store}>
      <Router>
        <ToastContainer
          position="top-right"
          autoClose={3000}
          newestOnTop
          closeOnClick
          pauseOnFocusLoss
          draggable
          pauseOnHover
        />

        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Authentication */}
            <Route path="/" element={<Home />} />

            {/* User routes */}
            <Route element={<ProtectedLayout allowedRoles={["user"]} />}>
              <Route path="/user-dash" element={<Homedash />} />
              <Route path="/transaction" element={<Transactions />} />
              <Route path="/account" element={<Accounts />} />
              <Route path="/comissions" element={<Commissions />} />
              <Route path="/vault" element={<Vault />} />
            </Route>

            {/* Customer routes */}
            <Route element={<ProtectedLayout allowedRoles={["customer"]} />}>
              <Route path="/customer-dash" element={<CustomerDash />} />
            </Route>

            {/* Customer routes */}
            <Route element={<ProtectedEmpLayout allowedRoles={["customer"]} />}>
              <Route path="/emp-dash" element={<EmpDash />} />
            </Route>

            {/* Power routes */}
            <Route element={<ProtectedPowerLayout />}>
              <Route path="/power-dash" element={<PowerDash />} />
              <Route path="/power/register" element={<Register />} />
              <Route path="/power/branding" element={<Branding />} />
              <Route path="/power/currency" element={<Currency />} />
              <Route path="/power/branch" element={<Branches />} />
              <Route path="/power/backup" element={<Backup />} />
              <Route path="/power/attendance-report" element={<AttendanceReport />}/>
            </Route>

            {/* Employee Attendance Dashboard */}
            <Route element={<ProtectedEmployeeLayout />}>
              <Route
                path="/employee/attendance"
                element={<EmployeeAttendance />}
              />
            </Route>

            {/* Admin routes */}
            <Route element={<ProtectedAdminLayout />}>
              <Route path="/admin-dash" element={<AdminDash />} />
              <Route path="/backup" element={<Backup />} />
              <Route path="/register" element={<Register />} />
              <Route path="/branding" element={<Branding />} />
              <Route path="/currency" element={<Currency />} />
              <Route path="/branch" element={<Branches />} />
              <Route path="/admin/attendance-report" element={<AttendanceReport />}
              />
            </Route>
            <Route path="/404" element={<NotFound />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Router>
    </Provider>
  );
};

export default App;
