
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout, Button, Tooltip } from "antd";
import { LogoutOutlined } from "@ant-design/icons";
import AppLoader from "../loader";
import { http } from "../../Modules/http";

const { Header, Content } = Layout;

const EmployeeAttendanceLayout = ({ children }) => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const logoutFunc = async () => {
    try {
      setLoading(true);

      await http().post("/api/auth/logout");

      localStorage.removeItem("userInfo");
      localStorage.removeItem("branding");

      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout className="!min-h-screen !bg-slate-50">
      {loading && <AppLoader title="Signing Out..." />}

      <Header
        className="
          !h-[68px]
          !px-4
          md:!px-6
          !bg-gradient-to-r
          !from-[#101c32]
          !via-[#172943]
          !to-[#101c32]
          !flex
          !items-center
          !justify-end
          !shadow-lg
        "
      >
        <Tooltip title="Logout">
          <Button
            type="text"
            onClick={logoutFunc}
            className="
              !w-11
              !h-11
              !rounded-2xl
              !flex
              !items-center
              !justify-center
              !border
              !border-white/10
              !bg-white/[0.04]
              hover:!bg-red-500/15
              hover:!border-red-400/30
              !transition-all
              !duration-200
            "
            icon={
              <LogoutOutlined
                className="
                  !text-slate-300
                  hover:!text-red-400
                  !text-lg
                "
              />
            }
          />
        </Tooltip>
      </Header>

      <Content className="h-screen !bg-slate-50">
        {children}
      </Content>
    </Layout>
  );
};

export default EmployeeAttendanceLayout;
