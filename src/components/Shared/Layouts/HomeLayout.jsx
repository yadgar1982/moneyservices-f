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
  BookOutlined,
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

const HomeLayout = ({ children }) => {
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

  const notificationContent = (
    <div className="w-[300px] sm:w-[360px] max-h-[420px] overflow-y-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="font-semibold text-slate-800">Notifications</span>
        <Button size="small" type="text" onClick={fetchNotifications}>
          Refresh
        </Button>
      </div>

      {notificationsLoading ? (
        <div className="py-8 flex justify-center">
          <Spin />
        </div>
     ) : unreadNotificationList.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No notifications"
        />
      ) : (
        <List
          dataSource={unreadNotificationList}
          renderItem={(notification) => (
            <List.Item
              onClick={() => handleNotificationClick(notification)}
              className={`!cursor-pointer !px-2 !rounded-lg hover:!bg-slate-50 ${
                notification.isRead ? "" : "!bg-blue-50"
              }`}
            >
             
<div className="w-full">
  <div className="flex items-start justify-between gap-2">
    <span className="text-sm text-slate-800">
      {notification.message}
    </span>

    {!notification.isRead && (
      <span className="mt-1 w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
    )}
  </div>

  <div className="text-xs text-slate-500 mt-1">
    Transaction: {notification.transactionId}
  </div>

  <div className="mt-2 rounded-lg bg-white border border-slate-100 p-2 space-y-1">
    <div className="flex justify-between gap-3 text-xs">
      <span className="text-slate-500">Account No.</span>
      <span className="font-medium text-slate-700">
        {notification.accountNo || "-"}
      </span>
    </div>

    <div className="flex justify-between gap-3 text-xs">
      <span className="text-slate-500">Amount</span>
      <span className="font-semibold text-slate-800">
        {notification.currency}{" "}
        {Number(notification.amount || 0).toLocaleString()}
      </span>
    </div>

    <div className="text-xs text-slate-500">
      <span className="font-medium">Details:</span>{" "}
      {notification.details || "-"}
    </div>
  </div>

  {notification.createdAt && (
    <div className="text-[11px] text-slate-400 mt-1">
      {new Date(notification.createdAt).toLocaleString()}
    </div>
  )}
</div>

            </List.Item>
          )}
        />
      )}
    </div>
  );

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
      key: "/user-dash",
      icon: <HomeOutlined />,
      label: "Dashboard",
    },
    {
      key: "/transaction",
      icon: <TransactionOutlined />,
      label: "Transaction",
    },
    {
      key: "/account",
      icon: <UserAddOutlined />,
      label: "Account",
    },
    {
      key: "/comissions",
      icon: <DollarCircleFilled />,
      label: "Fees / Charges",
    },
    {
      key: "/vault",
      icon: <WalletOutlined />,
      label: "Vault",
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
            {/* MENU BUTTON */}
            <Button
              type="text"
              onClick={() => setOpenDrawer(true)}
              className="
                !w-10
                !h-10
                !flex
                !items-center
                !justify-center
                !rounded-xl
                hover:!bg-white/10
              "
              icon={<MenuUnfoldOutlined className="!text-white !text-xl" />}
            />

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

            {/* =================================================
                DESKTOP NAVIGATION
            ================================================= */}
            <Menu
              mode="horizontal"
              theme="dark"
              items={menuItems}
              selectedKeys={[location.pathname]}
              onClick={nav}
              className="
                modern-navbar-menu !bg-transparent !border-0 hidden md:flex !items-center !gap-1 !px-2
                [&_.ant-menu-item]:!inline-flex [&_.ant-menu-item]:!items-center [&_.ant-menu-item]:!justify-center
                [&_.ant-menu-item]:!h-11 [&_.ant-menu-item]:!leading-none [&_.ant-menu-item]:!mx-[3px]
                [&_.ant-menu-item]:!px-[15px] [&_.ant-menu-item]:!rounded-[13px] [&_.ant-menu-item]:!border
                [&_.ant-menu-item]:!border-white/10 [&_.ant-menu-item]:!text-slate-300 [&_.ant-menu-item]:!text-[13px]
                [&_.ant-menu-item]:!font-semibold [&_.ant-menu-item]:!bg-gradient-to-br
                [&_.ant-menu-item]:!from-white/10 [&_.ant-menu-item]:!to-white/[0.03]
                [&_.ant-menu-item]:!shadow-[0_4px_0_rgba(4,12,27,0.38),0_7px_13px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.12)]
                [&_.ant-menu-item]:!transition-all [&_.ant-menu-item]:!duration-200
                [&_.ant-menu-item:hover]:!text-white [&_.ant-menu-item:hover]:!-translate-y-[3px]
                [&_.ant-menu-item:hover]:!border-sky-300/30 [&_.ant-menu-item:hover]:!bg-[#263f61]
                [&_.ant-menu-item-selected]:!text-white [&_.ant-menu-item-selected]:!-translate-y-0.5
                [&_.ant-menu-item-selected]:!border-sky-300/70 [&_.ant-menu-item-selected]:!bg-gradient-to-br
                [&_.ant-menu-item-selected]:!from-[#2878ed] [&_.ant-menu-item-selected]:!via-[#168fe5]
                [&_.ant-menu-item-selected]:!to-[#08a9c5]
                [&_.ant-menu-item-selected]:!shadow-[0_5px_0_#1554a5,0_9px_17px_rgba(14,116,220,0.25),inset_0_1px_0_rgba(255,255,255,0.34)]
                [&_.ant-menu-item::after]:!hidden [&_.ant-menu-item_.anticon]:!text-base [&_.ant-menu-item_.anticon]:!mr-2
              "
              style={{
                flex: 1,
                minWidth: 0,
                whiteSpace: "nowrap",
              }}
            />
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

      <span
        className="
          text-slate-400 text-[11px]
          leading-4 truncate max-w-[130px]
        "
        title={userInf?.branch}
      >
        {userInf?.branch || "Main"}
      </span>
    </div>
  </div>

  {/* NOTIFICATION BELL */}
  <Tooltip title="Notifications">
    <Popover
      content={notificationContent}
      trigger="click"
      placement="bottomRight"
      open={notificationOpen}
      onOpenChange={setNotificationOpen}
    >
      <Badge
        count={unreadNotifications}
        size="small"
        offset={[-3, 3]}
        overflowCount={99}
      >
        <Button
          type="text"
          className="
            !w-11 !h-11
            !rounded-2xl
            !flex !items-center !justify-center
            !border !border-white/10
            !bg-white/[0.04]
            hover:!bg-white/10
            hover:!border-white/20
            hover:!-translate-y-0.5
            !transition-all !duration-200
          "
          icon={
            <BellOutlined
              className="!text-slate-200 !text-lg"
            />
          }
        />
      </Badge>
    </Popover>
  </Tooltip>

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
            MOBILE DRAWER
        ===================================================== */}
        <Drawer
          placement="left"
          open={openDrawer}
          onClose={() => setOpenDrawer(false)}
          width={275}
          closable={false}
          styles={{
            body: {
              padding: 0,
              background: "#f8fafc",
            },
          }}
        >
          <div className="!flex !flex-col !h-full !bg-[#f8fafc]">
            {/* DRAWER HEADER */}
            <div
              className="
                !h-[68px]
                !px-5
                !bg-[#0f172a]
                !flex
                !items-center
                !justify-between
              "
            >
              <div className="!flex !items-center !gap-3">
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
                  "
                >
                  <span className="!text-white !font-bold !text-sm">MS</span>
                </div>

                <div>
                  <div className="!text-white !font-semibold !text-sm">
                    Money Services
                  </div>

                  <div className="!text-slate-400 !text-[10px]">
                    Management System
                  </div>
                </div>
              </div>

              <Button
                type="text"
                onClick={() => setOpenDrawer(false)}
                icon={<MenuFoldOutlined />}
                className="
                  !text-slate-300
                  hover:!text-white
                  hover:!bg-white/10
                  !rounded-lg
                "
              />
            </div>

            {/* DRAWER NAVIGATION */}
            <div className="!p-3">
              <div
                className="
                  !px-3
                  !pt-2
                  !pb-3
                  !text-[10px]
                  !font-semibold
                  !uppercase
                  !tracking-widest
                  !text-slate-400
                "
              >
                Navigation
              </div>

              <Menu
                mode="inline"
                theme="light"
                items={menuItems}
                selectedKeys={[location.pathname]}
                onClick={nav}
                className="
                  modern-drawer-menu !border-0 !bg-transparent !w-full
                  [&_.ant-menu-item]:!flex [&_.ant-menu-item]:!items-center [&_.ant-menu-item]:!h-[49px]
                  [&_.ant-menu-item]:!leading-none [&_.ant-menu-item]:!my-2 [&_.ant-menu-item]:!mx-0
                  [&_.ant-menu-item]:!px-4 [&_.ant-menu-item]:!rounded-[13px] [&_.ant-menu-item]:!border
                  [&_.ant-menu-item]:!border-slate-200 [&_.ant-menu-item]:!text-slate-600
                  [&_.ant-menu-item]:!text-[13px] [&_.ant-menu-item]:!font-semibold
                  [&_.ant-menu-item]:!bg-gradient-to-br [&_.ant-menu-item]:!from-white [&_.ant-menu-item]:!to-slate-100
                  [&_.ant-menu-item]:!shadow-[0_4px_0_#e2e8f0,0_6px_12px_rgba(15,23,42,0.055),inset_0_1px_0_#fff]
                  [&_.ant-menu-item]:!transition-all [&_.ant-menu-item]:!duration-200
                  [&_.ant-menu-item:hover]:!text-blue-700 [&_.ant-menu-item:hover]:!translate-x-[3px]
                  [&_.ant-menu-item-selected]:!text-white [&_.ant-menu-item-selected]:!border-blue-400
                  [&_.ant-menu-item-selected]:!bg-gradient-to-br [&_.ant-menu-item-selected]:!from-[#2878ed]
                  [&_.ant-menu-item-selected]:!to-[#089fca]
                  [&_.ant-menu-item-selected]:!shadow-[0_4px_0_#1e55a8,0_8px_15px_rgba(37,99,235,0.19),inset_0_1px_0_rgba(255,255,255,0.32)]
                  [&_.ant-menu-item::after]:!hidden [&_.ant-menu-item_.anticon]:!text-[17px]
                  [&_.ant-menu-item_.anticon]:!mr-3
                "
              />
            </div>

            {/* DRAWER USER */}
            <div className="!mt-auto !p-4">
              <div
                className="
                  !p-3
                  !rounded-xl
                  !bg-white
                  !border
                  !border-slate-200
                  !shadow-sm
                  !flex
                  !items-center
                  !gap-3
                "
              >
                <div
                  className="
                    !w-10
                    !h-10
                    !rounded-full
                    !bg-gradient-to-br
                    !from-blue-500
                    !to-cyan-400
                    !flex
                    !items-center
                    !justify-center
                    !flex-shrink-0
                  "
                >
                  <span className="!text-white !font-semibold">
                    {userInf?.fullname
                      ? userInf.fullname.charAt(0).toUpperCase()
                      : "U"}
                  </span>
                </div>

                <div className="!min-w-0">
                  <div className="!text-sm !font-semibold !text-slate-800 !truncate">
                    {userInf?.fullname || "System User"}
                  </div>

                  <div className="!text-xs !text-slate-500 !truncate">
                    {userInf?.branch || "Main"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Drawer>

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

export default HomeLayout;
