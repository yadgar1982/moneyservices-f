import dayjs from "dayjs";
import * as XLSX from "xlsx";
import "./home-dash.css";

import ReactCountryFlag from "react-country-flag";
import React, { useEffect, useState, useRef, useMemo } from "react";
import AccountStatement from "../Export/Statements/AccountStatement";
import {
  Layout,
  Table,
  Tag,
  Avatar,
  Button,
  Tabs,
  Input,
  DatePicker,
  Select,
  Badge,
  Tooltip,
  Empty,
  message,
  Modal,
  Radio,
} from "antd";

const { RangePicker } = DatePicker;
import {
  UserOutlined,
  SwapOutlined,
  PrinterOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  ClockCircleOutlined,
  SyncOutlined,
  BellOutlined,
  CalendarOutlined,
  BankOutlined,
  DollarOutlined,
  FileTextOutlined,
  HistoryOutlined,
  SearchOutlined,
  CheckOutlined,
  DeleteOutlined,
} from "@ant-design/icons";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as ChartTooltip,
  CartesianGrid,
} from "recharts";
const API_URL = import.meta.env.VITE_API_URL;
const myBrand = JSON.parse(localStorage.getItem("branding"));
const myLogo = myBrand?.data?.[0]?.logoUrl || "";
import { fetchTransaction } from "../../../redux/slices/transactionSlice";
import { fetchUsers } from "../../../redux/slices/customerSlice";
import { fetchCurrency } from "../../../redux/slices/currencySlice";
import { fetchBranch } from "../../../redux/slices/branchSlice";
import { fetchVaults } from "../../../redux/slices/vaultSlice";

import { useDispatch, useSelector } from "react-redux";
import { http } from "../../Modules/http";

const { Content } = Layout;

