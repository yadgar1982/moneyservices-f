
const PrintHeader = ({
  logo,
  company,
  branch,
  title,
}) => {
  // Support both direct branding and API/localStorage branding structures
  const brandData = Array.isArray(company?.data)
    ? company.data[0] || {}
    : company || {};

  const companyName = brandData.companyName || "Money Services";
  const address = brandData.address || "";
  const mobile = brandData.mobile || "";
  const email = brandData.email || "";

  return (
    <div className="border-b border-gray-300 pb-5 mb-5">
      <div className="flex flex-col items-center text-center">

        {logo && (
          <img
            src={logo}
            alt="Company Logo"
            className="w-[120px] max-w-[120px] max-h-[70px] h-auto object-contain mb-0"
          />
        )}

        <h1 className="text-3xl font-bold text-blue-900 leading-tight">
          {companyName}
        </h1>

        {(address || branch) && (
          <p className="mt-1 text-sm text-gray-600">
            {address}
            {address && branch ? " • " : ""}
            {branch ? `${branch} Branch` : " "}
             {mobile}
            {mobile && email ? " | " : ""}
            {email}
          </p>
        )}

      

        <div className="mt-4">
          <h2 className="text-xl font-bold uppercase tracking-[0.25em] text-blue-900">
            {title}
          </h2>

        </div>

      </div>
    </div>
  );
};

export default PrintHeader;
