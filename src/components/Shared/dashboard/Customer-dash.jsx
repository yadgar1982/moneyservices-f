import dayjs from "dayjs";

import "./home-dash.css";


import React, { useEffect, useState, useRef, useMemo } from "react";
import AccountStatement from "../Export/Statements/AccountStatement";
import {
  Layout,
  Avatar,
  Button,
  DatePicker,
  Select,
  Tooltip,
  message,
  Modal,
} from "antd";

const { RangePicker } = DatePicker;
import {
  UserOutlined,
  PrinterOutlined,
  FilePdfOutlined,
  CalendarOutlined,
  BankOutlined,
  FileTextOutlined,
} from "@ant-design/icons";



const myBrand = JSON.parse(localStorage.getItem("branding"));
const myLogo = "/assets/logo.png";
import HomeLayout from "../Layouts/CustomerLayout";
import { fetchTransaction } from "../../../redux/slices/transactionSlice";
import { fetchUsers } from "../../../redux/slices/customerSlice";
import { fetchCurrency } from "../../../redux/slices/currencySlice";
import { fetchBranch } from "../../../redux/slices/branchSlice";
import { fetchVaults } from "../../../redux/slices/vaultSlice";

import { useDispatch, useSelector } from "react-redux";

const { Content } = Layout;