const Dashboard = () => {
  const dispatch = useDispatch();
  const [activeTab, setActiveTab] = useState("transaction");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [currency, setCurrency] = useState("");
  const [reportType, setReportType] = useState("transaction");
  // statement states
  const [customerStatementModalOpen, setCustomerStatementModalOpen] =
    useState(false);
  const [stAcc, setStAcc] = useState(null);
  const [customerStatementCurrency, setCustomerStatementCurrency] =
    useState(null);
  const [customerStatementFromDate, setCustomerStatementFromDate] =
    useState(null);
  const [customerStatementToDate, setCustomerStatementToDate] = useState(null);
  const [customerStatementData, setCustomerStatementData] = useState(null);
  // const [stName, setStName] = useState("");
  const [currencyBalanceModalOpen, setCurrencyBalanceModalOpen] =
    useState(false);
  const [customerIdReportModalOpen, setCustomerIdReportModalOpen] =
    useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [customerIdReport, setCustomerIdReport] = useState(null);
  const [editRequests, setEditRequests] = useState([]);
  const [editRequestReportData, setEditRequestReportData] = useState([]);
  const [editRequestReportLoading, setEditRequestReportLoading] =
    useState(false);
  const [selectedEditRequest, setSelectedEditRequest] = useState(null);
  const [editRequestModalOpen, setEditRequestModalOpen] = useState(false);
  const [editRequestsLoading, setEditRequestsLoading] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectReasonModalOpen, setRejectReasonModalOpen] = useState(false);
  const [editRequestActionLoading, setEditRequestActionLoading] =
    useState(false);
  const { transactions } = useSelector((state) => state.transactions);
  const { users } = useSelector((state) => state.users);
  const { currencies } = useSelector((state) => state.currencies);
  const { branches } = useSelector((state) => state.branches);
  const { vaults } = useSelector((state) => state.vaults);

  useEffect(() => {
    dispatch(fetchTransaction());
    dispatch(fetchUsers());
    dispatch(fetchCurrency());
    dispatch(fetchBranch());
    dispatch(fetchVaults());
    fetchEditRequests();
    fetchEditRequestReport();
  }, [dispatch]);

  // PowerDash shows only edited AND passed records.
  const isEditedTransaction = (transaction) =>
    String(transaction?.isEdit).toLowerCase() === "true";

  const isPassedTransaction = (transaction) =>
    String(transaction?.isPass).toLowerCase() === "true";

  const handlePassEditedTransaction = async (transactionId) => {
    try {
      const httpReq = http();
      await httpReq.put(`/api/transaction/pass/${transactionId}`, {
        isEdit: false,
      });
      message.success("Transaction marked as passed!");
      dispatch(fetchTransaction());
    } catch (error) {
      console.error("Failed to pass edited transaction:", error);
      message.error("Failed to pass transaction.");
    }
  };

  const handleDeleteEditedTransaction = async (transactionId) => {
    try {
      const httpReq = http();

      await httpReq.delete(`/api/transaction/delete/${transactionId}`);
      await httpReq.delete(`/api/comission/delete/${transactionId}`);
      await httpReq.delete(`/api/vault/delete/${transactionId}`);

      message.success("Transaction deleted successfully!");
      dispatch(fetchTransaction());
      dispatch(fetchVaults());
    } catch (error) {
      console.error("Failed to delete edited transaction:", error);
      message.error(
        "Failed to delete transaction. Please check whether related records were removed.",
      );
    }
  };

  const fetchEditRequests = async () => {
    try {
      setEditRequestsLoading(true);

      const httpReq = http();
      const response = await httpReq.get(
        "/api/transaction/edit-requests/pending",
      );

      setEditRequests(response.data?.data || []);
    } catch (error) {
      console.error("Failed to fetch pending edit requests:", error);
      message.error("Failed to load pending edit requests");
    } finally {
      setEditRequestsLoading(false);
    }
  };

  // Fetch all statuses for the Edit Request report (separate from pending approvals).
  const fetchEditRequestReport = async () => {
    try {
      setEditRequestReportLoading(true);

      const httpReq = http();
      const response = await httpReq.get("/api/transaction/edit-requests/all");

      setEditRequestReportData(response.data?.data || []);
    } catch (error) {
      console.error("Failed to fetch edit request report:", error);
      message.error("Failed to load edit request report");
    } finally {
      setEditRequestReportLoading(false);
    }
  };

  // handle approve
  const handleApproveEditRequest = async () => {
    if (!selectedEditRequest?._id) return;

    try {
      setEditRequestActionLoading(true);
      const httpReq = http();

      await httpReq.put(
        `/api/transaction/edit-request/${selectedEditRequest._id}/approve`,
      );

      message.success("Edit request approved successfully.");
      setEditRequestModalOpen(false);
      setSelectedEditRequest(null);
      await fetchEditRequests();
      dispatch(fetchTransaction());
      dispatch(fetchVaults());
    } catch (error) {
      console.error("Approve edit request failed:", error);
      message.error(
        error.response?.data?.msg || "Failed to approve edit request.",
      );
    } finally {
      setEditRequestActionLoading(false);
    }
  };

  // handlereject
  const handleRejectEditRequest = async () => {
    if (!selectedEditRequest?._id || !rejectionReason.trim()) {
      message.warning("Please enter a rejection reason.");
      return;
    }

    try {
      setEditRequestActionLoading(true);
      const httpReq = http();

      await httpReq.put(
        `/api/transaction/edit-request/${selectedEditRequest._id}/reject`,
        { reason: rejectionReason.trim() },
      );

      message.success("Edit request rejected successfully.");
      setRejectReasonModalOpen(false);
      setEditRequestModalOpen(false);
      setSelectedEditRequest(null);
      setRejectionReason("");
      await fetchEditRequests();
    } catch (error) {
      console.error("Reject edit request failed:", error);
      message.error(
        error.response?.data?.msg || "Failed to reject edit request.",
      );
    } finally {
      setEditRequestActionLoading(false);
    }
  };
  const userInfo = JSON.parse(localStorage.getItem("userInfo"));
  const profileImage = userInfo?.profile
    ? `${import.meta.env.VITE_ENDPOINT}${userInfo.profile}`
    : null;

  const myBranch = userInfo?.branch;

  // TransactionData
  const pendingTransactions =
    transactions?.filter(
      (t) => t.transaction === "transaction" && t.isPass === "true",
    ).length || 0;

  const pendingTransfers =
    transactions?.filter(
      (t) => t.transaction === "transfer" && t.isPass === "true",
    ).length || 0;

  const pendingExchanges =
    transactions?.filter(
      (t) => t.transaction === "exchange" && t.isPass === "true",
    ).length || 0;

  // Balance calcualtion
  const balances = {};

  transactions?.forEach((t) => {
    const currency = t.currency;
    const amount = Number(t.amount) || 0;

    if (!balances[currency]) {
      balances[currency] = 0;
    }

    if (t.transactionType === "credit") {
      balances[currency] += amount;
    } else if (t.transactionType === "debit") {
      balances[currency] -= amount;
    }
  });
  // TransactionData

  // vault Balance calcualtion
  const vbalances = {};

  vaults?.forEach((t) => {
    const currency = t.currency;

    if (!vbalances[currency]) {
      vbalances[currency] = 0;
    }

    const credit = Number(t.credit) || 0;
    const debit = Number(t.debit) || 0;

    vbalances[currency] += credit - debit;
  });

  const gradients = [
    "from-cyan-500 to-blue-700",
    "from-emerald-500 to-green-700",
    "from-orange-500 to-red-600",
    "from-violet-500 to-purple-700",
    "from-pink-500 to-rose-600",
    "from-indigo-500 to-blue-600",
    "from-yellow-500 to-amber-600",
    "from-teal-500 to-emerald-700",
    "from-fuchsia-500 to-pink-700",
    "from-lime-500 to-green-600",
    "from-sky-500 to-cyan-600",
    "from-red-500 to-orange-700",
  ];

  const balanceCards = Object.entries(balances).map(
    ([currency, amount], index) => {
      const currencyInfo = currencies.find(
        (item) => item.currency === currency,
      );

      return {
        currency,
        amount,
        country: currencyInfo?.country,
        color: gradients[index % gradients.length],
      };
    },
  );
  const vaultBalanceCards = Object.entries(vbalances).map(
    ([currency, amount], index) => {
      const currencyInfo = currencies.find(
        (item) => item.currency === currency,
      );

      return {
        currency,
        amount,
        country: currencyInfo?.country,
        color: gradients[index % gradients.length],
      };
    },
  );
  // Chart data

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const displayOrder = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

  const weeklyCounts = {
    Sat: 0,
    Sun: 0,
    Mon: 0,
    Tue: 0,
    Wed: 0,
    Thu: 0,
    Fri: 0,
  };

  transactions?.forEach((t) => {
    const day = dayNames[new Date(t.createdAt).getDay()];
    weeklyCounts[day]++;
  });

  const chartData = displayOrder.map((day) => ({
    name: day,
    count: weeklyCounts[day],
  }));

  // Filter transactions for the dashboard table
  const filteredTransactions = (transactions || []).filter((t) => {
    // PowerDash table shows only records marked as edited AND passed.
    if (!isEditedTransaction(t) || !isPassedTransaction(t)) {
      return false;
    }

    // Transaction type
    if (t.transaction !== activeTab) {
      return false;
    }

    // Search
    if (search) {
      const keyword = search.toLowerCase();

      const found = Object.values(t).some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(keyword),
      );

      if (!found) {
        return false;
      }
    }

    // From date
    if (fromDate && dayjs(t.createdAt).isBefore(fromDate, "day")) {
      return false;
    }

    // To date
    if (toDate && dayjs(t.createdAt).isAfter(toDate, "day")) {
      return false;
    }

    // Currency
    if (currency && t.currency !== currency) {
      return false;
    }

    return true;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / pageSize),
  );

  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const columns = [
    {
      title: "S/N",
      key: "serial",
      width: 60,
      align: "center",
      render: (_, __, index) => index + 1,
    },

    {
      title: "Date",
      dataIndex: "createdAt",
      width: 110,
      render: (v) => (v ? dayjs(v).format("DD-MM-YYYY") : "—"),
    },

    {
      title: "TRX ID",
      dataIndex: "transactionId",
      width: 140,
      render: (v) => <span className="!font-medium !text-cyan-600">{v}</span>,
    },

    {
      title: "Customer",
      dataIndex: "fullname",
      width: 220,
      render: (_, record) => (
        <div className="!flex !items-center !gap-2">
          <Avatar
            src={
              record.image
                ? `${API_URL}/uploads/transactions/${record.image.split("/").pop()}`
                : undefined
            }
            icon={<UserOutlined />}
          />
          <div>
            <div className="!font-medium">{record?.fullname || "-"}</div>
            <div className="!text-xs !text-gray-500">{record.accountNo}</div>
          </div>
        </div>
      ),
    },

    {
      title: "Details",
      dataIndex: "details",
      ellipsis: true,
    },

    {
      title: "Currency",
      dataIndex: "currency",
      width: 90,
      align: "center",
      render: (v) => <Tag color="blue">{v}</Tag>,
    },

    {
      title: "Debit",
      width: 120,
      align: "right",
      render: (_, record) =>
        record.transactionType === "debit" ? (
          <span className="!font-semibold !text-red-600">
            {Number(record.amount).toLocaleString()}
          </span>
        ) : (
          <span className="!text-red-600 font-semibold">0.00</span>
        ),
    },

    {
      title: "Credit",
      width: 120,
      align: "right",
      render: (_, record) =>
        record.transactionType === "credit" ? (
          <span className="!font-semibold !text-green-600">
            {Number(record.amount).toLocaleString()}
          </span>
        ) : (
          <span className="!text-green-600 font-semibold">0.00</span>
        ),
    },

    {
      title: "Status",
      dataIndex: "isPass",
      width: 100,
      align: "center",
      render: (v) =>
        String(v) === "true" || v === true ? (
          <Tag color="success">Passed</Tag>
        ) : (
          <Tag color="red">Pending</Tag>
        ),
    },
    {
      title: "Print",
      key: "print",
      fixed: "right",
      width: 70,
      align: "center",
      render: (_, record) => (
        <PrinterOutlined
          onClick={() => printTransactions(record)}
          className="!text-lg !text-purple-600 !cursor-pointer"
        />
      ),
    },
    {
      title: "Pass",
      key: "pass",
      fixed: "right",
      width: 70,
      align: "center",
      render: (_, record) => {
        const alreadyPassed =
          record.isEdit === false ||
          String(record.isEdit).toLowerCase() === "false";

        return alreadyPassed ? (
          <CheckOutlined className="!text-lg !text-gray-300" />
        ) : (
          <CheckOutlined
            onClick={() =>
              Modal.confirm({
                title: "Pass edited transaction?",
                content: `Mark ${record.transactionId} as passed?`,
                okText: "Pass",
                cancelText: "Cancel",
                onOk: () => handlePassEditedTransaction(record.transactionId),
              })
            }
            className="!text-lg !text-green-600 !cursor-pointer"
          />
        );
      },
    },
    {
      title: "Delete",
      key: "delete",
      fixed: "right",
      width: 75,
      align: "center",
      render: (_, record) => (
        <DeleteOutlined
          onClick={() =>
            Modal.confirm({
              title: "Delete edited transaction?",
              content: `This will delete ${record.transactionId} and its related commission and vault records.`,
              okText: "Delete",
              okButtonProps: { danger: true },
              cancelText: "Cancel",
              onOk: () => handleDeleteEditedTransaction(record.transactionId),
            })
          }
          className="!text-lg !text-rose-600 !cursor-pointer"
        />
      ),
    },
  ];

  const editRequestColumns = [
    {
      title: "TRANSACTION ID",
      dataIndex: "transactionId",
      key: "transactionId",
      width: 170,
      render: (value) => (
        <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-1.5 text-xs font-bold tracking-wide text-blue-700">
          {value || "-"}
        </span>
      ),
    },
    {
      title: "REQUESTED BY",
      dataIndex: "user",
      key: "user",
      render: (value) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
            {(value || "U").charAt(0).toUpperCase()}
          </div>
          <span className="text-sm font-semibold text-slate-700">
            {value || "-"}
          </span>
        </div>
      ),
    },
    {
      title: "BRANCH",
      dataIndex: "branch",
      key: "branch",
      render: (value) => (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600">
          <span className="text-slate-400">⌖</span>
          {value || "-"}
        </span>
      ),
    },
    {
      title: "RECORDS",
      key: "records",
      align: "center",
      width: 110,
      render: (_, record) => {
        const count = record.proposedTransactions?.length || 0;

        return (
          <span className="inline-flex min-w-9 items-center justify-center rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
            {count}
          </span>
        );
      },
    },
    {
      title: "REQUESTED ON",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 175,
      render: (date) => (
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-slate-700">
            {date ? dayjs(date).format("DD-MM-YYYY") : "-"}
          </span>
          <span className="mt-0.5 text-xs text-slate-400">
            {date ? dayjs(date).format("hh:mm A") : ""}
          </span>
        </div>
      ),
    },
    {
      title: "ACTION",
      key: "action",
      align: "center",
      width: 145,
      render: (_, record) => (
        <Button
          type="primary"
          size="middle"
          onClick={() => {
            setSelectedEditRequest(record);
            setEditRequestModalOpen(true);
          }}
          className="!h-9 !rounded-lg !border-0 !bg-gradient-to-r !from-blue-600 !to-indigo-600 !px-4 !text-xs !font-semibold !shadow-sm transition-all hover:!from-blue-700 hover:!to-indigo-700 hover:!shadow-md active:!scale-95"
        >
          View Details →
        </Button>
      ),
    },
  ];

  // Build the exact statement data used by both Print and Excel
  const getStatementData = (recordToPrint = null) => {
    const filteredData = (transactions || []).filter((t) => {
      // PowerDash prints only edited records.
      if (!isEditedTransaction(t)) {
        return false;
      }

      // Print one row when a record is passed; otherwise print current filters.
      if (recordToPrint && t.transactionId !== recordToPrint.transactionId) {
        return false;
      }

      // Transaction type
      if (t.transaction !== activeTab) {
        return false;
      }

      // Search
      if (search) {
        const keyword = search.toLowerCase();

        const found = Object.values(t).some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(keyword),
        );

        if (!found) {
          return false;
        }
      }

      // From date
      if (fromDate && dayjs(t.createdAt).isBefore(fromDate, "day")) {
        return false;
      }

      // To date
      if (toDate && dayjs(t.createdAt).isAfter(toDate, "day")) {
        return false;
      }

      // Currency
      if (currency && t.currency !== currency) {
        return false;
      }

      return true;
    });

    const sortedFilteredData = [...filteredData].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
    );

    const currencyGroups = {};

    sortedFilteredData.forEach((t) => {
      const currencyName = t.currency || "N/A";

      if (!currencyGroups[currencyName]) {
        currencyGroups[currencyName] = [];
      }

      currencyGroups[currencyName].push(t);
    });

    const statements = Object.entries(currencyGroups).map(
      ([currencyName, currencyTransactions]) => {
        // Totals from the filtered statement only
        let filteredDebit = 0;
        let filteredCredit = 0;

        currencyTransactions.forEach((t) => {
          const amount = Number(t.amount) || 0;

          if (t.transactionType === "debit") {
            filteredDebit += amount;
          }

          if (t.transactionType === "credit") {
            filteredCredit += amount;
          }
        });

        const filteredBalance = filteredCredit - filteredDebit;

        // Current totals from ALL transactions for this currency.
        // Search, dates, and the filtered statement do not affect these values.
        const allCurrencyTransactions = (transactions || []).filter(
          (t) => t.currency === currencyName,
        );

        let currentDebit = 0;
        let currentCredit = 0;

        allCurrencyTransactions.forEach((t) => {
          const amount = Number(t.amount) || 0;

          if (t.transactionType === "debit") {
            currentDebit += amount;
          }

          if (t.transactionType === "credit") {
            currentCredit += amount;
          }
        });

        const currentBalance = currentCredit - currentDebit;

        // Running balance belongs only to the rows displayed in this statement.
        let runningBalance = 0;

        const rows = currencyTransactions.map((t, index) => {
          const amount = Number(t.amount) || 0;

          if (t.transactionType === "credit") {
            runningBalance += amount;
          }

          if (t.transactionType === "debit") {
            runningBalance -= amount;
          }

          return {
            index: index + 1,
            date: t.createdAt ? dayjs(t.createdAt).format("DD-MM-YYYY") : "-",
            accountNo: t.accountNo || "-",
            transactionId: t.transactionId || "-",
            transactionNo: t.transactionNo || "-",
            customer: t.fullname || "-",
            details: t.details || "-",
            currency: t.currency || currencyName,
            debit: t.transactionType === "debit" ? amount : null,
            credit: t.transactionType === "credit" ? amount : null,
            balance: runningBalance,
          };
        });

        return {
          currencyName,
          rows,
          filteredDebit,
          filteredCredit,
          filteredBalance,
          currentDebit,
          currentCredit,
          currentBalance,
        };
      },
    );

    return {
      filteredData,
      sortedFilteredData,
      statements,
    };
  };

  // Export Edit Request report to Excel
  const exportEditRequestReportToExcel = () => {
    if (editRequestReportLoading) {
      message.warning(
        "Edit Request report is still loading. Please try again.",
      );
      return;
    }

    const filteredRequests = (editRequestReportData || []).filter((request) => {
      const requestDate = request.createdAt ? dayjs(request.createdAt) : null;

      if (
        !["approved", "rejected"].includes(
          String(request.status || "").toLowerCase(),
        )
      )
        return false;

      if (fromDate && (!requestDate || requestDate.isBefore(fromDate, "day")))
        return false;

      if (fromDate && (!requestDate || requestDate.isBefore(fromDate, "day")))
        return false;
      if (toDate && (!requestDate || requestDate.isAfter(toDate, "day")))
        return false;

      const proposed = request.proposedTransactions || [];

      if (currency && !proposed.some((item) => item.currency === currency))
        return false;

      const searchText = [
        request.transactionId,
        request.user,
        request.branch,
        request.status,
        request.reason,
        ...proposed.flatMap((item) => [
          item.fullname,
          item.accountNo,
          item.transactionType,
          item.currency,
          item.amount,
        ]),
      ]
        .join(" ")
        .toLowerCase();

      if (search && !searchText.includes(search.toLowerCase())) return false;

      return true;
    });

    if (!filteredRequests.length) {
      message.warning("No Edit Requests found for the selected filters.");
      return;
    }

    const rows = [];

    filteredRequests.forEach((request) => {
      const proposed = request.proposedTransactions || [];
      const records = proposed.length ? proposed : [{}];

      records.forEach((item) => {
        rows.push({
          "Transaction ID": request.transactionId || "-",
          User: request.user || "-",
          Branch: request.branch || "-",
          "Requested Date": request.createdAt
            ? dayjs(request.createdAt).format("DD-MM-YYYY HH:mm")
            : "-",
          Customer: item.fullname || "-",
          "Account No": item.accountNo || "-",
          Type: item.transactionType || "-",
          Currency: item.currency || "-",
          Amount: item.amount != null ? Number(item.amount) : "",
          Status: request.status || "-",
          Reason: request.reason || "-",
        });
      });
    });

    const reportTitle = "MONEY SERVICES";
    const reportSubtitle = "EDIT REQUEST REPORT";
    const statusText = "Approved & Rejected";

    const dateRangeText =
      fromDate || toDate
        ? `${fromDate ? fromDate.format("DD-MM-YYYY") : "Beginning"} to ${
            toDate ? toDate.format("DD-MM-YYYY") : "Present"
          }`
        : "All Dates";

    const generatedText = dayjs().format("DD-MM-YYYY HH:mm");

    const headerRows = [
      [reportTitle],
      [reportSubtitle],
      [`Status: ${statusText}`],
      [`Date Range: ${dateRangeText}`],
      [`Generated: ${generatedText}`],
      [],
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(headerRows);

    XLSX.utils.sheet_add_json(worksheet, rows, {
      origin: "A7",
    });

    worksheet["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 10 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 10 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 10 } },
      { s: { r: 3, c: 0 }, e: { r: 3, c: 10 } },
      { s: { r: 4, c: 0 }, e: { r: 4, c: 10 } },
    ];

    worksheet["!cols"] = [
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
      { wch: 22 },
      { wch: 25 },
      { wch: 15 },
      { wch: 14 },
      { wch: 12 },
      { wch: 16 },
      { wch: 14 },
      { wch: 35 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Edit Requests");

    const datePart = dayjs().format("YYYY-MM-DD_HH-mm");
    XLSX.writeFile(workbook, `Edit_Request_Report_${datePart}.xlsx`);

    message.success("Edit Request report exported to Excel.");
  };

  // Print all Edit Request records
  const printEditRequestReport = () => {
    if (editRequestReportLoading) {
      message.warning(
        "Edit Request report is still loading. Please try again.",
      );
      return;
    }

    const escapeHTML = (value) =>
      String(value ?? "-").replace(
        /[&<>"']/g,
        (char) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[char],
      );

    // Apply the existing report filters to edit requests.
    const filteredRequests = (editRequestReportData || []).filter((request) => {
      const requestDate = request.createdAt ? dayjs(request.createdAt) : null;

      if (
        !["approved", "rejected"].includes(
          String(request.status || "").toLowerCase(),
        )
      )
        return false;

      if (fromDate && (!requestDate || requestDate.isBefore(fromDate, "day"))) {
        return false;
      }

      if (toDate && (!requestDate || requestDate.isAfter(toDate, "day"))) {
        return false;
      }

      const proposed = request.proposedTransactions || [];

      if (currency && !proposed.some((item) => item.currency === currency)) {
        return false;
      }

      const searchText = [
        request.transactionId,
        request.user,
        request.branch,
        request.status,
        request.reason,
        ...proposed.flatMap((item) => [
          item.fullname,
          item.accountNo,
          item.transactionType,
          item.currency,
          item.amount,
        ]),
      ]
        .join(" ")
        .toLowerCase();

      if (search && !searchText.includes(search.toLowerCase())) {
        return false;
      }

      return true;
    });

    if (!filteredRequests.length) {
      message.warning("No Edit Requests found for the selected filters.");
      return;
    }

    const printWindow = window.open("", "_blank", "width=1200,height=800");

    if (!printWindow) {
      message.error(
        "Please allow pop-ups in your browser to print the report.",
      );
      return;
    }

    const companyName = myBrand?.data?.[0]?.companyName || "Money Services";
    const companyAddress = myBrand?.data?.[0]?.address || "";
    const companyMobile = myBrand?.data?.[0]?.mobile || "";
    const logoUrl = myLogo || "";

    const rowsHTML = filteredRequests
      .flatMap((request) => {
        const proposed = request.proposedTransactions || [];

        // Keep one row even if a request has no proposed transaction.
        const records = proposed.length ? proposed : [{}];

        return records.map(
          (item, index) => `
          <tr>
            <td>${escapeHTML(request.transactionId)}</td>
            <td>${escapeHTML(request.user)}</td>
            <td>${escapeHTML(request.branch)}</td>
            <td>${escapeHTML(
              request.createdAt
                ? dayjs(request.createdAt).format("DD-MM-YYYY HH:mm")
                : "-",
            )}</td>
            <td>${escapeHTML(item.fullname)}</td>
            <td>${escapeHTML(item.accountNo)}</td>
            <td>${escapeHTML(item.transactionType)}</td>
            <td>${escapeHTML(item.currency)}</td>
            <td class="number">${escapeHTML(
              item.amount != null
                ? Number(item.amount).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                : "-",
            )}</td>
            <td>${escapeHTML(request.status)}</td>
            <td>${escapeHTML(request.reason)}</td>
          </tr>
        `,
        );
      })
      .join("");

    const reportPeriod =
      fromDate || toDate
        ? `${fromDate ? fromDate.format("DD-MM-YYYY") : "Beginning"} - ${
            toDate ? toDate.format("DD-MM-YYYY") : "Present"
          }`
        : "All Dates";

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Edit Request Report</title>
        <meta charset="UTF-8" />
        <style>
          @page {
            size: landscape;
            margin: 12mm;
          }

          body {
            font-family: Arial, sans-serif;
            color: #222;
            font-size: 11px;
          }

          .header {
            text-align: center;
            margin-bottom:10px;
          }

          .header h2 {
            margin: 0 0 5px;
          }

          .header p {
            margin: 3px 0;
          }
            
        .logo-wrapper {
  width: 100px;
  height: 100px;
  margin: 0 auto 2px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo-wrapper img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}
          .period {
            margin: 12px 0;
            font-weight: bold;
          }

          table {
            width: 100%;
            border-collapse: collapse;
          }

          th, td {
            border: 1px solid #bbb;
            padding: 7px 5px;
            text-align: left;
            vertical-align: top;
          }

          th {
            background: #eee;
            font-weight: bold;
          }

          .number {
            text-align: right;
          }

          tr {
            page-break-inside: avoid;
          }

          thead {
            display: table-header-group;
          }

          @media print {
            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
        </style>
      </head>
      <body>
      <div class="header">
  ${
    logoUrl
      ? `<div class="logo-wrapper">
           <img src="${escapeHTML(logoUrl)}" alt="Company Logo" />
         </div>`
      : ""
  }

  <h2>${escapeHTML(companyName)}</h2>

  <p>
    ${escapeHTML(companyAddress)}
    ${companyAddress && companyMobile ? " | " : ""}
    ${escapeHTML(companyMobile)}
  </p>

  <h3>EDIT REQUEST REPORT</h3>
</div>

        <div class="period">
          Period: ${escapeHTML(reportPeriod)}
          &nbsp; | &nbsp;
          Total Requests: ${filteredRequests.length}
        </div>

        <table>
          <thead>
            <tr>
              <th>Transaction ID</th>
              <th>User</th>
              <th>Branch</th>
              <th>Requested Date</th>
              <th>Customer</th>
              <th>Account No</th>
              <th>Type</th>
              <th>Currency</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHTML}
          </tbody>
        </table>
      </body>
      </html>
    `);

    printWindow.document.close();

    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
  };

  // Print transactions statement
  const printTransactions = (recordToPrint = null) => {
    if (reportType === "editRequest") {
      printEditRequestReport();
      return;
    }

    const { filteredData, statements } = getStatementData(recordToPrint);

    if (!filteredData.length) {
      message.warning("No transactions found for the selected filters.");
      return;
    }

    const printWindow = window.open("", "_blank", "width=1200,height=800");

    if (!printWindow) {
      message.error(
        "Please allow pop-ups in your browser to print the statement.",
      );
      return;
    }

    const companyName = myBrand?.data?.[0]?.companyName || "Money Services";

    const companyAddress = myBrand?.data?.[0]?.address || "";

    const companyMobile = myBrand?.data?.[0]?.mobile || "";

    const companyEmail = myBrand?.data?.[0]?.email || "";

    const statementPeriod =
      fromDate || toDate
        ? `${fromDate ? fromDate.format("DD-MM-YYYY") : "Beginning"} → ${
            toDate ? toDate.format("DD-MM-YYYY") : "Present"
          }`
        : "All Dates";

    // Hide the filter-summary cards for a single transaction.
    const showStatementInfo = filteredData.length > 1;

    const currencySections = statements
      .map((statement) => {
        const {
          currencyName,
          rows,
          filteredDebit,
          filteredCredit,
          filteredBalance,
          currentDebit,
          currentCredit,
          currentBalance,
        } = statement;

        // ==========================================
        // TRANSACTION ROWS
        // ==========================================

        const rowsHTML = rows
          .map(
            (row) => `
            <tr>

              <td>
                ${row.index}
              </td>

              <td>
                ${row.date}
              </td>

              <td>
                ${row.accountNo}
              </td>

              <td>
                ${row.transactionId}
              </td>

              <td>
                ${row.transactionNo}
              </td>

              <td class="details-cell">
                ${row.details}
              </td>

              <td class="right debit">
                ${
                  row.debit !== null
                    ? Number(row.debit).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    : "-"
                }
              </td>

              <td class="right credit">
                ${
                  row.credit !== null
                    ? Number(row.credit).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    : "-"
                }
              </td>

              <td
                class="right balance ${
                  Number(row.balance) < 0 ? "negative-balance" : ""
                }"
              >
                ${Number(row.balance).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </td>

            </tr>
          `,
          )
          .join("");

        // ==========================================
        // ONE CURRENCY SECTION
        // ==========================================

        return `
        <section class="currency-section">

          <!-- Currency Header -->
          <div class="currency-header">

            <div class="currency-heading">

              <div>
                <div class="currency-label">
                  Currency
                </div>

                <div class="currency-name">
                  ${currencyName}
                </div>
              </div>

            </div>

            <!-- Current Currency Position -->
            <div class="current-section">

              <div class="current-title">
                Current Currency Position
              </div>

              <div class="current-grid">

                <!-- Current Credit -->
                <div class="current-card credit-current">

                  <span>
                    Current Credit
                  </span>

                  <strong>
                    ${Number(currentCredit).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                    ${currencyName}
                  </strong>

                </div>

                <!-- Current Debit -->
                <div class="current-card debit-current">

                  <span>
                    Current Debit
                  </span>

                  <strong>
                    ${Number(currentDebit).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                    ${currencyName}
                  </strong>

                </div>

                <!-- Current Balance -->
                <div class="current-card balance-current">

                  <span>
                    Current Balance
                  </span>

                  <strong
                    class="${
                      Number(currentBalance) < 0
                        ? "negative-current-balance"
                        : ""
                    }"
                  >
                    ${Number(currentBalance).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                    ${currencyName}
                  </strong>

                </div>

              </div>

              <div class="current-note">
                Current totals are calculated from all transactions for this currency.
              </div>

            </div>

          </div>

          <!-- ======================================
               TRANSACTION TABLE
          ======================================= -->

          <table>

            <thead>
              <tr>
                <th>#</th>
                <th>Date</th>
                <th>Acc-No</th>
                <th>Transaction ID</th>
                <th>Tran-No</th>
                <th>Details</th>
                <th class="right">Debit</th>
                <th class="right">Credit</th>
                <th class="right">Running Balance</th>
              </tr>
            </thead>

            <tbody>
              ${rowsHTML}
            </tbody>

          </table>

          <!-- ======================================
               TOTALS
          ======================================= -->

          <div class="statement-total-row">

            <div class="statement-total-label">
              Totals
            </div>

            <div class="statement-total debit">
              ${Number(filteredDebit).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>

            <div class="statement-total credit">
              ${Number(filteredCredit).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>

            <div
              class="statement-total balance ${
                Number(filteredBalance) < 0 ? "negative-balance" : ""
              }"
            >
              ${Number(filteredBalance).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>

          </div>

        </section>
      `;
      })
      .join("");

    const transactionRecord =
      filteredData.length === 1 ? filteredData[0] : null;
    const singleRow = transactionRecord ? statements?.[0]?.rows?.[0] : null;

    const receiptDate = transactionRecord?.createdAt
      ? dayjs(transactionRecord.createdAt).format("DD MMM YYYY, hh:mm A")
      : singleRow?.date || "—";
    const receiptAmount = Number(
      transactionRecord?.amount ?? singleRow?.credit ?? singleRow?.debit ?? 0,
    );
    const receiptCurrency =
      transactionRecord?.currency || statements?.[0]?.currencyName || "";
    const receiptType = String(
      transactionRecord?.transactionType || "",
    ).toUpperCase();
    const receiptStatus =
      transactionRecord?.isPass === true || transactionRecord?.isPass === "true"
        ? "APPROVED"
        : transactionRecord?.isPass === false ||
            transactionRecord?.isPass === "false"
          ? "PENDING"
          : transactionRecord?.status || "—";

    const singleReceipt =
      singleRow && transactionRecord
        ? `
        <div class="receipt-meta">
          <div><span>Transaction No.</span><strong>${transactionRecord.transactionNo || "—"}</strong></div>
          <div><span>Date</span><strong>${receiptDate}</strong></div>
          <div><span>Reference ID</span><strong>${transactionRecord.transactionId || "—"}</strong></div>
          <div><span>Status</span><strong class="receipt-status">${receiptStatus}</strong></div>
          <div><span>Exchange Rate</span><strong>${transactionRecord.exchangeRate ?? "—"}</strong></div>
          <div><span>Type</span><strong>${transactionRecord.transaction || activeTab || "—"} / ${receiptType || "—"}</strong></div>
        </div>

        <div class="receipt-customer">
          <h3>CUSTOMER INFORMATION</h3>
          <div><span>Customer Name</span><strong>${transactionRecord.fullname || transactionRecord.customerName || "—"}</strong></div>
          <div><span>Account Number</span><strong>${transactionRecord.accountNo || "—"}</strong></div>
        </div>

        <div class="receipt-amount">
          <span>TRANSACTION AMOUNT</span>
          <strong>${receiptAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${receiptCurrency}</strong>
          <small>${receiptType || "TRANSACTION"}</small>
        </div>

        <div class="receipt-details">
          <h3>TRANSACTION DETAILS</h3>
          <p>${transactionRecord.details || "—"}</p>
        </div>

        <div class="receipt-balance">
          <span>Running Balance</span>
          <strong>${Number(singleRow.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${receiptCurrency}</strong>
        </div>

        <div class="receipt-signatures">
          <div>Account Holder Signature</div>
          <div>Authorized Signature</div>
        </div>
        <div class="receipt-footer">Thank you for choosing ${companyName}<br/>Please keep this receipt for your records.</div>      `
        : null;

    // ==========================================
    // PRINT HTML
    // ==========================================

    printWindow.document.write(`
    <!DOCTYPE html>

    <html>

      <head>

        <title>
          Transaction Statement
        </title>

        <style>
          @page {
            size: A4 portrait;
            margin: 6mm;
          }

          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            padding: 30px;
            background: #f8fafc;
            color: #1e293b;
            font-family: Arial, Helvetica, sans-serif;
          }

          .container {
            width: 100%;
            max-width: 1200px;
            margin: 0 auto;
            background: white;
          }

          /* =========================
             HEADER
          ========================= */

          .header {
            text-align: center;
            padding: 25px 30px;
            border-bottom: 2px solid #e2e8f0;
          }

          .logo img {
            width: 100px;
            height: auto;
            object-fit: contain;
          }

          .brand-name {
            margin-top: 10px;
            font-size: 24px;
            font-weight: 700;
            color: #113b8a;
          }

          .brand-info {
            margin-top: 5px;
            font-size: 12px;
            color: #64748b;
          }

          .statement-title {
            display: inline-block;
            margin-top: 16px;
            padding: 8px 22px;
            border-radius: 20px;
            background: #113b8a;
            color: white;
            font-size: 14px;
            font-weight: 700;
            letter-spacing: 1px;
          }

          /* =========================
             INFORMATION SECTION
          ========================= */

          .info-section {
            display: grid;
            grid-template-columns: 1fr 1fr 2fr;
            gap: 12px;
            margin: 22px 0;
          }

          .info-card {
            padding: 13px;
            border: 1px solid #e2e8f0;
            border-radius: 9px;
            background: #f8fafc;
          }

          .info-label {
            font-size: 10px;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }

          .info-value {
            margin-top: 5px;
            font-size: 13px;
            font-weight: 700;
            color: #1e293b;
          }

          .date-range-card {
            min-width: 0;
          }

          .date-range-value {
            white-space: nowrap;
            font-size: 13px;
          }

          /* =========================
             CURRENCY SECTION
          ========================= */

          .currency-section {
            margin-top: 18px;
            page-break-inside: auto;
            break-inside: auto;
          }

          .currency-header {
            padding: 14px;
            border: 1px solid #dbe3ec;
            border-radius: 10px;
            background: #f1f5f9;
          }

          .currency-heading {
            display: flex;
            align-items: center;
          }

          .currency-label {
            font-size: 10px;
            color: #64748b;
            text-transform: uppercase;
          }

          .currency-name {
            display: block;
            margin-top: 3px;
            font-size: 18px;
            font-weight: 700;
            color: #113b8a;
          }

          /* =========================
             CURRENT CURRENCY POSITION
          ========================= */

          .current-section {
            margin-top: 14px;
            padding: 14px;
            border: 1px solid #dbe3ec;
            border-radius: 10px;
            background: #ffffff;
          }

          .current-title {
            margin-bottom: 14px;
            font-size: 13px;
            font-weight: 700;
            color: #1e293b;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }

          .current-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
          }

          .current-card {
            padding: 14px 15px;
            border-radius: 8px;
            border: 1px solid;
          }

          .current-card span {
            display: block;
            margin-bottom: 5px;
            font-size: 10px;
            color: #64748b;
            text-transform: uppercase;
          }

          .current-card strong {
            display: block;
            font-size: 17px;
          }

          .credit-current {
            background: #f0fdf4;
            border-color: #bbf7d0;
          }

          .credit-current strong {
            color: #15803d;
          }

          .debit-current {
            background: #fef2f2;
            border-color: #fecaca;
          }

          .debit-current strong {
            color: #dc2626;
          }

          .balance-current {
            background: #eff6ff;
            border-color: #bfdbfe;
          }

          .balance-current strong {
            color: #1d4ed8;
          }

          .current-note {
            margin-top: 10px;
            font-size: 10px;
            color: #94a3b8;
          }

          /* =========================
             TABLE
          ========================= */

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
            table-layout: fixed;
          }

          th {
            padding: 10px;
            background: #113b8a;
            color: white;
            border: 1px solid #113b8a;
            font-size: 11px;
            text-align: left;
          }

          td {
            padding: 9px 10px;
            border: 1px solid #e2e8f0;
            font-size: 11px;
            vertical-align: top;
          }

          /* =========================
             COLUMN WIDTHS
          ========================= */

          th:nth-child(1),
          td:nth-child(1) {
            width: 4%;
            text-align: center;
          }

          th:nth-child(2),
          td:nth-child(2) {
            width: 9%;
            white-space: nowrap;
          }

          th:nth-child(3),
          td:nth-child(3) {
            width: 10%;
            white-space: nowrap;
          }

          th:nth-child(4),
          td:nth-child(4) {
            width: 14%;
            white-space: nowrap;
          }

          th:nth-child(5),
          td:nth-child(5) {
            width: 8%;
            white-space: nowrap;
          }

          th:nth-child(6),
          td:nth-child(6) {
            width: 19%;
            overflow-wrap: anywhere;
          }

          th:nth-child(7),
          td:nth-child(7) {
            width: 12%;
            min-width: 95px;
            white-space: nowrap;
            text-align: right;
          }

          th:nth-child(8),
          td:nth-child(8) {
            width: 12%;
            min-width: 95px;
            white-space: nowrap;
            text-align: right;
          }

          th:nth-child(9),
          td:nth-child(9) {
            width: 12%;
            min-width: 105px;
            white-space: nowrap;
            text-align: right;
          }

          .details-cell {
            word-break: break-word;
            white-space: normal;
          }

          /* =========================
             TABLE ROWS
          ========================= */

          tbody tr:nth-child(even) {
            background: #f8fafc;
          }

          /* =========================
             ALIGNMENT
          ========================= */

          .right {
            text-align: right;
          }

          /* =========================
             DEBIT / CREDIT / BALANCE
          ========================= */

          .debit {
            color: #dc2626;
            font-weight: 600;
            white-space: nowrap;
            text-align: right;
            font-variant-numeric: tabular-nums;
          }

          .credit {
            color: #16a34a;
            font-weight: 600;
            white-space: nowrap;
            text-align: right;
            font-variant-numeric: tabular-nums;
          }

          .balance {
            color: #334155;
            font-weight: 700;
            white-space: nowrap;
            text-align: right;
            font-variant-numeric: tabular-nums;
          }

          .negative-balance {
            color: #dc2626 !important;
          }

          .negative-current-balance {
            color: #dc2626 !important;
          }

          /* =========================
             FINAL TOTALS
          ========================= */

          .statement-total-row {
            display: grid;

            grid-template-columns:
              4%
              9%
              10%
              14%
              8%
              19%
              12%
              12%
              12%;

            width: 100%;

            padding: 9px 10px;

            background: #eaf0f7;

            border-top: 2px solid #cbd5e1;

            font-size: 11px;

            font-weight: 700;

            page-break-inside: avoid;

            break-inside: avoid;
          }

          .statement-total-label {
            grid-column: 1 / 7;
            text-align: right;
            padding-right: 10px;
          }

          .statement-total {
            text-align: right;
          }

          .statement-total.debit {
            color: #dc2626;
          }

          .statement-total.credit {
            color: #16a34a;
          }

          .statement-total.balance {
            color: #334155;
          }

          /* =========================
             PRINT
          ========================= */

          @page {
            size: A4 landscape;
            margin: 8mm;
          }

          .receipt-meta {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px 24px;
            padding: 18px 0;
            border-bottom: 1px solid #cbd5e1;
          }
          .receipt-meta div {
            display: flex;
            justify-content: space-between;
            gap: 12px;
            font-size: 12px;
          }
          .receipt-meta span { color: #64748b; }
          .receipt-meta strong { color: #0f172a; text-align: right; }
          .receipt-customer {
            margin: 18px 0;
            padding-bottom: 12px;
            border-bottom: 1px solid #cbd5e1;
          }
          .receipt-customer h3 {
            font-size: 11px;
            color: #113b8a;
            letter-spacing: .5px;
            margin: 0 0 10px;
          }
          .receipt-customer div {
            display: flex;
            justify-content: space-between;
            gap: 16px;
            font-size: 12px;
            padding: 5px 0;
          }
          .receipt-customer span { color: #64748b; }
          .receipt-customer strong { text-align: right; color: #0f172a; }
          .receipt-status { color: #15803d !important; }
          .receipt-amount {
            margin: 20px 0;
            padding: 16px 20px;
            border-left: 5px solid #113b8a;
            background: #f1f5f9;
            display: flex;
            flex-direction: column;
            gap: 7px;
          }
          .receipt-amount span, .receipt-amount small {
            font-size: 10px; letter-spacing: .7px; color: #64748b;
          }
          .receipt-amount strong { font-size: 25px; color: #113b8a; }
          .receipt-details h3 {
            font-size: 11px; color: #113b8a; letter-spacing: .5px;
            border-bottom: 1px solid #cbd5e1; padding-bottom: 8px;
          }
          .receipt-details p {
            border: 1px solid #dbe3ec; padding: 14px;
            min-height: 45px; font-size: 12px;
          }
          .receipt-balance {
            display: flex; justify-content: space-between;
            border-top: 1px solid #cbd5e1; padding: 12px 0;
            font-size: 12px;
          }
          .receipt-signatures {
            display: grid; grid-template-columns: 1fr 1fr;
            gap: 40px; margin-top: 48px;
          }
          .receipt-signatures div {
            border-bottom: 1px solid #64748b; padding-bottom: 8px;
            font-size: 10px; color: #334155;
          }
          .receipt-footer {
            border-top: 1px solid #cbd5e1; margin-top: 20px;
            padding-top: 18px; text-align: center; font-size: 10px;
            line-height: 1.8;
          }

          @media print {
            html,
            body {
              margin: 0 !important;
              padding: 0 !important;
              width: auto !important;
              height: auto !important;
              background: #fff !important;
              overflow: visible !important;
            }

            .container {
              width: 100% !important;
              max-width: none !important;
              margin: 0 !important;
              padding: 0 !important;
              background: #fff !important;
            }

            /* Keep the normal readable screen sizes when printing. */
            .currency-section,
            .current-section {
              break-inside: auto !important;
              page-break-inside: auto !important;
            }

            thead {
              display: table-header-group;
            }

            tbody tr,
            .statement-total-row {
              break-inside: avoid;
              page-break-inside: avoid;
            }

            table {
              width: 100% !important;
              table-layout: fixed !important;
            }

            /* Compact receipt spacing so a single transaction fits on one page. */
            .header {
              padding: 10px 18px !important;
            }

            .logo img {
              width: 65px !important;
              max-height: 55px !important;
            }

            .brand-name {
              margin-top: 5px !important;
              font-size: 23px !important;
            }

            .brand-info {
              margin-top: 3px !important;
              font-size: 11px !important;
            }

            .statement-title {
              margin-top: 9px !important;
              font-size: 15px !important;
            }

            .receipt-meta {
              padding: 10px 0 !important;
              gap: 6px 18px !important;
            }

            .receipt-meta div,
            .receipt-customer div {
              font-size: 12px !important;
            }

            .receipt-customer {
              margin: 10px 0 !important;
              padding-bottom: 8px !important;
            }

            .receipt-customer h3,
            .receipt-details h3 {
              margin-bottom: 6px !important;
              padding-bottom: 5px !important;
            }

            .receipt-amount {
              margin: 12px 0 !important;
              padding: 10px 14px !important;
              gap: 4px !important;
            }

            .receipt-amount strong {
              font-size: 25px !important;
            }

            .receipt-details p {
              min-height: 30px !important;
              padding: 8px 11px !important;
              margin: 7px 0 !important;
              font-size: 12px !important;
            }

            .receipt-balance {
              padding: 7px 0 !important;
              font-size: 12px !important;
            }

            .receipt-signatures {
              margin-top: 24px !important;
              gap: 30px !important;
            }

            .receipt-footer {
              margin-top: 10px !important;
              padding-top: 8px !important;
              font-size: 11px !important;
            }

            .receipt-meta,
            .receipt-customer,
            .receipt-amount,
            .receipt-details,
            .receipt-balance,
            .receipt-signatures,
            .receipt-footer {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            } 
          }

          /* =========================
             RESPONSIVE
          ========================= */

          @media screen and (max-width: 800px) {

            body {
              padding: 10px;
            }

            .info-section {
              grid-template-columns: 1fr 1fr;
            }

            .date-range-card {
              grid-column: 1 / -1;
            }

            .date-range-value {
              white-space: normal;
            }

            .current-grid {
              grid-template-columns: 1fr;
            }

          }

        </style>

      </head>

      <body>

        <div class="container">

          <!-- =========================
               COMPANY HEADER
          ========================= -->

          <div class="header">

       ${
         myLogo
           ? '<div class="logo"><img src="' +
             escapeHTML(myLogo) +
             '" alt="Company Logo" /></div>'
           : ""
       }

            <div class="brand-name">
              ${companyName}
            </div>

            <div class="brand-info">
              ${companyAddress}
              ${companyAddress && myBranch ? " • " : ""}
              ${myBranch || ""}
            </div>

            <div class="brand-info">
              ${companyMobile}
              ${companyMobile && companyEmail ? " • " : ""}
              ${companyEmail}
            </div>

            <div class="statement-title">
              TRANSACTION RECEIPT
            </div>

          </div>

          <!-- =========================
               STATEMENT INFORMATION
          ========================= -->

          ${
            showStatementInfo && !singleReceipt
              ? `
          <div class="info-section">

            <div class="info-card">

              <div class="info-label">
                Transaction Type
              </div>

              <div class="info-value">
                ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
              </div>

            </div>

            <div class="info-card">

              <div class="info-label">
                Currency
              </div>

              <div class="info-value">
                ${currency || "All Currencies"}
              </div>

            </div>

            <div class="info-card date-range-card">

              <div class="info-label">
                Statement Period
              </div>

              <div class="info-value date-range-value">
                ${statementPeriod}
              </div>

            </div>

          </div>
          `
              : ""
          }

          <!-- Single transaction receipt or multi-transaction statement -->
          ${singleReceipt || currencySections}

        </div>

      </body>

    </html>
  `);

    printWindow.document.close();

    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 700);
  };
  // Export the exact filtered statement to Excel
  const exportTransactionsToExcel = () => {
    const { filteredData, statements } = getStatementData();

    if (!filteredData.length) {
      message.warning("No transactions found for the selected filters.");
      return;
    }

    const workbook = XLSX.utils.book_new();

    const statementPeriod =
      fromDate || toDate
        ? `${fromDate ? fromDate.format("DD-MM-YYYY") : "Beginning"} → ${
            toDate ? toDate.format("DD-MM-YYYY") : "Present"
          }`
        : "All Dates";

    const companyName = myBrand?.data?.[0]?.companyName || "Money Services";

    statements.forEach((statement) => {
      const {
        currencyName,
        rows,
        filteredDebit,
        filteredCredit,
        filteredBalance,
        currentDebit,
        currentCredit,
        currentBalance,
      } = statement;

      const sheetData = [
        // Report title
        ["TRANSACTION STATEMENT"],

        [companyName],

        [],

        // Statement information
        ["Transaction Type", activeTab],

        ["Currency", currencyName],

        ["Statement Period", statementPeriod],

        [],

        // Current currency position
        ["CURRENT CURRENCY POSITION"],

        ["Current Credit", currentCredit],

        ["Current Debit", currentDebit],

        ["Current Balance", currentBalance],

        [],

        // Filtered statement totals
        ["FILTERED STATEMENT TOTALS"],

        ["Filtered Debit", filteredDebit],

        ["Filtered Credit", filteredCredit],

        ["Filtered Balance", filteredBalance],

        [],

        // Transaction table header
        [
          "#",
          "Date",
          "Account No",
          "Transaction ID",
          "Transaction No",
          "Customer",
          "Details",
          "Currency",
          "Debit",
          "Credit",
          "Running Balance",
        ],
      ];

      // Add filtered transaction rows only
      rows.forEach((row) => {
        sheetData.push([
          row.index,
          row.date,
          row.accountNo || "-",
          row.transactionId || "-",
          row.transactionNo || "-",
          row.customer || "-",
          row.details || "-",
          row.currency || currencyName,
          row.debit !== null && row.debit !== undefined ? row.debit : null,
          row.credit !== null && row.credit !== undefined ? row.credit : null,
          row.balance,
        ]);
      });

      // Bottom filtered totals
      sheetData.push([]);

      sheetData.push([
        "FILTERED TOTALS",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        filteredDebit,
        filteredCredit,
        filteredBalance,
      ]);

      const worksheet = XLSX.utils.aoa_to_sheet(sheetData);

      // Column widths
      worksheet["!cols"] = [
        { wch: 7 }, // #
        { wch: 15 }, // Date
        { wch: 16 }, // Account No
        { wch: 21 }, // Transaction ID
        { wch: 24 }, // Customer
        { wch: 45 }, // Details
        { wch: 12 }, // Currency
        { wch: 16 }, // Debit
        { wch: 16 }, // Credit
        { wch: 18 }, // Running Balance
      ];

      // Merge report title
      worksheet["!merges"] = [
        {
          s: { r: 0, c: 0 },
          e: { r: 0, c: 9 },
        },
        {
          s: { r: 1, c: 0 },
          e: { r: 1, c: 9 },
        },
        {
          s: { r: 7, c: 0 },
          e: { r: 7, c: 9 },
        },
        {
          s: { r: 12, c: 0 },
          e: { r: 12, c: 9 },
        },
      ];

      // Freeze transaction header
      // Row 18 is the transaction header.
      worksheet["!freeze"] = {
        xSplit: 0,
        ySplit: 18,
      };

      // Format all monetary cells
      for (let row = 0; row < sheetData.length; row++) {
        [7, 8, 9].forEach((column) => {
          const cellAddress = XLSX.utils.encode_cell({
            r: row,
            c: column,
          });

          if (worksheet[cellAddress]) {
            worksheet[cellAddress].z = "#,##0.00";
          }
        });
      }

      // Format the current currency totals
      const currentTotalRows = [8, 9, 10];

      currentTotalRows.forEach((rowIndex) => {
        const cellAddress = XLSX.utils.encode_cell({
          r: rowIndex,
          c: 1,
        });

        if (worksheet[cellAddress]) {
          worksheet[cellAddress].z = "#,##0.00";
        }
      });

      // Format filtered totals
      const filteredTotalRows = [13, 14, 15];

      filteredTotalRows.forEach((rowIndex) => {
        const cellAddress = XLSX.utils.encode_cell({
          r: rowIndex,
          c: 1,
        });

        if (worksheet[cellAddress]) {
          worksheet[cellAddress].z = "#,##0.00";
        }
      });

      // Make sure bottom filtered totals are numeric
      const bottomTotalsRow = sheetData.length - 1;

      [7, 8, 9].forEach((column) => {
        const cellAddress = XLSX.utils.encode_cell({
          r: bottomTotalsRow,
          c: column,
        });

        if (worksheet[cellAddress]) {
          worksheet[cellAddress].z = "#,##0.00";
        }
      });

      // Safe worksheet name
      const safeSheetName =
        String(currencyName)
          .replace(/[\\/?*[\]:]/g, "")
          .substring(0, 31) || "Statement";

      XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);
    });

    const datePart = dayjs().format("YYYY-MM-DD_HH-mm");

    XLSX.writeFile(workbook, `Transaction_Statement_${datePart}.xlsx`);

    message.success("Filtered transaction statement exported to Excel.");
  };

  // Print All Accounts Statement
  const printallAccounts = () => {
    const printWindow = window.open("", "", "width=1100,height=800");

    if (!printWindow) {
      alert("Popup blocked! Please allow popups for this website.");
      return;
    }

    // LOGO
    const logoUrl = myLogo || "";

    // GET BALANCES PER ACCOUNT
    const getBalancesByAccount = (accountNo) => {
      const balances = {};

      (transactions || []).forEach((t) => {
        if (Number(t.accountNo) !== Number(accountNo)) {
          return;
        }

        const currency = t.currency;
        const amount = Number(t.amount) || 0;

        if (!currency) return;

        if (!balances[currency]) {
          balances[currency] = 0;
        }

        if (t.transactionType === "credit") {
          balances[currency] += amount;
        }

        if (t.transactionType === "debit") {
          balances[currency] -= amount;
        }
      });

      return balances;
    };

    // FORMAT MONEY
    const formatAmount = (value) =>
      Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    // GENERATE ROWS
    const rowsHTML = (users || [])
      .filter((user) => user.accountNo !== undefined && user.accountNo !== null)
      .map((user, index) => {
        const balances = getBalancesByAccount(user.accountNo);

        const balanceHTML =
          Object.entries(balances)
            .map(([currency, balance]) => {
              const amountClass =
                balance < 0 ? "balance-negative" : "balance-positive";

              return `
                <div class="balance-item">
                  <span class="currency">
                    ${currency}
                  </span>

                  <span class="${amountClass}">
                    ${formatAmount(balance)}
                  </span>
                </div>
              `;
            })
            .join("") ||
          `<span class="no-balance">
          No balance
        </span>`;

        return `
        <tr>

          <td class="number">
            ${index + 1}
          </td>

          <td>
            <div class="customer-name">
              ${user.fullname || "-"}
            </div>
          </td>

          <td>
            <span class="account-number">
              ${user.accountNo || "-"}
            </span>
          </td>

          <td>
            <div class="balances">
              ${balanceHTML}
            </div>
          </td>

        </tr>
      `;
      })
      .join("");

    // PRINT DOCUMENT
    printWindow.document.write(`
    <!DOCTYPE html>

    <html>

      <head>

        <title>
          All Accounts Report
        </title>

        <style>

          * {
            box-sizing: border-box;
          }

          @page {
            size: A4 portrait;
            margin: 12mm;
          }

          body {
            margin: 0;
            padding: 24px;
            background: #f1f5f9;
            color: #1e293b;
            font-family:
              Arial,
              Helvetica,
              sans-serif;
          }

          .report {
            width: 100%;
            max-width: 1050px;
            margin: auto;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            overflow: hidden;
          }

         .header {
  text-align: center;
  margin-bottom: 12px;
}

.logo-wrapper {
  width: 220px;
  height: 85px;
  margin: 0 auto 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.logo-wrapper img {
  width: 220px;
  height: 85px;
  object-fit: contain;
}
.header h2 {
  margin: 0 0 3px;
  font-size: 16px;
}

.header p {
  margin: 2px 0;
  font-size: 11px;
}

.header h3 {
  margin: 7px 0 0;
  font-size: 13px;
}

          .company-name {
            margin: 0;
            color: #173b70;
            font-size: 24px;
            font-weight: 700;
          }

          .company-address {
            margin-top: 6px;
            color: #64748b;
            font-size: 12px;
          }

          .company-contact {
            margin-top: 4px;
            color: #94a3b8;
            font-size: 11px;
          }

          .report-title {
            margin-top: 20px;
            color: #173b70;
            font-size: 16px;
            font-weight: 700;
            letter-spacing: 2px;
            text-transform: uppercase;
          }

          .title-line {
            width: 65px;
            height: 3px;
            margin: 9px auto 0;
            background: #2563eb;
            border-radius: 999px;
          }

          .meta {
            display: grid;
            grid-template-columns:
              repeat(3, 1fr);
            border-bottom: 1px solid #e2e8f0;
            background: #f8fafc;
          }

          .meta-item {
            padding: 12px 20px;
            border-right: 1px solid #e2e8f0;
          }

          .meta-item:last-child {
            border-right: none;
          }

          .meta-label {
            display: block;
            margin-bottom: 3px;
            color: #94a3b8;
            font-size: 9px;
            font-weight: 600;
            letter-spacing: 0.7px;
            text-transform: uppercase;
          }

          .meta-value {
            color: #334155;
            font-size: 12px;
            font-weight: 600;
          }

          .table-section {
            padding: 25px 30px;
          }

          table {
            width: 100%;
            border-collapse: separate;
            border-spacing: 0;
            overflow: hidden;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
          }

          thead {
            display: table-header-group;
          }

          thead th {
            padding: 11px 12px;
            background: #173b70;
            color: #ffffff;
            font-size: 10px;
            font-weight: 700;
            text-align: left;
            text-transform: uppercase;
          }

          tbody td {
            padding: 11px 12px;
            border-bottom: 1px solid #e2e8f0;
            color: #475569;
            font-size: 11px;
            vertical-align: middle;
          }

          tbody tr:last-child td {
            border-bottom: none;
          }

          tbody tr:nth-child(even) {
            background: #f8fafc;
          }

          .number {
            width: 45px;
            color: #94a3b8;
            text-align: center;
          }

          .customer-name {
            color: #1e293b;
            font-weight: 600;
          }

          .account-number {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 5px;
            background: #eff6ff;
            color: #2563eb;
            font-size: 10px;
            font-weight: 600;
          }

          .balances {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
          }

          .balance-item {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            padding: 5px 8px;
            border: 1px solid #e2e8f0;
            border-radius: 5px;
            background: #ffffff;
          }

          .currency {
            color: #64748b;
            font-size: 9px;
            font-weight: 700;
          }

          .balance-positive {
            color: #15803d;
            font-size: 10px;
            font-weight: 700;
          }

          .balance-negative {
            color: #dc2626;
            font-size: 10px;
            font-weight: 700;
          }

          .no-balance {
            color: #94a3b8;
            font-size: 10px;
            font-style: italic;
          }

          .footer {
            padding: 18px 30px;
            border-top: 1px solid #e2e8f0;
            background: #f8fafc;
            text-align: center;
            color: #94a3b8;
            font-size: 10px;
          }

          .footer strong {
            color: #64748b;
          }

          @media print {

            body {
              padding: 0;
              background: #ffffff;
            }

            .report {
              max-width: none;
              border: none;
              border-radius: 0;
            }

            tr {
              page-break-inside: avoid;
              break-inside: avoid;
            }

            .no-print {
              display: none !important;
            }

          }

        </style>

      </head>

      <body>

        <div class="report">

          <div class="header">

            ${
              logoUrl
                ? `
                  <div class="logo-wrapper">
                    <img
                   
                      src="${logoUrl}"
                      alt="Company Logo"
                    />
                  </div>
                `
                : ""
            }

            <h1 class="company-name">
              ${myBrand?.data?.[0]?.companyName || "Company Name"}
            </h1>

            <div class="company-address">
              ${myBrand?.data?.[0]?.address || ""}
            </div>

            <div class="company-contact">
              ${myBrand?.data?.[0]?.email || ""}

              ${
                myBrand?.data?.[0]?.email && myBrand?.data?.[0]?.mobile
                  ? " • "
                  : ""
              }

              ${myBrand?.data?.[0]?.mobile || ""}
            </div>

            <div class="report-title">
              All Accounts Report
            </div>

            <div class="title-line"></div>

          </div>


          <div class="meta">

            <div class="meta-item">

              <span class="meta-label">
                Total Customers
              </span>

              <span class="meta-value">
                ${
                  (users || []).filter(
                    (user) =>
                      user &&
                      user.accountNo !== undefined &&
                      user.accountNo !== null,
                  ).length
                }
              </span>

            </div>


            <div class="meta-item">

              <span class="meta-label">
                Report Date
              </span>

              <span class="meta-value">
                ${new Date().toLocaleDateString()}
              </span>

            </div>


            <div class="meta-item">

              <span class="meta-label">
                Generated
              </span>

              <span class="meta-value">
                ${new Date().toLocaleTimeString()}
              </span>

            </div>

          </div>


          <div class="table-section">

            <table>

              <thead>

                <tr>
                  <th>#</th>
                  <th>Customer Name</th>
                  <th>Account Number</th>
                  <th>Account Balances</th>
                </tr>

              </thead>

              <tbody>

                ${
                  rowsHTML ||
                  `
                    <tr>
                      <td
                        colspan="4"
                        style="
                          text-align:center;
                          padding:30px;
                        "
                      >
                        No customer accounts found
                      </td>
                    </tr>
                  `
                }

              </tbody>

            </table>

          </div>


          <div class="footer">

            Generated on
            ${new Date().toLocaleString()}

            <br />

            Powered by

            <strong>
              ${myBrand?.data?.[0]?.companyName || "Your Company"}
            </strong>

          </div>

        </div>

      </body>

    </html>
  `);

    printWindow.document.close();

    const images = printWindow.document.images;

    if (images.length === 0) {
      printWindow.focus();
      printWindow.print();
      printWindow.close();
      return;
    }

    let loaded = 0;

    const finishPrint = () => {
      loaded++;

      if (loaded === images.length) {
        printWindow.focus();
        printWindow.print();
        printWindow.close();
      }
    };

    Array.from(images).forEach((img) => {
      if (img.complete) {
        finishPrint();
      } else {
        img.onload = finishPrint;
        img.onerror = finishPrint;
      }
    });
  };
  //  Export All Accounts to Excel
  const exportAllAccountsToExcel = () => {
    const getBalancesByAccount = (accountNo) => {
      const balances = {};

      (transactions || []).forEach((t) => {
        if (Number(t.accountNo) !== Number(accountNo)) {
          return;
        }

        const currency = t.currency;
        const amount = Number(t.amount) || 0;

        if (!currency) return;

        if (!balances[currency]) {
          balances[currency] = 0;
        }

        if (t.transactionType === "credit") {
          balances[currency] += amount;
        } else if (t.transactionType === "debit") {
          balances[currency] -= amount;
        }
      });

      return balances;
    };

    const currenciesList = [
      ...new Set((transactions || []).map((t) => t.currency).filter(Boolean)),
    ].sort();

    const excelData = (users || [])
      .filter(
        (user) =>
          user && user.accountNo !== undefined && user.accountNo !== null,
      )
      .map((user, index) => {
        const balances = getBalancesByAccount(user.accountNo);

        const row = {
          "#": index + 1,
          "Customer Name": user.fullname || "",
          "Account Number": user.accountNo || "",
          Email: user.email || "",
          Mobile: user.mobile || "",
          Country: user.country || "",
          Address: user.address || "",
        };

        currenciesList.forEach((currency) => {
          row[currency] = Number(balances[currency] || 0);
        });

        return row;
      });

    const worksheet = XLSX.utils.json_to_sheet(excelData);

    worksheet["!cols"] = [
      { wch: 6 },
      { wch: 25 },
      { wch: 18 },
      { wch: 30 },
      { wch: 18 },
      { wch: 15 },
      { wch: 28 },

      ...currenciesList.map(() => ({
        wch: 16,
      })),
    ];

    if (worksheet["!ref"]) {
      const range = XLSX.utils.decode_range(worksheet["!ref"]);

      for (let row = 1; row <= range.e.r; row++) {
        for (let col = 7; col <= range.e.c; col++) {
          const cellAddress = XLSX.utils.encode_cell({
            r: row,
            c: col,
          });

          const cell = worksheet[cellAddress];

          if (cell && typeof cell.v === "number") {
            cell.z = "#,##0.00";
          }
        }
      }
    }

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "All Accounts");

    const date = new Date().toISOString().slice(0, 10);

    XLSX.writeFile(workbook, `All_Accounts_${date}.xlsx`);
  };

  // Print Customer Statement
  const statementAccountOptions = useMemo(() => {
    return [
      ...new Set(
        (transactions || [])
          .map((t) => String(t.accountNo || "").trim())
          .filter(Boolean),
      ),
    ].map((accountNo) => {
      const customer = (users || []).find(
        (user) => String(user.accountNo) === String(accountNo),
      );

      return {
        value: accountNo,
        label: `${accountNo} - ${customer?.fullname || ""}`,
      };
    });
  }, [transactions, users]);

  const statementCurrencyOptions = useMemo(() => {
    if (!stAcc) return [];

    return [
      ...new Set(
        (transactions || [])
          .filter((t) => String(t.accountNo || "") === String(stAcc))
          .map((t) => String(t.currency || "").trim())
          .filter(Boolean),
      ),
    ];
  }, [transactions, stAcc]);

  const generateCustomerStatement = () => {
    if (!stAcc) {
      message.warning("Please select an account.");
      return;
    }

    if (!customerStatementCurrency) {
      message.warning("Please select a currency.");
      return;
    }

    if (
      customerStatementFromDate &&
      customerStatementToDate &&
      customerStatementFromDate.isAfter(customerStatementToDate, "day")
    ) {
      message.warning("From Date cannot be after To Date.");
      return;
    }

    // ALL transactions for this account + selected currency
    const accountTransactions = (transactions || [])
      .filter((t) => String(t.accountNo || "") === String(stAcc))
      .filter(
        (t) =>
          !customerStatementCurrency ||
          String(t.currency || "").toUpperCase() ===
            String(customerStatementCurrency).toUpperCase(),
      );

    // CURRENT ACCOUNT TOTALS
    // No date filter is applied here.
    let currentDebit = 0;
    let currentCredit = 0;

    accountTransactions.forEach((t) => {
      const amount = Number(t.amount) || 0;

      if (t.transactionType === "debit") {
        currentDebit += amount;
      }

      if (t.transactionType === "credit") {
        currentCredit += amount;
      }
    });

    const currentBalance = currentCredit - currentDebit;

    // TRANSACTIONS FOR THE SELECTED STATEMENT PERIOD
    const filteredTransactions = accountTransactions
      .filter(
        (t) =>
          !customerStatementFromDate ||
          !dayjs(t.createdAt).isBefore(customerStatementFromDate, "day"),
      )
      .filter(
        (t) =>
          !customerStatementToDate ||
          !dayjs(t.createdAt).isAfter(customerStatementToDate, "day"),
      )
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    if (!filteredTransactions.length) {
      message.warning("No transactions found for the selected filters.");
      return;
    }

    // STATEMENT ROWS
    const statementRows = [];
    let runningBalance = 0;

    filteredTransactions.forEach((t, index) => {
      const amount = Number(t.amount) || 0;

      if (t.transactionType === "credit") {
        runningBalance += amount;
      }

      if (t.transactionType === "debit") {
        runningBalance -= amount;
      }

      statementRows.push({
        no: index + 1,
        date: t.createdAt ? dayjs(t.createdAt).format("DD-MM-YYYY") : "-",
        accountNo: t.accountNo || "-",
        transactionId: t.transactionId || "-",
        transactionNo: t.transactionNo || t.transactionNoId || t.transNo || "-",
        transferNo: t.transferNo || "-",
        description: t.details || "-",
        transactionType: t.transactionType || "-",
        debit: t.transactionType === "debit" ? amount : "",
        credit: t.transactionType === "credit" ? amount : "",
        balance: runningBalance,
        currency: t.currency || "-",
        fullname: t.fullname || "-",
      });
    });

    // SELECTED STATEMENT PERIOD TOTALS
    const statementDebit = filteredTransactions
      .filter((t) => t.transactionType === "debit")
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const statementCredit = filteredTransactions
      .filter((t) => t.transactionType === "credit")
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const statementBalance = statementCredit - statementDebit;

    // FIND CUSTOMER
    const selectedCustomer = (users || []).find(
      (user) => String(user.accountNo) === String(stAcc),
    );

    const accountHolder =
      selectedCustomer?.fullname || filteredTransactions[0]?.fullname || "-";

    // PREPARE STATEMENT
    const preparedCustomerStatement = {
      account: stAcc,

      accountHolder,

      branch: myBranch,
      currency: customerStatementCurrency,
      fromDate: customerStatementFromDate || null,
      toDate: customerStatementToDate || null,
      rows: statementRows,

      // CURRENT ACCOUNT TOTALS
      // These are NOT affected by date range.
      overallTotals: {
        debit: currentDebit,
        credit: currentCredit,
      },

      currentDebit,

      currentCredit,

      currentBalance,

      // SELECTED DATE-RANGE TOTALS
      statementTotals: {
        debit: statementDebit,
        credit: statementCredit,
      },

      statementDebit,

      statementCredit,

      statementBalance,
    };

    setCustomerStatementModalOpen(false);

    // Open the print window immediately, while still inside the button click.
    const printWindow = window.open("", "_blank", "width=1200,height=800");

    if (!printWindow) {
      message.error("Please allow pop-ups to print the statement.");
      return;
    }

    setCustomerStatementData(preparedCustomerStatement);

    setTimeout(() => {
      const statementElement = document.getElementById(
        "customer-statement-print",
      );

      if (!statementElement) {
        printWindow.close();
        message.error("Customer statement could not be loaded.");
        return;
      }

      // Copy the application's CSS into the new window.
      const styles = Array.from(
        document.head.querySelectorAll('link[rel="stylesheet"], style'),
      )
        .map((element) => element.outerHTML)
        .join("\n");

      printWindow.document.open();

      printWindow.document.write(`
     <!DOCTYPE html>
     <html>
       <head>
         <meta charset="UTF-8" />
         <title>Customer Account Statement</title>
 
         ${styles}
 
         <style>
           @page {
             size: A4 landscape;
             margin: 8mm 5mm;
           }
 
           html, body {
             margin: 0 !important;
             padding: 0 !important;
             width: 100% !important;
             background: white !important;
           }
 
           #customer-statement-print {
             display: block !important;
             position: static !important;
             width: 100% !important;
             height: auto !important;
             margin: 0 !important;
             padding: 0 !important;
             visibility: visible !important;
           }
 
           #customer-statement-print * {
             visibility: visible !important;
           }
         </style>
       </head>
 
       <body>
         ${statementElement.outerHTML}
       </body>
     </html>
   `);

      printWindow.document.close();

      // Wait for the copied styles and images before printing.
      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
      }, 1000);
    }, 500);
  };

  // export customer statement to excel
  const exportCustomerStatementToExcel = () => {
    if (!stAcc) {
      message.warning("Please select an account.");
      return;
    }

    if (!customerStatementCurrency) {
      message.warning("Please select a currency.");
      return;
    }

    if (
      customerStatementFromDate &&
      customerStatementToDate &&
      customerStatementFromDate.isAfter(customerStatementToDate, "day")
    ) {
      message.warning("From Date cannot be after To Date.");
      return;
    }

    // ALL transactions for this account + currency
    const accountTransactions = (transactions || [])
      .filter((t) => String(t.accountNo || "") === String(stAcc))
      .filter(
        (t) =>
          String(t.currency || "").toUpperCase() ===
          String(customerStatementCurrency).toUpperCase(),
      );

    if (!accountTransactions.length) {
      message.warning("No transactions found for this account and currency.");
      return;
    }

    // CURRENT ACCOUNT TOTALS
    let currentDebit = 0;
    let currentCredit = 0;

    accountTransactions.forEach((t) => {
      const amount = Number(t.amount) || 0;

      if (t.transactionType === "debit") {
        currentDebit += amount;
      }

      if (t.transactionType === "credit") {
        currentCredit += amount;
      }
    });

    const currentBalance = currentCredit - currentDebit;

    // TRANSACTIONS FOR SELECTED DATE RANGE
    const filteredTransactions = accountTransactions
      .filter(
        (t) =>
          !customerStatementFromDate ||
          !dayjs(t.createdAt).isBefore(customerStatementFromDate, "day"),
      )
      .filter(
        (t) =>
          !customerStatementToDate ||
          !dayjs(t.createdAt).isAfter(customerStatementToDate, "day"),
      )
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    if (!filteredTransactions.length) {
      message.warning("No transactions found for the selected date range.");
      return;
    }

    // STATEMENT ROWS
    const statementRows = [];
    let runningBalance = 0;

    filteredTransactions.forEach((t, index) => {
      const amount = Number(t.amount) || 0;

      if (t.transactionType === "credit") {
        runningBalance += amount;
      }

      if (t.transactionType === "debit") {
        runningBalance -= amount;
      }

      statementRows.push([
        index + 1,
        t.createdAt ? dayjs(t.createdAt).format("DD-MM-YYYY") : "-",
        t.accountNo || "-",
        t.transactionId || "-",
        t.transactionNo || t.transactionNoId || t.transNo || "-",
        t.details || "-",
        t.transactionType || "-",
        t.transactionType === "debit" ? amount : "",
        t.transactionType === "credit" ? amount : "",
        runningBalance,
      ]);
    });

    // STATEMENT PERIOD TOTALS
    const statementDebit = filteredTransactions
      .filter((t) => t.transactionType === "debit")
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const statementCredit = filteredTransactions
      .filter((t) => t.transactionType === "credit")
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const statementBalance = statementCredit - statementDebit;

    // ACCOUNT HOLDER
    const selectedCustomer = (users || []).find(
      (user) => String(user.accountNo) === String(stAcc),
    );

    const accountHolder =
      selectedCustomer?.fullname || filteredTransactions[0]?.fullname || "-";

    // EXCEL DATA
    const excelRows = [
      ["CUSTOMER ACCOUNT STATEMENT"],
      [],

      ["ACCOUNT INFORMATION"],
      ["Account No", stAcc],
      ["Account Holder", accountHolder],
      ["Branch", myBranch || "-"],
      ["Currency", customerStatementCurrency],
      [
        "From Date",
        customerStatementFromDate
          ? dayjs(customerStatementFromDate).format("DD-MM-YYYY")
          : "All",
      ],
      [
        "To Date",
        customerStatementToDate
          ? dayjs(customerStatementToDate).format("DD-MM-YYYY")
          : "All",
      ],

      [],

      ["CURRENT ACCOUNT TOTALS"],
      ["Current Debit", currentDebit],
      ["Current Credit", currentCredit],
      ["Current Balance", currentBalance],

      [],

      ["STATEMENT TOTALS"],
      ["Statement Debit", statementDebit],
      ["Statement Credit", statementCredit],
      ["Statement Balance", statementBalance],

      [],

      [
        "No",
        "Date",
        "Account No",
        "Transaction ID",
        "Transaction No",
        "Description",
        "Type",
        "Debit",
        "Credit",
        "Balance",
      ],

      ...statementRows,
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(excelRows);

    worksheet["!cols"] = [
      { wch: 8 },
      { wch: 14 },
      { wch: 18 },
      { wch: 24 },
      { wch: 20 },
      { wch: 35 },
      { wch: 16 },
      { wch: 16 },
      { wch: 16 },
      { wch: 18 },
    ];

    // MERGES
    worksheet["!merges"] = [
      {
        s: { r: 0, c: 0 },
        e: { r: 0, c: 9 },
      },
      {
        s: { r: 2, c: 0 },
        e: { r: 2, c: 9 },
      },
      {
        s: { r: 10, c: 0 },
        e: { r: 10, c: 9 },
      },
      {
        s: { r: 15, c: 0 },
        e: { r: 15, c: 9 },
      },
    ];

    // BOLD LABELS
    [1, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 16, 17, 18, 19, 21].forEach(
      (rowNumber) => {
        const cell = worksheet[`A${rowNumber}`];

        if (cell) {
          cell.s = {
            font: {
              bold: true,
            },
            alignment: {
              horizontal: "left",
              vertical: "center",
            },
          };
        }
      },
    );

    // LEFT ALIGN ACCOUNT VALUES
    [4, 5, 6, 7, 8, 9].forEach((rowNumber) => {
      const cell = worksheet[`B${rowNumber}`];

      if (cell) {
        cell.s = {
          alignment: {
            horizontal: "left",
            vertical: "center",
          },
        };
      }
    });

    // TRANSACTION HEADER
    const transactionHeaderRow = 21;

    for (let col = 0; col < 10; col++) {
      const cellAddress = XLSX.utils.encode_cell({
        r: transactionHeaderRow - 1,
        c: col,
      });

      if (worksheet[cellAddress]) {
        worksheet[cellAddress].s = {
          font: {
            bold: true,
          },
          alignment: {
            horizontal: "left",
            vertical: "center",
            wrapText: true,
          },
        };
      }
    }

    // LEFT ALIGN TRANSACTION TEXT
    for (let row = transactionHeaderRow; row <= excelRows.length; row++) {
      [0, 1, 2, 3, 4, 5, 6].forEach((col) => {
        const cellAddress = XLSX.utils.encode_cell({
          r: row - 1,
          c: col,
        });

        if (worksheet[cellAddress]) {
          worksheet[cellAddress].s = {
            alignment: {
              horizontal: "left",
              vertical: "center",
            },
          };
        }
      });
    }

    // NUMBER FORMATTING
    for (let row = transactionHeaderRow; row <= excelRows.length; row++) {
      [7, 8, 9].forEach((col) => {
        const cellAddress = XLSX.utils.encode_cell({
          r: row - 1,
          c: col,
        });

        if (worksheet[cellAddress]) {
          worksheet[cellAddress].z = "#,##0.00";
        }
      });
    }

    // SUMMARY NUMBER FORMATTING
    [12, 13, 14, 17, 18, 19].forEach((rowNumber) => {
      const cell = worksheet[`B${rowNumber}`];

      if (cell) {
        cell.z = "#,##0.00";
      }
    });

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Customer Statement");

    const account = String(stAcc || "account").replace(/[^\w-]/g, "_");

    const currency = String(customerStatementCurrency || "currency").replace(
      /[^\w-]/g,
      "_",
    );

    XLSX.writeFile(workbook, `Customer-Statement-${account}-${currency}.xlsx`);
  };
  // clearning form after statement
  const resetStatementForm = () => {
    setStAcc(null);
    setCustomerStatementCurrency(null);
    setCustomerStatementFromDate(null);
    setCustomerStatementToDate(null);
    setCustomerStatementData(null);
  };

  // Currency Statement
  const currencyBalanceData = useMemo(() => {
    const balances = {};

    (transactions || []).forEach((t) => {
      const currency = String(t.currency || "")
        .trim()
        .toUpperCase();

      if (!currency) return;

      if (!balances[currency]) {
        balances[currency] = {
          currency,
          debit: 0,
          credit: 0,
          balance: 0,
        };
      }

      const amount = Number(t.amount) || 0;

      if (t.transactionType === "debit") {
        balances[currency].debit += amount;
      }

      if (t.transactionType === "credit") {
        balances[currency].credit += amount;
      }

      balances[currency].balance =
        balances[currency].credit - balances[currency].debit;
    });

    return Object.values(balances);
  }, [transactions]);

  const printCurrencyBalance = () => {
    if (!currencyBalanceData?.length) {
      message.warning("No currency balance data available.");
      return;
    }

    const printWindow = window.open("", "_blank", "width=1000,height=800");

    if (!printWindow) {
      message.error("Please allow pop-ups to print the currency balance.");
      return;
    }

    const rows = currencyBalanceData
      .map(
        (item) => `
        <tr>
          <td>${item.currency}</td>
          <td class="number">${Number(item.debit || 0).toLocaleString(
            undefined,
            {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            },
          )}</td>
          <td class="number">${Number(item.credit || 0).toLocaleString(
            undefined,
            {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            },
          )}</td>
          <td class="number balance">${Number(item.balance || 0).toLocaleString(
            undefined,
            {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            },
          )}</td>
        </tr>
      `,
      )
      .join("");

    printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Currency Balance Report</title>

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            padding: 40px;
            font-family: Arial, Helvetica, sans-serif;
            color: #1e293b;
            background: white;
          }

          .report {
            max-width: 900px;
            margin: 0 auto;
          }

          .header {
            border-bottom: 2px solid #0f172a;
            padding-bottom: 18px;
            margin-bottom: 25px;
          }

          .title {
            font-size: 25px;
            font-weight: 700;
            margin: 0;
          }

          .subtitle {
            margin-top: 6px;
            color: #64748b;
            font-size: 13px;
          }

          .date {
            margin-top: 10px;
            color: #64748b;
            font-size: 12px;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }

          th {
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            padding: 12px;
            text-align: left;
            font-size: 12px;
            font-weight: 700;
          }

          td {
            border: 1px solid #cbd5e1;
            padding: 11px 12px;
            font-size: 13px;
          }

          .number {
            text-align: right;
          }

          .balance {
            font-weight: 700;
          }

          .footer {
            margin-top: 25px;
            padding-top: 12px;
            border-top: 1px solid #cbd5e1;
            color: #64748b;
            font-size: 11px;
            text-align: center;
          }

          @media print {
            body {
              padding: 20px;
            }

            @page {
              size: portrait;
              margin: 15mm;
            }
          }
        </style>
      </head>

      <body>
        <div class="report">

          <div class="header">
            <h1 class="title">
              Currency Balance Report
            </h1>

            <div class="subtitle">
              Current debit, credit, and balance by currency
            </div>

            <div class="date">
              Printed: ${dayjs().format("DD-MM-YYYY hh:mm A")}
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Currency</th>
                <th>Total Debit</th>
                <th>Total Credit</th>
                <th>Current Balance</th>
              </tr>
            </thead>

            <tbody>
              ${rows}
            </tbody>
          </table>

          <div class="footer">
            Currency Balance Report
          </div>

        </div>
      </body>
    </html>
  `);

    printWindow.document.close();

    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };

    printWindow.onafterprint = () => {
      printWindow.close();
    };
  };

  // CUSTOMER ID REPORT
  const getCustomerIdAccountBalances = () => {
    if (!selectedCustomerId) {
      return [];
    }

    // 1. Find all accounts belonging to this Customer ID
    const customerAccounts = (users || []).filter(
      (user) =>
        user &&
        user.role === "customer" &&
        String(user.customerId || "").trim() ===
          String(selectedCustomerId).trim(),
    );

    if (!customerAccounts.length) {
      message.warning("No accounts found for this Customer ID.");
      return [];
    }

    // 2. Calculate balances for each account
    return customerAccounts.map((customer) => {
      const accountNo = String(customer.accountNo || "").trim();

      // Transactions belonging to this account
      const accountTransactions = (transactions || []).filter(
        (transaction) =>
          String(transaction.accountNo || "").trim() === accountNo,
      );

      const currencyBalances = {};

      // 3. Calculate each currency separately
      accountTransactions.forEach((transaction) => {
        const currency = String(transaction.currency || "")
          .trim()
          .toUpperCase();

        if (!currency) return;

        const amount = Number(transaction.amount) || 0;

        if (!currencyBalances[currency]) {
          currencyBalances[currency] = {
            debit: 0,
            credit: 0,
            balance: 0,
          };
        }

        if (transaction.transactionType === "credit") {
          currencyBalances[currency].credit += amount;
          currencyBalances[currency].balance += amount;
        }

        if (transaction.transactionType === "debit") {
          currencyBalances[currency].debit += amount;
          currencyBalances[currency].balance -= amount;
        }
      });

      return {
        accountNo,
        fullname: customer?.fullname || "-",
        profile: customer?.profile || null,
        currencyBalances,
      };
    });
  };

  // PREPARE CUSTOMER ID REPORT
  const prepareCustomerIdReport = () => {
    const accounts = getCustomerIdAccountBalances();

    if (!accounts.length) {
      return null;
    }

    // ==========================================
    // TOTAL ALL CURRENCIES ACROSS ALL ACCOUNTS
    // ==========================================
    const totalCurrencyBalances = {};

    accounts.forEach((account) => {
      Object.entries(account.currencyBalances || {}).forEach(
        ([currency, data]) => {
          // Create the currency only when it actually exists
          if (!totalCurrencyBalances[currency]) {
            totalCurrencyBalances[currency] = {
              debit: 0,
              credit: 0,
              balance: 0,
            };
          }

          totalCurrencyBalances[currency].debit += Number(data.debit) || 0;

          totalCurrencyBalances[currency].credit += Number(data.credit) || 0;

          totalCurrencyBalances[currency].balance += Number(data.balance) || 0;
        },
      );
    });

    return {
      customerId: selectedCustomerId,
      customerName: accounts[0]?.fullname || "-",
      accounts,
      totalCurrencyBalances,
    };
  };

  // EXPORT CUSTOMER ID REPORT TO PDF
  const exportCustomerIdReportToPDF = () => {
    if (!customerIdReport) {
      message.warning("Please generate the Customer ID Report first.");
      return;
    }

    const printWindow = window.open("", "_blank", "width=1100,height=900");

    if (!printWindow) {
      message.error(
        "Please allow pop-ups in your browser to export the report.",
      );
      return;
    }

    const companyName = myBrand?.data?.[0]?.companyName || "Money Services";

    const companyAddress = myBrand?.data?.[0]?.address || "";

    const companyMobile = myBrand?.data?.[0]?.mobile || "";

    const companyEmail = myBrand?.data?.[0]?.email || "";

    const logoUrl = myLogo || "";

    const formatAmount = (value) =>
      Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    // ========================================================
    // ACCOUNT SECTIONS
    // ========================================================

    const accountSections = (customerIdReport.accounts || [])
      .map((account) => {
        const currencyRows = Object.entries(account.currencyBalances || {})
          .map(([currency, data]) => {
            const balanceClass =
              Number(data.balance) < 0 ? "negative" : "positive";

            return `
            <tr>
              <td class="currency">
                ${currency}
              </td>

              <td class="number debit">
                ${formatAmount(data.debit)}
              </td>

              <td class="number credit">
                ${formatAmount(data.credit)}
              </td>

              <td class="number balance ${balanceClass}">
                ${formatAmount(data.balance)}
              </td>
            </tr>
          `;
          })
          .join("");

        return `
        <div class="account-card">

          <div class="account-header">
            <div>
              <div class="small-label">
                ACCOUNT NUMBER
              </div>

              <div class="account-number">
                ${account.accountNo || "-"}
              </div>
            </div>

            <div class="account-badge">
              ACCOUNT
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Currency</th>
                <th class="right">Debit</th>
                <th class="right">Credit</th>
                <th class="right">Balance</th>
              </tr>
            </thead>

            <tbody>
              ${
                currencyRows ||
                `
                  <tr>
                    <td
                      colspan="4"
                      class="empty"
                    >
                      No transactions found for this account.
                    </td>
                  </tr>
                `
              }
            </tbody>
          </table>

        </div>
      `;
      })
      .join("");

    // ========================================================
    // TOTAL CUSTOMER BALANCE
    // ========================================================

    const totalRows = Object.entries(
      customerIdReport.totalCurrencyBalances || {},
    )
      .map(([currency, data]) => {
        const balanceClass = Number(data.balance) < 0 ? "negative" : "positive";

        return `
        <tr>
          <td class="currency">
            ${currency}
          </td>

          <td class="number debit">
            ${formatAmount(data.debit)}
          </td>

          <td class="number credit">
            ${formatAmount(data.credit)}
          </td>

          <td class="number balance ${balanceClass}">
            ${formatAmount(data.balance)}
          </td>
        </tr>
      `;
      })
      .join("");

    // ========================================================
    // PDF / PRINT HTML
    // ========================================================

    printWindow.document.write(`
    <!DOCTYPE html>

    <html>

      <head>

        <title>
          Customer ID Report - ${customerIdReport.customerId}
        </title>

        <style>

          * {
            box-sizing: border-box;
          }

          @page {
            size: A4 portrait;
            margin: 12mm;
          }

          body {
            margin: 0;
            padding: 25px;
            background: #f1f5f9;
            color: #1e293b;
            font-family:
              Arial,
              Helvetica,
              sans-serif;
          }

          .report {
            width: 100%;
            max-width: 900px;
            margin: 0 auto;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            overflow: hidden;
          }

          /* =========================
             COMPANY HEADER
          ========================= */

          .header {
            text-align: center;
            padding: 28px 30px 22px;
            border-bottom: 1px solid #e2e8f0;
          }

          .logo-wrapper {
            width: 240px;
            height: 105px;
            margin: 0 auto 10px;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .logo-wrapper img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }

          .company-name {
            margin: 0;
            color: #173b70;
            font-size: 23px;
            font-weight: 700;
          }

          .company-address {
            margin-top: 5px;
            color: #64748b;
            font-size: 11px;
          }

          .company-contact {
            margin-top: 4px;
            color: #94a3b8;
            font-size: 10px;
          }

          .report-title {
            margin-top: 17px;
            color: #173b70;
            font-size: 15px;
            font-weight: 700;
            letter-spacing: 1.5px;
            text-transform: uppercase;
          }

          .title-line {
            width: 60px;
            height: 3px;
            margin: 8px auto 0;
            background: #2563eb;
            border-radius: 999px;
          }

          /* =========================
             CUSTOMER INFORMATION
          ========================= */

          .customer-info {
            display: grid;
            grid-template-columns: 1fr 1fr;
            border-bottom: 1px solid #e2e8f0;
            background: #f8fafc;
          }

          .info-item {
            padding: 13px 20px;
          }

          .info-item:first-child {
            border-right: 1px solid #e2e8f0;
          }

          .info-label {
            display: block;
            margin-bottom: 4px;
            color: #94a3b8;
            font-size: 9px;
            font-weight: 700;
            letter-spacing: 0.7px;
            text-transform: uppercase;
          }

          .info-value {
            color: #334155;
            font-size: 13px;
            font-weight: 700;
          }

          .customer-id {
            color: #2563eb;
          }

          /* =========================
             ACCOUNTS
          ========================= */

          .content {
            padding: 22px 25px;
          }

          .account-card {
            margin-bottom: 15px;
            border: 1px solid #e2e8f0;
            border-radius: 9px;
            overflow: hidden;
            page-break-inside: avoid;
            break-inside: avoid;
          }

          .account-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 11px 14px;
            background: #f8fafc;
            border-bottom: 1px solid #e2e8f0;
          }

          .small-label {
            margin-bottom: 3px;
            color: #94a3b8;
            font-size: 8px;
            font-weight: 700;
            letter-spacing: 0.7px;
          }

          .account-number {
            color: #334155;
            font-size: 13px;
            font-weight: 700;
          }

          .account-badge {
            padding: 4px 9px;
            border-radius: 5px;
            background: #eff6ff;
            color: #2563eb;
            font-size: 8px;
            font-weight: 700;
          }

          table {
            width: 100%;
            border-collapse: collapse;
          }

          th {
            padding: 8px 10px;
            background: #173b70;
            color: white;
            border: 1px solid #173b70;
            font-size: 9px;
            font-weight: 700;
            text-align: left;
            text-transform: uppercase;
          }

          td {
            padding: 8px 10px;
            border-bottom: 1px solid #e2e8f0;
            font-size: 10px;
          }

          tbody tr:nth-child(even) {
            background: #f8fafc;
          }

          tbody tr:last-child td {
            border-bottom: none;
          }

          .currency {
            font-weight: 700;
            color: #334155;
          }

          .number {
            text-align: right;
            font-variant-numeric: tabular-nums;
          }

          .debit {
            color: #dc2626;
          }

          .credit {
            color: #15803d;
          }

          .balance {
            font-weight: 700;
          }

          .positive {
            color: #1d4ed8;
          }

          .negative {
            color: #dc2626 !important;
          }

          .empty {
            padding: 15px;
            text-align: center;
            color: #94a3b8;
            font-style: italic;
          }

          /* =========================
             TOTAL CUSTOMER BALANCE
          ========================= */

          .total-card {
            margin-top: 20px;
            border: 1px solid #bfdbfe;
            border-radius: 9px;
            overflow: hidden;
            background: #eff6ff;
            page-break-inside: avoid;
            break-inside: avoid;
          }

          .total-header {
            padding: 11px 14px;
            background: #dbeafe;
            border-bottom: 1px solid #bfdbfe;
          }

          .total-title {
            color: #1e40af;
            font-size: 12px;
            font-weight: 700;
          }

          .total-subtitle {
            margin-top: 2px;
            color: #60a5fa;
            font-size: 8px;
            font-weight: 600;
            text-transform: uppercase;
          }

          /* =========================
             FOOTER
          ========================= */

          .footer {
            padding: 16px 25px;
            border-top: 1px solid #e2e8f0;
            background: #f8fafc;
            text-align: center;
            color: #94a3b8;
            font-size: 9px;
          }

          .footer strong {
            color: #64748b;
          }

          @media print {

            body {
              padding: 0;
              background: #ffffff;
            }

            .report {
              max-width: none;
              border: none;
              border-radius: 0;
            }

            .account-card,
            .total-card {
              page-break-inside: avoid;
              break-inside: avoid;
            }

            thead {
              display: table-header-group;
            }

          }

        </style>

      </head>

      <body>

        <div class="report">

          <!-- COMPANY HEADER -->

          <div class="header">

            ${
              logoUrl
                ? `
                  <div class="logo-wrapper">
                    <img
                      src="${logoUrl}"
                      alt="Company Logo"
                    />
                  </div>
                `
                : ""
            }

            <h1 class="company-name">
              ${companyName}
            </h1>

            <div class="company-address">
              ${companyAddress}
            </div>

            <div class="company-contact">
              ${companyEmail}
              ${companyEmail && companyMobile ? " • " : ""}
              ${companyMobile}
            </div>

            <div class="report-title">
              CUSTOMER ID REPORT
            </div>

            <div class="title-line"></div>

          </div>

          <!-- CUSTOMER INFORMATION -->

          <div class="customer-info">

            <div class="info-item">

              <span class="info-label">
                Customer Name
              </span>

              <span class="info-value">
                ${customerIdReport.customerName || "-"}
              </span>

            </div>

            <div class="info-item">

              <span class="info-label">
                Customer ID
              </span>

              <span class="info-value customer-id">
                ${customerIdReport.customerId || "-"}
              </span>

            </div>

          </div>

          <!-- ACCOUNTS -->

          <div class="content">

            ${accountSections}

            <!-- TOTAL -->

            <div class="total-card">

              <div class="total-header">

                <div class="total-title">
                  Total Customer Balance
                </div>

                <div class="total-subtitle">
                  All Accounts
                </div>

              </div>

              <table>

                <thead>

                  <tr>
                    <th>Currency</th>
                    <th class="right">Debit</th>
                    <th class="right">Credit</th>
                    <th class="right">Total Balance</th>
                  </tr>

                </thead>

                <tbody>

                  ${
                    totalRows ||
                    `
                      <tr>
                        <td
                          colspan="4"
                          class="empty"
                        >
                          No currency balances found.
                        </td>
                      </tr>
                    `
                  }

                </tbody>

              </table>

            </div>

          </div>

          <!-- FOOTER -->

          <div class="footer">

            Generated on
            ${new Date().toLocaleString()}

            <br />

            Powered by
            <strong>
              ${companyName}
            </strong>

          </div>

        </div>

      </body>

    </html>
  `);

    printWindow.document.close();

    const images = printWindow.document.images;

    if (images.length === 0) {
      printWindow.focus();

      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 500);

      return;
    }

    let loaded = 0;

    const finishPrint = () => {
      loaded++;

      if (loaded === images.length) {
        printWindow.focus();

        setTimeout(() => {
          printWindow.print();
          printWindow.close();
        }, 500);
      }
    };

    Array.from(images).forEach((img) => {
      if (img.complete) {
        finishPrint();
      } else {
        img.onload = finishPrint;
        img.onerror = finishPrint;
      }
    });
  };

  // greetings

  const getGreeting = () => {
    const hour = new Date().getHours();

    // GOOD MORNING: 5 AM - 12 PM
    if (hour >= 5 && hour < 12) {
      return {
        text: "Good Morning",
        message: "A fresh start, a new opportunity. Make today amazing!",

        icon: (
          <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-100 via-orange-100 to-white shadow-[0_8px_0_#e8bd75,0_12px_20px_rgba(217,119,6,0.2),inset_0_2px_5px_white]">
            {/* Sun rays */}
            <div className="absolute h-16 w-16 rounded-full bg-[repeating-conic-gradient(from_0deg,#fbbf24_0deg_5deg,transparent_5deg_30deg)] opacity-70 [mask-image:radial-gradient(circle,transparent_0_55%,black_58%)]" />

            {/* 3D Sun */}
            <div className="absolute top-4 h-11 w-11 rounded-full bg-gradient-to-br from-yellow-100 via-amber-400 to-orange-500 shadow-[0_5px_0_#c87913,0_8px_12px_rgba(217,119,6,0.35),inset_3px_3px_6px_rgba(255,255,255,0.9)]" />

            {/* Sun highlight */}
            <div className="absolute left-8 top-6 h-3 w-5 rotate-[-35deg] rounded-full bg-white/70 blur-[2px]" />

            {/* Clouds */}
            <div className="absolute bottom-4 left-2 z-10 h-3 w-10 rounded-full bg-gradient-to-b from-white to-slate-200 shadow-[0_3px_0_#cbd5e1,0_5px_6px_rgba(0,0,0,0.12)] before:absolute before:-top-2 before:left-2 before:h-5 before:w-5 before:rounded-full before:bg-white after:absolute after:-top-1 after:right-2 after:h-4 after:w-4 after:rounded-full after:bg-slate-100" />

            <div className="absolute bottom-3 right-1 z-10 h-3 w-9 rounded-full bg-gradient-to-b from-white to-slate-200 shadow-[0_3px_0_#cbd5e1] before:absolute before:-top-2 before:left-2 before:h-4 before:w-4 before:rounded-full before:bg-white" />
          </div>
        ),

        style: "from-amber-50 via-orange-50 to-white",
        iconBg: "bg-amber-100",
        textColor: "text-amber-700",
      };
    }

    // GOOD AFTERNOON: 12 PM - 5 PM
    if (hour >= 12 && hour < 17) {
      return {
        text: "Good Afternoon",
        message: "Keep the momentum going. You're doing great!",

        icon: (
          <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-yellow-100 via-amber-100 to-white shadow-[0_8px_0_#e5b943,0_12px_20px_rgba(202,138,4,0.2),inset_0_2px_5px_white]">
            {/* Rays */}
            <div className="absolute h-[68px] w-[68px] rounded-full bg-[repeating-conic-gradient(from_0deg,#facc15_0deg_6deg,transparent_6deg_30deg)] [mask-image:radial-gradient(circle,transparent_0_55%,black_58%)]" />

            {/* 3D Sun */}
            <div className="relative h-12 w-12 rounded-full bg-gradient-to-br from-yellow-100 via-yellow-400 to-amber-600 shadow-[0_6px_0_#c47b08,0_9px_14px_rgba(202,138,4,0.35),inset_3px_3px_7px_rgba(255,255,255,0.9)]">
              <div className="absolute left-2 top-2 h-3 w-5 -rotate-45 rounded-full bg-white/75 blur-[2px]" />
              <div className="absolute bottom-2 right-2 h-3 w-3 rounded-full bg-amber-700/10 blur-sm" />
            </div>
          </div>
        ),

        style: "from-yellow-50 via-amber-50 to-white",
        iconBg: "bg-yellow-100",
        textColor: "text-amber-700",
      };
    }

    // GOOD EVENING: 5 PM - 9 PM
    if (hour >= 17 && hour < 21) {
      return {
        text: "Good Evening",
        message:
          "Take a moment to appreciate everything you've achieved today.",

        icon: (
          <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-orange-100 via-rose-100 to-white shadow-[0_8px_0_#e7a18e,0_12px_20px_rgba(234,88,12,0.2),inset_0_2px_5px_white]">
            {/* Sunset rays */}
            <div className="absolute top-1 h-16 w-16 rounded-full bg-[repeating-conic-gradient(from_0deg,#fb923c_0deg_5deg,transparent_5deg_30deg)] opacity-70 [mask-image:radial-gradient(circle,transparent_0_55%,black_58%)]" />

            {/* 3D Sunset */}
            <div className="absolute top-3 h-12 w-12 rounded-full bg-gradient-to-br from-yellow-100 via-orange-400 to-rose-600 shadow-[0_5px_0_#c65b3b,0_8px_12px_rgba(234,88,12,0.3),inset_3px_3px_6px_rgba(255,255,255,0.8)]" />

            {/* Sun reflection */}
            <div className="absolute left-8 top-5 h-3 w-5 -rotate-45 rounded-full bg-white/60 blur-[2px]" />

            {/* Horizon */}
            <div className="absolute bottom-4 z-10 h-1.5 w-14 rounded-full bg-gradient-to-r from-orange-300 via-rose-400 to-orange-300 shadow-[0_3px_5px_rgba(190,75,50,0.3)]" />

            {/* Clouds */}
            <div className="absolute bottom-3 left-1 z-20 h-3 w-9 rounded-full bg-gradient-to-b from-white to-rose-100 shadow-[0_3px_0_#e6a69b] before:absolute before:-top-2 before:left-2 before:h-4 before:w-4 before:rounded-full before:bg-white" />

            <div className="absolute bottom-2 right-0 z-20 h-3 w-9 rounded-full bg-gradient-to-b from-white to-rose-100 shadow-[0_3px_0_#e6a69b] before:absolute before:-top-2 before:left-2 before:h-4 before:w-4 before:rounded-full before:bg-white" />
          </div>
        ),

        style: "from-orange-50 via-rose-50 to-white",
        iconBg: "bg-orange-100",
        textColor: "text-orange-700",
      };
    }

    // GOOD NIGHT: 9 PM - 5 AM
    return {
      text: "Good Night",
      message: "The day is done. Take time to relax and recharge.",

      icon: (
        <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-100 via-violet-100 to-white shadow-[0_8px_0_#a5a1d6,0_12px_20px_rgba(79,70,229,0.2),inset_0_2px_5px_white]">
          {/* Moon */}
          <div className="relative h-12 w-12 rounded-full bg-gradient-to-br from-yellow-50 via-amber-200 to-amber-400 shadow-[0_5px_0_#c18a29,0_8px_12px_rgba(217,119,6,0.25),inset_3px_3px_6px_white]">
            {/* Crescent shadow */}
            <div className="absolute -right-1 -top-1 h-10 w-10 rounded-full bg-gradient-to-br from-indigo-100 to-violet-100" />
          </div>

          {/* Stars */}
          <div className="absolute right-4 top-3 h-2 w-2 rotate-45 rounded-sm bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
          <div className="absolute bottom-4 left-4 h-1.5 w-1.5 rotate-45 rounded-sm bg-violet-400" />
          <div className="absolute right-5 bottom-5 h-1 w-1 rounded-full bg-indigo-400" />
        </div>
      ),

      style: "from-indigo-50 via-violet-50 to-white",
      iconBg: "bg-indigo-100",
      textColor: "text-indigo-700",
    };
  };

  const greeting = getGreeting();

  // badge for pending transactions
  const notificationCount =
    pendingTransactions + pendingTransfers + pendingExchanges;

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;

    return (
      <div className="rounded-2xl border border-cyan-500/20 bg-[#162235]/95 backdrop-blur-xl px-4 py-3 shadow-2xl">
        <p className="text-xs uppercase tracking-wider text-slate-400">
          {label}
        </p>

        <div className="mt-2 flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-cyan-400" />

          <span className="text-slate-300">Transactions</span>

          <span className="ml-auto text-xl font-bold text-white">
            {payload[0].value}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div>
      <style>{`
        .custom-light-table .ant-table {
          background: #ffffff;
        }

        .custom-light-table .ant-table-thead > tr > th {
          background: #f8fafc !important;
          color: #475569 !important;
          border-bottom: 1px solid #e2e8f0 !important;
          font-weight: 600;
        }

        .custom-light-table .ant-table-tbody > tr > td {
          background: #ffffff;
          border-bottom: 1px solid #f1f5f9 !important;
        }

        .custom-light-table .ant-table-tbody > tr:hover > td {
          background: #f8fafc !important;
        }

        .custom-light-table .ant-table-container {
          border-inline-start: 0 !important;
          border-inline-end: 0 !important;
        }

        .custom-light-table .ant-pagination-item {
          border-color: #e2e8f0;
        }
      `}</style>

      <Layout className="!relative !min-h-screen !overflow-hidden !bg-zinc-50 !transition-all !duration-300">
        {/* Background Glow */}
        <div className="!absolute !-top-32 !-left-32 !w-[420px] !h-[420px] !rounded-full !bg-cyan-500/10 !blur-[130px]"></div>

        <div className="!absolute !bottom-0 !right-0 !w-[420px] !h-[420px] !rounded-full !bg-emerald-500/10 !blur-[130px]"></div>

        <Content className="!relative !z-10 !mx-auto !w-full !max-w-[1700px] !p-6 md:!p-8">
          {/* HEADER */}
          <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            {/* Left */}
            <div className="!flex !items-center !gap-4">
              <div className="!flex !h-14 !w-14 !items-center !justify-center !rounded-2xl !border !border-cyan-500/20 !bg-cyan-50 !shadow-sm">
                {greeting.icon}
              </div>

              <div>
                <p className="!text-xl !font-semibold !text-slate-800">
                  {greeting.text}
                </p>

                <p className="!text-sm !text-slate-700">
                  Welcome back! Here's what's happening today.
                </p>
              </div>
            </div>

            {/* Right */}
            <div className="!flex !items-center !gap-4">
              <div className="!hidden md:!flex !items-center !gap-2 !rounded-2xl !border !border-slate-200 !bg-white !px-4 !py-3 !shadow-sm">
                <CalendarOutlined className="!text-cyan-600" />

                <span className="!text-sm !font-medium !text-slate-600">
                  {new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>

              <Tooltip title={userInfo?.fullname}>
                <span className="!inline-flex">
                  <Avatar
                    size={52}
                    src={profileImage}
                    icon={<UserOutlined />}
                    className="!cursor-pointer !bg-cyan-600"
                  />
                </span>
              </Tooltip>
            </div>
          </div>

          {/* BALANCE CARDS */}
          <h1 className="!text-2xl !font-bold !text-slate-800 mb-3">
            Customer Account Balance
          </h1>
          <hr className="!mb-5 !border-slate-300" />

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-4">
            {balanceCards.map((item) => (
              <div
                key={item.currency}
                className="group relative pt-5 transition-all duration-500 hover:-translate-y-2"
              >
                {/* Folder tab */}
                <div className="absolute left-5 top-1 z-10 h-7 w-28 rounded-t-xl border border-emerald-300/80 bg-gradient-to-b from-emerald-200 to-emerald-100 shadow-[0_-3px_6px_rgba(6,78,59,0.10)]" />

                {/* Folder body */}
                <div
                  className="relative overflow-hidden rounded-2xl rounded-tl-none border border-emerald-200/80
        bg-gradient-to-br from-emerald-100 via-teal-50 to-white
        shadow-[0_8px_0_#a7d5c5,0_14px_25px_rgba(6,78,59,0.13)]
        transition-all duration-500
        group-hover:shadow-[0_10px_0_#91c9b5,0_24px_40px_rgba(6,78,59,0.22)]"
                >
                  {/* Background glow */}
                  <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-amber-300/20 blur-3xl transition-all duration-500 group-hover:bg-amber-300/30" />

                  {/* Folder shine */}
                  <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-white via-emerald-300 to-transparent" />

                  <div className="relative z-10 p-5">
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700/70">
                          Account Overview
                        </p>

                        <h3 className="mt-1 text-xl font-extrabold tracking-tight text-emerald-950">
                          {item.currency}
                        </h3>

                        <p className="mt-1 text-xs font-medium text-emerald-800/60">
                          Available Balance
                        </p>
                      </div>

                      {/* Raised flag holder */}
                      <div
                        className="flex h-14 w-14 items-center justify-center rounded-2xl
              border border-white bg-gradient-to-br from-white to-emerald-100
              shadow-[4px_5px_10px_rgba(6,78,59,0.13),inset_1px_1px_3px_white]
              transition-transform duration-500 group-hover:rotate-6 group-hover:scale-105"
                      >
                        <ReactCountryFlag
                          countryCode={item.country?.toUpperCase()}
                          svg
                          style={{
                            width: "32px",
                            height: "32px",
                            borderRadius: "5px",
                          }}
                        />
                      </div>
                    </div>

                    {/* Balance panel */}
                    <div
                      className="mt-6 rounded-xl border border-white/90 bg-white/75 p-4
            shadow-[inset_0_2px_5px_rgba(255,255,255,0.9),0_5px_12px_rgba(6,78,59,0.07)]
            backdrop-blur-md"
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-700/50">
                        Current Account Balance
                      </p>

                      <h2
                        className={`mt-2 break-all text-2xl font-extrabold tracking-tight ${
                          Number(item.amount) < 0
                            ? "text-rose-500"
                            : "text-emerald-950"
                        }`}
                      >
                        {Number(item.amount || 0).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </h2>
                    </div>

                    {/* Footer */}
                    <div className="mt-5 flex items-center justify-between">
                      <span className="text-xs font-medium text-emerald-800/60">
                        Updated just now
                      </span>

                      <span className="flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[10px] font-bold text-amber-700 shadow-sm">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        Active
                      </span>
                    </div>
                  </div>

                  {/* Gold bottom accent */}
                  <div className="h-1.5 w-full bg-gradient-to-r from-amber-300 via-yellow-500 to-amber-200" />
                </div>

                {/* 3D bottom shadow */}
                <div className="absolute -bottom-2 left-3 right-3 -z-10 h-5 rounded-b-2xl bg-emerald-200/60 blur-[2px]" />
              </div>
            ))}
          </div>

          <h1 className="!text-2xl !font-bold !text-slate-800 mb-3 mt-6">
            Vault Available Balance
          </h1>
          <hr className="!mb-5 !border-slate-300" />

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-4">
            {vaultBalanceCards.map((item) => (
              <div
                key={item.currency}
                className="group relative pt-5 transition-all duration-500 hover:-translate-y-2"
              >
                {/* Folder tab */}
                <div className="absolute left-5 top-1 z-10 h-7 w-28 rounded-t-xl border border-blue-200 bg-gradient-to-b from-blue-200 to-blue-100 shadow-[0_-3px_5px_rgba(30,64,175,0.08)]" />

                {/* Folder body */}
                <div
                  className="relative overflow-hidden rounded-2xl rounded-tl-none border border-blue-200/80
                bg-gradient-to-br from-blue-100 via-blue-50 to-white
                shadow-[0_8px_0_#cbdcf5,0_14px_25px_rgba(30,64,175,0.13)]
                transition-all duration-500
                group-hover:shadow-[0_10px_0_#b8cff0,0_24px_40px_rgba(30,64,175,0.22)]"
                >
                  {/* Glossy background */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/80 via-transparent to-blue-200/30" />

                  {/* Decorative glow */}
                  <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-blue-400/20 blur-3xl transition-all duration-500 group-hover:bg-blue-400/30" />

                  {/* Folder shine */}
                  <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-white via-blue-300 to-transparent" />

                  <div className="relative z-10 p-5">
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-500">
                          Secure Storage
                        </p>

                        <h3 className="mt-1 text-xl font-extrabold tracking-tight text-slate-800">
                          {item.currency}
                        </h3>

                        <p className="mt-1 text-xs font-medium text-slate-500">
                          Vault Balance
                        </p>
                      </div>

                      {/* Raised flag holder */}
                      <div
                        className="flex h-14 w-14 items-center justify-center rounded-2xl
                      border border-white bg-gradient-to-br from-white to-blue-100
                      shadow-[4px_5px_10px_rgba(30,64,175,0.15),inset_1px_1px_3px_white]
                      transition-transform duration-500 group-hover:rotate-6 group-hover:scale-105"
                      >
                        <ReactCountryFlag
                          countryCode={item.country?.toUpperCase()}
                          svg
                          style={{
                            width: "32px",
                            height: "32px",
                            borderRadius: "5px",
                          }}
                        />
                      </div>
                    </div>

                    {/* Balance panel */}
                    <div
                      className="mt-6 rounded-xl border border-white/90 bg-white/70 p-4
                    shadow-[inset_0_2px_5px_rgba(255,255,255,0.9),0_5px_12px_rgba(30,64,175,0.07)]
                    backdrop-blur-md"
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                        Available Balance
                      </p>

                      <h2
                        className={`mt-2 break-all text-2xl font-extrabold tracking-tight ${
                          Number(item.amount) < 0
                            ? "text-rose-500"
                            : "text-slate-800"
                        }`}
                      >
                        {Number(item.amount || 0).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </h2>
                    </div>

                    {/* Footer */}
                    <div className="mt-5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                        </span>

                        <span className="text-xs font-semibold text-slate-600">
                          Active Vault
                        </span>
                      </div>

                      <span className="rounded-full border border-blue-100 bg-white/80 px-3 py-1 text-[10px] font-semibold text-blue-500 shadow-sm">
                        {item.currency}
                      </span>
                    </div>
                  </div>

                  {/* Bottom folder edge */}
                  <div className="h-1.5 w-full bg-gradient-to-r from-blue-400 via-cyan-400 to-indigo-500" />
                </div>

                {/* 3D bottom shadow layer */}
                <div className="absolute -bottom-2 left-3 right-3 -z-10 h-5 rounded-b-2xl bg-blue-200/60 blur-[2px]" />
              </div>
            ))}
          </div>

          {/* REPORTS */}

          <div className="!mt-7">
            {/* Section Header */}
            <div className="!mb-4">
              <h2 className="!text-xl !font-bold !text-slate-800">Reports</h2>
              <p className="!mt-1 !text-sm !text-slate-500">
                Generate and print financial reports
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-4 border p-6 rounded-2xl border-slate-200 bg-white shadow-sm">
              {/* ALL ACCOUNTS */}
              <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-100 bg-cyan-50">
                    <BankOutlined className="!text-xl !text-cyan-600" />
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-800">
                      All Accounts Statement
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      View balances for all customer accounts by currency.
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2">
                  <Button
                    type="primary"
                    icon={<PrinterOutlined />}
                    className=" !h-10 !rounded-lg !border-cyan-500 !text-cyan-500 !bg-white hover:!bg-cyan-700 hover:!text-white"
                    onClick={printallAccounts}
                  >
                    Print
                  </Button>

                  <Button
                    icon={<FileExcelOutlined />}
                    className="!h-10 !text-green-500 !font-bold !border-green-500 !rounded-lg hover:!bg-green-500 hover:!text-white"
                    onClick={exportAllAccountsToExcel}
                  >
                    Excel
                  </Button>
                </div>
              </div>

              {/* CUSTOMER ID REPORT */}
              <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-100 bg-cyan-50">
                    <UserOutlined className="!text-xl !text-cyan-600" />
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-800">
                      Customer ID Report
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      View all customer accounts & currency balances .
                    </p>
                  </div>
                </div>

                <Button
                  type="primary"
                  block
                  icon={<UserOutlined />}
                  onClick={() => setCustomerIdReportModalOpen(true)}
                  className="!mt-5 !h-10 !rounded-lg !border-cyan-500 !text-cyan-500 !bg-white hover:!bg-cyan-700 hover:!text-white"
                >
                  Customer ID Report
                </Button>
              </div>

              {/* CUSTOMER ACCOUNT STATEMENT */}
              <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50">
                    <FileTextOutlined className="!text-xl !text-emerald-600" />
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-800">
                      Customer Account Statement
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Customer Transaction Statement
                    </p>
                  </div>
                </div>

                <Button
                  type="primary"
                  block
                  icon={<FileTextOutlined />}
                  onClick={() => setCustomerStatementModalOpen(true)}
                  className="!mt-5 !h-10 !rounded-lg !border-cyan-500 !text-cyan-500 !bg-white hover:!bg-cyan-700 hover:!text-white"
                >
                  Generate Statement
                </Button>
              </div>

              {/* CURRENCY BALANCE REPORT */}
              <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-100 bg-cyan-50">
                    <BankOutlined className="!text-xl !text-cyan-600" />
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-800">
                      Currency Balance Report
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      View and print current balances by currency.
                    </p>
                  </div>
                </div>

                <Button
                  type="primary"
                  block
                  icon={<PrinterOutlined />}
                  onClick={() => setCurrencyBalanceModalOpen(true)}
                  className="!mt-5 !h-10 !rounded-lg !border-cyan-500 !text-cyan-500 !bg-white hover:!bg-cyan-700 hover:!text-white"
                >
                  Print Currency Balance
                </Button>
              </div>
            </div>
          </div>

          {/* FINANCIAL OVERVIEW */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mt-8">
            {/* CHART */}
            <div className="xl:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-md">
              {/* Header */}
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Transaction Chart
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Transactions completed over the last 7 days
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-100 bg-cyan-50">
                  <SwapOutlined className="text-xl text-cyan-600" />
                </div>
              </div>

              {/* Chart */}
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart
                  data={chartData}
                  margin={{
                    top: 10,
                    right: 12,
                    left: -15,
                    bottom: 0,
                  }}
                >
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke="#E2E8F0"
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    stroke="#CBD5E1"
                    tick={{ fill: "#64748B", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    allowDecimals={false}
                    stroke="#CBD5E1"
                    tick={{ fill: "#64748B", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={35}
                  />

                  <ChartTooltip
                    cursor={{ stroke: "#06b6d4", strokeWidth: 1 }}
                    content={<CustomTooltip />}
                  />

                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#06b6d4"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorCount)"
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* QUICK STATS */}
            <div className="space-y-3">
              {/* PENDING TRANSACTIONS */}
              <div className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Pending Transactions
                  </p>

                  <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                    {pendingTransactions}
                  </h2>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-100 bg-cyan-50">
                  <ClockCircleOutlined className="text-2xl text-cyan-600" />
                </div>
              </div>

              {/* PENDING TRANSFERS */}
              <div className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Pending Transfers
                  </p>

                  <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                    {pendingTransfers}
                  </h2>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50">
                  <SyncOutlined className="text-2xl text-emerald-600" />
                </div>
              </div>

              {/* PENDING EXCHANGES */}
              <div className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Pending Exchanges
                  </p>

                  <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                    {pendingExchanges}
                  </h2>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-orange-100 bg-orange-50">
                  <SwapOutlined className="text-2xl text-orange-600" />
                </div>
              </div>
            </div>
          </div>

          {/* RECENT TRANSACTIONS */}

          <div className="!mt-8 !w-full !min-w-0 !overflow-hidden !rounded-[24px] !border !border-slate-200/80 !bg-white !shadow-[0_12px_35px_rgba(15,23,42,0.07)]">
            {/* ================= HEADER ================= */}
            <div className="!relative !overflow-hidden !border-b !border-slate-100 !bg-gradient-to-r !from-slate-50 !via-white !to-blue-50 !px-5 !py-6 sm:!px-8 sm:!py-7">
              <div className="!absolute !-right-10 !-top-16 !h-48 !w-48 !rounded-full !bg-blue-200/30 !blur-3xl" />

              <div className="!relative !z-10 !flex !items-center !gap-3">
                <div className="!flex !h-12 !w-12 !shrink-0 !items-center !justify-center !rounded-2xl !border !border-blue-100 !bg-gradient-to-br !from-white !to-blue-100 !text-blue-600 !shadow-[0_5px_12px_rgba(37,99,235,0.13)]">
                  <HistoryOutlined className="!text-2xl" />
                </div>

                <div className="!min-w-0">
                  <h2 className="!text-xl !font-extrabold !tracking-tight !text-slate-800 sm:!text-2xl">
                    Transaction History
                  </h2>

                  <p className="!mt-1 !text-xs !text-slate-500 sm:!text-sm">
                    Search, filter and manage all customer transactions.
                  </p>
                </div>
              </div>
            </div>

            {/* ================= MAIN CONTENT ================= */}
            <div className="!w-full !min-w-0 !p-4 sm:!p-6 lg:!p-8">
              {/* ================= SEARCH & FILTERS ================= */}
              <div className="!mb-5 !w-full !rounded-xl !border !border-slate-200 !bg-white !p-3 !shadow-sm sm:!p-4">
                {/* Header */}
                <div className="!mb-3 !flex !items-center !gap-2">
                  <div className="!flex !h-8 !w-8 !shrink-0 !items-center !justify-center !rounded-lg !bg-blue-50 !text-blue-600">
                    <SearchOutlined />
                  </div>

                  <div>
                    <h3 className="!text-sm !font-bold !text-slate-800">
                      Search & Filters
                    </h3>
                    <p className="!text-xs !text-slate-400">
                      Filter and export your reports
                    </p>
                  </div>
                </div>

                {/* Report Type */}
                <div className="!mb-3 !rounded-lg !border !border-slate-100 !bg-slate-50 !px-3 !py-2">
                  <div className="!mb-2 !text-xs !font-semibold !text-slate-500">
                    SELECT REPORT TYPE
                  </div>

                  <Radio.Group
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value)}
                    className="!flex !flex-wrap !gap-x-4 !gap-y-2"
                  >
                    <Radio value="transaction">Transaction</Radio>
                    <Radio value="transfer">Transfer</Radio>
                    <Radio value="exchange">Exchange</Radio>
                    <Radio value="editRequest">Edit Request</Radio>
                  </Radio.Group>
                </div>

                {/* Filter Fields */}
                <div className="!grid !grid-cols-1 !gap-2 sm:!grid-cols-2 xl:!grid-cols-4">
                  {/* Search */}
                  <div className="!min-w-0">
                    <Input
                      placeholder="Search customer, account or transaction..."
                      prefix={<SearchOutlined className="!text-slate-400" />}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="!h-9 !w-full !rounded-lg !border-slate-200 !bg-white !text-sm !shadow-sm hover:!border-blue-400 focus:!border-blue-500"
                    />
                  </div>

                  {/* From Date */}
                  <div className="!min-w-0">
                    <DatePicker
                      placeholder="From Date"
                      value={fromDate}
                      onChange={setFromDate}
                      className="!h-9 !w-full !rounded-lg !border-slate-200 !bg-white !text-sm !shadow-sm hover:!border-blue-400"
                    />
                  </div>

                  {/* To Date */}
                  <div className="!min-w-0">
                    <DatePicker
                      placeholder="To Date"
                      value={toDate}
                      onChange={setToDate}
                      className="!h-9 !w-full !rounded-lg !border-slate-200 !bg-white !text-sm !shadow-sm hover:!border-blue-400"
                    />
                  </div>

                  {/* Currency */}
                  <div className="!min-w-0">
                    <Select
                      placeholder="Select Currency"
                      allowClear
                      value={currency}
                      onChange={setCurrency}
                      className="!h-9 !w-full !text-sm [&_.ant-select-selector]:!h-9 [&_.ant-select-selector]:!rounded-lg [&_.ant-select-selector]:!border-slate-200 [&_.ant-select-selector]:!shadow-sm"
                      options={(currencies || []).map((item) => ({
                        label: item.currency,
                        value: item.currency,
                      }))}
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="!mt-3 !grid !grid-cols-1 !gap-2 !border-t !border-slate-100 !pt-3 sm:!grid-cols-2">
                  {/* Print */}
                  <Button
                    type="primary"
                    size="middle"
                    block
                    onClick={() => {
                      if (reportType === "editRequest") {
                        printEditRequestReport();
                      } else {
                        printTransactions();
                        resetStatementForm();
                      }
                    }}
                    icon={<PrinterOutlined />}
                    className="!h-9 !w-full !rounded-lg !border-0 !bg-blue-600 !text-sm !font-semibold !text-white !shadow-sm transition-all hover:!bg-blue-700 hover:!shadow-md active:!scale-[0.99]"
                  >
                    Print Statement
                  </Button>

                  {/* Excel */}
                  <Button
                    size="middle"
                    block
                    onClick={() => {
                      if (reportType === "editRequest") {
                        exportEditRequestReportToExcel();
                      } else {
                        exportTransactionsToExcel();
                        resetStatementForm();
                      }
                    }}
                    icon={<FileExcelOutlined />}
                    className="!h-9 !w-full !rounded-lg !border !border-emerald-200 !bg-emerald-50 !text-sm !font-semibold !text-emerald-700 !shadow-sm transition-all hover:!border-emerald-300 hover:!bg-emerald-100 active:!scale-[0.99]"
                  >
                    Export to Excel
                  </Button>
                </div>
              </div>

              {/* ================= TABS ================= */}
              <div className="!mb-6 !w-full !min-w-0 !overflow-hidden !rounded-2xl !border !border-slate-200 !bg-white !px-3 !pt-3 !shadow-sm">
                <div className="!overflow-x-auto">
                  <Tabs
                    className="!mb-0"
                    activeKey={activeTab}
                    onChange={(key) => {
                      setActiveTab(key);
                      setCurrentPage(1);
                    }}
                    items={[
                      {
                        key: "editRequests",
                        label: (
                          <span className="!whitespace-nowrap !text-xs !font-semibold sm:!text-sm">
                            Pending Edit Requests{" "}
                            <span className="font-bold !text-red-600">
                              ({editRequests.length})
                            </span>
                          </span>
                        ),
                      },
                    ]}
                  />
                </div>
              </div>

              {/* ================= TABLE ================= */}

              <>
                <div className="!mb-10 !w-full !min-w-0 !overflow-hidden !rounded-2xl !border !border-slate-200 !bg-white !shadow-[0_5px_20px_rgba(15,23,42,0.04)]">
                  {/* Table heading */}
                  <div className="!flex !flex-wrap !items-center !justify-between !gap-3 !border-b !border-slate-100 !bg-slate-50/80 !px-4 !py-4 sm:!px-5">
                    <div>
                      <h3 className="!text-sm !font-bold !text-slate-800">
                        Transaction Records
                      </h3>

                      <p className="!mt-1 !text-xs !text-slate-500">
                        Review edited transaction records. Pass, delete, or
                        print each record.
                      </p>
                    </div>

                    <div className="!flex !flex-wrap !items-center !gap-2">
                      <span className="!rounded-full !border !border-blue-100 !bg-blue-50 !px-3 !py-1.5 !text-xs !font-bold !text-blue-700">
                        {filteredTransactions.length} Records
                      </span>
                    </div>
                  </div>

                  {/* Existing table */}
                  <div className="!w-full !overflow-x-auto">
                    <Table
                      columns={columns}
                      dataSource={paginatedTransactions}
                      rowKey="_id"
                      locale={{
                        emptyText: (
                          <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description={
                              <div className="py-2">
                                <h3 className="text-lg font-semibold text-rose-700">
                                  {search
                                    ? "No Results Found"
                                    : "No Data Available"}
                                </h3>

                                <p className="mt-1 text-sm text-gray-500">
                                  {search
                                    ? `No customer, account, or transaction matches "${search}".`
                                    : "There are no records to display."}
                                </p>
                              </div>
                            }
                          />
                        ),
                      }}
                      pagination={false}
                      scroll={{ x: 1200 }}
                      className="custom-light-table"
                    />
                    {filteredTransactions.length > 0 && (
                      <div className="flex items-center justify-center gap-2 border-t border-slate-100 px-4 py-4">
                        <Button
                          disabled={currentPage === 1}
                          onClick={() => setCurrentPage(1)}
                        >
                          First
                        </Button>

                        <Button
                          disabled={currentPage === 1}
                          onClick={() => setCurrentPage((p) => p - 1)}
                        >
                          Previous
                        </Button>

                        <span className="px-3 font-semibold text-slate-700">
                          {currentPage}
                        </span>

                        <Button
                          disabled={currentPage >= totalPages}
                          onClick={() => setCurrentPage((p) => p + 1)}
                        >
                          Next
                        </Button>

                        <Button
                          disabled={currentPage >= totalPages}
                          onClick={() => setCurrentPage(totalPages)}
                        >
                          Last
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </>

              {/* ================= PENDING EDIT REQUESTS ================= */}
              {activeTab === "editRequests" && (
                <div className="!mb-10 !w-full !min-w-0 !overflow-hidden !rounded-2xl !border !border-slate-200 !bg-white !shadow-[0_5px_20px_rgba(15,23,42,0.04)]">
                  <div className="!flex !flex-wrap !items-center !justify-between !gap-3 !border-b !border-slate-100 !bg-slate-50/80 !px-4 !py-4 sm:!px-5">
                    <div>
                      <h3 className="!text-sm !font-bold !text-slate-800">
                        Pending Edit Requests
                      </h3>
                      <p className="!mt-1 !text-xs !text-slate-500">
                        Review transaction changes submitted for Power approval.
                      </p>
                    </div>

                    <span className="!rounded-full !border !border-amber-100 !bg-amber-50 !px-3 !py-1.5 !text-xs !font-bold !text-amber-700">
                      {editRequests.length} Pending
                    </span>
                  </div>

                  <div className="!w-full !overflow-x-auto">
                    <Table
                      columns={editRequestColumns}
                      dataSource={editRequests}
                      rowKey="_id"
                      loading={editRequestsLoading}
                      pagination={{
                        pageSize: 8,
                        showSizeChanger: false,
                        responsive: true,
                      }}
                      scroll={{ x: 800 }}
                      locale={{
                        emptyText: "No pending edit requests",
                      }}
                      className="custom-light-table"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </Content>
      </Layout>

      {/* Acc Staetment modal */}
      <Modal
        open={customerStatementModalOpen}
        onCancel={() => {
          setCustomerStatementModalOpen(false);
          resetStatementForm();
        }}
        footer={null}
        centered
        width={560}
        destroyOnHidden={false}
        closeIcon={
          <span className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
            ×
          </span>
        }
        styles={{
          content: {
            padding: 0,
            overflow: "hidden",
            borderRadius: 16,
            boxShadow: "0 20px 50px rgba(15, 23, 42, 0.18)",
          },
          body: { padding: 0 },
        }}
      >
        <div className="bg-white">
          {/* HEADER */}
          <div className="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white px-6 py-5">
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 shadow-sm">
                <FileTextOutlined className="text-lg text-white" />
              </div>

              <div>
                <h2 className="m-0 text-lg font-semibold text-slate-800">
                  Account Statement
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Generate, print, or export a customer transaction statement
                </p>
              </div>
            </div>
          </div>

          {/* FORM */}
          <div className="px-6 py-5">
            {/* ACCOUNT */}
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Account
              </label>

              <Select
                showSearch
                allowClear
                size="large"
                options={statementAccountOptions}
                placeholder="Select account"
                value={stAcc || undefined}
                onChange={(value, option) => {
                  setStAcc(value || null);
                  setStName(option?.fullname || "");
                  setCustomerStatementCurrency(null);
                }}
                optionFilterProp="label"
                className="statement-select w-full"
              />
            </div>

            {/* CURRENCY */}
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Currency
              </label>

              <Select
                allowClear
                size="large"
                placeholder={stAcc ? "Select currency" : "Select account first"}
                disabled={!stAcc}
                value={customerStatementCurrency || undefined}
                onChange={(value) =>
                  setCustomerStatementCurrency(value || null)
                }
                className="w-full"
              >
                {statementCurrencyOptions.map((cur) => (
                  <Select.Option key={cur} value={cur}>
                    {cur}
                  </Select.Option>
                ))}
              </Select>
            </div>

            {/* DATE RANGE */}
            <div className="mb-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-3 flex items-center gap-2">
                <CalendarOutlined className="text-blue-600" />

                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Date Range
                </span>

                <span className="text-[11px] text-slate-400">Optional</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* FROM */}
                <div>
                  <label className="mb-2 block text-xs font-medium text-slate-600">
                    From Date
                  </label>

                  <DatePicker
                    size="large"
                    format="DD-MM-YYYY"
                    placeholder="Start date"
                    value={customerStatementFromDate}
                    onChange={(date) => setCustomerStatementFromDate(date)}
                    className="!w-full"
                  />
                </div>

                {/* TO */}
                <div>
                  <label className="mb-2 block text-xs font-medium text-slate-600">
                    To Date
                  </label>

                  <DatePicker
                    size="large"
                    format="DD-MM-YYYY"
                    placeholder="End date"
                    value={customerStatementToDate}
                    onChange={(date) => setCustomerStatementToDate(date)}
                    className="!w-full"
                  />
                </div>
              </div>
            </div>

            {/* ACTIONS */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* PRINT */}
              <Button
                type="primary"
                icon={<PrinterOutlined />}
                size="large"
                onClick={generateCustomerStatement}
                className="!h-11 !rounded-lg !border-0 !bg-blue-600 !font-medium !shadow-sm hover:!bg-blue-700"
              >
                Print Statement
              </Button>

              {/* EXCEL */}
              <Button
                type="default"
                icon={<FileTextOutlined />}
                size="large"
                onClick={exportCustomerStatementToExcel}
                className="!h-11 !rounded-lg !border-emerald-300 !font-medium !text-emerald-700 hover:!border-emerald-500 hover:!bg-emerald-50 hover:!text-emerald-800"
              >
                Export to Excel
              </Button>
            </div>

            {/* FOOTER */}
            <div className="mt-5 border-t border-slate-100 pt-4 text-center">
              <span className="text-[11px] text-slate-400">
                Select an account, currency, and optional date range
              </span>
            </div>
          </div>
        </div>
      </Modal>

      {/* Edit Request Details Modal */}

      <Modal
        title={null}
        open={editRequestModalOpen}
        onCancel={() => {
          setEditRequestModalOpen(false);
          setSelectedEditRequest(null);
        }}
        footer={[
          <Button
            key="close"
            onClick={() => {
              setEditRequestModalOpen(false);
              setSelectedEditRequest(null);
            }}
            disabled={editRequestActionLoading}
          >
            Close
          </Button>,
          <Button
            key="reject"
            danger
            onClick={() => {
              if (!selectedEditRequest?._id) {
                message.error("Please select an edit request first.");
                return;
              }

              setRejectionReason("");
              setRejectReasonModalOpen(true);
            }}
            disabled={editRequestActionLoading || !selectedEditRequest?._id}
          >
            Reject
          </Button>,
          <Button
            key="approve"
            type="primary"
            loading={editRequestActionLoading}
            onClick={handleApproveEditRequest}
          >
            Approve
          </Button>,
        ]}
        width="min(1100px, 96vw)"
        centered
        className="edit-request-modal"
        styles={{
          content: {
            borderRadius: 14,
            overflow: "hidden",
          },
          header: {
            display: "none",
          },
          body: {
            padding: "12px 16px",
            maxHeight: "calc(100dvh - 125px)",
            overflowY: "auto",
            overflowX: "hidden",
          },
          footer: {
            padding: "10px 16px",
            marginTop: 0,
            borderTop: "1px solid #e5e7eb",
          },
        }}
      >
        {selectedEditRequest &&
          (() => {
            const originals = selectedEditRequest.originalTransactions || [];
            const proposals = selectedEditRequest.proposedTransactions || [];

            return (
              <div className="space-y-3">
                {/* Compact Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900 px-4 py-3 text-white">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold">Edit Request Review</h2>
                    <p className="mt-0.5 break-all text-xs text-slate-300">
                      {selectedEditRequest.transactionId || "-"}
                    </p>
                  </div>

                  <Tag color="gold" className="m-0 rounded-full">
                    Pending Review
                  </Tag>
                </div>

                {/* Request Information */}
                <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                  {[
                    {
                      label: "Requested By",
                      value: selectedEditRequest.user,
                    },
                    {
                      label: "Branch",
                      value: selectedEditRequest.branch,
                    },
                    {
                      label: "Requested On",
                      value: selectedEditRequest.createdAt
                        ? dayjs(selectedEditRequest.createdAt).format(
                            "DD-MM-YYYY HH:mm",
                          )
                        : "-",
                    },
                    {
                      label: "Transaction ID",
                      value: selectedEditRequest.transactionId,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                    >
                      <div className="text-[11px] font-medium text-slate-500">
                        {item.label}
                      </div>
                      <div className="mt-1 break-words text-xs font-semibold text-slate-800">
                        {item.value || "-"}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Comparison Heading */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">
                      Transaction Comparison
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Changes are highlighted in green.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-slate-600">
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-slate-400" />
                      Original
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Proposed
                    </span>
                  </div>
                </div>

                {/* Transaction Cards */}
                {originals.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">
                    No original transaction data found.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {originals.map((original, index) => {
                      const proposed = proposals[index] || {};

                      const fields = [
                        {
                          label: "Customer",
                          original: original.fullname,
                          proposed: proposed.fullname,
                        },
                        {
                          label: "Account No.",
                          original: original.accountNo,
                          proposed: proposed.accountNo,
                        },
                        {
                          label: "Transaction Type",
                          original: original.transactionType,
                          proposed: proposed.transactionType,
                        },
                        {
                          label: "Amount",
                          original: `${original.currency || ""} ${Number(
                            original.amount || 0,
                          ).toLocaleString()}`,
                          proposed: `${proposed.currency || ""} ${Number(
                            proposed.amount || 0,
                          ).toLocaleString()}`,
                        },
                        {
                          label: "Commission",
                          original: Number(
                            original.comission || 0,
                          ).toLocaleString(),
                          proposed: Number(
                            proposed.comission || 0,
                          ).toLocaleString(),
                        },
                        {
                          label: "Exchange Rate",
                          original: original.exchangeRate ?? "-",
                          proposed: proposed.exchangeRate ?? "-",
                        },
                        {
                          label: "Exchanged Amount",
                          original:
                            original.finalAmount == null
                              ? "-"
                              : `${original.exdCurrency || ""} ${Number(
                                  original.finalAmount,
                                ).toLocaleString()}`,
                          proposed:
                            proposed.finalAmount == null
                              ? "-"
                              : `${proposed.exdCurrency || ""} ${Number(
                                  proposed.finalAmount,
                                ).toLocaleString()}`,
                        },
                        {
                          label: "Details",
                          original: original.details || "-",
                          proposed: proposed.details || "-",
                        },
                      ];

                      return (
                        <div
                          key={original._id || index}
                          className="overflow-hidden rounded-lg border border-slate-200 bg-white"
                        >
                          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
                            <span className="text-xs font-bold text-slate-700">
                              Transaction {index + 1}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Original vs Proposed
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-2">
                            {/* Original */}
                            <div className="min-w-0 rounded-md border border-slate-200 bg-slate-50 p-2">
                              <div className="mb-1.5 flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-slate-400" />
                                <span className="text-xs font-bold text-slate-700">
                                  Original
                                </span>
                              </div>

                              <div className="space-y-0">
                                {fields.map((field) => (
                                  <div
                                    key={field.label}
                                    className="flex min-w-0 items-start justify-between gap-2 border-b border-slate-200/70 py-1 last:border-0"
                                  >
                                    <span className="shrink-0 text-[10px] text-slate-500">
                                      {field.label}
                                    </span>
                                    <span className="min-w-0 break-words text-right text-[11px] font-medium text-slate-800">
                                      {field.original ?? "-"}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Proposed */}
                            <div className="min-w-0 rounded-md border border-emerald-200 bg-emerald-50/40 p-2">
                              <div className="mb-1.5 flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                <span className="text-xs font-bold text-emerald-800">
                                  Proposed
                                </span>
                              </div>

                              <div className="space-y-0">
                                {fields.map((field) => {
                                  const changed =
                                    String(field.original ?? "-") !==
                                    String(field.proposed ?? "-");

                                  return (
                                    <div
                                      key={field.label}
                                      className="flex min-w-0 items-start justify-between gap-2 border-b border-emerald-200/60 py-1 last:border-0"
                                    >
                                      <span className="shrink-0 text-[10px] text-slate-500">
                                        {field.label}
                                      </span>

                                      <span
                                        className={`min-w-0 break-words text-right text-[11px] font-semibold ${
                                          changed
                                            ? "text-emerald-700"
                                            : "text-slate-800"
                                        }`}
                                      >
                                        {field.proposed ?? "-"}
                                        {changed && (
                                          <span className="ml-1 inline-block rounded bg-emerald-100 px-1 py-0.5 text-[9px] font-bold text-emerald-700">
                                            Changed
                                          </span>
                                        )}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        title="Reject Edit Request"
        open={rejectReasonModalOpen}
        onCancel={() => {
          setRejectReasonModalOpen(false);
          setRejectionReason("");
        }}
        onOk={handleRejectEditRequest}
        okText="Reject Request"
        okButtonProps={{
          danger: true,
          loading: editRequestActionLoading,
        }}
        cancelButtonProps={{
          disabled: editRequestActionLoading,
        }}
      >
        <p className="mb-2">
          Please provide a reason for rejecting this edit request.
        </p>

        <Input.TextArea
          rows={4}
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          placeholder="Enter rejection reason..."
          maxLength={500}
          showCount
        />
      </Modal>
      {/* Currency Modal */}
      <Modal
        open={currencyBalanceModalOpen}
        onCancel={() => setCurrencyBalanceModalOpen(false)}
        footer={null}
        centered
        width={700}
        closeIcon={
          <span className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
            ×
          </span>
        }
        styles={{
          content: {
            padding: 0,
            overflow: "hidden",
            borderRadius: 16,
            boxShadow: "0 20px 50px rgba(15, 23, 42, 0.18)",
          },
          body: { padding: 0 },
        }}
      >
        <div className="bg-white">
          <div className="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white px-6 py-5">
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-600 shadow-sm">
                <BankOutlined className="text-lg text-white" />
              </div>

              <div>
                <h2 className="m-0 text-lg font-semibold text-slate-800">
                  Currency Balance
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Current debit, credit, and balance by currency
                </p>
              </div>
            </div>
          </div>

          <div className="px-6 py-5">
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Currency
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Total Debit
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Total Credit
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Current Balance
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {currencyBalanceData.length > 0 ? (
                    currencyBalanceData.map((item) => (
                      <tr
                        key={item.currency}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-4 py-3 text-sm font-semibold text-slate-700">
                          {item.currency}
                        </td>

                        <td className="px-4 py-3 text-right text-sm text-slate-600">
                          {item.debit.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>

                        <td className="px-4 py-3 text-right text-sm text-emerald-600">
                          {item.credit.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>

                        <td
                          className={`px-4 py-3 text-right text-sm font-bold ${
                            Number(item.balance) < 0
                              ? "text-red-600"
                              : "text-blue-600"
                          }`}
                        >
                          {item.balance.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-sm text-slate-400"
                      >
                        No currency transactions found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Button
                type="primary"
                size="large"
                icon={<PrinterOutlined />}
                onClick={printCurrencyBalance}
                className="!h-11 !rounded-lg !border-0 !bg-blue-600 !font-medium hover:!bg-blue-700"
              >
                Print Currency Balance
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={customerIdReportModalOpen}
        onCancel={() => {
          setCustomerIdReportModalOpen(false);
          setSelectedCustomerId(null);
        }}
        footer={null}
        centered
        width={500}
        title="Customer ID Report"
      >
        <div className="py-3">
          <p className="mb-4 text-sm text-slate-500">
            Select a Customer ID to view all accounts and currency balances.
          </p>

          <Select
            showSearch
            allowClear
            size="large"
            className="w-full"
            placeholder="Select Customer"
            value={selectedCustomerId}
            onChange={(value) => {
              setSelectedCustomerId(value);
              setCustomerIdReport(null);
            }}
            optionFilterProp="label"
            filterOption={(input, option) =>
              String(option?.label || "")
                .toLowerCase()
                .includes(input.toLowerCase())
            }
            options={Object.values(
              (users || [])
                .filter(
                  (user) =>
                    user &&
                    user.role === "customer" &&
                    user.customerId &&
                    user.fullname,
                )
                .reduce((acc, user) => {
                  const customerId = String(user.customerId).trim();

                  if (!acc[customerId]) {
                    acc[customerId] = {
                      value: customerId,
                      label: `${customerId} — ${user.fullname}`,
                    };
                  }

                  return acc;
                }, {}),
            )}
          />

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* GENERATE REPORT */}
            <Button
              type="primary"
              size="large"
              icon={<UserOutlined />}
              className="!h-12 !rounded-lg !border-0 !bg-violet-600 !font-medium hover:!bg-violet-700"
              disabled={!selectedCustomerId}
              onClick={() => {
                const report = prepareCustomerIdReport();

                if (!report) {
                  return;
                }

                console.log("CUSTOMER ID REPORT:", report);

                setCustomerIdReport(report);
              }}
            >
              Generate Report
            </Button>

            {/* EXPORT PDF */}
            <Button
              size="large"
              icon={<FilePdfOutlined />}
              className="!h-12 !rounded-lg !border-red-300 !font-medium !text-red-600 hover:!border-red-500 hover:!bg-red-50 hover:!text-red-700"
              disabled={!customerIdReport}
              onClick={exportCustomerIdReportToPDF}
            >
              Export to PDF
            </Button>
          </div>

          {customerIdReport && (
            <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {/* =====================================================
        CUSTOMER HEADER
    ===================================================== */}
              <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
                <div className="flex items-center gap-4">
                  <Avatar
                    size={58}
                    src={
                      customerIdReport?.accounts?.[0]?.profile
                        ? `${import.meta.env.VITE_ENDPOINT}${customerIdReport.accounts[0].profile}`
                        : undefined
                    }
                    icon={<UserOutlined />}
                    className="shrink-0 !bg-blue-600"
                  />

                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Customer
                    </div>

                    <div className="text-base font-bold text-slate-800">
                      {customerIdReport?.customerName || "-"}
                    </div>

                    <div className="mt-0.5 text-xs font-semibold text-blue-600">
                      ID: {customerIdReport?.customerId || "-"}
                    </div>
                  </div>
                </div>
              </div>

              {/* =====================================================
        ACCOUNTS
    ===================================================== */}
              <div className="space-y-3 p-4">
                {customerIdReport.accounts.map((account) => (
                  <div
                    key={account.accountNo}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    {/* ACCOUNT HEADER */}
                    <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Account Number
                        </div>

                        <div className="text-sm font-bold text-slate-700">
                          {account.accountNo}
                        </div>
                      </div>

                      <div className="rounded-md bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-600">
                        ACCOUNT
                      </div>
                    </div>

                    {/* ACCOUNT BALANCES */}
                    <div className="px-4 py-1">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-slate-100">
                            <th className="py-1.5 text-left text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                              Currency
                            </th>

                            <th className="py-1.5 text-right text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                              Debit
                            </th>

                            <th className="py-1.5 text-right text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                              Credit
                            </th>

                            <th className="py-1.5 text-right text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                              Balance
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          {Object.entries(account.currencyBalances || {}).map(
                            ([currency, data]) => (
                              <tr
                                key={currency}
                                className="border-b border-slate-50 last:border-0"
                              >
                                <td className="py-1.5 text-xs font-semibold text-slate-700">
                                  {currency}
                                </td>

                                <td className="py-1.5 text-right text-xs text-slate-600">
                                  {Number(data.debit).toLocaleString(
                                    undefined,
                                    {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    },
                                  )}
                                </td>

                                <td className="py-1.5 text-right text-xs text-green-600">
                                  {Number(data.credit).toLocaleString(
                                    undefined,
                                    {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    },
                                  )}
                                </td>

                                <td
                                  className={`py-1.5 text-right text-xs font-bold ${
                                    Number(data?.balance) < 0
                                      ? "text-red-600"
                                      : "text-blue-700"
                                  }`}
                                >
                                  {Number(data?.balance).toLocaleString(
                                    undefined,
                                    {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    },
                                  )}
                                </td>
                              </tr>
                            ),
                          )}

                          {Object.keys(account?.currencyBalances || {})
                            .length === 0 && (
                            <tr>
                              <td
                                colSpan={4}
                                className="py-3 text-center text-xs text-slate-400"
                              >
                                No transactions found for this account.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                {/* =====================================================
                   TOTAL CUSTOMER BALANCE */}
                <div className="overflow-hidden rounded-xl border border-blue-200 bg-blue-50/40">
                  {/* TOTAL HEADER */}
                  <div className="flex items-center justify-between border-b border-blue-200 bg-blue-50 px-4 py-2.5">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-blue-500">
                        Customer Summary
                      </div>

                      <div className="text-sm font-bold text-blue-800">
                        Total Customer Balance
                      </div>
                    </div>

                    <div className="rounded-md bg-blue-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                      All Accounts
                    </div>
                  </div>

                  {/* TOTAL TABLE */}
                  <div className="px-4 py-1">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-blue-100">
                          <th className="py-1.5 text-left text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            Currency
                          </th>

                          <th className="py-1.5 text-right text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            Debit
                          </th>

                          <th className="py-1.5 text-right text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            Credit
                          </th>

                          <th className="py-1.5 text-right text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            Total Balance
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {Object.entries(
                          customerIdReport.totalCurrencyBalances || {},
                        ).map(([currency, data]) => (
                          <tr
                            key={currency}
                            className="border-b border-blue-100/70 last:border-0"
                          >
                            <td className="py-1.5 text-xs font-bold text-slate-700">
                              {currency}
                            </td>

                            <td className="py-1.5 text-right text-xs text-slate-600">
                              {Number(data.debit).toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </td>

                            <td className="py-1.5 text-right text-xs font-semibold text-green-600">
                              {Number(data.credit).toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </td>

                            <td
                              className={`py-1.5 text-right text-xs font-bold ${
                                Number(data.balance) < 0
                                  ? "text-red-600"
                                  : "text-blue-700"
                              }`}
                            >
                              {Number(data.balance).toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </td>
                          </tr>
                        ))}

                        {Object.keys(
                          customerIdReport.totalCurrencyBalances || {},
                        ).length === 0 && (
                          <tr>
                            <td
                              colSpan={4}
                              className="py-3 text-center text-xs text-slate-400"
                            >
                              No currency balances found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Currency Modal */}

      {customerStatementData && (
        <div id="customer-statement-print">
          <AccountStatement
            logo={myLogo}
            brand={myBrand}
            branch={customerStatementData.branch}
            account={customerStatementData.account}
            accountHolder={customerStatementData.accountHolder}
            currency={customerStatementData.currency}
            fromDate={customerStatementData.fromDate}
            toDate={customerStatementData.toDate}
            overallTotals={customerStatementData.overallTotals}
            currentBalance={customerStatementData.currentBalance}
            statementTotals={customerStatementData.statementTotals}
            statementBalance={customerStatementData.statementBalance}
            rows={customerStatementData.rows}
            landscape={true}
          />
        </div>
      )}
    </div>
  );
};

export default Dashboard;
