import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AppLoader from "../loader";
import { http } from "../../Modules/http";

import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
  UserAddOutlined,
  HomeOutlined,
  DollarCircleFilled,
  TransactionOutlined,
  WalletOutlined,
  BellOutlined,
} from "@ant-design/icons";

import {
  Button,
  Layout,
  Menu,
  Tooltip,
  Drawer,
  Badge,
  Popover,
  List,
  Empty,
  Spin,
} from "antd";

const { Header, Content } = Layout;

const CustomerLayout = ({ children }) => {
  const [userInf, setUserInf] = useState(null);
  const [openDrawer, setOpenDrawer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  // =========================================================
  // USER INFORMATION
  // =========================================================
  useEffect(() => {
    const stored = localStorage.getItem("userInfo");

    if (stored) {
      try {
        setUserInf(JSON.parse(stored));
      } catch (error) {
        console.error("Invalid userInfo:", error);
      }
    }
  }, []);

  // =========================================================
  // USER NOTIFICATIONS
  // =========================================================
  const fetchNotifications = async () => {
    try {
      setNotificationsLoading(true);
      const response = await http().get("/api/notification/my");
      const data = response?.data;

      setNotifications(
        Array.isArray(data)
          ? data
          : Array.isArray(data?.notifications)
            ? data.notifications
            : Array.isArray(data?.data)
              ? data.data
              : [],
      );
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setNotificationsLoading(false);
    }
  };

  useEffect(() => {
    if (userInf) {
      fetchNotifications();
    }
  }, [userInf]);

  const unreadNotificationList = notifications.filter(
    (notification) => !notification.isRead,
  );

  const unreadNotifications = unreadNotificationList.length;

  const handleNotificationClick = async (notification) => {
    if (!notification?._id || notification.isRead) return;

    try {
      await http().put(`/api/notification/read/${notification._id}`);

      // Remove it from the dropdown after marking as read
      setNotifications((prev) =>
        prev.filter((item) => item._id !== notification._id),
      );
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  // =========================================================
  // NAVIGATION
  // =========================================================
  const nav = ({ key }) => {
    navigate(key);
    setOpenDrawer(false);
  };

  // =========================================================
  // MENU ITEMS
  // =========================================================
  const menuItems = [
    {
      key: "/customer-dash",
      icon: <HomeOutlined />,
      label: "Dashboard",
    },
  ];

  // =========================================================
  // LOGOUT
  // =========================================================
  const logoutFunc = async () => {
    try {
      setLoading(true);

      await new Promise((resolve) => setTimeout(resolve, 1200));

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
    <Layout className="!min-h-screen !bg-[#f8fafc]">
      {/* LOADING */}
      {loading && <AppLoader title="Signing Out..." />}

      <Layout>
        {/* =====================================================
            NAVBAR
        ===================================================== */}
        <Header
          className="
            !h-[68px]
            !px-3
            md:!px-5
            !bg-gradient-to-r !from-[#101c32] !via-[#172943] !to-[#101c32] !shadow-[0_7px_22px_rgba(15,23,42,0.18)] !relative !z-[5]
            !flex
            !items-center
            !justify-between
            !border-0
            !shadow-lg
          "
        >
          {/* ===================================================
              LEFT SIDE
          =================================================== */}
          <div className="flex items-center gap-1 min-w-0 flex-1">
            {/* LOGO + BRAND */}
            <div className="flex items-center gap-3 mr-2">
              <div
                className="
                  !w-10
                  !h-10
                  !rounded-xl
                  !bg-gradient-to-br
                  !from-blue-500
                  !to-cyan-400
                  !flex
                  !items-center
                  !justify-center
                  !shadow-md
                  !flex-shrink-0
                "
              >
                <span className="!text-white !font-bold !text-sm">MS</span>
              </div>

              <div className="hidden lg:flex flex-col justify-center">
                <div className="!text-white !font-semibold !text-sm !leading-4">
                  Money Services
                </div>

                <div className="!text-slate-400 !text-[10px] !leading-4">
                  Management System
                </div>
              </div>
            </div>
          </div>

          {/* ===================================================
                RIGHT SIDE - USER, NOTIFICATIONS, LOGOUT
            =================================================== */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* USER PROFILE */}
            <div
              className="
      hidden sm:flex items-center gap-3
      h-[46px] px-3
      rounded-2xl
      border border-white/10
      bg-white/[0.06]
      shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]
      transition-all duration-200
      hover:bg-white/[0.10]
    "
            >
              {/* AVATAR */}
              <div
                className="
        w-9 h-9 rounded-full
        flex items-center justify-center
        bg-gradient-to-br from-sky-400 to-cyan-400
        ring-2 ring-white/10
        shadow-md shadow-sky-900/20
        flex-shrink-0
      "
              >
                <span className="text-white font-bold text-sm">
                  {userInf?.fullname
                    ? userInf.fullname.charAt(0).toUpperCase()
                    : "U"}
                </span>
              </div>

              {/* USER DETAILS */}
              <div className="flex flex-col justify-center min-w-0">
                <span
                  className="
          text-white text-xs font-semibold
          leading-4 truncate max-w-[130px]
        "
                  title={userInf?.fullname}
                >
                  {userInf?.fullname || "System User"}
                </span>
              </div>
            </div>

            {/* LOGOUT */}
            <Tooltip title="Logout">
              <Button
                type="text"
                onClick={logoutFunc}
                className="
        !w-11 !h-11
        !rounded-2xl
        !flex !items-center !justify-center
        !border !border-white/10
        !bg-white/[0.04]
        hover:!bg-red-500/15
        hover:!border-red-400/30
        hover:!-translate-y-0.5
        !transition-all !duration-200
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
          </div>
        </Header>

        {/* =====================================================
            CONTENT
        ===================================================== */}
        <Content
          style={{
            margin: 0,
            padding: 0,
            minHeight: 280,
            background: "#f8fafc",
          }}
          className="!h-screen !overflow-auto"
        >
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default CustomerLayout;
