
import { Navigate, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import { http } from "../../Modules/http";
import EmployeeAttendanceLayout from "./EmployeeAttendanceLayout";

const ProtectedEmployeeLayout = () => {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data } = await http().get("/api/auth/session");

        const isAdmin = data.user?.role === "admin";

        const isActiveEmployee =
          data.user?.isEmployee === true &&
          data.user?.isActive === true;

        if (data.authenticated && (isAdmin || isActiveEmployee)) {
          setAuthorized(true);
        } else {
          setAuthorized(false);
        }
      } catch (error) {
        setAuthorized(false);
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!authorized) {
    return <Navigate to="/404" replace />;
  }

  return (
    <EmployeeAttendanceLayout>
      <Outlet />
    </EmployeeAttendanceLayout>
  );
};

export default ProtectedEmployeeLayout;
