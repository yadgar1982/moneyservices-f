import React, { useState, useEffect } from "react";
import {
  Form,
  Input,
  Button,
  Select,
  Upload,
  Checkbox,
  Table,
  Row,
  Col,
  Popconfirm,
  Avatar,
  Switch,
} from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  PrinterOutlined,
  UploadOutlined,
  UserOutlined,
} from "@ant-design/icons";

import { toast } from "react-toastify";
import imageCompression from "browser-image-compression";

const API_URL = import.meta.env.VITE_API_URL;

import { http, fetcher } from "../Modules/http";
import { fetchBranch } from "../../redux/slices/branchSlice";
import { useDispatch, useSelector } from "react-redux";
import SWR, { mutate } from "swr";

const shutterSound = new Audio("./camera.mp3");
shutterSound.volume = 0.2;

const { Option } = Select;

const countries = [
  "Afghanistan",
  "Pakistan",
  "Iran",
  "Uzbekistan",
  "China",
  "United States",
  "United Kingdom",
  "Germany",
  "Kazakhstan",
  "Tajikistan",
  "United Arab Emirates",
  "Saudi Arabia",
  "Qatar",
  "Turkey",
  "India",
  "Canada",
  "Australia",
  "France",
  "Italy",
  "Russia",
  "Japan",
  "Malaysia",
  "Indonesia",
  "Bangladesh",
  "Egypt",
  "Iraq",
  "Kuwait",
  "Oman",
  "Bahrain",
  "Netherlands",
  "Sweden",
  "Norway",
  "Switzerland",
  "Spain",
  "Belgium",
  "South Korea",
  "Singapore",
  "New Zealand",
  "Brazil",
  "South Africa",
  "Sri Lanka",
  "Nepal",
  "Ukraine",
  "Poland",
  "Denmark",
  "Finland",
];
const Register = () => {
  const [form] = Form.useForm();
  const selectedRole = Form.useWatch("role", form);

  const [edit, setEdit] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
const pageSize = 10;

  const httpReq = http();
  const dispatch = useDispatch();
  const { branches, brloading, brerror } = useSelector(
    (state) => state.branches,
  );

  const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");

  const isBranchRestrictedUser = ["admin", "power"].includes(userInfo?.role);
  const loginBranch = userInfo?.branch;

  const availableBranches =
    isBranchRestrictedUser && loginBranch
      ? branches?.filter((b) => b.branch === loginBranch)
      : branches;

  useEffect(() => {
    if (isBranchRestrictedUser && loginBranch) {
      form.setFieldValue("branch", loginBranch);
    }
  }, [isBranchRestrictedUser, loginBranch, form]);
  useEffect(() => {
    dispatch(fetchBranch());
  }, []);

  const { data, trerror } = SWR("/api/user/read", fetcher);

  const userData = data ? data.data : [];
  const filteredUsers = userData.filter((item) => item.role != "customer");

  const totalPages = Math.max(
  1,
  Math.ceil(filteredUsers.length / pageSize),
);

const paginatedUsers = filteredUsers.slice(
  (currentPage - 1) * pageSize,
  currentPage * pageSize,
);

useEffect(() => {
  setCurrentPage(1);
}, [filteredUsers.length]);

  // create user
  const onFinish = async (values) => {
    try {
      delete values._id;

      const formData = new FormData();

      // add normal fields
      Object.keys(values).forEach((key) => {
        if (key === "profile") return;

        if (key === "isEmployee" || key === "isActive") {
          formData.append(key, String(values[key] ?? key === "isActive"));
          return;
        }

        if (values[key] !== undefined && values[key] !== null) {
          formData.append(key, values[key]);
        }
      });

      //  handle profile image with compression
      if (values.profile && values.profile.length > 0) {
        const file = values.profile[0].originFileObj;

        let finalFile = file;

        // Compress profile image if it is larger than 200 KB
        if (file.size > 300 * 1024) {
          finalFile = await imageCompression(file, {
            maxSizeMB: 0.3,
            maxWidthOrHeight: 800,
            useWebWorker: true,
          });
        }

        // Make sure the compressed image is not larger than 300 KB
        if (finalFile.size > 300 * 1024) {
          toast.error("Profile image must not exceed 300 KB");
          return;
        }

        // Add file
        formData.append("profile", finalFile);
      }

      for (let pair of formData.entries()) {
        console.log(pair[0], pair[1]);
      }
      const res = await http().post("/api/user/create", formData);
      mutate("/api/user/read");
      toast.success("User created successfully!");
      form.resetFields();
    
    } catch (error) {
      console.log("REGISTER ERROR:", error.response?.data);

      if (error.response?.status === 400) {
        toast.error(error.response?.data?.message || "User already exists");
      } else {
        toast.error("Registration failed. Please try again.");
      }
    }
  };

  //update user
  const handleEdit = (record) => {
    setEdit(true);
    form.setFieldsValue({
      _id: record._id,
      fullname: record.fullname,
      email: record.email,
      mobile: record.mobile,
      country: record.country,
      address: record.address,
      role: record.role,
      branch: isBranchRestrictedUser ? loginBranch : record.branch,
      accountNo: record.accountNo,
      password: "123456",
      isPass: record.isPass,
      isActive: record.isActive ?? true,
      // Attendance
      isEmployee: record.isEmployee ?? false,
    });
  };

  const onUpdate = async (values) => {
    try {
      const formData = new FormData();

      Object.keys(values).forEach((key) => {
        if (
          key === "password" ||
          key === "employeeId" ||
          key === "isEmployee" ||
          key === "isActive" ||
          key === "profile"
        ) {
          return;
        }

        if (values[key] !== undefined && values[key] !== null) {
          formData.append(key, values[key]);
        }
      });

      formData.append("isEmployee", String(values.isEmployee ?? false));
      formData.append("isActive", String(values.isActive ?? true));
      // handle profile with compression

      if (values.profile && values.profile.length > 0) {
        const file = values.profile[0].originFileObj;
        let finalFile = file;

        if (file.size > 300 * 1024) {
          finalFile = await imageCompression(file, {
            maxSizeMB: 0.3,
            maxWidthOrHeight: 800,
            useWebWorker: true,
          });
        }

        if (finalFile.size > 300 * 1024) {
          toast.error("Profile image must not exceed 300 KB");
          return;
        }

        formData.append("profile", finalFile);
      }
      for (const [key, value] of formData.entries()) {
        console.log("UPDATE FIELD:", key, value);
      }
      await httpReq.put(`/api/user/update/${values._id}`, formData);
      form.resetFields();
      mutate("/api/user/read");
      toast.success("User Updated Successfully !");
      setEdit(false);
    } catch (err) {
      console.error(err);
    }
  };

  //delete user

  const onDelete = async (id) => {
    try {
      const res = await httpReq.delete(`/api/user/delete/${id}`);
      mutate("/api/user/read");
      toast.success("User deleted successfully!");
    } catch (err) {
      console.error(err);
    }
  };

  // PRINT USER RECORD

  const handlePrint = (record) => {
    const printWindow = window.open("", "_blank", "width=1000,height=800");

    if (!printWindow) {
      toast.error("Please allow pop-ups to print this record.");
      return;
    }

    // Get company branding
    let branding = {};

    try {
      branding = JSON.parse(localStorage.getItem("branding") || "{}");
    } catch (error) {
      console.error("Branding could not be loaded:", error);
    }

    const brandData = Array.isArray(branding?.data)
      ? branding.data[0] || {}
      : branding || {};

    const companyName = brandData.companyName || "Money Services";
    const companyAddress = brandData.address || "";
    const companyMobile = brandData.mobile || "";
    const companyEmail = brandData.email || "";

    // Resolve company logo
    const logoFile = brandData.logoUrl || brandData.logo || "";
    const endpoint = import.meta.env.VITE_ENDPOINT || API_URL || "";

    const logoUrl = logoFile
      ? logoFile.startsWith("http")
        ? logoFile
        : `${endpoint.replace(/\/$/, "")}/${logoFile.replace(/^\//, "")}`
      : "";

    const escapeHTML = (value) =>
      String(value ?? "—").replace(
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

    const employeeName = escapeHTML(record.fullname);

    const details = [
      ["Full Name", record.fullname],
      ["Employee ID", record.employeeId],
      ["Account Number", record.accountNo],
      ["Email Address", record.email],
      ["Mobile Number", record.mobile],
      ["Country", record.country],
      ["Residential Address", record.address],
      ["Assigned Branch", record.branch],
      ["Position / Role", record.role],
      ["Employment Status", record.isEmployee ? "Employee" : "Non-Employee"],
    ];

    const profileUrl = record.profileUrl || "";

    printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Employee Profile - ${employeeName}</title>

      <style>
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          padding: 35px;
          font-family: Arial, Helvetica, sans-serif;
          color: #1e293b;
          background: #fff;
        }

        .document {
          max-width: 850px;
          margin: auto;
          border: 1px solid #e2e8f0;
          padding: 35px;
        }

        .company-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
          padding-bottom: 25px;
          border-bottom: 3px solid #173b70;
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 18px;
        }

        .logo {
          max-width: 115px;
          max-height: 85px;
          object-fit: contain;
        }

        .company-name {
          font-size: 24px;
          font-weight: 800;
          color: #173b70;
          margin-bottom: 8px;
        }

        .company-info {
          font-size: 11px;
          color: #64748b;
          line-height: 1.8;
        }

        .document-label {
          text-align: right;
          color: #173b70;
          font-size: 12px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        .document-label span {
          display: block;
          margin-top: 7px;
          color: #64748b;
          font-size: 10px;
          font-weight: normal;
          letter-spacing: 0;
        }

        .profile-heading {
          display: flex;
          align-items: center;
          gap: 20px;
          margin: 30px 0;
          padding: 20px;
          background: #f1f5f9;
          border-radius: 8px;
        }

        .profile-photo {
          width: 90px;
          height: 90px;
          object-fit: cover;
          border-radius: 8px;
          border: 3px solid white;
        }

        .employee-name {
          font-size: 22px;
          font-weight: bold;
          color: #173b70;
          margin-bottom: 8px;
        }

        .employee-meta {
          font-size: 12px;
          color: #64748b;
          line-height: 1.7;
        }

        .section-title {
          font-size: 13px;
          font-weight: bold;
          color: #173b70;
          text-transform: uppercase;
          letter-spacing: 1px;
          padding-bottom: 10px;
          margin: 25px 0 12px;
          border-bottom: 1px solid #cbd5e1;
        }

        .details-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .detail {
          padding: 13px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 5px;
          min-height: 62px;
        }

        .detail-label {
          display: block;
          font-size: 10px;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: .6px;
          margin-bottom: 7px;
        }

        .detail-value {
          font-size: 13px;
          font-weight: 600;
          color: #1e293b;
          overflow-wrap: anywhere;
        }

        .footer {
          margin-top: 40px;
          padding-top: 15px;
          border-top: 1px solid #cbd5e1;
          display: flex;
          justify-content: space-between;
          color: #94a3b8;
          font-size: 10px;
        }

        @media print {
          body {
            padding: 0;
          }

          .document {
            border: none;
            padding: 15px;
            max-width: none;
          }

          .detail, .profile-heading {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      </style>
    </head>

    <body>
      <div class="document">

        <div class="company-header">
          <div class="brand">
            ${
              logoUrl
                ? `<img class="logo" src="${escapeHTML(logoUrl)}" alt="Company Logo" />`
                : ""
            }

            <div>
              <div class="company-name">${escapeHTML(companyName)}</div>
              <div class="company-info">
                ${companyAddress ? `${escapeHTML(companyAddress)}<br>` : ""}
                ${companyMobile ? `Mobile: ${escapeHTML(companyMobile)}<br>` : ""}
                ${companyEmail ? `Email: ${escapeHTML(companyEmail)}` : ""}
              </div>
            </div>
          </div>

          <div class="document-label">
            EMPLOYEE PROFILE
            <span>CONFIDENTIAL PERSONNEL RECORD</span>
          </div>
        </div>

        <div class="profile-heading">
          ${
            profileUrl
              ? `<img class="profile-photo" src="${escapeHTML(profileUrl)}" alt="Employee Photo" />`
              : ""
          }

          <div>
            <div class="employee-name">${employeeName}</div>
            <div class="employee-meta">
              Employee ID: ${escapeHTML(record.employeeId)}<br>
              Branch: ${escapeHTML(record.branch)}<br>
              Position: ${escapeHTML(record.role)}
            </div>
          </div>
        </div>

        <div class="section-title">Personal & Contact Information</div>

        <div class="details-grid">
          ${details
            .slice(0, 7)
            .map(
              ([label, value]) => `
            <div class="detail">
              <span class="detail-label">${escapeHTML(label)}</span>
              <div class="detail-value">${escapeHTML(value)}</div>
            </div>
          `,
            )
            .join("")}
        </div>

        <div class="section-title">Employment Information</div>

        <div class="details-grid">
          ${details
            .slice(7)
            .map(
              ([label, value]) => `
            <div class="detail">
              <span class="detail-label">${escapeHTML(label)}</span>
              <div class="detail-value">${escapeHTML(value)}</div>
            </div>
          `,
            )
            .join("")}
        </div>

        <div class="footer">
          <span>${escapeHTML(companyName)} | Personnel Record</span>
          <span>Printed: ${new Date().toLocaleDateString()}</span>
        </div>

      </div>

      <script>
        window.onload = () => {
          const images = Array.from(document.images);

          Promise.all(
            images.map((img) => {
              if (img.complete) return Promise.resolve();

              return new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
              });
            })
          ).then(() => {
            window.print();
          });
        };
      </script>
    </body>
    </html>
  `);

    printWindow.document.close();
  };

  // data sourse
  const columns = [
    {
      title: "Name",
      dataIndex: "fullname",
      width: 150,
    },
    {
      title: "Email",
      dataIndex: "email",
      ellipsis: true,
      render: (v) => v || "—",
    },
    {
      title: "Employee ID",
      dataIndex: "employeeId",
      width: 130,
      render: (value, record) => (record.isEmployee ? value || "Pending" : "—"),
    },
    {
      title: "Mobile",
      dataIndex: "mobile",
      width: 150,
      render: (v) => v || "—",
    },
    {
      title: "Country",
      dataIndex: "country",
      width: 150,
      render: (v) => v || "—",
    },
    {
      title: "َAddress",
      dataIndex: "address",
      width: 150,
      render: (v) => v || "—",
    },
    {
      title: "Branch",
      dataIndex: "branch",
      width: 150,
      render: (v) => v || "—",
    },
    {
      title: "Role",
      dataIndex: "role",
      width: 150,
      render: (v) => v || "—",
    },
    {
      title: "Photo",
      dataIndex: "profile",
      render: (_, record) => {
        console.log("PROFILE:", record.profile);

        return (
          <Avatar
            src={record.profileUrl}
            alt="profile"
            style={{
              width: 40,
              height: 40,
              borderRadius: 50,
            }}
          />
        );
      },
    },
    // Actions (fixed right)
    {
      title: "Print",
      key: "print",
      fixed: "right",
      width: 60,
      render: (_, record) => (
        <PrinterOutlined
          onClick={() => handlePrint(record)}
          className="!text-zinc-500 !text-xl !cursor-pointer !p-2 rounded"
        />
      ),
    },
    {
      title: "Edit",
      key: "edit",
      fixed: "right",
      width: 60,
      render: (_, record) => (
        <EditOutlined
          onClick={() => handleEdit(record)}
          className="!text-blue-600 !text-xl !cursor-pointer  !p-2 rounded"
        />
      ),
    },

    {
      title: "Delete",
      key: "delete",
      fixed: "right",
      width: 60,
      render: (_, record) => (
        <Popconfirm
          title="Are you sure to delete this transaction record?"
          onConfirm={() => onDelete(record._id)}
        >
          <DeleteOutlined className="!text-red-500 !text-xl !cursor-pointer  !p-2 rounded" />
        </Popconfirm>
      ),
    },
  ];

  return (
    <div className="w-full bg-white p-2 md:p-4 ">
      {/* PAGE HEADER */}
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-lg text-blue-700">
          <UserOutlined />
        </div>
        <div>
          <h1 className="text-base font-bold text-slate-800">
            User Registration
          </h1>
          <p className="text-xs text-slate-400">
            Manage user accounts and access information
          </p>
        </div>
      </div>

      {/* REGISTRATION FORM */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:p-4">
        <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
          <UserOutlined className="text-blue-600" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            User Information
          </span>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={edit ? onUpdate : onFinish}
          autoComplete="off"
          size="middle"
        >
          <Form.Item name="_id" hidden>
            <Input />
          </Form.Item>

          <Row gutter={[16, 4]}>
            {/* FULL NAME */}
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item
                name="fullname"
                label="Full Name"
                rules={[{ required: true, message: "Enter full name" }]}
              >
                <Input placeholder="Full Name" className="!rounded-lg" />
              </Form.Item>
            </Col>

            {/* EMAIL */}
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item
                name="email"
                label="Email"
                rules={[{ required: true, message: "Enter Your Email" }]}
              >
                <Input
                  type="email"
                  placeholder="Email"
                  className="!rounded-lg"
                />
              </Form.Item>
            </Col>

            {/* PASSWORD */}
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item
                name="password"
                label="Password"
                rules={[{ required: true, message: "Enter your Password" }]}
              >
                <Input.Password
                  placeholder="Password"
                  className="!rounded-lg"
                />
              </Form.Item>
            </Col>

            {/* MOBILE */}
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item
                name="mobile"
                label="Mobile"
                rules={[{ required: true, message: "Enter Mobile Number" }]}
              >
                <Input
                  type="tel"
                  placeholder="Mobile Number"
                  className="!rounded-lg"
                />
              </Form.Item>
            </Col>

            {/* COUNTRY */}

            {/* COUNTRY */}
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item
                name="country"
                label="Country"
                rules={[{ required: true, message: "Please select a country" }]}
              >
                <Select
                  allowClear
                  placeholder="Select Country"
                  showSearch={{
                    optionFilterProp: "label",
                    filterOption: (input, option) =>
                      (option?.label ?? "")
                        .toLowerCase()
                        .includes(input.toLowerCase()),
                  }}
                  options={countries.map((country) => ({
                    value: country,
                    label: country,
                  }))}
                  classNames={{
                    popup: {
                      root: `
                        [&_.ant-select-item-option-active:not(.ant-select-item-option-disabled)]:!bg-blue-900
                        [&_.ant-select-item-option-active:not(.ant-select-item-option-disabled)]:!text-white
                        [&_.ant-select-item-option-selected:not(.ant-select-item-option-disabled)]:!bg-blue-950
                        [&_.ant-select-item-option-selected:not(.ant-select-item-option-disabled)]:!text-white
                      `,
                    },
                  }}
                />
              </Form.Item>
            </Col>

            {/* ADDRESS */}
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item
                name="address"
                label="Address"
                rules={[{ required: true, message: "Enter Address" }]}
              >
                <Input placeholder="Address" className="!rounded-lg" />
              </Form.Item>
            </Col>

            {/* ROLE */}
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item
                name="role"
                label="Role"
                rules={[{ required: true, message: "Enter Role" }]}
              >
                <Select
                  showSearch={{
                    filterOption: (input, option) =>
                      (option?.label ?? "")
                        .toLowerCase()
                        .includes(input.toLowerCase()),
                  }}
                  placeholder="Select a role"
                  options={[
                    { value: "user", label: "User" },
                    { value: "employee", label: "Employee" },
                    { value: "admin", label: "Admin" },
                    { value: "power", label: "Power" },
                    { value: "customer", label: "Customer" },
                  ]}
                  classNames={{
                    popup: {
                      root: `
        [&_.ant-select-item-option-active:not(.ant-select-item-option-disabled)]:!bg-blue-900
        [&_.ant-select-item-option-active:not(.ant-select-item-option-disabled)]:!text-white
        [&_.ant-select-item-option-selected:not(.ant-select-item-option-disabled)]:!bg-blue-950
        [&_.ant-select-item-option-selected:not(.ant-select-item-option-disabled)]:!text-white
      `,
                    },
                  }}
                />
              </Form.Item>
            </Col>
            {/* EMPLOYEE */}
            <Col xs={24} sm={12} md={8} lg={6} className="!flex">
              {/* EMPLOYEE STATUS */}
              <Col xs={24} sm={12} md={8} lg={6}>
                <Form.Item
                  name="isEmployee"
                  label="Emp-Status"
                  valuePropName="checked"
                >
                  <Switch
                    checkedChildren="Employee"
                    unCheckedChildren="Non-Employee"
                  />
                </Form.Item>
              </Col>

              {/* ACCOUNT STATUS */}
              {selectedRole !== "customer" && (
                <Col xs={24} sm={12} md={8} lg={6}>
                  <Form.Item
                    name="isActive"
                    label="Acc-Status"
                    valuePropName="checked"
                  >
                    <Switch
                      checkedChildren="Active"
                      unCheckedChildren="Inactive"
                    />
                  </Form.Item>
                </Col>
              )}
            </Col>
            {/* BRANCH */}
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item
                name="branch"
                label="Branch"
                rules={[{ required: true, message: "Enter Branch" }]}
              >
                <Select
                  placeholder="Select a branch"
                  showSearch={{
                    filterOption: (input, option) =>
                      (option?.label ?? "")
                        .toLowerCase()
                        .includes(input.toLowerCase()),
                  }}
                  options={availableBranches?.map((b) => ({
                    value: b.branch,
                    label: b.branch,
                  }))}
                  classNames={{
                    popup: {
                      root: `
                    [&_.ant-select-item-option-active:not(.ant-select-item-option-disabled)]:!bg-blue-900
                    [&_.ant-select-item-option-active:not(.ant-select-item-option-disabled)]:!text-white
                    [&_.ant-select-item-option-selected:not(.ant-select-item-option-disabled)]:!bg-blue-950
                    [&_.ant-select-item-option-selected:not(.ant-select-item-option-disabled)]:!text-white
                  `,
                    },
                  }}
                />
              </Form.Item>
            </Col>

            {/* PROFILE */}
            <Col xs={24} sm={12} md={8} lg={6}>
              <Form.Item
                name="profile"
                label="Profile"
                valuePropName="fileList"
                getValueFromEvent={(e) => e?.fileList}
              >
                <Upload
                  accept="image/*"
                  maxCount={1}
                  beforeUpload={(file) => {
                    if (file.size > 300 * 1024) {
                      toast.error(
                        "Image exceeds 300 KB. It will be compressed before saving.",
                      );
                    }

                    return false;
                  }}
                >
                  <Button icon={<UploadOutlined />} className="!rounded-lg">
                    Select File
                  </Button>
                </Upload>
              </Form.Item>
            </Col>

            {/* SUBMIT BUTTON */}
            <Col span={24}>
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <span className="text-xs text-slate-400">
                  Review user information before saving.
                </span>

                <Button
                  type="primary"
                  htmlType="submit"
                  size="middle"
                  className={`!h-10 !rounded-lg !border-0 !px-7 !font-semibold ${
                    edit
                      ? "!bg-orange-500 hover:!bg-orange-600"
                      : "!bg-blue-700 hover:!bg-blue-800"
                  }`}
                >
                  {edit ? "Update User" : "Register User"}
                </Button>
              </div>
            </Col>
          </Row>
        </Form>
      </div>

      {/* USER HISTORY */}
      <div className="mt-5 rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-800">User History</h2>
            <p className="text-xs text-slate-400">
              Registered users and account information
            </p>
          </div>
        </div>

        <Table
          rowKey="_id"
          columns={columns}
          dataSource={paginatedUsers}
          bordered
          scroll={{ x: "max-content" }}
          sticky
          size="small"
         pagination={false}
                  className="!compact-table !mb-5"
          style={{
            width: "100%",
            tableLayout: "auto",
            borderRadius: 8,
            fontSize: "12px",
            padding: 0,
          }}
        />

        {/* Custom Pagination */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 p-4 mb-9">
          <Button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(1)}
          >
            «
          </Button>

          <Button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((prev) => prev - 1)}
          >
            ‹
          </Button>

          <span className="px-3 text-sm font-semibold">
            {currentPage}
          </span>

          <Button
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((prev) => prev + 1)}
          >
            ›
          </Button>

          <Button
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(totalPages)}
          >
            »
          </Button>
        </div>
      
      </div>
    </div>
  );
};

export default Register;
