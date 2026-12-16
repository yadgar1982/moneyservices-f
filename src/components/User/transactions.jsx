import React, { useState, useRef, useEffect } from "react";
import * as XLSX from "xlsx";
import "./transactions.css";

import { useReactToPrint } from "react-to-print";
import AccountStatement from "../Shared/Export/Statements/AccountStatement";
import TransactionReceipt from "../Shared/Export/Statements/TransactionReceipt";
import {
  Form,
  Input,
  InputNumber,
  Button,
  Select,
  Upload,
  message,
  Table,
  Tabs,
  Tag,
  Popconfirm,
  Avatar,
  Image,
  Modal,
  DatePicker,
  Row,
  Col,
  Space,
  Empty,
} from "antd";
import HomeLayout from "../Shared/Layouts/HomeLayout";
import {
  BankOutlined,
  BookOutlined,
  CameraOutlined,
  DownloadOutlined,
  CheckOutlined,
  ClearOutlined,
  DeleteOutlined,
  DollarCircleOutlined,
  EditOutlined,
  FileTextOutlined,
  PaperClipOutlined,
  PrinterOutlined,
  ReloadOutlined,
  SaveOutlined,
  SearchOutlined,
  SignatureOutlined,
  StopOutlined,
  SwapOutlined,
  UploadOutlined,
  VideoCameraAddOutlined,
  MessageOutlined,
  CalendarOutlined,
  WalletOutlined,
  WalletFilled,
} from "@ant-design/icons";
import SignatureCanvas from "react-signature-canvas";
import Webcam from "react-webcam";
import { toast } from "react-toastify";
import { useMemo } from "react";

const API_URL = import.meta.env.VITE_API_URL;

import { http, fetcher } from "../Modules/http";
import { fetchTransaction } from "../../redux/slices/transactionSlice";
import { useDispatch, useSelector } from "react-redux";
import SWR, { mutate } from "swr";
import { fetchUsers } from "../../redux/slices/customerSlice";
import { fetchCurrency } from "../../redux/slices/currencySlice";
import { fetchBranch } from "../../redux/slices/branchSlice";
import dayjs from "dayjs";

const shutterSound = new Audio("./camera.mp3");
shutterSound.volume = 0.2;

const { Option } = Select;