const Dashboard = () => {
  const dispatch = useDispatch();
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
  const { transactions } = useSelector((state) => state.transactions);
  const { users } = useSelector((state) => state.users);
  const { currencies } = useSelector((state) => state.currencies);

  const { vaults } = useSelector((state) => state.vaults);

  useEffect(() => {
    dispatch(fetchTransaction());
    dispatch(fetchUsers());
    dispatch(fetchCurrency());
    dispatch(fetchBranch());
    dispatch(fetchVaults());
  }, [dispatch]);

  const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");

  // Find the customer's latest profile image from the loaded customer records.
  // The Accounts page uses VITE_API_URL as the image server base.
  const dashboardProfileRecord =
    (users || []).find(
      (user) =>
        String(user.accountNo || "").trim() ===
        String(userInfo?.accountNo || "").trim(),
    ) ||
    (users || []).find(
      (user) =>
        String(user.customerId || "").trim() ===
        String(userInfo?.customerId || "").trim(),
    );

  const profilePath =
    dashboardProfileRecord?.profile || userInfo?.profile || "";

  const normalizedProfilePath = String(profilePath || "").trim();
  const isAbsoluteProfileUrl =
    normalizedProfilePath.startsWith("http://") ||
    normalizedProfilePath.startsWith("https://");

  // Use the same backend base URL already used elsewhere in this Dashboard.
  // profile is stored as "/userProfile/filename.jpg".
  const profileBaseUrl = String(
    import.meta.env.VITE_ENDPOINT || import.meta.env.VITE_API_URL || "",
  ).replace(/\/+$/, "");

  const profileImage = normalizedProfilePath
    ? isAbsoluteProfileUrl
      ? normalizedProfilePath
      : `${profileBaseUrl}/${normalizedProfilePath.replace(/^\/+/, "")}`
    : null;

  const myBranch = userInfo?.branch;

  // TransactionData
  const pendingTransactions =
    transactions?.filter(
      (t) => t.transaction === "transaction" && t.isPass === "false",
    ).length || 0;

  const pendingTransfers =
    transactions?.filter(
      (t) => t.transaction === "transfer" && t.isPass === "false",
    ).length || 0;

  const pendingExchanges =
    transactions?.filter(
      (t) => t.transaction === "exchange" && t.isPass === "false",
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

 

  // belonging to that customer in the account dropdown.
  const currentCustomerId = String(userInfo?.customerId || "").trim();

  const statementAccountOptions = useMemo(() => {
    if (!currentCustomerId) return [];

    const customerAccounts = (users || []).filter(
      (user) =>
        user &&
        String(user.customerId || "").trim() === currentCustomerId &&
        user.accountNo !== undefined &&
        user.accountNo !== null &&
        String(user.accountNo).trim() !== "",
    );

    const uniqueAccounts = new Map();

    customerAccounts.forEach((customer) => {
      const accountNo = String(customer.accountNo).trim();

      if (!uniqueAccounts.has(accountNo)) {
        uniqueAccounts.set(accountNo, {
          value: accountNo,
          label: `${accountNo} - ${customer.fullname || ""}`,
        });
      }
    });

    return Array.from(uniqueAccounts.values());
  }, [users, currentCustomerId]);


  // Prefer the account attached to userInfo; otherwise use the customer's first linked account.
  const dashboardAccountNo = String(
    userInfo?.accountNo || statementAccountOptions[0]?.value || "",
  ).trim();

  const dashboardAccountBalances = useMemo(() => {
    if (!dashboardAccountNo) return [];

    const balancesByCurrency = {};

    (transactions || []).forEach((transaction) => {
      if (String(transaction.accountNo || "").trim() !== dashboardAccountNo) {
        return;
      }

      const currency = String(transaction.currency || "").trim();
      if (!currency) return;

      const amount = Number(transaction.amount) || 0;
      if (!balancesByCurrency[currency]) balancesByCurrency[currency] = 0;

      if (transaction.transactionType === "credit") {
        balancesByCurrency[currency] += amount;
      } else if (transaction.transactionType === "debit") {
        balancesByCurrency[currency] -= amount;
      }
    });

    return Object.entries(balancesByCurrency);
  }, [transactions, dashboardAccountNo]);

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

    const selectedAccountBelongsToCustomer = (users || []).some(
      (user) =>
        String(user.customerId || "").trim() === currentCustomerId &&
        String(user.accountNo || "").trim() === String(stAcc).trim(),
    );

    if (!currentCustomerId || !selectedAccountBelongsToCustomer) {
      message.error("This account is not linked to your customer ID.");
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

    setCustomerStatementData(preparedCustomerStatement);

    setTimeout(() => {
      window.print();
    }, 300);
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
            width: 72px;
            height: 72px;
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
      message: "Take a moment to appreciate everything you've achieved today.",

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
    <HomeLayout>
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

             
           
            </div>
          </div>

          {/* REPORTS */}

          <div className="!mt-7">
            {/* Section Header */}
            <div className="!mb-4">
              <h2 className="!text-xl !font-bold !text-slate-800">Generate and print Account Statement</h2>
              
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.9fr)] lg:items-stretch">
                {/* REPORT ACTION: left side on desktop, full width on mobile */}
                <div className="flex min-w-0 flex-col justify-center rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50">
                      <FileTextOutlined className="!text-xl !text-emerald-600" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-800">
                        Customer Account Statement
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        PDF customer transaction statement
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
                    Generate PDF
                  </Button>
                </div>

                {/* CUSTOMER ACCOUNT SUMMARY: right side on desktop */}
                <div className="flex min-w-0 items-center justify-between gap-4 rounded-xl border border-cyan-100 bg-gradient-to-br from-cyan-50 to-white p-4 sm:p-5">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Customer
                    </p>
                    <h3 className="mt-1 truncate text-base font-bold text-slate-800">
                      {userInfo?.fullname || "Customer"}
                    </h3>

                    <p className="mt-3 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Account Number
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold text-slate-700">
                      {dashboardAccountNo || "Not available"}
                    </p>

                    <p className="mt-3 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Balance
                    </p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {dashboardAccountBalances.length ? (
                        dashboardAccountBalances.map(([currency, balance]) => (
                          <span
                            key={currency}
                            className="inline-flex max-w-full items-center rounded-lg border border-white bg-white/90 px-2.5 py-1 text-sm font-bold text-slate-800 shadow-sm"
                          >
                            {currency}{" "}
                            {Number(balance).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm font-semibold text-slate-500">
                          No balance
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-center">
                    <Avatar
                      size={76}
                      src={profileImage || undefined}
                      icon={<UserOutlined />}
                      className="!border-4 !border-white !bg-cyan-100 !text-cyan-700 !shadow-md"
                    />
                  </div>
                </div>
              </div>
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
                  Generate a PDF customer transaction statement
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
                onChange={(value) => {
                  setStAcc(value || null);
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
            <div className="mt-6 grid grid-cols-1 gap-3">
              {/* PRINT */}
              <Button
                type="primary"
                icon={<PrinterOutlined />}
                size="large"
                onClick={generateCustomerStatement}
                className="!h-11 !rounded-lg !border-0 !bg-blue-600 !font-medium !shadow-sm hover:!bg-blue-700"
              >
                Generate PDF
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

      {/* Customer Id modal */}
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
    </HomeLayout>
  );
};

export default Dashboard;
