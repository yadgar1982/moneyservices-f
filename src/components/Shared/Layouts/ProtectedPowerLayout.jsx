
import { Navigate, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import { http } from "../../Modules/http";
import PowerLayout from "./PowerLayout";

const ProtectedPowerLayout = () => {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const checkSession = async () => {
      try {
        const { data } = await http().get("/api/auth/session");

        console.log("POWER SESSION DATA:", data);
        console.log("POWER ROLE:", data?.user?.role);

        if (data?.authenticated === true && data?.user?.role === "power") {
          if (isMounted) {
            setAuthorized(true);
          }
        } else {
          if (isMounted) {
            setAuthorized(false);
          }
        }
      } catch (error) {
        console.error(
          "POWER SESSION ERROR:",
          error.response?.data || error.message
        );

        if (isMounted) {
          setAuthorized(false);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    checkSession();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!authorized) {
    return <Navigate to="/404" replace />;
  }

  return (
  <PowerLayout>
    <Outlet />
  </PowerLayout>
);
};

export default ProtectedPowerLayout;