const Transactions = () => {
  const statementRef = useRef(null);
  const receiptRef = useRef();
  const [editingRecordId, setEditingRecordId] = useState(null);

  //states
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [selectedCurrency, setSelectedCurrency] = useState("");
  const [exdCurrency, setExdCurrency] = useState("");
  const [selectedToCurrency, setSelectedToCurrency] = useState("");
  const [form] = Form.useForm();
  const [statementForm] = Form.useForm();
  const [transactionType, setTransactionType] = useState("transaction");
  const [capturedImage, setCapturedImage] = useState(null);
  const [signatureImage, setSignatureImage] = useState(null);
  const [edit, setEdit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const [webcamActive, setWebcamActive] = useState(true);
  const [scannedDoc, setScannedDoc] = useState(null);
  const [toAccount, setToAccount] = useState(null);
  const [trId, setTrId] = useState(null);
  const [calc, setCalc] = useState(false);
  const [amount, setAmount] = useState(0);
  const [finalAmount, setFinalAmount] = useState(0);
  const [rate, setRate] = useState(0);
  const [openBalanceModal, setOpenBalanceModal] = useState(false);
  const [commissionFee, setCommissionFee] = useState(0);
  const [amountAfterCommission, setAmountAfterCommission] = useState(0);
  const [convertedAmount, setConvertedAmount] = useState(0);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  // data search for main table
  const [showIsPassed, setShowIsPassed] = useState(false);

  //account statement states
  const [stAcc, setStAcc] = useState(null);
  const [stName, setStName] = useState(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [open, setOpen] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [resultText, setResultText] = useState("");
  const [editTag, setEditTag] = useState("");
  const [statementChecked, setStatementChecked] = useState(false);
  const [statementData, setStatementData] = useState(null);
  const [receiptData, setReceiptData] = useState(null);
  const [activeHistoryTab, setActiveHistoryTab] = useState("1");
  const [historyPage, setHistoryPage] = useState(1);
  const [statementOrientation, setStatementOrientation] = useState("portrait");
  const httpReq = http();

  const dispatch = useDispatch();

  //getting user from localStorage
  const userInfo = JSON.parse(localStorage.getItem("userInfo"));

  const myUser = userInfo?.fullname;
  const myBranch = userInfo?.branch;

  const branding = JSON.parse(localStorage.getItem("branding"));
  const myBrand = branding?.data?.[0];

  const logo =
    myBrand?.logoUrl ||
    (myBrand?.logo?.startsWith("http")
      ? myBrand.logo
      : myBrand?.logo
        ? `${import.meta.env.VITE_ENDPOINT}${myBrand.logo}`
        : "");
  // Redux
  const { users, uLoading, uError } = useSelector((state) => state.users);
  const { currencies, cLoading, cError } = useSelector(
    (state) => state.currencies,
  );
  const { branches, bLoading, bError } = useSelector((state) => state.branches);

  // Get transactions using SWR for real- time updates
  const {
    data: transactionResponse,
    error,
    isLoading: loading,
  } = SWR("/api/transaction/read", fetcher);

  const transactions = transactionResponse?.data || [];

  useEffect(() => {
    // dispatch(fetchTransaction());
    dispatch(fetchUsers());
    dispatch(fetchCurrency());
    dispatch(fetchBranch());
  }, []);

  // end of redux

  // Filter by account
  const accountFiltered = (transactions || []).filter(
    (t) => String(t.accountNo) === String(stAcc),
  );

  //  Currency options (for Select)
  const filteredCurrencies = [
    ...new Set(accountFiltered.map((t) => t.currency)),
  ];
  // PRINT FUNCTIONS

  // handleprint statement

  const handleStatementPrint = useReactToPrint({
    contentRef: statementRef,
    documentTitle: "Account Statement",
    pageStyle: `
    @page {
      size: A4 ${statementOrientation};
      margin: 12mm;
    }

    @media print {
      html,
      body {
        margin: 0 !important;
        padding: 0 !important;
        width: auto !important;
        height: auto !important;
        overflow: visible !important;
      }

      .statement-print-root {
        display: block !important;
        width: 100% !important;
        max-width: none !important;
        margin: 2 !important;
        padding: 0 !important;
      }
    }
  `,
  });

  useEffect(() => {
    if (!statementData) return;

    const timer = setTimeout(() => {
      handleStatementPrint();
    }, 300);

    return () => clearTimeout(timer);
  }, [statementData, handleStatementPrint]);

  // handle print receipt

  // HANDLE TRANSACTION RECEIPT PRINTING ONLY

  const handleReceiptPrint = async (receipt, printWindow) => {
    const t = receipt?.transaction;

    if (!t) {
      toast.error("No receipt data available!");
      return;
    }

    const debit = t.debit || (t.transactionType === "debit" ? t : null);
    const credit = t.credit || (t.transactionType === "credit" ? t : null);

    const sender = debit || t;
    const receiver = credit;

    const escapeHTML = (value) =>
      String(value ?? "").replace(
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

    const money = (value) =>
      Number(value || 0).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    const isTransfer =
      t.transaction === "transfer" || t.transaction === "exchange";

    const title =
      t.transaction === "exchange"
        ? "EXCHANGE RECEIPT"
        : isTransfer
          ? "TRANSFER RECEIPT"
          : "TRANSACTION RECEIPT";

    const status =
      t.isPass === true || t.isPass === "true" ? "APPROVED" : "PENDING";

    const senderAmount = Number(sender?.amount || t.amount || 0);
    const receiverAmount = Number(receiver?.amount || t.finalAmount || 0);

    const senderCurrency = sender?.currency || t.currency || "";
    const receiverCurrency = receiver?.currency || "";

    printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${escapeHTML(title)}</title>

      <style>
        @page {
          size: A5 portrait;
          margin: 0;
        }

        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          padding: 8mm;
          font-family: Arial, Helvetica, sans-serif;
          color: #1e293b;
          background: white;
          font-size: 11px;
        }

        .receipt {
          width: 100%;
          margin: auto;
        }

        .header {
          text-align: center;
          border-bottom: 2px solid #173b73;
          padding-bottom: 14px;
        }

        .logo {
          width: 65px;
          height: 55px;
          object-fit: contain;
          margin-bottom: 5px;
        }

        .company {
          font-size: 22px;
          color: #173b73;
          font-weight: 800;
          margin: 3px 0;
        }

        .company-info {
          color: #64748b;
          font-size: 10px;
          line-height: 1.6;
        }

        .heading {
          font-size: 16px;
          font-weight: 800;
          letter-spacing: 3px;
          color: #173b73;
          margin-top: 13px;
        }

        .reference {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 11px 20px;
          padding: 16px 0;
          border-bottom: 1px solid #cbd5e1;
        }

        .field {
          display: flex;
          justify-content: space-between;
          gap: 8px;
        }

        .label {
          color: #64748b;
        }

        .value {
          font-weight: bold;
          text-align: right;
          overflow-wrap: anywhere;
        }

        .section {
          margin-top: 17px;
        }

        .section-title {
          font-size: 10px;
          font-weight: bold;
          color: #173b73;
          letter-spacing: 1px;
          border-bottom: 1px solid #cbd5e1;
          padding-bottom: 7px;
          margin-bottom: 10px;
        }

        .accounts {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        .account {
          border: 1px solid #dbe3ef;
          border-radius: 5px;
          padding: 11px;
          background: #f8fafc;
        }

        .account-title {
          font-weight: bold;
          color: #173b73;
          margin-bottom: 12px;
          font-size: 10px;
        }

        .account .field {
          margin-bottom: 10px;
          font-size: 10px;
        }

        .amount-box {
          margin-top: 17px;
          padding: 13px;
          background: #f1f5f9;
          border-left: 4px solid #173b73;
        }

        .amount-label {
          color: #64748b;
          font-size: 9px;
          font-weight: bold;
          letter-spacing: 1px;
        }

        .amount {
          font-size: 20px;
          font-weight: 800;
          color: #173b73;
          margin-top: 6px;
        }

        .description {
          border: 1px solid #dbe3ef;
          padding: 12px;
          min-height: 45px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .signatures {
          display: flex;
          justify-content: space-between;
          gap: 25px;
          margin-top: 35px;
        }

        .signature {
          width: 45%;
          padding-top: 25px;
          border-bottom: 1px solid #94a3b8;
          font-size: 9px;
          font-weight: bold;
        }

        .footer {
          text-align: center;
          border-top: 1px solid #cbd5e1;
          margin-top: 25px;
          padding-top: 12px;
          color: #64748b;
          font-size: 9px;
          line-height: 1.7;
        }

        @media print {
          body {
            padding: 8mm;
          }

          .account,
          .amount-box {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      </style>
    </head>

    <body>
      <div class="receipt">

        <div class="header">
          ${logo ? `<img class="logo" src="${escapeHTML(logo)}" />` : ""}

          <div class="company">
            ${escapeHTML(myBrand?.companyName || "Money Services")}
          </div>

          <div class="company-info">
            ${escapeHTML(myBrand?.address || "")}
            ${myBrand?.address && myBranch ? " • " : ""}
            ${escapeHTML(myBranch || "")}
            ${myBranch ? " Branch" : ""}

            <br />

            ${escapeHTML(myBrand?.mobile || "")}
            ${myBrand?.mobile && myBrand?.email ? " | " : ""}
            ${escapeHTML(myBrand?.email || "")}
          </div>

          <div class="heading">${title}</div>
        </div>

        <div class="reference">
          <div class="field">
            <span class="label">Transaction No.</span>
            <span class="value">${escapeHTML(t.transactionNo || "")}</span>
          </div>

          <div class="field">
            <span class="label">Date</span>
            <span class="value">
              ${escapeHTML(dayjs(t.createdAt).format("DD MMM YYYY, hh:mm A"))}
            </span>
          </div>

          <div class="field">
            <span class="label">Reference ID</span>
            <span class="value">${escapeHTML(t.transactionId)}</span>
          </div>

          <div class="field">
            <span class="label">Status</span>
            <span class="value" style="color:${status === "APPROVED" ? "#15803d" : "#d97706"}">
              ${status}
            </span>
          </div>

          <div class="field">
            <span class="label">Exchange Rate</span>
            <span class="value">${escapeHTML(t.exchangeRate || "")}</span>
          </div>

          <div class="field">
            <span class="label">Type</span>
            <span class="value">${escapeHTML(t.transaction?.toUpperCase())}</span>
          </div>
        </div>

        ${
          isTransfer
            ? `
          <div class="section">
            <div class="section-title">ACCOUNT INFORMATION</div>

            <div class="accounts">
              <div class="account">
                <div class="account-title">SENDER ACCOUNT</div>

                <div class="field">
                  <span class="label">Name</span>
                  <span class="value">${escapeHTML(sender?.fullname || t.fullname)}</span>
                </div>

                <div class="field">
                  <span class="label">Account No.</span>
                  <span class="value">${escapeHTML(sender?.accountNo || t.accountNo)}</span>
                </div>

                <div class="field">
                  <span class="label">Amount</span>
                  <span class="value">${money(senderAmount)} ${escapeHTML(senderCurrency)}</span>
                </div>
              </div>

              <div class="account">
                <div class="account-title">BENEFICIARY ACCOUNT</div>

                <div class="field">
                  <span class="label">Name</span>
                  <span class="value">${escapeHTML(receiver?.fullname || t.toFullname || "")}</span>
                </div>

                <div class="field">
                  <span class="label">Account No.</span>
                  <span class="value">${escapeHTML(receiver?.accountNo || t.to || "")}</span>
                </div>

                <div class="field">
                  <span class="label">Amount Received</span>
                  <span class="value">${money(receiverAmount)} ${escapeHTML(receiverCurrency)}</span>
                </div>
              </div>
            </div>
          </div>
        `
            : `
          <div class="section">
            <div class="section-title">CUSTOMER INFORMATION</div>

            <div class="field">
              <span class="label">Customer Name</span>
              <span class="value">${escapeHTML(t.fullname)}</span>
            </div>

            <div class="field" style="margin-top:10px">
              <span class="label">Account Number</span>
              <span class="value">${escapeHTML(t.accountNo)}</span>
            </div>
          </div>
        `
        }

        <div class="amount-box">
          <div class="amount-label">
            ${isTransfer ? "SENDER AMOUNT" : "TRANSACTION AMOUNT"}
          </div>

          <div class="amount">
            ${money(senderAmount)} ${escapeHTML(senderCurrency)}
          </div>
        </div>

        <div class="section">
          <div class="section-title">TRANSACTION DETAILS</div>
          <div class="description">
            ${escapeHTML(t.details || "No additional details")}
          </div>
        </div>

        <div class="signatures">
          <div class="signature">Account Holder Signature</div>
          <div class="signature">Authorized Signature</div>
        </div>

        <div class="footer">
          <strong>Thank you for choosing ${escapeHTML(myBrand?.companyName || "our service")}</strong>
          <br />
          Please keep this receipt for your records.
        </div>

      </div>
    </body>
    </html>
  `);

    printWindow.document.close();

    const images = Array.from(printWindow.document.images);

    await Promise.all(images.map((img) => img.decode().catch(() => {})));

    printWindow.focus();
    printWindow.print();
  };
  // print statement
  const prepareStatement = (values, shouldPrint = true) => {
    setStatementChecked(true);

    const { account, currency, fromDate, toDate } = values;

    const selectedAccountNo =
      account !== undefined && account !== null && String(account).trim() !== ""
        ? String(account)
        : "";

    // SELECTED CURRENCY
    const selectedCurrencyValue =
      currency !== undefined &&
      currency !== null &&
      String(currency).trim() !== ""
        ? String(currency)
        : "";

    // 1. GET ALL TRANSACTIONS
    let accountTransactions = [...(transactions || [])];

    // 2. FILTER BY ACCOUNT
    if (selectedAccountNo) {
      accountTransactions = accountTransactions.filter(
        (t) => String(t.accountNo || "") === String(selectedAccountNo),
      );
    }

    // 3. FILTER BY CURRENCY

    if (selectedCurrencyValue) {
      accountTransactions = accountTransactions.filter(
        (t) =>
          String(t.currency || "").toUpperCase() ===
          String(selectedCurrencyValue).toUpperCase(),
      );
    }

    // =========================================================
    // 4. CURRENT TOTALS
    //
    // IMPORTANT:
    // NO DATE FILTER HERE.
    //
    // These represent the actual current position
    // of the selected account/currency.
    // =========================================================

    const overallTotals = {
      debit: 0,
      credit: 0,
    };

    accountTransactions.forEach((t) => {
      const amount = Number(t.amount) || 0;

      if (t.transactionType === "credit") {
        overallTotals.credit += amount;
      }

      if (t.transactionType === "debit") {
        overallTotals.debit += amount;
      }
    });

    const currentBalance = overallTotals.credit - overallTotals.debit;

    // 5. APPLY DATE FILTER
    //
    // DATE FILTER ONLY AFFECTS THE STATEMENT.
    // It does NOT affect currentBalance.
    let result = [...accountTransactions];

    if (fromDate) {
      result = result.filter((t) => {
        const txDate = dayjs(t.createdAt);

        return !txDate.isBefore(dayjs(fromDate), "day");
      });
    }

    if (toDate) {
      result = result.filter((t) => {
        const txDate = dayjs(t.createdAt);

        return !txDate.isAfter(dayjs(toDate), "day");
      });
    }

    // 6. NO DATA
    if (result.length === 0) {
      setResultText("No data to display");

      toast.error("No transactions found for the selected filters.");

      return null;
    }

    // 7. SORT OLDEST → NEWEST
    const sorted = [...result].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
    );

    setResultText("");

    // 8. STATEMENT TOTALS
    // These ARE date-filtered.
    const statementTotals = {
      debit: 0,
      credit: 0,
    };

    // Running balance belongs ONLY to
    // the transactions displayed in this statement.
    let runningBalance = 0;

    // 9. BUILD STATEMENT ROWS
    const statementRows = sorted.map((t, index) => {
      const amount = Number(t.amount) || 0;

      // CREDIT
      if (t.transactionType === "credit") {
        statementTotals.credit += amount;
        runningBalance += amount;
      }

      // DEBIT
      if (t.transactionType === "debit") {
        statementTotals.debit += amount;
        runningBalance -= amount;
      }

      // RETURN ROW
      return {
        // Row number
        no: index + 1,

        // Date
        date: t.createdAt ? dayjs(t.createdAt).format("DD-MM-YYYY") : "",

        // Account number
        accountNo: t.accountNo || "",

        // Customer full name
        fullName: t.fullname || "",

        // Transaction ID
        transactionId: t.transactionId || "",

        // Transaction Number
        transactionNo:
          t.transactionNo ||
          t.transferNo ||
          t.transactionNoId ||
          t.transNo ||
          "",
        // Transfer Number
        transferNo: t.transferNo || "",

        // Transaction Type
        transactionType: t.transactionType || "",

        // Description
        description: t.details || "",

        // Credit
        credit: t.transactionType === "credit" ? amount : 0,

        // Debit
        debit: t.transactionType === "debit" ? amount : 0,

        // Running balance
        balance: runningBalance,

        // Currency
        currency: t.currency || selectedCurrencyValue || "",
      };
    });

    // 10. STATEMENT BALANCE
    // This is ONLY the selected date-range balance.
    const statementBalance = statementTotals.credit - statementTotals.debit;

    // 11. FIND ACCOUNT HOLDER
    const selectedCustomer = selectedAccountNo
      ? users.find(
          (user) => String(user.accountNo) === String(selectedAccountNo),
        )
      : null;

    const accountHolder =
      selectedCustomer?.fullname ||
      (selectedAccountNo ? stName || "" : "All Accounts");

    // =========================================================
    // 12. PREPARED STATEMENT DATA
    // =========================================================

    const preparedData = {
      // -----------------------------
      // Account information
      // -----------------------------

      account: selectedAccountNo || "",

      accountHolder,

      branch: myBranch,

      currency: selectedCurrencyValue || "All Currencies",

      // -----------------------------
      // Date range
      // -----------------------------

      fromDate: fromDate || "",

      toDate: toDate || "",

      // -----------------------------
      // Statement rows
      // -----------------------------

      rows: statementRows,

      // -----------------------------
      // Raw date-filtered transactions
      // -----------------------------

      transactions: sorted,

      // -----------------------------
      // CURRENT TOTALS
      //
      // Not affected by date filter
      // -----------------------------

      overallTotals,

      currentDebit: overallTotals.debit,

      currentCredit: overallTotals.credit,

      currentBalance,

      // -----------------------------
      // STATEMENT TOTALS
      //
      // Affected by date filter
      // -----------------------------

      statementTotals,

      statementDebit: statementTotals.debit,

      statementCredit: statementTotals.credit,

      statementBalance,

      // Useful aliases for print/export
      filteredDebit: statementTotals.debit,

      filteredCredit: statementTotals.credit,

      filteredBalance: statementBalance,
    };

    // 13. SAVE FOR EXISTING PRINT SYSTEM
    if (shouldPrint) {
      setStatementData(preparedData);
    }

    return preparedData;
  };
  const exportStatementToExcel = (values) => {
    const preparedData = prepareStatement(values, false);

    if (!preparedData) {
      return;
    }

    const {
      account,
      accountHolder,
      currency,
      fromDate,
      toDate,
      rows,
      currentBalance,
      statementTotals,
    } = preparedData;

    // =========================================================
    // COMPANY INFORMATION
    // =========================================================

    const companyName = myBrand?.companyName || "Money Services";
    const companyEmail = myBrand?.email || "";
    const companyMobile = myBrand?.mobile || "";
    const companyAddress = myBrand?.address || "";

    // =========================================================
    // FORMAT DATE
    // =========================================================

    const formatDate = (date) => {
      if (!date) {
        return "";
      }

      return dayjs(date).format("DD-MM-YYYY");
    };

    // =========================================================
    // STATEMENT PERIOD
    // =========================================================

    const statementPeriod =
      fromDate || toDate
        ? `${fromDate ? formatDate(fromDate) : "Beginning"} - ${
            toDate ? formatDate(toDate) : "Present"
          }`
        : "All Dates";

    // =========================================================
    // FORMAT NUMBER
    // =========================================================

    const amount = (value) => Number(value || 0);

    // =========================================================
    // TRANSACTION ROWS
    // =========================================================

    const transactionRows = rows.map((row, index) => [
      // #
      row.no || index + 1,

      // Date
      row.date || "",

      // Account No
      row.accountNo ?? "",

      // Transfer No
      row.transferNo ?? "",

      // Description
      row.description || "",

      // Credit
      amount(row.credit),

      // Debit
      amount(row.debit),

      // Balance
      amount(row.balance),
    ]);

    // =========================================================
    // EXCEL CONTENT
    // =========================================================

    const worksheetData = [
      // Company
      [companyName],

      // Contact
      [[companyEmail, companyMobile].filter(Boolean).join("  |  ")],

      // Address
      [companyAddress],

      // Spacer
      [],

      // Report title
      ["ACCOUNT STATEMENT"],

      // Spacer
      [],

      // Account information
      [
        "Account No",
        account || "All Accounts",
        "",
        "Currency",
        currency || "",
        "",
        "",
        "",
      ],

      [
        "Account Holder",
        accountHolder || "All Accounts",
        "",
        "Statement Period",
        statementPeriod,
        "",
        "",
        "",
      ],

      // Spacer
      [],

      // Current balance
      [
        "CURRENT BALANCE",
        "",
        "",
        "",
        "",
        amount(currentBalance),
        currency || "",
        "",
      ],

      // Spacer
      [],

      // Table header
      [
        "#",
        "Date",
        "Account No",
        "Transfer No",
        "Description",
        "Credit",
        "Debit",
        "Balance",
      ],

      // Transactions
      ...transactionRows,

      // Empty row
      [],

      // Statement totals
      [
        "",
        "",
        "",
        "",
        "STATEMENT TOTALS",
        amount(statementTotals?.credit || 0),
        amount(statementTotals?.debit || 0),
        "",
      ],

      // Spacer
      [],

      // Generated
      ["Generated", dayjs().format("DD-MM-YYYY HH:mm")],

      // Powered by
      ["Powered by", companyName],
    ];

    // =========================================================
    // CREATE WORKSHEET
    // =========================================================

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    // =========================================================
    // MERGES
    // =========================================================

    worksheet["!merges"] = [
      // Company name
      {
        s: { r: 0, c: 0 },
        e: { r: 0, c: 7 },
      },

      // Contact
      {
        s: { r: 1, c: 0 },
        e: { r: 1, c: 7 },
      },

      // Address
      {
        s: { r: 2, c: 0 },
        e: { r: 2, c: 7 },
      },

      // Title
      {
        s: { r: 4, c: 0 },
        e: { r: 4, c: 7 },
      },

      // Account number value
      {
        s: { r: 6, c: 1 },
        e: { r: 6, c: 2 },
      },

      // Currency value
      {
        s: { r: 6, c: 4 },
        e: { r: 6, c: 7 },
      },

      // Account holder value
      {
        s: { r: 7, c: 1 },
        e: { r: 7, c: 2 },
      },

      // Statement period value
      {
        s: { r: 7, c: 4 },
        e: { r: 7, c: 7 },
      },

      // Current balance label
      {
        s: { r: 9, c: 0 },
        e: { r: 9, c: 4 },
      },

      // Current balance value
      {
        s: { r: 9, c: 5 },
        e: { r: 9, c: 7 },
      },

      // Generated footer
      {
        s: { r: worksheetData.length - 2, c: 1 },
        e: { r: worksheetData.length - 2, c: 7 },
      },

      // Powered by footer
      {
        s: { r: worksheetData.length - 1, c: 1 },
        e: { r: worksheetData.length - 1, c: 7 },
      },
    ];

    // =========================================================
    // COLUMN WIDTHS
    // =========================================================

    worksheet["!cols"] = [
      { wch: 7 }, // A - #
      { wch: 15 }, // B - Date
      { wch: 16 }, // C - Account No
      { wch: 18 }, // D - Transfer No
      { wch: 55 }, // E - Description
      { wch: 18 }, // F - Credit
      { wch: 18 }, // G - Debit
      { wch: 18 }, // H - Balance
    ];

    // =========================================================
    // ROW HEIGHTS
    // =========================================================

    worksheet["!rows"] = [
      { hpt: 30 }, // Company
      { hpt: 20 }, // Contact
      { hpt: 20 }, // Address
      { hpt: 8 }, // Spacer
      { hpt: 30 }, // Title
      { hpt: 8 }, // Spacer
      { hpt: 24 }, // Account info
      { hpt: 24 }, // Holder info
      { hpt: 8 }, // Spacer
      { hpt: 30 }, // Current balance
      { hpt: 8 }, // Spacer
      { hpt: 28 }, // Table header
    ];

    // =========================================================
    // TRANSACTION NUMBER FORMATS
    // =========================================================

    const transactionStartRow = 12;

    const transactionEndRow = transactionStartRow + transactionRows.length - 1;

    if (transactionRows.length > 0) {
      for (let row = transactionStartRow; row <= transactionEndRow; row++) {
        // Credit - F
        const creditCell = XLSX.utils.encode_cell({
          r: row,
          c: 5,
        });

        // Debit - G
        const debitCell = XLSX.utils.encode_cell({
          r: row,
          c: 6,
        });

        // Balance - H
        const balanceCell = XLSX.utils.encode_cell({
          r: row,
          c: 7,
        });

        if (worksheet[creditCell]) {
          worksheet[creditCell].z = "#,##0.00";
        }

        if (worksheet[debitCell]) {
          worksheet[debitCell].z = "#,##0.00";
        }

        if (worksheet[balanceCell]) {
          worksheet[balanceCell].z = "#,##0.00";
        }
      }
    }

    // =========================================================
    // CURRENT BALANCE FORMAT
    // =========================================================

    if (worksheet["F10"]) {
      worksheet["F10"].z = "#,##0.00";
    }

    // =========================================================
    // STATEMENT TOTALS
    // =========================================================

    const totalsRow = transactionEndRow + 2;

    const totalCreditCell = XLSX.utils.encode_cell({
      r: totalsRow,
      c: 5,
    });

    const totalDebitCell = XLSX.utils.encode_cell({
      r: totalsRow,
      c: 6,
    });

    if (worksheet[totalCreditCell]) {
      worksheet[totalCreditCell].z = "#,##0.00";
    }

    if (worksheet[totalDebitCell]) {
      worksheet[totalDebitCell].z = "#,##0.00";
    }

    // =========================================================
    // FREEZE TRANSACTION HEADER
    // =========================================================

    worksheet["!freeze"] = {
      xSplit: 0,
      ySplit: 12,
    };

    // =========================================================
    // EXCEL FILTER
    // =========================================================

    if (transactionRows.length > 0) {
      worksheet["!autofilter"] = {
        ref: `A12:H${transactionEndRow + 1}`,
      };
    }

    // =========================================================
    // PRINT SETTINGS
    // =========================================================

    worksheet["!pageSetup"] = {
      orientation: "landscape",
      paperSize: 9,
      fitToWidth: 1,
      fitToHeight: 0,
    };

    // =========================================================
    // PAGE MARGINS
    // =========================================================

    worksheet["!margins"] = {
      left: 0.3,
      right: 0.3,
      top: 0.5,
      bottom: 0.5,
      header: 0.2,
      footer: 0.2,
    };

    // =========================================================
    // CREATE WORKBOOK
    // =========================================================

    const workbook = XLSX.utils.book_new();

    // Workbook properties
    workbook.Props = {
      Title: "Account Statement",
      Subject: "Customer Account Statement",
      Author: companyName,
      Company: companyName,
      Category: "Financial Statement",
      Keywords: "Account Statement, Transactions",
    };

    // Add worksheet
    XLSX.utils.book_append_sheet(workbook, worksheet, "Account Statement");

    // =========================================================
    // FILE NAME
    // =========================================================

    const accountPart = account ? `Account-${account}` : "All-Accounts";

    const currencyPart = currency || "All-Currencies";

    const fileName = `${accountPart}-${currencyPart}-Statement-${dayjs().format(
      "YYYY-MM-DD-HHmm",
    )}.xlsx`;

    // =========================================================
    // EXPORT
    // =========================================================

    XLSX.writeFile(workbook, fileName);
  };
  const printRecord = async (record, printWindow) => {
    try {
      const res = await http().get(
        `/api/transaction/readbyid/${record.transactionId}`,
      );

      const allTransactions = res.data.data || [];

      const debit = allTransactions.find((t) => t.transactionType === "debit");

      const credit = allTransactions.find(
        (t) => t.transactionType === "credit",
      );

      const base = debit || credit || record;

      const receipt = {
        transaction: {
          ...base,
          transactionNo: record.transactionNo,
          transactionId: record.transactionId,
          createdAt: record.createdAt,
          isPass: record.isPass,
          debit,
          credit,
        },
      };

      await handleReceiptPrint(receipt, printWindow);
    } catch (err) {
      console.error("Receipt printing error:", err);

      if (printWindow && !printWindow.closed) {
        printWindow.close();
      }

      toast.error("Unable to print receipt.");
    }
  };

  const { data, terror } = SWR("/api/transaction/read", fetcher);
  const handleSearch = () => {
    setIsSearching(true);
  };
  const handleClear = () => {
    setSearchText("");
    setFromDate(null);
    setToDate(null);
    setIsSearching(false);
  };
  const getDatasource = (type) =>
    (data?.data || []).filter(
      (t) =>
        t.transaction === type &&
        t.isPass === (showIsPassed ? "true" : "false"),
    );
  const datasource = getDatasource("transaction");
  const datasourceTransfer = getDatasource("transfer");
  const datasourceExchange = getDatasource("exchange");

  // end of table datasource

  // calculation of final amount after coission and exchange rate

  const sigCanvas = useRef(null);
  const webcamRef = useRef(null);

  useEffect(() => {
    return () => {
      if (signatureImage) {
        URL.revokeObjectURL(signatureImage);
      }
    };
  }, [signatureImage]);

  useEffect(() => {
    if (edit) return;

    if (selectedAccount) {
      const customer = users.find(
        (c) => String(c.accountNo) === String(selectedAccount),
      );

      if (customer) {
        form.setFieldsValue({
          fullname: customer.fullname,
          accountNo: customer.accountNo,
          currency: customer.currency,
        });

        setSelectedCurrency(customer.currency);

        // ONLY EXCHANGE
        if (transactionType === "exchange") {
          setToAccount({
            accountNo: customer.accountNo,
            fullname: customer.fullname,
          });

          setSelectedToCurrency(customer.currency);

          form.setFieldsValue({
            to: customer.accountNo,
            tocurrency: customer.currency,
          });
        }
      }
    } else {
      form.resetFields(["fullname", "accountNo"]);
    }
  }, [selectedAccount, transactionType, users, form, edit]);

  //account options
  const accountOptions = [
    ...new Map(
      users
        .filter((c) => c.accountNo && c.accountNo.trim() !== "") // ✅ skip empty
        .map((c) => [
          c.accountNo,
          {
            label: `${c.fullname} | ${c.accountNo}`,
            value: c.accountNo,
            fullname: c.fullname,
          },
        ]),
    ).values(),
  ];

  // calcualtion of balanc eand currency
  const getBalancesByAccount = (transactions = [], accountNo) => {
    const balances = {};

    transactions.forEach((t) => {
      if (Number(t.accountNo) !== Number(accountNo)) return;

      const currency = t.currency;
      const amount = Number(t.amount) || 0;

      if (!balances[currency]) balances[currency] = 0;

      if (t.transactionType === "credit") {
        balances[currency] += amount;
      } else if (t.transactionType === "debit") {
        balances[currency] -= amount;
      }
    });

    return balances;
  };

  // save customer
  const selectedCustomers = useMemo(() => {
    if (!selectedAccount) return [];

    return users
      .filter((c) => c.accountNo === selectedAccount)
      .map((c) => ({
        ...c,
        balances: getBalancesByAccount(transactions, c.accountNo),
      }));
  }, [users, transactions, selectedAccount]);

  // save currencyes and balance
  const customerCurrencies = useMemo(() => {
    if (!selectedAccount) return [];

    const customer = selectedCustomers[0];

    if (!customer?.balances) return [];

    return Object.entries(customer.balances).map(([currency, balance]) => ({
      currency,
      balance: Number(balance) || 0,
    }));
  }, [selectedAccount, selectedCustomers]);

  //validate file
  const MAX_SIZE = 50 * 1024;
  const validateFileSize = (file) => {
    if (file.size > MAX_SIZE) {
      message.error("Image size must be 50 KB or less");
      return false;
    }
    return true;
  };

  // capture photo by webcam
  const capturePhoto = async () => {
    // 🔊 play camera sound immediately
    shutterSound.currentTime = 0; // reset if clicked fast
    shutterSound.play().catch(() => {});

    const imageSrc = webcamRef.current.getScreenshot();

    const img = new window.Image();
    img.src = imageSrc;

    img.onload = async () => {
      const canvas = document.createElement("canvas");

      const MAX_WIDTH = 400;
      const MAX_HEIGHT = 600;

      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > MAX_WIDTH) {
          height *= MAX_WIDTH / width;
          width = MAX_WIDTH;
        }
      } else {
        if (height > MAX_HEIGHT) {
          width *= MAX_HEIGHT / height;
          height = MAX_HEIGHT;
        }
      }

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) return;

          if (blob.size > MAX_SIZE) {
            message.error("Image still exceeds 20 KB");
            return;
          }

          const file = new File([blob], "photo.jpg", {
            type: "image/jpeg",
          });

          setCapturedImage(file);
        },
        "image/jpeg",
        0.4,
      );
    };
  };

  //Save signature

  const saveSignature = () => {
    console.log(sigCanvas.current?.getCanvas()?.width);
    console.log(sigCanvas.current?.getCanvas()?.height);
    sigCanvas.current.getCanvas().toBlob((blob) => {
      if (!blob) {
        message.error("Please draw a signature first");
        return;
      }

      if (blob.size > MAX_SIZE) {
        message.error("Signature must be 20 KB or less");
        return;
      }

      const file = new File([blob], "signature.png", {
        type: "image/png",
      });

      setSignatureImage(file);
    });
  };

  // Clear signature
  const clearSignature = () => {
    const canvas = sigCanvas.current?.getCanvas?.();

    if (canvas) {
      canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    }

    setSignatureImage(null);
  };

  // Image Upload
  const handleImageUpload = (file) => {
    if (!validateFileSize(file)) return Upload.LIST_IGNORE;
    setCapturedImage(file); // store File object
    return false;
  };

  // Signature Upload
  const handleSignatureUpload = (file) => {
    if (!validateFileSize(file)) return Upload.LIST_IGNORE;
    setSignatureImage(file);
    return false;
  };

  // handle ispass
  const handleIspassed = async (id) => {
    try {
      const httpReq = http();
      await httpReq.put(`/api/transaction/updatemany/${id}`, { isPass: true });
      toast.success("Transaction marked as passed!");
      mutate("/api/transaction/read");
    } catch (err) {
      toast.error("Failed to Pass!", err);
    }
  };

  // Create transaction

  const getNetAmount = (grossAmount) => {
    const commission = Number(
      form.getFieldValue("comission") ?? commissionFee ?? 0,
    );

    return Math.max(Number(grossAmount || 0) - commission, 0);
  };

  // Amount + Rate = Exchanged Amount
  const calculateExchangedAmount = (
    grossAmount,
    exchangeRate,
    direction = calc,
  ) => {
    const netAmount = getNetAmount(grossAmount);
    const safeRate = Number(exchangeRate || 0);

    if (netAmount <= 0) return;

    if (safeRate <= 0) {
      const sameAmount = Number(grossAmount || 0);

      setConvertedAmount(sameAmount);
      setFinalAmount(sameAmount);

      form.setFieldsValue({
        amountAfterCommission: netAmount,
        finalAmount: sameAmount,
      });

      return;
    }

    const result = direction ? netAmount / safeRate : netAmount * safeRate;

    const rounded = Number(result.toFixed(2));

    setConvertedAmount(rounded);
    setFinalAmount(rounded);

    form.setFieldsValue({
      amountAfterCommission: netAmount,
      finalAmount: rounded,
    });
  };

  // Amount + Exchanged Amount = Exchange Rate
  const calculateExchangeRate = (grossAmount, exchangedAmount) => {
    const netAmount = getNetAmount(grossAmount);
    const exchanged = Number(exchangedAmount || 0);

    if (netAmount <= 0 || exchanged <= 0) return;

    const calculatedRate = calc ? netAmount / exchanged : exchanged / netAmount;

    const roundedRate = Number(calculatedRate.toFixed(6));

    setRate(roundedRate);
    form.setFieldValue("exchangeRate", roundedRate);
  };

  // Rate + Exchanged Amount = Amount
  const calculateOriginalAmount = (exchangedAmount, exchangeRate) => {
    const exchanged = Number(exchangedAmount || 0);
    const safeRate = Number(exchangeRate || 0);

    if (exchanged <= 0 || safeRate <= 0) return;

    const netAmount = calc ? exchanged * safeRate : exchanged / safeRate;

    const commission = Number(
      form.getFieldValue("comission") || commissionFee || 0,
    );
    const grossAmount = Number((netAmount + commission).toFixed(2));

    setAmount(grossAmount);

    form.setFieldsValue({
      amount: grossAmount,
      amountAfterCommission: netAmount,
    });
  };

  // Manually changing exchanged amount
  const handleFinalAmountChange = (value) => {
    if (value === null || value === undefined || value === "") {
      setConvertedAmount(0);
      setFinalAmount(0);
      form.setFieldValue("finalAmount", null);
      return;
    }

    const exchanged = Number(value);

    setConvertedAmount(exchanged);
    setFinalAmount(exchanged);

    const originalAmount = Number(form.getFieldValue("amount") || 0);
    const currentRate = Number(form.getFieldValue("exchangeRate") || 0);

    if (originalAmount > 0) {
      calculateExchangeRate(originalAmount, exchanged);
    } else if (currentRate > 0) {
      calculateOriginalAmount(exchanged, currentRate);
    }
  };

  // Submit and Update Transaction
  const onFinish = async (values) => {
    if (submitLockRef.current) return;

    submitLockRef.current = true;
    setIsSubmitting(true);

    try {
      const { _id, ...rest } = values;
      rest.transferNo = rest.transferNo ?? "";
      // ==========================================
      // GENERATE TRANSACTION ID
      // ==========================================
      const idResponse = await http().post("/api/transaction/generate-id", {
        fullname: myUser,
      });
      const generatedTransactionId = idResponse.data.transactionId;

      rest.transactionId = generatedTransactionId;
      rest.isEdit = false;
      // ==========================================
      // COMMISSION
      // ==========================================
      const commission = Number(rest.comission || 0);
      const hasCommission = commission > 0;

      const commissionData = {
        fullname: rest.fullname,
        user: myUser,
        branch: myBranch,
        isEdit: false,
        accountNo: Number(rest.accountNo),

        // Commission uses source currency
        currency: selectedCurrency,

        credit: commission,
        debit: 0,

        transactionId: rest.transactionId,
        transactionNo: rest.transactionNo,
        transactionType: rest.transaction,
        transferNo: rest.transferNo,

        details: `Service fee for ${values.transaction} by ${values.fullname}`,
      };

      // CREATE COMMISSION
      // Use the same generated ID for all related records
      rest.transactionId = generatedTransactionId;

      console.log(
        "GENERATED COMMISSION TRANSACTION ID:",
        generatedTransactionId,
      );

      // const originalAmount = Number(rest.amount || 0);

      // const vaultCreditAmount = originalAmount;
      // const vaultDebitAmount = Math.max(0, originalAmount - commission);

      // const vualtData = {
      //   fullname: rest.fullname,
      //   user: myUser,
      //   branch: myBranch,
      //   isEdit: false,
      //   accountNo: String(rest.accountNo),
      //   currency: selectedCurrency,
      //   exchangeRate: rest.exchangeRate ?? rate ?? 1,

      //   // Amount after commission deduction

      //   credit: rest.transactionType === "credit" ? vaultCreditAmount : 0,
      //   debit: rest.transactionType === "debit" ? vaultDebitAmount : 0,

      //   transactionId: rest.transactionId,
      //   transactionNo: rest.transactionNo,
      //   transactionType: rest.transaction,
      //   transferNo: rest.transferNo,

      //   details:
      //     rest.details || `Amount after commission for ${rest.transactionId}`,
      // };



const originalAmount = Number(rest.amount || 0);
const secondAmount = Number(rest.finalAmount || 0);

const isCredit = rest.transactionType === "credit";

const vaultAmount = isCredit
  ? originalAmount
  : secondAmount;

const vaultCurrency = isCredit
  ? selectedCurrency
  : exdCurrency;

const vualtData = {
  fullname: rest.fullname,
  user: myUser,
  branch: myBranch,
  isEdit: false,
  accountNo: String(rest.accountNo),
  currency: vaultCurrency,
  exchangeRate: rest.exchangeRate ?? rate ?? 1,

  credit: isCredit ? vaultAmount : 0,
  debit: !isCredit ? vaultAmount : 0,

  transactionId: rest.transactionId,
  transactionNo: rest.transactionNo,
  transactionType: rest.transaction,
  transferNo: rest.transferNo,

  details:
    rest.details || `Amount after commission for ${rest.transactionId}`,
};






      // ==========================================
      // BUILD FORM DATA
      // ==========================================
      const buildFormData = (data) => {
        const fd = new FormData();

        Object.entries(data).forEach(([key, value]) => {
          if (
            ![
              "documents",
              "image",
              "signature",
              "exchangeRate",
              "finalAmount",
            ].includes(key)
          ) {
            fd.append(key, value ?? "");
          }
        });

        if (scannedDoc) {
          fd.append("documents", scannedDoc);
        }

        if (capturedImage) {
          fd.append("image", capturedImage);
        }

        if (signatureImage) {
          fd.append("signature", signatureImage);
        }

        // Exchange rate
        fd.append("exchangeRate", rate || 1);

        fd.append("isPass", "false");

        return fd;
      };

      // ==========================================
      // NORMAL CREDIT / DEBIT
      // ==========================================

      // if (transactionType !== "transfer" && transactionType !== "exchange") {
      //   const calculatedAmount = Number(rest.finalAmount ?? 0);

      //   const transactionAmount =
      //     rest.transactionType === "credit" ? calculatedAmount : originalAmount;

      //   const actualVaultAmount =
      //     rest.transactionType === "credit"
      //       ? originalAmount
      //       : Math.max(0, originalAmount - commission);

      //   const { finalAmount, ...restValues } = rest;

      //   const formData = buildFormData({
      //     ...restValues,
      //     user: myUser,
      //     branch: myBranch,
      //     currency: exdCurrency,
      //     amount: transactionAmount,
      //     finalAmount: transactionAmount,
      //     vaultAmount: actualVaultAmount,
      //   });

      //   await http().post("/api/transaction/create", formData);
      // }



if (transactionType !== "transfer" && transactionType !== "exchange") {

  const calculatedAmount = Number(rest.finalAmount ?? 0);

  const isCredit = rest.transactionType === "credit";

  // CREDIT: second amount goes to transaction
  // DEBIT: first amount goes to transaction
  const transactionAmount = isCredit
    ? calculatedAmount
    : originalAmount;

  const transactionCurrency = isCredit
    ? exdCurrency
    : selectedCurrency;

  const { finalAmount, ...restValues } = rest;

  const formData = buildFormData({
    ...restValues,
    user: myUser,
    branch: myBranch,
    currency: transactionCurrency,
    amount: transactionAmount,
    finalAmount: transactionAmount,
    vaultAmount: isCredit ? originalAmount : calculatedAmount,
  });

  await http().post("/api/transaction/create", formData);
}



      // ==========================================
      // TRANSFER / EXCHANGE
      // ==========================================
      if (
        (transactionType === "transfer" || transactionType === "exchange") &&
        toAccount
      ) {
        const originalAmount = Number(rest.amount || 0);

        // IMPORTANT:
        // Use the EXACT amount calculated and displayed
        // in the Exchanged Amt field.
        const exchangedAmount = Number(rest.finalAmount || 0);

        // ========================================
        // TRANSFER
        // ========================================
        if (transactionType === "transfer") {
          // Debit = FULL original amount
          const debitAmount = originalAmount;

          // Credit = calculated Exchanged Amt
          const creditAmount = exchangedAmount;

          // ----------------------------------------
          // DEBIT DETAILS
          // ----------------------------------------
          let debitDetails =
            rest.details?.trim() ||
            `${selectedCurrency} ${originalAmount} transfer from ${rest.fullname} to ${toAccount.fullname}`;

          if (hasCommission) {
            debitDetails += ` | Commission Fee: ${commission.toLocaleString(
              undefined,
              {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              },
            )} ${selectedCurrency}`;
          }

          // ----------------------------------------
          // CREDIT DETAILS
          // ----------------------------------------
          const creditDetails =
            rest.details?.trim() ||
            `${selectedCurrency} ${creditAmount} transfer from ${rest.fullname} to ${toAccount.fullname}`;

          // ========================================
          // DEBIT
          // ========================================
          const debitData = buildFormData({
            ...rest,

            user: myUser,
            branch: myBranch,

            transactionType: "debit",
            transaction: "transfer",

            // FULL ORIGINAL AMOUNT
            amount: debitAmount,
            finalAmount: debitAmount,
            vaultAmount: Math.max(0, debitAmount - commission),
            currency: selectedCurrency,

            toFullname: toAccount.fullname,

            details: debitDetails,
          });

          // ========================================
          // CREDIT
          // ========================================
          const creditTransferNo = rest.transferNo2?.trim() || rest.transferNo;

          const creditData = buildFormData({
            ...rest,

            user: myUser,
            branch: myBranch,

            accountNo: toAccount.accountNo,
            fullname: toAccount.fullname,
            toFullname: toAccount.fullname,
            currency: selectedToCurrency,
            transactionType: "credit",
            transaction: "transfer",
            // Use Transfer No2 for the credit record; fall back to Transfer No
            transferNo: creditTransferNo,

            // EXACT EXCHANGED AMOUNT
            amount: creditAmount,
            finalAmount: creditAmount,
            vaultAmount: Math.max(0, creditAmount - commission),
            details: creditDetails,
          });

          // Create debit transaction
          await http().post("/api/transaction/create", debitData);

          // Create credit transaction
          await http().post("/api/transaction/create", creditData);
        }

        // ========================================
        // EXCHANGE
        // ========================================
        if (transactionType === "exchange") {
          // Debit = FULL ORIGINAL AMOUNT
          const debitAmount = originalAmount;

          // Credit = EXACT EXCHANGED AMOUNT
          const creditAmount = exchangedAmount;

          // ----------------------------------------
          // COMMISSION TEXT
          // ----------------------------------------
          const commissionText = hasCommission
            ? ` | Commission Fee: ${commission.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })} ${selectedCurrency}`
            : "";

          // ----------------------------------------
          // DEBIT DETAILS
          // ----------------------------------------
          const debitDetails =
            (rest.details?.trim() ||
              `${selectedCurrency} ${originalAmount} exchange from ${rest.fullname} to ${toAccount.fullname} at exchange rate ${rest.exchangeRate}`) +
            commissionText;

          // ----------------------------------------
          // CREDIT DETAILS
          // ----------------------------------------
          const creditDetails =
            (rest.details?.trim() ||
              `${selectedCurrency} ${originalAmount} exchange from ${rest.fullname} to ${toAccount.fullname} at exchange rate ${rest.exchangeRate}`) +
            commissionText;

          // ========================================
          // DEBIT
          // ========================================
          const debitData = buildFormData({
            ...rest,

            user: myUser,
            branch: myBranch,
            transactionType: "debit",
            transaction: "exchange",

            // FULL ORIGINAL AMOUNT
            amount: debitAmount,
            finalAmount: debitAmount,
            vaultAmount: Math.max(0, debitAmount - commission),
            currency: selectedCurrency,
            toFullname: toAccount.fullname,
            details: debitDetails,
          });

          // ========================================
          // CREDIT
          // ========================================
          const creditData = buildFormData({
            ...rest,

            user: myUser,
            branch: myBranch,
            accountNo: toAccount.accountNo,
            fullname: toAccount.fullname,
            toFullname: toAccount.fullname,
            currency: selectedToCurrency,
            vaultAmount: Math.max(0, originalAmount - commission),
            transactionType: "credit",
            transaction: "exchange",

            // EXACT EXCHANGED AMOUNT
            amount: creditAmount,
            finalAmount: creditAmount,
            details: creditDetails,
          });

          console.log("DEBIT FORM DATA:", [...debitData.entries()]);
          // Create debit transaction
          await http().post("/api/transaction/create", debitData);

          // Create credit transaction
          console.log("CREDIT FORM DATA:", [...creditData.entries()]);
          await http().post("/api/transaction/create", creditData);
        }
      }

      // CREATE ONE COMMISSION AFTER TRANSACTION(S) SUCCEED
      if (transactionType !== "transfer" && transactionType !== "exchange") {
        await http().post("/api/comission/create", commissionData);
      } else if (toAccount) {
        await http().post("/api/comission/create", commissionData);
      }

      // CREATE VUALT RECORD
      console.log("SENDING VAULT:", vualtData);
      if (transactionType !== "transfer" && transactionType !== "exchange") {
        await http().post("/api/vault/create", vualtData);
      }

      // REFRESH
      // ==========================================
      // REFRESH TRANSACTIONS
      // ==========================================
      mutate("/api/transaction/read");

      toast.success("Transaction created successfully!");

      // ==========================================
      // RESET FORM AFTER SUCCESSFUL TRANSACTION
      // ==========================================

      // Reset Ant Design form fields
      form.resetFields();

      // Reset account selection
      // Reset account selection
      setSelectedAccount(null);
      setSelectedCurrency("");
      setSelectedToCurrency("");
      setExdCurrency("");

      // Reset transaction type
      setTransactionType("transaction");

      // Reset destination account
      setToAccount(null);

      // Reset calculations
      setAmount(0);
      setFinalAmount(0);
      setConvertedAmount(0);
      setAmountAfterCommission(0);
      setCommissionFee(0);
      setRate(0);
      setCalc(false);

      // Reset uploaded files and signature canvas
      setCapturedImage(null);
      setSignatureImage(null);
      setScannedDoc(null);
      clearSignature();
      // Reset edit-related states
      setEdit(false);
      setEditingRecordId(null);
      setTrId(null);
      setEditTag("");
    } catch (err) {
      console.error("Create transaction error:", err);
      console.error("Backend error details:", err?.response?.data);
      console.error("HTTP status:", err?.response?.status);

      toast.error(
        err?.response?.data?.message || "Failed to create transaction!",
      );
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleEdit = async (record) => {
    setEdit(true);
    let parent = document.activeElement;

    // SCROLL TO TOP
    while (parent) {
      const overflowY = window.getComputedStyle(parent).overflowY;

      if (overflowY === "auto" || overflowY === "scroll") {
        parent.scrollTo({
          top: 0,
          behavior: "smooth",
        });
        break;
      }

      parent = parent.parentElement;
    }

    const isTransferOrExchange =
      record.transaction === "transfer" || record.transaction === "exchange";

    // GET COMMISSION
    let comission = 0;
    let comissionCurrency = "";

    try {
      const res = await http().get(
        `/api/comission/readbyid/${record.transactionId}`,
      );

      comission = Number(res?.data?.data?.credit || 0);
      comissionCurrency = res?.data?.data?.currency || "";

      console.log("COMMISSION CURRENCY:", comissionCurrency);
    } catch (err) {
      console.error("Commission error:", err);
    }

    // GET VAULT AMOUNT FOR NORMAL TRANSACTIONS ONLY
    let vaultAmount = 0;

    if (!isTransferOrExchange) {
      try {
        const vault = await http().get(
          `/api/vault/readbyid/${record.transactionId}`,
        );

        const vaultData = vault?.data?.data;

        vaultAmount = Number(
          vaultData?.credit > 0
            ? vaultData.credit
            : vaultData?.debit > 0
              ? vaultData.debit
              : 0,
        );
      } catch (err) {
        console.error("Vault error:", err);
      }
    }

    // FIND CREDIT RECORD FOR TRANSFER / EXCHANGE
    let creditTransaction = null;

    if (isTransferOrExchange) {
      creditTransaction = transactions.find(
        (item) =>
          item.transactionId === record.transactionId &&
          item.transactionType === "credit",
      );

      if (creditTransaction) {
        setToAccount({
          accountNo: creditTransaction.accountNo,
          fullname: creditTransaction.fullname,
        });

        setSelectedToCurrency(creditTransaction.currency);

        form.setFieldsValue({
          to: creditTransaction.accountNo,
          tocurrency: creditTransaction.currency,
        });
      }
    }

    // GET ORIGINAL AMOUNT
    const originalAmount = isTransferOrExchange
      ? Number(record.amount || 0)
      : vaultAmount;

    // GET EXCHANGED AMOUNT
    const netAmount = Math.max(originalAmount - comission, 0);
    const exchangeRate = Number(record.exchangeRate || 1);

    const exchangedAmount = isTransferOrExchange
      ? Number(creditTransaction?.amount || 0)
      : Number(
          (calc ? netAmount / exchangeRate : netAmount * exchangeRate).toFixed(
            2,
          ),
        );

    // EDIT STATE
    setTrId(record.transactionId);
    setEditingRecordId(record._id);
    setEdit(true);

    setSelectedCurrency(record.currency);
    setRate(record.exchangeRate);
    setAmount(originalAmount);
    setCommissionFee(comission);

    // setCalc(true);
    console.log("EDIT CALC DIRECTION:", calc);

    // setTransactionType(record.transactionType);
    setTransactionType(record.transaction);

    const editCurrency =
      record.transaction === "transaction"
        ? comissionCurrency || record.currency
        : record.currency;

    setSelectedCurrency(editCurrency);

    // SET FORM VALUES
    form.setFieldsValue({
      _id: record._id,

      transactionId: record.transactionId,
      transactionNo: record.transactionNo,

      // LOAD CREDIT RECORD'S TRANSFER NUMBER
      transferNo2:
        record.transaction === "transfer"
          ? creditTransaction?.transferNo || ""
          : "",

      amount: originalAmount,
      exchangeRate: record.exchangeRate,
      transaction: record.transaction,
      transactionType: record.transactionType,
      fullname: record.fullname,
      finalAmount: exchangedAmount,
      comission: comission,
      accountNo: record.accountNo,

      currency: editCurrency,

      transferNo: record.transferNo,
      details: record.details,
      isPass: record.isPass,

      comission_currency: comissionCurrency,
    });

    setEditTag("Please fill in all empty input fields carefully.");
  };

  const onUpdate = async (values) => {
    if (submitLockRef.current) return;

    submitLockRef.current = true;
    setIsSubmitting(true);
    try {
      if (!trId) {
        toast.error("Transaction ID missing!");
        return;
      }

      // Find the transaction currently being edited
      const editedRecord = transactions.find(
        (transaction) => String(transaction._id) === String(editingRecordId),
      );

      // Send isEdit only when the existing record is already marked
      const editFlag = editedRecord ? { isEdit: true } : {};

      // AMOUNTS
      const originalAmount = Number(values.amount || 0);
      const commission = Number(values.comission || 0);
      const exchangedAmount = Number(values.finalAmount || 0);

      // UPDATED CUSTOMER INFORMATION
      const updatedFullname = String(values.fullname || "").trim();
      const updatedAccountNo = String(values.accountNo ?? "").trim();

      if (!updatedFullname || !updatedAccountNo) {
        toast.error("Full name and account number are required!");
        return;
      }
      // BUILD FORM DATA
      const buildFormData = (data) => {
        const fd = new FormData();

        Object.entries(data).forEach(([key, value]) => {
          if (
            !["image", "signature", "documents", "exchangeRate"].includes(key)
          ) {
            fd.append(key, value ?? "");
          }
        });

        if (scannedDoc) {
          fd.append("documents", scannedDoc);
        }
        if (capturedImage) {
          fd.append("image", capturedImage);
        }

        if (signatureImage) {
          fd.append("signature", signatureImage);
        }

        fd.append(
          "exchangeRate",
          data.exchangeRate ?? values.exchangeRate ?? 1,
        );

        return fd;
      };

      // ==========================================
      // PASSED TRANSACTION — SUBMIT EDIT REQUEST
      // DO NOT UPDATE LIVE RECORDS
      // ==========================================
      if (String(editedRecord?.isPass) === "true") {
        let proposedTransactions = [];

        if (
          values.transaction !== "transfer" &&
          values.transaction !== "exchange"
        ) {
          proposedTransactions = [
            {
              ...values,
              fullname: updatedFullname,
              accountNo: updatedAccountNo,
              user: myUser,
              branch: myBranch,
              amount: exchangedAmount,
              finalAmount: exchangedAmount,
              currency: exdCurrency,
              vaultAmount: Math.max(0, originalAmount - commission),
            },
          ];
        } else {
          const debitPayload = {
            ...values,
            user: myUser,
            branch: myBranch,
            transactionType: "debit",
            transaction: values.transaction,
            amount: originalAmount,
            finalAmount: originalAmount,
            currency: selectedCurrency,
            to: toAccount?.accountNo,
            toFullname: toAccount?.fullname,
            fromCurrency: selectedCurrency,
            toCurrency: selectedToCurrency,
            comission: 0,
          };

          const creditTransferNo =
            values.transaction === "transfer"
              ? values.transferNo2?.trim() || values.transferNo
              : values.transferNo;

          const creditPayload = {
            ...values,
            user: myUser,
            branch: myBranch,
            transactionType: "credit",
            transaction: values.transaction,
            accountNo: toAccount?.accountNo,
            fullname: toAccount?.fullname,
            toFullname: toAccount?.fullname,
            transferNo: creditTransferNo,
            amount: exchangedAmount,
            finalAmount: exchangedAmount,
            to: toAccount?.accountNo,
            currency: values.exdcurrency,
            fromCurrency: values.currency,
            toCurrency: values.tocurrency,
            comission: 0,
          };

          proposedTransactions = [debitPayload, creditPayload];
        }

        const proposedCommission = {
          fullname: updatedFullname,
          accountNo: Number(updatedAccountNo),
          user: myUser,
          branch: myBranch,
          currency: selectedCurrency,
          credit: commission,
          debit: 0,
          transactionId: trId,
          transactionNo: values.transactionNo,
          transactionType: values.transaction,
          transferNo: values.transferNo,
          details:
            `Service fee for ${values.transaction} ` +
            `${trId} by ${updatedFullname}`,
        };

        let proposedVault = null;

        if (
          values.transaction !== "transfer" &&
          values.transaction !== "exchange"
        ) {
          const vaultAmount = originalAmount;

          proposedVault = {
            fullname: updatedFullname,
            accountNo: updatedAccountNo,
            user: myUser,
            branch: myBranch,
            currency: selectedCurrency,
            exchangeRate: values.exchangeRate ?? rate ?? 1,
            credit: values.transactionType === "credit" ? 0 : vaultAmount,
            debit: values.transactionType === "debit" ? vaultAmount : 0,
            transactionId: trId,
            transactionNo: values.transactionNo,
            transactionType: values.transaction,
            transferNo: values.transferNo,
            details: values.details || `Updated amount for ${trId}`,
          };
        }

        const requestData = new FormData();

        requestData.append(
          "proposedTransactions",
          JSON.stringify(proposedTransactions),
        );

        requestData.append(
          "proposedCommission",
          JSON.stringify(proposedCommission),
        );

        requestData.append("proposedVault", JSON.stringify(proposedVault));

        if (scannedDoc) {
          requestData.append("documents", scannedDoc);
        }

        if (capturedImage) {
          requestData.append("image", capturedImage);
        }

        if (signatureImage) {
          requestData.append("signature", signatureImage);
        }

        await http().post(`/api/transaction/edit-request/${trId}`, requestData);

        mutate("/api/transaction/read");

        toast.success("Edit request submitted to Power successfully!");

        form.resetFields();
        setCapturedImage(null);
        setSignatureImage(null);
        setScannedDoc(null);
        setExdCurrency("");

        setEditTag("");
        setEdit(false);

        return;
      }

      // NORMAL TRANSACTION — EXISTING LOGIC UNCHANGED
      if (
        values.transaction !== "transfer" &&
        values.transaction !== "exchange"
      ) {
        const payload = {
          ...values,
          ...editFlag,
          fullname: updatedFullname,
          accountNo: updatedAccountNo,
          user: myUser,
          branch: myBranch,
          // amount: normalFinalAmount,
          // finalAmount: normalFinalAmount,
          amount: exchangedAmount,
          finalAmount: exchangedAmount,
          currency: exdCurrency,
          vaultAmount: Math.max(0, originalAmount - commission),
        };

        const formData = buildFormData(payload);

        await http().put(`/api/transaction/update/${trId}`, formData);
      } else {
        // DEBIT
        const debitPayload = {
          ...values,
          ...editFlag,
          user: myUser,
          branch: myBranch,
          transactionType: "debit",
          transaction: values.transaction,
          amount: originalAmount,
          finalAmount: originalAmount,
          currency: selectedCurrency,
          to: toAccount?.accountNo,
          toFullname: toAccount?.fullname,
          fromCurrency: selectedCurrency,
          toCurrency: selectedToCurrency,
          comission: 0,
        };

        const debitFormData = buildFormData(debitPayload);

        await http().put(`/api/transaction/update/${trId}`, debitFormData);

        // CREDIT
        // Use Transfer No2 only for transfers.
        // Exchanges keep their original Transfer No behavior.
        const creditTransferNo =
          values.transaction === "transfer"
            ? values.transferNo2?.trim() || values.transferNo
            : values.transferNo;

        const creditPayload = {
          ...values,
          ...editFlag,
          user: myUser,
          branch: myBranch,
          transactionType: "credit",
          transaction: values.transaction,
          accountNo: toAccount?.accountNo,
          fullname: toAccount?.fullname,
          toFullname: toAccount?.fullname,
          transferNo: creditTransferNo,
          amount: exchangedAmount,
          finalAmount: exchangedAmount,
          to: toAccount?.accountNo,
          currency: values.exdcurrency,
          fromCurrency: values.currency,
          toCurrency: values.tocurrency,
          comission: 0,
        };

        const creditFormData = buildFormData(creditPayload);

        await http().put(`/api/transaction/update/${trId}`, creditFormData);

        console.log("========== CREDIT UPDATE SENT ==========");
      }

      // UPDATE COMMISSION — EXISTING LOGIC UNCHANGED
      {
        // UPDATE COMMISSION
        const commissionData = {
          fullname: updatedFullname,
          accountNo: Number(updatedAccountNo),
          user: myUser,
          branch: myBranch,
          currency: selectedCurrency,
          credit: commission,
          debit: 0,
          transactionId: trId,
          transactionNo: values.transactionNo,
          transactionType: values.transaction,
          transferNo: values.transferNo,

          details:
            `Service fee for ${values.transaction} ` +
            `${trId} by ${updatedFullname}`,
        };

        await http().put(`/api/comission/update/${trId}`, commissionData);
      }

      // ==========================================
      // UPDATE VAULT RECORDS
      // NORMAL TRANSACTIONS ONLY
      // ==========================================

      if (
        values.transaction !== "transfer" &&
        values.transaction !== "exchange"
      ) {
        const vaultCreditAmt = Math.max(0, originalAmount);
        const vaultDebitAmt = Math.max(0, originalAmount - commission);

        const vaultData = {
          fullname: updatedFullname,
          accountNo: updatedAccountNo,
          user: myUser,
          branch: myBranch,
          currency: selectedCurrency,
          exchangeRate: values.exchangeRate ?? rate ?? 1,

          credit: values.transactionType === "credit" ? vaultCreditAmt : 0,
          debit: values.transactionType === "debit" ? vaultDebitAmt : 0,

          transactionId: trId,
          transactionNo: values.transactionNo,
          transactionType: values.transaction,
          transferNo: values.transferNo,
          details: values.details || `Updated amount for ${trId}`,
        };
        await http().put(`/api/vault/update/${trId}`, vaultData);
      }

      // REFRESH TRANSACTIONS
      mutate("/api/transaction/read");
      toast.success("Transaction updated successfully!");
      form.resetFields();

      // RESET UPLOADED FILES AND IMAGES
      setCapturedImage(null);
      setSignatureImage(null);
      setScannedDoc(null);
      setExdCurrency("");
    } catch (err) {
      console.error("Update transaction error:", err);
      console.error("Backend error details:", err?.response?.data);
      console.error("HTTP status:", err?.response?.status);
      toast.error("Failed to update transaction!");
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }

    setEditTag(" ");
    setEdit(false);
  };

  const onDelete = async (transactionId) => {
    try {
      // Delete transaction
      await httpReq.delete(`/api/transaction/delete/${transactionId}`);

      // Delete commission (if it exists)
      await httpReq.delete(`/api/comission/delete/${transactionId}`);
      await httpReq.delete(`/api/vault/delete/${transactionId}`);
      mutate("/api/transaction/read");

      toast.success("Transaction deleted successfully!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete transaction!");
    }
  };

  // data sourse
  const filterData = (data) => {
    let filtered = [...data];

    //filter data
    if (searchText) {
      const keyword = searchText.toLowerCase().trim();

      filtered = filtered.filter((row) =>
        Object.values(row).some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(keyword),
        ),
      );
    }

    // From Date
    if (fromDate) {
      filtered = filtered.filter(
        (row) => !dayjs(row.createdAt).isBefore(fromDate, "day"),
      );
    }

    // To Date
    if (toDate) {
      filtered = filtered.filter(
        (row) => !dayjs(row.createdAt).isAfter(toDate, "day"),
      );
    }

    return filtered;
  };

  // Filtered Transactions for Pagination
  const filteredTransactions = filterData(datasource || []);
  const filteredTransfers = filterData(datasourceTransfer || []);
  const filteredExchanges = filterData(datasourceExchange || []);

  // TRANSACTION HISTORY - GET CURRENT FILTERED DATA
  const getHistoryData = (tabKey = activeHistoryTab) => {
    let source = [];

    if (tabKey === "1") {
      source = datasource || [];
    } else if (tabKey === "2") {
      source = datasourceTransfer || [];
    } else if (tabKey === "3") {
      source = datasourceExchange || [];
    }

    return filterData(source);
  };

  // PRINT TRANSACTION HISTORY
  const printTransactionHistory = () => {
    const rows = getHistoryData();

    if (!rows.length) {
      message.warning("No transactions found to print.");
      return;
    }

    const tabNames = {
      1: "Transactions",
      2: "Transfers",
      3: "Exchanges",
    };

    const reportType = tabNames[activeHistoryTab] || "Transactions";

    // myBrand is already the FIRST branding record
    const companyName = myBrand?.companyName || "Money Services";
    const companyAddress = myBrand?.address || "";
    const companyMobile = myBrand?.mobile || "";
    const companyEmail = myBrand?.email || "";

    // Reuse the existing logo URL from the component
    const myLogo = logo || "";

    const formatAmount = (value) =>
      Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    const rowsHTML = rows
      .map((record, index) => {
        const amount = Number(record.amount || 0);

        const credit =
          record.transactionType === "credit" ? formatAmount(amount) : "0.00";

        const debit =
          record.transactionType === "debit" ? formatAmount(amount) : "0.00";

        return `
        <tr>
          <td>${index + 1}</td>
          <td>${record.accountNo || ""}</td>
          <td>
            ${
              record.createdAt
                ? dayjs(record.createdAt).format("DD-MM-YYYY")
                : ""
            }
          </td>
          <td>${record.fullname || ""}</td>
          <td>${record.transactionId || ""}</td>
          <td>${record.transactionNo || ""}</td>
          <td>${record.details || ""}</td>
          <td>${record.exchangeRate || ""}</td>
          <td>${record.currency || ""}</td>
          <td class="amount credit">${credit}</td>
          <td class="amount debit">${debit}</td>
        </tr>
      `;
      })
      .join("");

    const totalCredit = rows.reduce(
      (sum, row) =>
        row.transactionType === "credit" ? sum + Number(row.amount || 0) : sum,
      0,
    );

    const totalDebit = rows.reduce(
      (sum, row) =>
        row.transactionType === "debit" ? sum + Number(row.amount || 0) : sum,
      0,
    );

    const printWindow = window.open("", "_blank", "width=1400,height=900");

    if (!printWindow) {
      message.error("Please allow pop-ups to print the transaction history.");
      return;
    }

    printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${reportType} - Transaction History</title>

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            padding: 25px;
            font-family: Arial, Helvetica, sans-serif;
            color: #1e293b;
            background: white;
          }

          .container {
            width: 100%;
          }

          .header {
            text-align: center;
            border-bottom: 2px solid #1e293b;
            padding-bottom: 18px;
            margin-bottom: 20px;
          }

          .logo-wrap {
            display: flex;
            justify-content: center;
            align-items: center;
            margin-bottom: 12px;
          }

          .logo-wrap img {
            display: block;
            max-width: 160px;
            max-height: 90px;
            width: auto;
            height: auto;
            object-fit: contain;
          }

          .company {
            font-size: 24px;
            font-weight: bold;
            color: #113b8a;
            margin-bottom: 8px;
          }

          .contact {
            font-size: 12px;
            color: #64748b;
            line-height: 1.6;
          }

          .title {
            font-size: 20px;
            font-weight: bold;
            margin-top: 15px;
            color: #0f172a;
          }

          .period {
            font-size: 12px;
            color: #64748b;
            margin-top: 5px;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
            font-size: 10px;
          }

          th {
            background: #1e3a8a;
            color: white;
            padding: 8px 6px;
            border: 1px solid #cbd5e1;
            text-align: left;
            white-space: nowrap;
          }

          td {
            padding: 7px 6px;
            border: 1px solid #cbd5e1;
            vertical-align: top;
          }

          tr:nth-child(even) {
            background: #f8fafc;
          }

          .amount {
            text-align: right;
            font-weight: 600;
          }

          .footer {
            margin-top: 25px;
            padding-top: 10px;
            border-top: 1px solid #e2e8f0;
            text-align: center;
            font-size: 10px;
            color: #94a3b8;
          }

          @media print {
            @page {
              margin: 5mm;
            }

            body {
              margin: 0 !important;
              padding: 5mm !important;
            }

            .container {
              width: 100% !important;
              max-width: 100% !important;
              margin: 0 !important;
              padding: 0 !important;
            }

            table {
              width: 100% !important;
              margin-top: 8px !important;
            }

            thead {
              display: table-header-group;
            }

            tbody {
              display: table-row-group;
            }

            tr {
              page-break-inside: avoid;
              break-inside: avoid;
            }
          }
        </style>
      </head>

      <body>
        <div class="container">

          <div class="header">

            ${
              myLogo
                ? `
                  <div class="logo-wrap">
                    <img
                      src="${myLogo}"
                      alt="Company Logo"
                    />
                  </div>
                `
                : ""
            }

            <div class="company">
              ${companyName}
            </div>

            <div class="contact">
              ${companyAddress}
              ${companyMobile ? ` | ${companyMobile}` : ""}
              ${companyEmail ? ` | ${companyEmail}` : ""}
            </div>

            <div class="title">
              ${reportType} Transaction History
            </div>

            <div class="period">
              ${
                fromDate || toDate
                  ? `${
                      fromDate
                        ? dayjs(fromDate).format("DD-MM-YYYY")
                        : "Beginning"
                    } - ${
                      toDate ? dayjs(toDate).format("DD-MM-YYYY") : "Present"
                    }`
                  : "All Dates"
              }
            </div>

          </div>

          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Account No</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Transaction ID</th>
                <th>Transaction No</th>
                <th>Details</th>
                <th>Ex-Rate</th>
                <th>Currency</th>
                <th>Credit</th>
                <th>Debit</th>
              </tr>
            </thead>

            <tbody>
              ${rowsHTML}
            </tbody>
          </table>

          <div class="footer">
            Generated on ${dayjs().format("DD-MM-YYYY HH:mm")}
            | ${rows.length} record(s)
          </div>

        </div>

        <script>
          window.onload = async function () {
            const images = Array.from(document.images);

            await Promise.all(
              images.map((img) => {
                if (img.complete) {
                  return Promise.resolve();
                }

                return new Promise((resolve) => {
                  img.onload = resolve;
                  img.onerror = resolve;
                });
              })
            );

            window.focus();
            window.print();
          };
        </script>

      </body>
    </html>
  `);

    printWindow.document.close();
  };

  // EXPORT TRANSACTION HISTORY TO EXCEL
  const exportTransactionHistoryToExcel = () => {
    const rows = getHistoryData();

    if (!rows.length) {
      message.warning("No transactions found to export.");
      return;
    }

    const tabNames = {
      1: "Transactions",
      2: "Transfers",
      3: "Exchanges",
    };

    const reportType = tabNames[activeHistoryTab] || "Transactions";

    const companyName = myBrand?.companyName || "Money Services";
    const companyAddress = myBrand?.address || "";
    const companyMobile = myBrand?.mobile || "";
    const companyEmail = myBrand?.email || "";

    const worksheetData = [
      [companyName],
      [[companyEmail, companyMobile].filter(Boolean).join(" | ")],
      [companyAddress],
      [],
      [`${reportType.toUpperCase()} TRANSACTION HISTORY`],
      [],
      [
        "Report Type:",
        reportType,
        "",
        "From",
        fromDate ? dayjs(fromDate).format("DD-MM-YYYY") : "Beginning",
        "",
        "To",
        toDate ? dayjs(toDate).format("DD-MM-YYYY") : "Present",
      ],
      [],
      [
        "S/N",
        "Date & Time",
        "Account No.",
        "Name",
        "Transaction No.",
        "Transfer No.",
        "Transaction ID",
        "Exchange Rate",
        "Currency",
        "Status",
        "Details",
        "Credit",
        "Debit",
      ],

      ...rows.map((record, index) => {
        const amount = Number(record.amount || 0);
        const type = String(record.transactionType || "").toLowerCase();

        const credit = type === "credit" ? amount : 0;
        const debit = type === "debit" ? amount : 0;

        return [
          index + 1,
          record.createdAt
            ? dayjs(record.createdAt).format("DD-MM-YYYY HH:mm")
            : "",
          record.accountNo || "",
          record.fullname || "",
          record.transactionNo || "",
          record.transferNo || "",
          record.transactionId || "",
          Number(record.exchangeRate || 0),
          record.currency || "",
          record.status || (record.isPass === "true" ? "Passed" : "Pending"),
          record.details || "",
          credit,
          debit,
        ];
      }),
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    // Merge company header rows
    worksheet["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 15 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 15 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 15 } },
      { s: { r: 4, c: 0 }, e: { r: 4, c: 15 } },
    ];

    worksheet["!cols"] = [
      { wch: 8 }, // S/N
      { wch: 20 }, // Date & Time
      { wch: 18 }, // Account No.
      { wch: 24 }, // Name
      { wch: 20 }, // Transaction No.
      { wch: 20 }, // Transfer No.
      { wch: 20 }, // Transaction ID
      { wch: 18 }, // Transaction Type
      { wch: 20 }, // From Account No.
      { wch: 15 }, // Exchange Rate
      { wch: 12 }, // Currency
      { wch: 16 }, // Amount
      { wch: 14 }, // Status
      { wch: 30 }, // Details
      { wch: 16 }, // Credit
      { wch: 16 }, // Debit
    ];

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      reportType.substring(0, 31),
    );

    const fileDate = dayjs().format("YYYY-MM-DD_HH-mm");

    XLSX.writeFile(
      workbook,
      `Transaction_History_${reportType}_${fileDate}.xlsx`,
    );
  };

  const columns = [
    {
      title: "S/N",
      key: "serial",
      width: 65,
      align: "center",
      render: (_, __, index) => (historyPage - 1) * 10 + index + 1,
    },
    {
      title: "Date & Time",
      dataIndex: "createdAt",
      width: 100,
      render: (value) => (value ? dayjs(value).format("DD-MM-YYYY ") : "—"),
    },
    {
      title: "Account No.",
      dataIndex: "accountNo",
      width: 130,
      render: (value) => value || "—",
    },
    {
      title: "Name",
      dataIndex: "fullname",
      width: 180,
      render: (value) => value || "—",
    },
    {
      title: "Currency",
      dataIndex: "currency",
      width: 90,
      render: (value) => value || 1,
    },
    {
      title: "Credit",
      dataIndex: "amount",
      width: 140,
      align: "left",
      render: (value, record) =>
        record.transactionType === "credit"
          ? Number(value || 0).toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
          : "0.00",
    },
    {
      title: "Debit",
      dataIndex: "amount",
      width: 140,
      align: "left",
      render: (value, record) =>
        record.transactionType === "debit" ? (
          <span style={{ color: "red", fontWeight: 600 }}>
            {Number(value || 0).toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        ) : (
          <span style={{ color: "red", fontWeight: 600 }}>0.00</span>
        ),
    },
    {
      title: "Transaction ID",
      dataIndex: "transactionId",
      width: 120,
      render: (value) => value || "—",
    },

    {
      title: "Exc-Rate",
      dataIndex: "exchangeRate",
      width: 80,
      align: "left",
      render: (value) =>
        value !== undefined && value !== null && value !== ""
          ? Number(value).toLocaleString(undefined, {
              maximumFractionDigits: 6,
            })
          : "—",
    },
    {
      title: "TRX No.",
      dataIndex: "transactionNo",
      width: 110,
      render: (value) => value || "",
    },
    {
      title: "TRNFR No.",
      dataIndex: "transferNo",
      width: 110,
      render: (value) => value || "",
    },

    {
      title: "Details",
      dataIndex: "details",
      width: 200,
      ellipsis: true,
      render: (value) => value || "",
    },

    {
      title: "Photo",
      dataIndex: "image",
      width: 70,
      render: (_, record) => (
        <Avatar
          src={
            record.imageUrl ||
            (record.image
              ? `${API_URL}/uploads/transactions/${record.image.split("/").pop()}`
              : undefined)
          }
          alt="image"
          style={{ width: 28, height: 28, fontSize: 12 }}
        >
          {!record.image && record.fullname?.charAt(0)}
        </Avatar>
      ),
    },
    {
      title: "Document",
      key: "document",
      width: 85,
      align: "center",
      render: (_, record) => {
        const documentUrl = record.documentsUrl;

        return documentUrl ? (
          <a
            href={documentUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Download transaction document"
            className="!text-blue-600 hover:!text-blue-800"
          >
            <DownloadOutlined className="!text-lg !cursor-pointer" />
          </a>
        ) : (
          <DownloadOutlined
            className="!text-lg !text-gray-300 !cursor-not-allowed"
            title="No document uploaded"
          />
        );
      },
    },
    {
      title: "Print/Send",
      key: "actions",
      fixed: "right",
      width: 95,
      render: (_, record) => {
        const disabled = shouldDisable(record);

        return (
          <Space size={12}>
            <PrinterOutlined
              onClick={async () => {
                if (disabled) return;

                const printWindow = window.open(
                  "",
                  "_blank",
                  "width=900,height=750",
                );

                if (!printWindow) {
                  toast.error("Please allow pop-ups to print the receipt.");
                  return;
                }

                await printRecord(record, printWindow);
              }}
            />
            <MessageOutlined
              onClick={() => !disabled && sendToWhatsApp(record)}
              className={`!text-lg ${
                disabled
                  ? "!text-gray-300 !cursor-not-allowed"
                  : "!text-green-600 !cursor-pointer"
              }`}
            />
          </Space>
        );
      },
    },
    {
      title: "Edit",
      key: "edit",
      fixed: "right",
      width: 65,
      render: (_, record) => {
        const disabled = shouldDisable(record);

        return (
          <EditOutlined
            onClick={() => {
              if (disabled) return;
              handleEdit(record);
            }}
            className={`!text-xl ${
              disabled
                ? "!text-gray-300 !cursor-not-allowed"
                : "!text-blue-600 !cursor-pointer"
            }`}
          />
        );
      },
    },
    {
      title: "Pass",
      key: "isPassed",
      fixed: "right",
      width: 65,
      render: (_, record) => {
        const disabled =
          record.isPass === true ||
          record.isPass === "true" ||
          shouldDisable(record);

        if (disabled) {
          return (
            <CheckOutlined className="!text-xl !text-gray-300 !cursor-not-allowed" />
          );
        }

        return (
          <Popconfirm
            title="Are you sure you want to pass this transaction?"
            onConfirm={() => handleIspassed(record.transactionId)}
          >
            <CheckOutlined className="!text-xl !text-green-600 !cursor-pointer" />
          </Popconfirm>
        );
      },
    },
    {
      title: "Delete",
      key: "delete",
      fixed: "right",
      width: 70,
      render: (_, record) => {
        const disabled = shouldDisable(record);

        if (disabled) {
          return (
            <DeleteOutlined className="!text-xl !text-gray-300 !cursor-not-allowed" />
          );
        }

        return (
          <Popconfirm
            title="Are you sure you want to delete this transaction?"
            onConfirm={() => onDelete(record.transactionId)}
          >
            <DeleteOutlined className="!text-xl !text-rose-600 !cursor-pointer" />
          </Popconfirm>
        );
      },
    },
  ];

  const handleCalculate = () => {
    const nextDirection = !calc;

    setCalc(nextDirection);

    const currentAmount = Number(form.getFieldValue("amount") || 0);
    const currentRate = Number(form.getFieldValue("exchangeRate") || 0);

    if (currentAmount <= 0 || currentRate <= 0) return;

    calculateExchangedAmount(currentAmount, currentRate, nextDirection);
  };

  // Currency for edit
  useEffect(() => {
    if (edit) return;

    setRate(1);
    form.setFieldValue("exchangeRate", 1);
  }, [selectedCurrency, selectedToCurrency, edit]);

  // sameGroup for disabling credit record in transfer table
  const allTransactions = [
    ...(datasourceTransfer || []),
    ...(datasourceExchange || []),
  ];
  const shouldDisable = (record) => {
    const sameGroup = allTransactions.filter(
      (item) =>
        item.transactionId?.toString() === record.transactionId?.toString(),
    );

    return sameGroup.length === 2 && record.transactionType === "credit";
  };

  // reset fields
  const resetFields = () => {
    // Reset Ant Design form
    form.resetFields();

    // Reset edit mode
    setEdit(false);
    setTrId(null);

    // Reset currencies
    setSelectedCurrency("");
    setSelectedToCurrency("");

    // Reset transaction state
    setTransactionType("");
    setAmount(0);
    setRate(0);

    // Reset destination account
    setToAccount({
      accountNo: "",
      fullname: "",
    });

    // Reset commission
    setCommissionFee(0);

    // Reset edit tag
    setEditTag("");

    // Reset other form-related states
    setAmountAfterCommission(0);
    setConvertedAmount(0);

    // Reset uploaded files
    setCapturedImage(null);
    setSignatureImage(null);
    setScannedDoc(null);

    // Reset editing record
    setEditingRecordId(null);

    // Refresh transaction data
    dispatch(fetchTransaction());
  };
  // send to Whatsapp
  const sendToWhatsApp = (record) => {
    const customer = users.find(
      (user) => String(user.accountNo) === String(record.accountNo),
    );

    if (!customer?.mobile) {
      toast.error("Customer mobile number not found!");
      return;
    }

    // Remove spaces, brackets, dashes, etc.
    let phone = String(customer.mobile).replace(/\D/g, "");

    // If your database stores US numbers as 10 digits
    if (phone.length === 10) {
      phone = `1${phone}`;
    }

    const message = `
Transaction Receipt

Customer: ${record.fullname || customer.fullname}
Account No: ${record.accountNo}
Transaction No: ${record.transactionNo || ""}
Transaction ID: ${record.transactionId || ""}
Date: ${record.createdAt ? dayjs(record.createdAt).format("DD-MM-YYYY HH:mm") : ""}

Transaction: ${record.transaction || ""}
Type: ${record.transactionType || ""}
Currency: ${record.currency || ""}
Amount: ${Number(record.amount || 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}

Details: ${record.details || ""}
`;

    const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(
      message,
    )}`;

    window.open(whatsappUrl, "_blank");
  };

  const handleAmountChange = (value) => {
    const enteredAmount = Number(value || 0);

    setAmount(enteredAmount);

    if (enteredAmount <= 0) return;

    const currentRate = Number(form.getFieldValue("exchangeRate") || 0);

    calculateExchangedAmount(enteredAmount, currentRate, calc);
  };

  const handleAmountBlur = () => {
    // Always sync React state with the latest form value
    const enteredAmount = Number(form.getFieldValue("amount") || 0);

    setAmount(enteredAmount);

    if (enteredAmount <= 0) return;

    if (!["transfer", "exchange"].includes(transactionType)) {
      return;
    }

    const customerCurrency = customerCurrencies.find(
      (item) => item.currency === selectedCurrency,
    );

    if (!customerCurrency) return;

    const availableBalance = Number(customerCurrency.balance || 0);

    if (enteredAmount <= availableBalance) return;

    const actionName = transactionType === "exchange" ? "exchange" : "transfer";

    Modal.confirm({
      title: "Insufficient Balance",
      content: (
        <div className="py-2">
          <p className="text-sm text-slate-600">
            The {actionName} amount exceeds the customer's available balance.
          </p>
        </div>
      ),
    });
  };

  // Curency Validation
  const handleCurrencyChange = (val) => {
    // Customer has NO currencies at all
    // → allow currency selection without alert
    if (!customerCurrencies || customerCurrencies.length === 0) {
      setSelectedCurrency(val);

      form.setFieldsValue({
        currency: val,
      });

      return;
    }

    // Customer has currencies → check whether selected currency exists
    const customerCurrency = customerCurrencies.find(
      (item) => item.currency === val,
    );

    // Selected currency is available
    if (customerCurrency) {
      setSelectedCurrency(val);

      form.setFieldsValue({
        currency: val,
      });

      return;
    }

    // Customer has currencies, but NOT the selected currency
    Modal.confirm({
      title: "Currency Not Available",
      content: (
        <div className="py-2">
          <p className="m-0 text-sm text-slate-600">
            This customer does not have a balance in{" "}
            <strong className="text-slate-800">{val}</strong>.
          </p>

          <p className="mt-2 mb-0 text-sm text-slate-500">
            Do you want to continue anyway?
          </p>
        </div>
      ),
      width: 380,
      okText: "Continue",
      cancelText: "Cancel",

      onOk: () => {
        setSelectedCurrency(val);

        form.setFieldsValue({
          currency: val,
          // exdcurrency: val,
        });
      },

      onCancel: () => {
        // Restore previous currency
        form.setFieldsValue({
          currency: selectedCurrency || undefined,
        });
      },
    });
  };

  const handleExdCurrencyChange = (val) => {
    // set selected exd currency
    setExdCurrency(val);
  };
  return (
    <HomeLayout>
      <div className="bg-white p-1 md:p-4">
        {/* Account Selection */}
        <div className="mb-3 overflow-hidden rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
            <div className="h-full min-h-[170px] flex-1 flex w-full flex-col items-center  gap-3 rounded-lg border border-dotted border-slate-200 px-3 py-4 mt-3 sm:flex-row sm:gap-6 sm:px-5 sm:py-5">
              {/* Left - Account Header */}
              <div className="flex shrink-0 items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-100 shadow-sm ">
                  <Button
                    type="primary"
                    size="large"
                    icon={<BankOutlined />}
                    className="
                          !flex !h-11 !w-12 !items-center !justify-center
                          !rounded-xl
                          !border !border-blue-400
                          !bg-gradient-to-b !from-sky-400 !via-blue-600 !to-blue-800
                          !text-white
                          !shadow-[0_5px_0_#1e3a8a,0_8px_15px_rgba(37,99,235,0.35)]
                          hover:!from-sky-300 hover:!via-blue-500 hover:!to-blue-700
                          hover:!shadow-[0_6px_0_#1e3a8a,0_10px_20px_rgba(37,99,235,0.4)]
                          active:!translate-y-1
                          active:!shadow-[0_1px_0_#1e3a8a,0_3px_6px_rgba(37,99,235,0.3)]
                          !transition-all !duration-200
                          [&_.anticon]:!text-xl
                        "
                    onClick={() => setOpenBalanceModal(true)}
                  />
                </div>

                <div className="leading-tight">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-blue-500">
                    Transaction
                  </p>
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-800">
                    Customer Account
                  </h2>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Select an account to view balances
                  </p>
                </div>
              </div>

              {/* Search - Account Selector */}
              <div className="w-full xl:max-w-[380px]">
                <Select
                  allowClear
                  size="large"
                  placeholder="Search customer account..."
                  options={accountOptions}
                  className="w-full account-select"
                  value={selectedAccount ?? undefined}
                  showSearch={{
                    optionFilterProp: "label",
                  }}
                  onChange={(value) => {
                    setSelectedAccount(value ?? null);
                  }}
                  classNames={{
                    popup: {
                      root: `
          [&_.ant-select-item-option-selected]:!bg-blue-100
          [&_.ant-select-item-option-active]:!bg-blue-50
          [&_.ant-select-item-option-selected]:!text-blue-900
        `,
                    },
                  }}
                  styles={{
                    popup: {
                      root: {
                        borderRadius: 12,
                        overflow: "hidden",
                      },
                    },
                  }}
                />
              </div>
            </div>

            {/* Customer Account Card */}
            {selectedCustomers.map((c) => (
              <div
                key={c._id || c.accountNo}
                className="mt-4  rounded-sm border border-slate-200 bg-white p-4 shadow-[0_4px_18px_rgba(15,23,42,0.06)] sm:p-5  ml-auto mt-4 w-full max-w-4xl"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
                  {/* Customer Profile */}
                  <div className="flex min-w-0 items-center gap-4 lg:w-[280px] lg:shrink-0">
                    <Avatar
                      size={75}
                      src={
                        c.profileUrl ||
                        (c.profile?.startsWith("http")
                          ? c.profile
                          : c.profile
                            ? `${API_URL}${c.profile}`
                            : undefined)
                      }
                      className="!shrink-0 !rounded-none !border-2 !border-slate-100 !bg-blue-50 !text-2xl !font-bold !text-blue-700 [&_.ant-avatar-string]:!leading-[64px]"
                    >
                      {(c.fullname || "C").charAt(0).toUpperCase()}
                    </Avatar>

                    <div className="min-w-0">
                      <p className="mb-1 text-[12px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        NAME | نام
                      </p>

                      <h3
                        className="break-words text-base font-bold leading-snug text-slate-800 sm:text-lg"
                        title={c.fullname}
                      >
                        {c.fullname}
                      </h3>

                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-3 py-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-blue-500">
                          Acc No | شماره حساب
                        </span>
                        <span className="text-xs font-bold text-blue-800">
                          #{c.accountNo}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Currency Balances */}
                  <div className="min-w-0 flex-1 lg:border-l lg:border-slate-100 lg:pl-5">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                        Account Balances | بيلانس حسابات
                      </p>
                      <span className="text-[11px] font-medium text-slate-400">
                        {Object.keys(c.balances || {}).length} Currencies |
                        اسعار
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {Object.entries(c.balances || {}).map(
                        ([currency, balance]) => {
                          const isNegative = Number(balance) < 0;
                          const isSelected = selectedCurrency === currency;

                          return (
                            <button
                              key={currency}
                              type="button"
                              onClick={() => {
                                setSelectedCurrency(currency);
                                form.setFieldsValue({ currency });
                              }}
                              className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-sm border px-4 py-2.5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm ${
                                isSelected
                                  ? "border-blue-400 bg-blue-50 ring-2 ring-blue-100"
                                  : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white"
                              }`}
                            >
                              <span
                                className={`text-sm font-bold tracking-wide ${
                                  isSelected
                                    ? "text-blue-800"
                                    : "text-slate-600"
                                }`}
                              >
                                {currency}
                              </span>

                              <span
                                className={`whitespace-nowrap text-sm font-bold tabular-nums sm:text-base ${
                                  isNegative
                                    ? "text-red-600"
                                    : "text-emerald-700"
                                }`}
                              >
                                {Number(balance).toLocaleString(undefined, {
                                  minimumFractionDigits: 0,
                                  maximumFractionDigits: 0,
                                })}
                              </span>
                            </button>
                          );
                        },
                      )}

                      {Object.keys(c.balances || {}).length === 0 && (
                        <p className="col-span-full rounded-sm border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-sm text-slate-400">
                          No currency balances available
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Balance Modal */}

                <Modal
                  open={openBalanceModal}
                  onCancel={() => setOpenBalanceModal(false)}
                  footer={null}
                  centered
                  width={650}
                  title={null}
                  styles={{
                    body: { padding: "8px" },
                  }}
                >
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white  w-full">
                    {/* Header */}
                    <div className="flex w-full flex-col items-center justify-center gap-1 border-b border-slate-100 bg-gradient-to-r from-blue-50 to-white px-4 py-4 text-center sm:px-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 sm:text-xs">
                        Customer Account Balance
                        <span className="mx-2 text-slate-300">|</span>
                        بيلانس حساب مشتري
                      </p>

                      <h2 className="text-lg font-extrabold tracking-tight text-slate-800 sm:text-xl">
                        Account Summary
                        <span className="mx-2 font-medium text-slate-300">
                          |
                        </span>
                        خلاصه حساب
                      </h2>
                    </div>

                    {/* Customer Information */}
                    <div className="flex items-center gap-4 border-b border-slate-100 p-5">
                      <Avatar
                        shape="square"
                        size={90}
                        src={
                          c.profileUrl ||
                          (c.profile?.startsWith("http")
                            ? c.profile
                            : c.profile
                              ? `${API_URL}${c.profile}`
                              : undefined)
                        }
                        className="!rounded-sm !border !border-slate-200 !bg-blue-50 !text-2xl !font-bold !text-blue-700"
                      >
                        {(c.fullname || "C").charAt().toUpperCase()}
                      </Avatar>

                      <div className="min-w-0">
                        <h3 className="mt-1 break-words text-lg font-bold text-slate-800">
                          {c.fullname}
                        </h3>
                        <span className="mt-2 inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                          Account No. | شماره حساب: #{c.accountNo}
                        </span>
                      </div>
                    </div>

                    {/* Balances */}
                    <div className="bg-white px-4 py-5 sm:px-6 sm:py-6">
                      {/* Balance Heading */}
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                            Account Balances
                          </h3>
                          <p className="mt-1 text-xs text-slate-400">
                            بیلانس حسابات
                          </p>
                        </div>

                        <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                          {Object.keys(c.balances || {}).length} Currencies
                        </span>
                      </div>

                      {/* Balance Cards */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {Object.entries(c.balances || {}).map(
                          ([currency, balance]) => {
                            const isNegative = Number(balance) < 0;

                            return (
                              <div
                                key={currency}
                                className={`relative flex min-h-[82px] items-center justify-between gap-3 overflow-hidden rounded-xl border px-4 py-4 transition-all duration-200 hover:shadow-md ${
                                  isNegative
                                    ? "border-red-100 bg-gradient-to-r from-red-50/80 to-white"
                                    : "border-emerald-100 bg-gradient-to-r from-emerald-50/80 to-white"
                                }`}
                              >
                                {/* Left Accent */}
                                <div
                                  className={`absolute left-0 top-0 h-full w-1 ${
                                    isNegative ? "bg-red-500" : "bg-emerald-500"
                                  }`}
                                />

                                <div className="min-w-0 pl-2">
                                  <p className="text-xs font-extrabold tracking-wider text-slate-500">
                                    {currency}
                                  </p>
                                  <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
                                    Account Balance
                                  </p>
                                </div>

                                <div className="text-right">
                                  <p
                                    className={`whitespace-nowrap text-base font-extrabold tabular-nums sm:text-lg ${
                                      isNegative
                                        ? "text-red-600"
                                        : "text-emerald-700"
                                    }`}
                                  >
                                    {Number(balance).toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                  </p>

                                  <span
                                    className={`mt-1 inline-block text-[10px] font-semibold ${
                                      isNegative
                                        ? "text-red-400"
                                        : "text-emerald-600"
                                    }`}
                                  >
                                    {isNegative
                                      ? "Negative Balance"
                                      : "Positive Balance"}
                                  </span>
                                </div>
                              </div>
                            );
                          },
                        )}
                      </div>

                      {/* Empty State */}
                      {Object.keys(c.balances || {}).length === 0 && (
                        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">
                          <p className="text-sm font-medium text-slate-500">
                            No account balances available
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="border-t border-slate-200 bg-slate-50 px-5 py-4 text-center">
                      <p className="text-xs font-medium tracking-wide text-slate-400">
                        CUSTOMER ACCOUNT BALANCE STATEMENT
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Customer Financial Summary
                      </p>
                    </div>
                  </div>
                </Modal>
              </div>
            ))}
          </div>
        </div>
        <div className=" p-3">
          {/* Form */}
          <div className="mx-auto max-w-[1450px] rounded-xl bg-white border border-zinc-300 shadow-lg p-5 !bg-slate-50 ">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-300 pb-3 mb-5 ">
              <div>
                <h2 className="text-xl font-bold text-blue-800">
                  New Transaction
                </h2>
                <p className="text-sm text-slate-500">
                  Customer & Transaction Details
                </p>
              </div>

              <Space>
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-gradient-to-b from-white to-slate-100 p-2 shadow-inner">
                  {/* CALCULATE */}
                  <Button
                    type="text"
                    title="Calculate"
                    onClick={handleCalculate}
                    className="group !flex !h-11 !w-11 !items-center !justify-center
                    !rounded-xl !border !border-blue-300
                    !bg-gradient-to-b !from-white !via-blue-50 !to-blue-200
                    !text-blue-700
                    !shadow-[0_4px_0_#93c5fd,0_6px_10px_rgba(37,99,235,0.20)]
                    transition-all duration-200
                    hover:!-translate-y-1 hover:!border-blue-400
                    hover:!from-blue-500 hover:!to-indigo-600 hover:!text-white
                    hover:!shadow-[0_6px_0_#3730a3,0_10px_18px_rgba(37,99,235,0.30)]
                    active:!translate-y-1 active:!shadow-none"
                  >
                    <SwapOutlined className="!text-xl transition-transform duration-300 group-hover:rotate-180" />
                  </Button>

                  {/* PRINT */}
                  <Button
                    type="text"
                    title="Print"
                    onClick={() => setOpen(true)}
                    className="group !flex !h-11 !w-11 !items-center !justify-center
                    !rounded-xl !border !border-emerald-300
                    !bg-gradient-to-b !from-white !via-emerald-50 !to-emerald-200
                    !text-emerald-700
                    !shadow-[0_4px_0_#6ee7b7,0_6px_10px_rgba(16,185,129,0.20)]
                    transition-all duration-200
                    hover:!-translate-y-1 hover:!border-emerald-400
                    hover:!from-emerald-500 hover:!to-teal-600 hover:!text-white
                    hover:!shadow-[0_6px_0_#0f766e,0_10px_18px_rgba(16,185,129,0.30)]
                    active:!translate-y-1 active:!shadow-none"
                  >
                    <PrinterOutlined className="!text-xl transition-transform duration-200 group-hover:scale-110" />
                  </Button>

                  {/* RESET */}
                  <Button
                    type="text"
                    title="Clear Transaction ID"
                    onClick={() => {
                      setEdit(false);
                      form.resetFields("");
                    }}
                    className="group !flex !h-11 !w-11 !items-center !justify-center
                      !rounded-xl !border !border-violet-300
                      !bg-gradient-to-b !from-white !via-violet-50 !to-violet-200
                      !text-violet-700
                      !shadow-[0_4px_0_#c4b5fd,0_6px_10px_rgba(139,92,246,0.20)]
                      transition-all duration-200
                      hover:!-translate-y-1 hover:!border-violet-400
                      hover:!from-violet-500 hover:!to-purple-600 hover:!text-white
                      hover:!shadow-[0_6px_0_#6d28d9,0_10px_18px_rgba(139,92,246,0.30)]
                      active:!translate-y-1 active:!shadow-none"
                  >
                    <ReloadOutlined className="!text-xl transition-transform duration-300 group-hover:rotate-180" />
                  </Button>
                </div>
              </Space>
            </div>

            {/* Customer */}
            <div className="mb-6">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
                Customer Information
              </h3>

              <Form
                form={form}
                layout="vertical"
                onFinish={edit ? onUpdate : onFinish}
                initialValues={{
                  transaction: "transaction",
                  comission: 0,
                  finalAmount: 0,
                  exchangeRate: 1,
                }}
                className="rounded-xl bg-white p-5"
              >
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-2 gap-x-1 gap-y-0 !bg-slate-50">
                  <Form.Item
                    size="small"
                    name="fullname"
                    label={
                      <span className="font-semibold text-slate-700 py-2">
                        Full Name
                      </span>
                    }
                    rules={[{ required: true, message: "Enter full name" }]}
                    className="xl:col-span-2"
                  >
                    <Input
                      placeholder="Full Name"
                      className="!rounded-sm !border-slate-300 hover:!border-blue-500 focus:!border-blue-500"
                    />
                  </Form.Item>
                  {/* Acc No */}
                  <Form.Item
                    name="accountNo"
                    label={
                      <span className="font-semibold text-slate-700 py-2">
                        Acc No
                      </span>
                    }
                    rules={[
                      { required: true, message: "Enter account number" },
                    ]}
                    className="xl:col-span-1"
                  >
                    <InputNumber
                      placeholder="Acc No"
                      className="!w-full !rounded-sm"
                    />
                  </Form.Item>

                  {/* Transaction */}
                  <Form.Item
                    name="transaction"
                    label={
                      <span className="font-semibold text-slate-700 py-2">
                        Transaction
                      </span>
                    }
                    rules={[{ required: true }]}
                    className="xl:col-span-1"
                  >
                    <Select
                      placeholder="Transaction"
                      onChange={(val) => {
                        setTransactionType(val);

                        if (val === "exchange" && selectedAccount) {
                          const customer = users.find(
                            (c) =>
                              String(c.accountNo) === String(selectedAccount),
                          );

                          if (customer) {
                            setToAccount({
                              accountNo: customer.accountNo,
                              fullname: customer.fullname,
                            });

                            setSelectedToCurrency(customer.currency);

                            form.setFieldsValue({
                              to: customer.accountNo,
                              tocurrency: customer.currency,
                            });
                          }
                        } else {
                          // Transaction and Transfer should always clear receiver fields
                          setToAccount({
                            accountNo: "",
                            fullname: "",
                          });

                          setSelectedToCurrency("");

                          form.setFieldsValue({
                            to: undefined,
                            tocurrency: undefined,
                          });
                        }
                      }}
                      classNames={{
                        popup: {
                          root: `
      
                          [&_.ant-select-item-option-active]:!bg-blue-300
                          [&_.ant-select-item-option-selected]:!text-slate-900
                        `,
                        },
                      }}
                    >
                      <Option value="transaction">Transaction</Option>
                      <Option value="transfer">Transfer</Option>
                      <Option value="exchange">Exchange</Option>
                    </Select>
                  </Form.Item>
                  {/* currency */}
                  <Form.Item
                    name="currency"
                    label={
                      <span className="font-semibold text-slate-700 py-2">
                        Currency
                      </span>
                    }
                    rules={[
                      {
                        required: true,
                        message: "Select currency",
                      },
                    ]}
                    className="xl:col-span-1"
                  >
                    <Select
                      placeholder="Select Currency"
                      onChange={handleCurrencyChange}
                      className="!rounded-sm"
                      classNames={{
                        popup: {
                          root: `
      
                          [&_.ant-select-item-option-active]:!bg-blue-300
                          [&_.ant-select-item-option-selected]:!text-slate-900
                        `,
                        },
                      }}
                    >
                      {currencies.map((c) => (
                        <Select.Option key={c.currency} value={c.currency}>
                          {c.currency}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>

                  {/* Amount */}
                  <Form.Item
                    name="amount"
                    label={
                      <span className="font-semibold text-slate-700 py-2">
                        Amount
                      </span>
                    }
                    rules={[{ required: true }]}
                    className="xl:col-span-1"
                  >
                    <InputNumber
                      placeholder="Amount"
                      className="!w-full !rounded-sm !font-semibold"
                      onChange={handleAmountChange}
                      onBlur={handleAmountBlur}
                      controls={false}
                      formatter={(value) =>
                        value !== undefined && value !== null && value !== ""
                          ? Number(value).toLocaleString("en-US")
                          : ""
                      }
                      parser={(value) => value?.replace(/,/g, "")}
                    />
                  </Form.Item>

                  {/* Transaction type */}
                  {transactionType === "transaction" && (
                    <Form.Item
                      name="transactionType"
                      label={
                        <span className="font-semibold text-slate-700 py-2">
                          Transaction Type
                        </span>
                      }
                      rules={[{ required: true }]}
                      className="xl:col-span-1"
                    >
                      <Select
                        placeholder="Transaction Type"
                        className="!rounded-sm"
                        classNames={{
                          popup: {
                            root: `
      
                          [&_.ant-select-item-option-active]:!bg-blue-300
                          [&_.ant-select-item-option-selected]:!text-slate-900
                        `,
                          },
                        }}
                      >
                        <Option value="credit">Credit</Option>
                        <Option value="debit">Debit</Option>
                      </Select>
                    </Form.Item>
                  )}

                  {/* to & tocur */}
                  {(transactionType === "transfer" ||
                    transactionType === "exchange") && (
                    <>
                      <div className="col-span-1">
                        <Form.Item
                          name="to"
                          label={
                            <span className="font-semibold text-slate-700 py-2">
                              To Account
                            </span>
                          }
                        >
                          <Select
                            showSearch
                            options={accountOptions}
                            placeholder="Select Account"
                            filterOption={(input, option) =>
                              option?.label
                                ?.toLowerCase()
                                .includes(input.toLowerCase())
                            }
                            onChange={(accountNo) => {
                              const customer = users.find(
                                (c) =>
                                  String(c.accountNo) === String(accountNo),
                              );

                              if (customer) {
                                setToAccount({
                                  accountNo: customer.accountNo,
                                  fullname: customer.fullname,
                                });

                                setSelectedToCurrency(customer.currency);

                                form.setFieldsValue({
                                  to: customer.accountNo,
                                  tocurrency: customer.currency,
                                });
                              }
                            }}
                            className="!rounded-sm"
                            classNames={{
                              popup: {
                                root: `
      
                          [&_.ant-select-item-option-active]:!bg-blue-300
                          [&_.ant-select-item-option-selected]:!text-slate-900
                        `,
                              },
                            }}
                          />
                        </Form.Item>
                      </div>

                      <div className="col-span-1">
                        <Form.Item
                          name="tocurrency"
                          label={
                            <span className="font-semibold text-slate-700 py-2">
                              To Currency
                            </span>
                          }
                          rules={[
                            {
                              required: true,
                              message: "Select currency",
                            },
                          ]}
                          className="!mb-0"
                        >
                          <Select
                            placeholder="Select currency"
                            onChange={(val) => setSelectedToCurrency(val)}
                            className="!rounded-sm"
                            classNames={{
                              popup: {
                                root: `
      
                          [&_.ant-select-item-option-active]:!bg-blue-300
                          [&_.ant-select-item-option-selected]:!text-slate-900
                        `,
                              },
                            }}
                          >
                            {currencies.map((c) => (
                              <Select.Option
                                key={c.currency}
                                value={c.currency}
                                classNames={{
                                  popup: {
                                    root: `
      
                          [&_.ant-select-item-option-active]:!bg-blue-300
                          [&_.ant-select-item-option-selected]:!text-slate-900
                        `,
                                  },
                                }}
                              >
                                {c.currency}
                              </Select.Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </div>
                    </>
                  )}

                  {/* Comission */}
                  <Form.Item
                    name="comission"
                    label={
                      <span className="font-semibold text-slate-700 py-2">
                        Commission Fee
                      </span>
                    }
                    className="xl-col-span-1"
                  >
                    <InputNumber
                      placeholder="Fee"
                      className="!w-full !rounded-sm"
                      onChange={(value) => setCommissionFee(Number(value || 0))}
                    />
                  </Form.Item>
                  {/* Exchange */}
                  <Form.Item
                    name="exchangeRate"
                    label={
                      <span className="font-semibold text-slate-700 py-2">
                        Exchange Rate
                      </span>
                    }
                    className="xl:col-span-1"
                    rules={
                      transactionType === "transfer" ||
                      transactionType === "exchange"
                        ? [{ required: true, message: "Rate is required" }]
                        : []
                    }
                  >
                    <InputNumber
                      placeholder="Rate"
                      onChange={(value) => {
                        const newRate = Number(value || 0);
                        setRate(newRate);

                        const currentAmount = Number(
                          form.getFieldValue("amount") || 0,
                        );

                        if (currentAmount <= 0) return;

                        calculateExchangedAmount(currentAmount, newRate, calc);
                      }}
                      className="!w-full !rounded-sm"
                    />
                  </Form.Item>

                  {/* ex amt */}
                  <div className="border border-dashed border-rose-300 grid grid-cols-2 gap-2 w-full rounded-sm px-1 py-0 col-span-2">
                    <div className=" min-w-0">
                      <Form.Item
                        name="finalAmount"
                        className="!mb-0"
                        label={
                          <span className="font-semibold text-slate-700">
                            Exchanged Amt
                          </span>
                        }
                      >
                        <InputNumber
                          controls={false}
                          // value={convertedAmount}
                          precision={2}
                          placeholder="Exchanged Amount"
                          formatter={(value) =>
                            value !== undefined &&
                            value !== null &&
                            value !== ""
                              ? Number(value).toLocaleString("en-US", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })
                              : ""
                          }
                          parser={(value) => value?.replace(/,/g, "")}
                          className="!w-full final-amount-input"
                          onChange={handleFinalAmountChange}
                        />
                      </Form.Item>
                    </div>

                    <div className=" min-w-0">
                      {transactionType !== "transfer" &&
                        transactionType !== "exchange" && (
                          <Form.Item
                            name="exdcurrency"
                            label={
                              <span className="font-semibold text-slate-700">
                                ExdCurrency
                              </span>
                            }
                            rules={[
                              {
                                required: true,
                                message: "Select currency",
                              },
                            ]}
                            className="xl:col-span-1"
                          >
                            <Select
                              placeholder="Select Currency"
                              onChange={handleExdCurrencyChange}
                              className="!rounded-sm !w-full"
                              classNames={{
                                popup: {
                                  root: `
      
                          [&_.ant-select-item-option-active]:!bg-blue-300
                          [&_.ant-select-item-option-selected]:!text-slate-900
                        `,
                                },
                              }}
                            >
                              {currencies.map((c) => (
                                <Select.Option
                                  key={c.currency}
                                  value={c.currency}
                                >
                                  {c.currency}
                                </Select.Option>
                              ))}
                            </Select>
                          </Form.Item>
                        )}
                    </div>
                  </div>

                  {/* transaction id */}
                  {edit && (
                    <Form.Item
                      name="transactionId"
                      label={
                        <span className="font-semibold text-slate-700 py-2">
                          Transaction ID
                        </span>
                      }
                      className="xl-col-span-1"
                    >
                      <Input
                        placeholder="Transaction ID"
                        className="!rounded-sm"
                        readOnly
                      />
                    </Form.Item>
                  )}

                  {/* transaction no */}
                  <Form.Item
                    name="transactionNo"
                    label={
                      <span className="font-semibold text-slate-700 py-2">
                        Daily No
                      </span>
                    }
                    rules={[{ required: true }]}
                    className="xl:col-span-1"
                  >
                    <Input
                      placeholder="Transaction Daily No"
                      className="!rounded-sm"
                    />
                  </Form.Item>

                  {/* hawala no */}
                  <Form.Item
                    name="transferNo"
                    label={
                      <span className="font-semibold text-slate-700 py-2">
                        Transfer No
                      </span>
                    }
                    className="xl:col-span-1"
                  >
                    <Input placeholder="Transfer No" className="!rounded-sm" />
                  </Form.Item>
                  {/* hawala no 2 */}
                  <Form.Item
                    noStyle
                    shouldUpdate={(prev, curr) =>
                      prev.transaction !== curr.transaction
                    }
                  >
                    {({ getFieldValue }) =>
                      getFieldValue("transaction") === "transfer" ? (
                        <Form.Item
                          name="transferNo2"
                          label={
                            <span className="font-semibold text-slate-700 py-2">
                              Transfer No2
                            </span>
                          }
                          className="xl:col-span-1"
                        >
                          <Input
                            placeholder="Transfer No"
                            className="!rounded-sm"
                          />
                        </Form.Item>
                      ) : null
                    }
                  </Form.Item>
                </div>
                {/* Notes */}

                <div className="!bg-slate-50">
                  <h3 className="mb-1 py-2 text-sm font-semibold  tracking-wider text-slate-500 ">
                    Transaction Details
                  </h3>

                  <Form.Item name="details" className="!mb-0 ">
                    <Input.TextArea
                      rows={3}
                      placeholder="Write additional details..."
                      className="!rounded-sm !border-slate-300"
                    />
                  </Form.Item>
                </div>

                <Row
                  gutter={[16, 16]}
                  align="middle"
                  className="!pt-4 !bg-slate-50"
                >
                  <Col flex="auto">
                    <Space size="middle">
                      <Form.Item name="document" className="!mb-0">
                        <Upload
                          accept=".pdf,image/*"
                          maxCount={1}
                          fileList={scannedDoc ? [scannedDoc] : []}
                          beforeUpload={(file) => {
                            if (file.size > 300 * 1024) {
                              message.error(
                                "Upload not allowed. Maximum file size is 300 KB.",
                              );
                              return Upload.LIST_IGNORE;
                            }

                            setScannedDoc(file);
                            return false;
                          }}
                          onRemove={() => setScannedDoc(null)}
                        >
                          <Button
                            size="large"
                            icon={
                              <PaperClipOutlined className="!text-lg transition-transform duration-200 group-hover:rotate-[-15deg]" />
                            }
                            className="group !flex !h-12 !items-center !justify-center !gap-2 !rounded-xl !border !border-slate-200 !bg-gradient-to-b !from-white !to-slate-100 !px-6 !font-semibold !text-slate-700 !shadow-[0_4px_0_#cbd5e1,0_6px_12px_rgba(15,23,42,0.08)] !transition-all !duration-200 hover:!-translate-y-0.5 hover:!border-blue-300 hover:!from-blue-50 hover:!to-blue-100 hover:!text-blue-700 hover:!shadow-[0_6px_0_#bfdbfe,0_10px_18px_rgba(37,99,235,0.15)] active:!translate-y-1 active:!shadow-none"
                          >
                            Documents
                          </Button>
                        </Upload>
                      </Form.Item>

                      <Button
                        size="large"
                        onClick={() => setOpenModal(true)}
                        title="Camera / Signature"
                        className="group !flex !h-12 !items-center !justify-center !gap-3 !rounded-xl !border-0 !bg-gradient-to-br !from-blue-600 !via-blue-500 !to-cyan-400 !px-6 !text-white !shadow-[0_4px_0_#1e40af,0_7px_14px_rgba(37,99,235,0.25)] !transition-all !duration-200 hover:!-translate-y-0.5 hover:!from-blue-700 hover:!to-cyan-500 hover:!shadow-[0_6px_0_#1e40af,0_10px_20px_rgba(37,99,235,0.30)] active:!translate-y-1 active:!shadow-none"
                      >
                        <CameraOutlined className="!text-xl transition-transform duration-200 group-hover:scale-110" />
                        <SignatureOutlined className="!text-xl transition-transform duration-200 group-hover:scale-110" />
                      </Button>
                    </Space>
                  </Col>

                  <Col flex="1">
                    <Button
                      htmlType="submit"
                      loading={isSubmitting}
                      disabled={isSubmitting}
                      size="large"
                      icon={<SaveOutlined className="!text-lg" />}
                      className={`!flex !h-12 !w-full !items-center !justify-center !gap-2 !rounded-xl !border-0 !font-semibold !tracking-wide !text-white !shadow-[0_4px_0_rgba(0,0,0,0.15),0_7px_14px_rgba(37,99,235,0.20)] !transition-all !duration-200 hover:!-translate-y-0.5 hover:!shadow-[0_6px_0_rgba(0,0,0,0.12),0_10px_20px_rgba(37,99,235,0.25)] active:!translate-y-1 active:!shadow-none ${
                        edit
                          ? "!bg-gradient-to-r !from-orange-500 !via-orange-500 !to-amber-400 hover:!from-orange-600 hover:!to-amber-500"
                          : "!bg-gradient-to-r !from-blue-600 !via-blue-500 !to-cyan-400 hover:!from-blue-700 hover:!to-cyan-500"
                      }`}
                    >
                      {edit ? "Update Transaction" : "Save Transaction"}
                    </Button>
                  </Col>
                </Row>
              </Form>
            </div>
          </div>
        </div>

        <div className="mt-6 w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          {/* HEADER */}
          <div className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-blue-50 px-4 py-5 sm:px-6 sm:py-6">
            <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-blue-200/30 blur-3xl" />

            <div className="relative flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-gradient-to-br from-white to-blue-100 text-blue-600 shadow-md">
                <BookOutlined className="text-xl" />
              </div>

              <div className="min-w-0">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-800 sm:text-xl">
                  Transaction History
                </h1>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Search, filter and manage your financial records.
                </p>
              </div>
            </div>
          </div>

          {/* MAIN CONTENT */}
          <div className="min-w-0 p-3 sm:p-5 lg:p-6">
            {/* SEARCH & FILTER PANEL */}
            <div className="mb-6 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                  <SearchOutlined />
                </div>
                <h3 className="text-sm font-bold text-slate-700">
                  Search & Filters
                </h3>
              </div>

              {/* RESPONSIVE FILTERS */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {/* SEARCH */}
                <div className="min-w-0 sm:col-span-2 xl:col-span-1">
                  <Input.Search
                    placeholder="Search transactions..."
                    allowClear
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    className="w-full"
                  />
                </div>

                {/* FROM DATE */}
                <div className="min-w-0">
                  <DatePicker
                    placeholder="From Date"
                    value={fromDate}
                    onChange={setFromDate}
                    format="DD-MM-YYYY"
                    className="!h-10 !w-full !rounded-lg"
                  />
                </div>

                {/* TO DATE */}
                <div className="min-w-0">
                  <DatePicker
                    placeholder="To Date"
                    value={toDate}
                    onChange={setToDate}
                    format="DD-MM-YYYY"
                    className="!h-10 !w-full !rounded-lg"
                  />
                </div>

                {/* SEARCH AND CLEAR */}
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="primary"
                    icon={<SearchOutlined />}
                    onClick={handleSearch}
                    className="!h-10 !w-full !rounded-lg !bg-gradient-to-r !from-blue-600 !to-indigo-600 !font-semibold !shadow-sm"
                  >
                    Search
                  </Button>

                  <Button
                    icon={<ClearOutlined />}
                    onClick={handleClear}
                    className="!h-10 !w-full !rounded-lg !border-slate-200 !font-semibold"
                  >
                    Clear
                  </Button>
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
                {/* PASSED / PENDING */}
                <Button
                  onClick={() => setShowIsPassed(!showIsPassed)}
                  className={`!flex !h-11 !items-center !justify-center !gap-2 !rounded-xl !border-0 !px-6 !font-semibold !tracking-wide !text-white !shadow-[0_4px_0_rgba(0,0,0,0.15),0_6px_12px_rgba(37,99,235,0.18)] !transition-all !duration-200 hover:!-translate-y-0.5 hover:!shadow-lg active:!translate-y-1 active:!shadow-none ${
                    showIsPassed
                      ? "!bg-gradient-to-r !from-indigo-600 !via-violet-600 !to-purple-500 hover:!from-indigo-700 hover:!to-purple-600"
                      : "!bg-gradient-to-r !from-blue-600 !via-blue-500 !to-cyan-500 hover:!from-blue-700 hover:!to-cyan-600"
                  }`}
                >
                  {showIsPassed ? "Passed" : "Pending"}
                </Button>

                {/* PRINT */}
                <Button
                  size="large"
                  icon={<PrinterOutlined className="!text-lg" />}
                  onClick={printTransactionHistory}
                  className="!flex !h-11 !items-center !justify-center !gap-2 !rounded-xl !border !border-blue-200 !bg-gradient-to-b !from-white !to-blue-50 !px-6 !font-semibold !text-blue-700 !shadow-[0_4px_0_#bfdbfe,0_6px_12px_rgba(37,99,235,0.10)] !transition-all !duration-200 hover:!-translate-y-0.5 hover:!border-blue-400 hover:!from-blue-500 hover:!to-indigo-600 hover:!text-white hover:!shadow-[0_6px_0_#3730a3,0_10px_18px_rgba(37,99,235,0.20)] active:!translate-y-1 active:!shadow-none"
                >
                  Print
                </Button>

                {/* EXCEL */}
                <Button
                  size="large"
                  icon={<FileTextOutlined className="!text-lg" />}
                  onClick={exportTransactionHistoryToExcel}
                  className="!flex !h-11 !items-center !justify-center !gap-2 !rounded-xl !border !border-emerald-200 !bg-gradient-to-b !from-white !to-emerald-50 !px-6 !font-semibold !text-emerald-700 !shadow-[0_4px_0_#a7f3d0,0_6px_12px_rgba(16,185,129,0.10)] !transition-all !duration-200 hover:!-translate-y-0.5 hover:!border-emerald-400 hover:!from-emerald-500 hover:!to-teal-600 hover:!text-white hover:!shadow-[0_6px_0_#0f766e,0_10px_18px_rgba(16,185,129,0.20)] active:!translate-y-1 active:!shadow-none"
                >
                  Excel
                </Button>
              </div>
            </div>

            {/* TRANSACTION TABS */}
            <div className="w-full min-w-0">
              <Tabs
                activeKey={activeHistoryTab}
                onChange={(key) => {
                  setActiveHistoryTab(key);
                  setHistoryPage(1);
                }}
                size="small"
                animated
                tabBarGutter={8}
                className="money-tabs mb-6"
                items={[
                  {
                    key: "1",
                    label: (
                      <span className="group flex items-center gap-2 whitespace-nowrap rounded-xl border border-blue-300 bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2.5 text-xs font-semibold text-white shadow-[0_3px_0_#1e40af,0_5px_10px_rgba(37,99,235,0.15)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:text-sm">
                        <BookOutlined className="text-base" />
                        Transactions
                      </span>
                    ),
                    children: (
                      <div className="w-full min-w-0 pb-10 sm:pb-16">
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                          <Table
                            rowKey="_id"
                            columns={columns}
                            dataSource={filteredTransactions.slice(
                              (historyPage - 1) * 10,
                              historyPage * 10,
                            )}
                            bordered
                            sticky
                            size="small"
                            locale={{
                              emptyText: (
                                <Empty
                                  description={
                                    <div className="py-2">
                                      <h3 className="text-lg font-semibold text-rose-700">
                                        {searchText
                                          ? "No Results Found"
                                          : "No Data Available"}
                                      </h3>
                                      <p className="mt-1 text-sm text-gray-500">
                                        {searchText
                                          ? `No transaction records match "${searchText}".`
                                          : "There are no transaction records to display."}
                                      </p>
                                    </div>
                                  }
                                />
                              ),
                            }}
                            pagination={false}
                            scroll={{ x: "max-content" }}
                          />

                          {/* Custom Pagination */}
                          <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-4 py-3">
                            {(() => {
                              const totalPages = Math.max(
                                1,
                                Math.ceil(filteredTransactions.length / 10),
                              );

                              return (
                                <>
                                  {/* First */}
                                  <Button
                                    size="small"
                                    disabled={historyPage === 1}
                                    onClick={() => setHistoryPage(1)}
                                    className="!h-8 !w-8 !rounded-lg !border-slate-200 !font-bold !shadow-sm"
                                  >
                                    «
                                  </Button>

                                  {/* Previous */}
                                  <Button
                                    size="small"
                                    disabled={historyPage === 1}
                                    onClick={() =>
                                      setHistoryPage((p) => Math.max(1, p - 1))
                                    }
                                    className="!h-8 !w-8 !rounded-lg !border-slate-200 !font-bold !shadow-sm"
                                  >
                                    ‹
                                  </Button>

                                  {/* Current Page */}
                                  <span className="flex h-8 min-w-9 items-center justify-center rounded-lg border border-blue-500 bg-gradient-to-b from-blue-500 to-blue-700 px-2 text-sm font-bold text-white shadow-md">
                                    {historyPage}
                                  </span>

                                  {/* Next */}
                                  <Button
                                    size="small"
                                    disabled={historyPage >= totalPages}
                                    onClick={() =>
                                      setHistoryPage((p) =>
                                        Math.min(totalPages, p + 1),
                                      )
                                    }
                                    className="!h-8 !w-8 !rounded-lg !border-slate-200 !font-bold !shadow-sm"
                                  >
                                    ›
                                  </Button>

                                  {/* Last */}
                                  <Button
                                    size="small"
                                    disabled={historyPage >= totalPages}
                                    onClick={() => setHistoryPage(totalPages)}
                                    className="!h-8 !w-8 !rounded-lg !border-slate-200 !font-bold !shadow-sm"
                                  >
                                    »
                                  </Button>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    ),
                  },

                  {
                    key: "2",
                    label: (
                      <span className="group flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-gradient-to-b from-white to-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-600 shadow-[0_3px_0_#cbd5e1,0_5px_10px_rgba(15,23,42,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:from-indigo-50 hover:to-blue-100 hover:text-indigo-700 hover:shadow-md sm:text-sm">
                        <DollarCircleOutlined className="text-base" />
                        Transfers
                      </span>
                    ),
                    children: (
                      <div className="w-full min-w-0 pb-10 sm:pb-16">
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                          <Table
                            rowKey="_id"
                            columns={columns}
                            dataSource={filteredTransfers.slice(
                              (historyPage - 1) * 10,
                              historyPage * 10,
                            )}
                            bordered
                            sticky
                            size="small"
                            locale={{
                              emptyText: (
                                <Empty
                                  description={
                                    <div className="py-2">
                                      <h3 className="text-lg font-semibold text-rose-700">
                                        {search
                                          ? "No Results Found"
                                          : "No Data Available"}
                                      </h3>
                                      <p className="mt-1 text-sm text-gray-500">
                                        {search
                                          ? `No transfer records match "${search}".`
                                          : "There are no transfer records to display."}
                                      </p>
                                    </div>
                                  }
                                />
                              ),
                            }}
                            pagination={false}
                            scroll={{ x: "max-content" }}
                          />

                          {/* Custom Transfers Pagination */}
                          <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-4 py-3">
                            {(() => {
                              const totalPages = Math.max(
                                1,
                                Math.ceil(filteredTransfers.length / 10),
                              );

                              return (
                                <>
                                  <Button
                                    size="small"
                                    disabled={historyPage === 1}
                                    onClick={() => setHistoryPage(1)}
                                    className="!h-8 !w-8 !rounded-lg !border-slate-200 !font-bold !shadow-sm"
                                  >
                                    «
                                  </Button>

                                  <Button
                                    size="small"
                                    disabled={historyPage === 1}
                                    onClick={() =>
                                      setHistoryPage((p) => Math.max(1, p - 1))
                                    }
                                    className="!h-8 !w-8 !rounded-lg !border-slate-200 !font-bold !shadow-sm"
                                  >
                                    ‹
                                  </Button>

                                  <span className="flex h-8 min-w-9 items-center justify-center rounded-lg border border-blue-500 bg-gradient-to-b from-blue-500 to-blue-700 px-2 text-sm font-bold text-white shadow-md">
                                    {historyPage}
                                  </span>

                                  <Button
                                    size="small"
                                    disabled={historyPage >= totalPages}
                                    onClick={() =>
                                      setHistoryPage((p) =>
                                        Math.min(totalPages, p + 1),
                                      )
                                    }
                                    className="!h-8 !w-8 !rounded-lg !border-slate-200 !font-bold !shadow-sm"
                                  >
                                    ›
                                  </Button>

                                  <Button
                                    size="small"
                                    disabled={historyPage >= totalPages}
                                    onClick={() => setHistoryPage(totalPages)}
                                    className="!h-8 !w-8 !rounded-lg !border-slate-200 !font-bold !shadow-sm"
                                  >
                                    »
                                  </Button>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    ),
                  },

                  {
                    key: "3",
                    label: (
                      <span className="group flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-gradient-to-b from-white to-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-600 shadow-[0_3px_0_#cbd5e1,0_5px_10px_rgba(15,23,42,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:from-violet-50 hover:to-purple-100 hover:text-violet-700 hover:shadow-md sm:text-sm">
                        <SwapOutlined className="text-base" />
                        Exchanges
                      </span>
                    ),
                    children: (
                      <div className="w-full min-w-0 pb-10 sm:pb-16">
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                          <Table
                            rowKey="_id"
                            columns={columns}
                            dataSource={filteredExchanges.slice(
                              (historyPage - 1) * 10,
                              historyPage * 10,
                            )}
                            bordered
                            sticky
                            size="small"
                            locale={{
                              emptyText: (
                                <Empty
                                  description={
                                    <div className="py-2">
                                      <h3 className="text-lg font-semibold text-cyan-700">
                                        {searchText
                                          ? "No Results Found"
                                          : "No Data Available"}
                                      </h3>
                                      <p className="mt-1 text-sm text-gray-500">
                                        {searchText
                                          ? `No exchange records match "${searchText}".`
                                          : "There are no exchange records to display."}
                                      </p>
                                    </div>
                                  }
                                />
                              ),
                            }}
                            pagination={false}
                            scroll={{ x: "max-content" }}
                          />

                          <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3">
                            {(() => {
                              const totalPages = Math.max(
                                1,
                                Math.ceil(filteredExchanges.length / 10),
                              );

                              return (
                                <>
                                  <Button
                                    size="small"
                                    disabled={historyPage === 1}
                                    onClick={() => setHistoryPage(1)}
                                    className="!h-8 !w-8 !rounded-lg !border-slate-200 !font-bold"
                                  >
                                    «
                                  </Button>

                                  <Button
                                    size="small"
                                    disabled={historyPage === 1}
                                    onClick={() =>
                                      setHistoryPage((p) => Math.max(1, p - 1))
                                    }
                                    className="!h-8 !w-8 !rounded-lg !border-slate-200 !font-bold"
                                  >
                                    ‹
                                  </Button>

                                  <span className="flex h-8 min-w-9 items-center justify-center rounded-lg border border-blue-500 bg-gradient-to-b from-blue-500 to-blue-700 px-2 text-sm font-bold text-white shadow-md">
                                    {historyPage}
                                  </span>

                                  <Button
                                    size="small"
                                    disabled={historyPage >= totalPages}
                                    onClick={() =>
                                      setHistoryPage((p) =>
                                        Math.min(totalPages, p + 1),
                                      )
                                    }
                                    className="!h-8 !w-8 !rounded-lg !border-slate-200 !font-bold"
                                  >
                                    ›
                                  </Button>

                                  <Button
                                    size="small"
                                    disabled={historyPage >= totalPages}
                                    onClick={() => setHistoryPage(totalPages)}
                                    className="!h-8 !w-8 !rounded-lg !border-slate-200 !font-bold"
                                  >
                                    »
                                  </Button>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Account Statement Modal */}
      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        centered
        width={560}
        destroyOnClose={false}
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
          body: {
            padding: 0,
          },
        }}
      >
        <div className="bg-white">
          {/* Header */}
          <div className="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white px-6 py-5">
            <div className="flex items-center gap-4">
              {/* Icon */}
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 shadow-sm">
                <FileTextOutlined className="text-lg text-white" />
              </div>

              {/* Title */}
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

          {/* Form */}
          <div className="px-6 py-5">
            <Form
              form={statementForm}
              layout="vertical"
              onFinish={prepareStatement}
            >
              {/* Account */}
              <Form.Item
                name="account"
                label={
                  <span className="text-sm font-medium text-slate-700">
                    Account
                  </span>
                }
                className="!mb-4"
              >
                <Select
                  showSearch
                  allowClear
                  size="large"
                  options={accountOptions}
                  placeholder="Select account"
                  onChange={(value, option) => {
                    setStAcc(value);
                    setStName(option?.fullname || "");
                  }}
                  filterOption={(input, option) =>
                    option?.label?.toLowerCase().includes(input.toLowerCase())
                  }
                  className="statement-select"
                />
              </Form.Item>

              {/* Currency */}
              <Form.Item
                name="currency"
                label={
                  <span className="text-sm font-medium text-slate-700">
                    Currency
                  </span>
                }
                className="!mb-4"
              >
                <Select allowClear size="large" placeholder="Select currency">
                  {filteredCurrencies.map((cur) => (
                    <Select.Option key={cur} value={cur}>
                      {cur}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>

              {/* Date Range */}
              <div className="mb-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <CalendarOutlined className="text-blue-600" />

                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Date Range
                  </span>

                  <span className="text-[11px] text-slate-400">Optional</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Form.Item
                    name="fromDate"
                    label={
                      <span className="text-xs font-medium text-slate-600">
                        From Date
                      </span>
                    }
                    className="!mb-0"
                  >
                    <DatePicker
                      size="large"
                      format="DD-MM-YYYY"
                      placeholder="Start date"
                      className="!w-full"
                    />
                  </Form.Item>

                  <Form.Item
                    name="toDate"
                    label={
                      <span className="text-xs font-medium text-slate-600">
                        To Date
                      </span>
                    }
                    className="!mb-0"
                  >
                    <DatePicker
                      size="large"
                      format="DD-MM-YYYY"
                      placeholder="End date"
                      className="!w-full"
                    />
                  </Form.Item>
                </div>
              </div>

              {statementChecked && resultText && (
                <div className="mt-3 rounded-lg border border-red-100 bg-red-50 px-4 py-2 text-center">
                  <span className="text-sm font-medium text-red-600">
                    No transactions found for the selected filters.
                  </span>
                </div>
              )}

              {/* Actions */}
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Print */}
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<PrinterOutlined />}
                  size="large"
                  className="
                    !h-11
                    !rounded-lg
                    !border-0
                    !bg-blue-600
                    !font-medium
                    !shadow-sm
                    hover:!bg-blue-700
                  "
                >
                  Print Statement
                </Button>

                {/* Excel */}
                <Button
                  type="default"
                  icon={<FileTextOutlined />}
                  size="large"
                  onClick={() => {
                    const values = statementForm.getFieldsValue();
                    exportStatementToExcel(values);
                  }}
                  className="
                      !h-11
                      !rounded-lg
                      !border-emerald-300
                      !font-medium
                      !text-emerald-700
                      hover:!border-emerald-500
                      hover:!bg-emerald-50
                      hover:!text-emerald-800
                    "
                >
                  Export to Excel
                </Button>
              </div>

              {/* Footer hint */}
              <div className="mt-5 border-t border-slate-100 pt-4 text-center">
                <span className="text-[11px] text-slate-400">
                  Select an account or currency to generate the statement
                </span>
              </div>
            </Form>
          </div>
        </div>
      </Modal>

      {/* Image and Signature Modal */}
      <Modal
        footer={null}
        width={1100}
        centered
        open={openModal}
        onCancel={() => setOpenModal(false)}
        className="shadow-lg"
        title={
          <div className="text-center">
            <h2 className="text-xl font-bold text-rose-700">
              Capture Photo & Signature
            </h2>
            <p className="text-zinc-500 text-sm">Customer Verification</p>
          </div>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Signature Section */}
          <div className="bg-white rounded-2xl border border-zinc-200 shadow-md p-4">
            <h3 className="font-semibold text-zinc-700 !mb-2">Signature</h3>

            <SignatureCanvas
              ref={sigCanvas}
              penColor="black"
              canvasProps={{
                width: 500,
                height: 220,
                className:
                  "w-full bg-white rounded-xl border-2 border-zinc-200",
              }}
            />

            <div className="flex justify-center gap-3 mt-4">
              <Button
                type="primary"
                onClick={saveSignature}
                icon={<SaveOutlined />}
              >
                Save
              </Button>

              <Button danger onClick={clearSignature} icon={<ClearOutlined />}>
                Clear
              </Button>

              <Upload
                accept="image/*"
                showUploadList={false}
                beforeUpload={handleSignatureUpload}
              >
                <Button icon={<UploadOutlined />}>Upload</Button>
              </Upload>
            </div>

            {signatureImage && (
              <div className="mt-4">
                <h4 className="font-medium mb-2">Signature Preview</h4>

                <img
                  src={URL.createObjectURL(signatureImage)}
                  alt="Signature"
                  className="w-full h-56 object-contain bg-zinc-50 rounded-xl border"
                />
              </div>
            )}
          </div>

          {/* Camera Section */}
          <div className="flex flex-col justify-center items-center bg-white rounded-2xl border border-zinc-200 shadow-md p-4">
            <div className="flex justify-between items-center !mb-2">
              <h3 className="font-semibold text-zinc-700">Photo Capture</h3>

              <Button
                type="text"
                size="small"
                onClick={() => setWebcamActive((prev) => !prev)}
              >
                {webcamActive ? (
                  <StopOutlined className="text-rose-600 text-xl" />
                ) : (
                  <VideoCameraAddOutlined className="text-green-600 text-xl" />
                )}
              </Button>
            </div>

            {webcamActive && (
              <>
                <Webcam
                  audio={false}
                  ref={webcamRef}
                  screenshotFormat="image/jpeg"
                  videoConstraints={{
                    facingMode: "user",
                  }}
                  onUserMedia={() => console.log("Camera ready")}
                  onUserMediaError={(err) => {
                    console.log(err);
                    message.error("Cannot access camera");
                  }}
                  className="w-56 h-56 rounded-xl border-4 border-zinc-200 object-cover"
                />

                <div className="flex justify-center gap-3 mt-4">
                  <Button
                    type="primary"
                    onClick={capturePhoto}
                    disabled={!webcamActive}
                    icon={<CameraOutlined />}
                  >
                    Capture
                  </Button>

                  <Upload
                    accept="image/*"
                    showUploadList={false}
                    beforeUpload={handleImageUpload}
                  >
                    <Button icon={<UploadOutlined />}>Upload</Button>
                  </Upload>
                </div>
              </>
            )}

            {capturedImage && (
              <div className="mt-4">
                <h4 className="font-medium mb-2">Photo Preview</h4>

                <img
                  src={URL.createObjectURL(capturedImage)}
                  alt="Captured"
                  className="w-56 h-56 object-cover rounded-xl border"
                />
              </div>
            )}
          </div>
        </div>
        <div className="p-2 w-full text-right ">
          {signatureImage || capturedImage ? (
            <Button
              size="small"
              icon={<UploadOutlined />}
              className="!h-14 !px-8 !border-2 !border-dashed !text-rose-500 !border-rose-500 hover:!border-indigo-600 hover:!text-indigo-600 hover:!bg-indigo-100 transition-all duration-300 rounded-xl"
              onClick={() => setOpenModal(false)}
            >
              Add Signature / Image
            </Button>
          ) : (
            ""
          )}
        </div>
      </Modal>

      {/* Statement ref */}
      <div
        id="account-statement-print"
        className="print-only-container"
        ref={statementRef}
      >
        {statementData && (
          <div className="statement-print-root">
            <AccountStatement
              logo={logo}
              brand={myBrand}
              branch={statementData.branch}
              account={statementData.account}
              accountHolder={statementData.accountHolder}
              currency={statementData.currency}
              fromDate={statementData.fromDate}
              toDate={statementData.toDate}
              overallTotals={statementData.overallTotals}
              currentBalance={statementData.currentBalance}
              statementTotals={statementData.statementTotals}
              statementBalance={statementData.statementBalance}
              rows={statementData.rows}
              transferNo={statementData.rows?.map((row) => row.transferNo)}
              landscape={statementOrientation === "landscape"}
            />
          </div>
        )}
      </div>

      {/* transaction record ref */}
      <div
        id="transaction-receipt-print"
        className="receipt-print-container"
        ref={receiptRef}
      >
        {receiptData && (
          <div className="receipt-print-root">
            <TransactionReceipt
              logo={logo}
              brand={myBrand}
              branch={myBranch}
              transaction={receiptData.transaction}
            />
          </div>
        )}
      </div>
    </HomeLayout>
  );
};

export default Transactions;
