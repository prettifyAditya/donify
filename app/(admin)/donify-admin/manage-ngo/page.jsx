'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from 'next/navigation';
import { useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import Link from "next/link";
import toast from "react-hot-toast";
import { useGetAllNGOListQuery, useDeleteNGOMutation, useUpdateNGOStatusMutation, useGetAdminNGOFilterQuery } from "@/store/backendSlice/ngoAPISlice";
import { useSaveNewCustomerPushNotificationMutation } from "@/store/backendSlice/customerAPISlice";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import ServiceSkeleton from "@/components/backendcomponents/listskeleton";
import { useEmailSender } from "@/utils/email";

const customStyles = {
  header: { style: { minHeight: '56px' } },
  headRow: { style: { borderTopStyle: 'solid', borderTopWidth: '1px', borderTopColor: '#f1f1f1' } },
  rows: { style: { minHeight: '45px', paddingTop: '9px', paddingBottom: '9px' } },
  noData: { style: { padding: '28px', textAlign: 'center' } },
  contextMenu: { style: { display: 'none' } },
};

// Finds the NGO email on a list row. Checks known names first, then any key containing "email".
const findEmail = (row) => {
  const preferred = row.NGOEmailID || row.NGOEmail || row.EmailID || row.Email;
  if (preferred) return String(preferred).trim();
  const key = Object.keys(row).find(
    (k) => /email/i.test(k) && typeof row[k] === "string" && row[k].includes("@")
  );
  return key ? row[key].trim() : "";
};

export default function ManageNGOs() {
  const router = useRouter();
  const { sendEmail } = useEmailSender();
  const [filterText, setFilterText] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRows, setSelectedRows] = useState([]);
  const [toggleCleared, setToggleCleared] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [displayOrders, setDisplayOrders] = useState({});

  const adminUserName = useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
    refetchOnMountOrArgChange: true,
    pollingInterval: 180000,
    skipPollingIfUnfocused: true,
  });

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const { data: ngoFilterData } = useGetAdminNGOFilterQuery();

  const stateOptions = ngoFilterData?.state || [];
  const cityOptions = useMemo(() => {
    const cities = ngoFilterData?.city || [];
    if (!selectedState) return cities;
    return cities.filter((c) => String(c.StateID) === String(selectedState));
  }, [ngoFilterData, selectedState]);

  const whereCondition = useMemo(() => {
    const conditions = [];
    if (selectedStatus) conditions.push(`ActiveStatus=${selectedStatus}`);
    if (selectedState) conditions.push(`StateID=${selectedState}`);
    if (selectedCity) conditions.push(`CityID=${selectedCity}`);
    if (filterText) conditions.push(`NGOName LIKE '%${filterText.replace(/'/g, "''")}%'`);
    return conditions.length > 0 ? ` AND ${conditions.join(" AND ")}` : "";
  }, [selectedStatus, selectedState, selectedCity, filterText]);

  const { data: ngoData, refetch, isLoading, isFetching, isError } = useGetAllNGOListQuery({
    pageSize: rowsPerPage,
    pageIndex: currentPage,
    whereCondition,
    updatedBy: ""
  }, { refetchOnMountOrArgChange: true });

  const [deleteNGO] = useDeleteNGOMutation();
  const [updateStatus] = useUpdateNGOStatusMutation();
  const [saveNewCustomerPushNotification] = useSaveNewCustomerPushNotificationMutation();

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) router.push("/donify-admin/login");
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading && pagePermission.CanRead !== 1) {
      toast.error("You do not have permission to view this page");
      router.push("/donify-admin/dashboard");
    }
  }, [isPermissionsReady, pagePermission, router]);

  useEffect(() => {
    if (ngoData?.data) {
      const initialOrders = {};
      ngoData.data.forEach(item => { initialOrders[item.NGOID] = item.DisplayOrder; });
      setDisplayOrders(initialOrders);
    }
  }, [ngoData]);

  const handleDisplayOrderChange = useCallback((NGOID, value) => {
    setDisplayOrders(prev => ({ ...prev, [NGOID]: value === "" ? "" : parseInt(value, 10) }));
  }, []);

  const handleApiAction = useCallback(async (actionPromise, successMsg, cb) => {
    try {
      const res = await actionPromise;
      let isSuccess = false;
      let msg = successMsg;
      if (Array.isArray(res)) {
        isSuccess = res.every(r => (typeof r === 'object' ? r.success !== false : true));
      } else {
        isSuccess = typeof res === 'object' ? res.success !== false : true;
        msg = typeof res === 'object' ? res.message : successMsg;
      }
      if (isSuccess) {
        toast.success(msg || successMsg);
        await cb?.();
        await refetch();
      } else {
        toast.error(msg || "Operation failed.");
      }
    } catch (error) {
      console.error("Action error:", error);
      toast.error("An unexpected error occurred.");
    }
  }, [refetch]);

  const handleDelete = useCallback(async (rows) => {
    if (!rows?.length) return toast.error("No items selected");
    if (!confirm("Are you sure?")) return;
    const idString = rows.map(r => r.NGOID).join(',');
    await handleApiAction(
      deleteNGO({ whereIDData: `NGOID IN (${idString})`, updatedBy: adminUserName }).unwrap(),
      "NGO(s) deleted successfully.",
      () => { setSelectedRows([]); setToggleCleared(p => !p); }
    );
  }, [deleteNGO, handleApiAction, adminUserName]);

  const handleStatusUpdate = useCallback(async (rows, targetStatus) => {
    const needsUpdate = rows.filter(row => row.ActiveStatus !== targetStatus);
    if (needsUpdate.length === 0) return toast.error(`Item Already ${targetStatus === 1 ? "Active" : "Inactive"}`);
    if (!confirm(`Are you sure you want to update status?`)) return;
    const idString = needsUpdate.map(row => row.NGOID).join(',');

    await handleApiAction(
      updateStatus({ whereIDData: `NGOID IN (${idString})`, whereActiveStatus: `ActiveStatus=${targetStatus}`, updatedBy: adminUserName }).unwrap(),
      "Status updated successfully.",
      async () => {
        const emailType = targetStatus === 1 ? "ngo_registration_approved" : "account_deactivated";
        const today = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
        const results = await Promise.all(
          needsUpdate.map(async (row) => {
            const ngoEmail = findEmail(row);
            const registrationID = row.NGORegistrationID || row.NGOID;
            const ngoPassword = row.NGOPassword || row.CustomerPassword || row.Password || "";
            const custId = parseInt(row.CustomerID || row.customerID || 0);
            if (custId && !isNaN(custId) && custId > 0) {
              try {
                await saveNewCustomerPushNotification({
                  customerID: custId,
                  customerPushNotificationTitle:
                    targetStatus === 1
                      ? "NGO Account Approved & Activated"
                      : "NGO Account Deactivated",
                  customerPushNotificationMessage:
                    targetStatus === 1
                      ? `Congratulations! Your NGO (${row.NGOName}) has been approved and activated.`
                      : `Your NGO (${row.NGOName}) account has been deactivated.`,
                  customerPushNotificationPage: `https://www.donify.in/donify-admin/add-ngo?ID=${row.NGOID}`,
                }).unwrap();
              } catch (pushErr) {
                console.error("Push notification failed for NGO:", row.NGOID, pushErr);
              }
            }
            if (!ngoEmail) return { row, skipped: true };
            const res = await sendEmail(emailType, ngoEmail, {
              NGOName: row.NGOName,
              NGOID: registrationID,
              NGORegistrationID: registrationID,
              NGOEmailID: ngoEmail,
              Email: ngoEmail,
              NGOPassword: ngoPassword,
              CustomerPassword: ngoPassword,
              DeactivationDate: today,
              Reason: "Deactivated by Donify admin",
            });
            return { row, ...res };
          }),
        );

        const noEmail = results.filter(r => r.skipped);
        const failed = results.filter(r => r.success === false);

        if (noEmail.length) {
          console.warn("No email field on row(s):", noEmail.map(r => r.row));
          toast.error(`Mail not sent, no email found for: ${noEmail.map(r => r.row.NGOName).join(", ")}`);
        }
        if (failed.length) {
          failed.forEach(f => console.error("NGO status email failed:", f.row.NGOID, f.error));
          toast.error(`Email failed for: ${failed.map(f => f.row.NGOName).join(", ")}`);
        }
        const sentCount = results.length - noEmail.length - failed.length;
        if (sentCount > 0) toast.success(`Status email sent to ${sentCount} NGO(s).`);

        if (rows.length > 1) {
          setSelectedRows([]);
          setToggleCleared(prev => !prev);
        }
      }
    );
  }, [adminUserName, updateStatus, handleApiAction, sendEmail]);

  // Update Display Order -> reuses useUpdateNGOStatusMutation with "DisplayOrder=<value>"
  const handleUpdateDisplayOrder = useCallback(async () => {
    if (pagePermission?.CanWrite !== 1) {
      toast.error("You do not have permission to update display order");
      return;
    }
    const changedEntries = Object.entries(displayOrders).filter(([id, val]) => {
      const original = ngoData?.data?.find(d => d.NGOID === parseInt(id))?.DisplayOrder;
      return val !== "" && val != original;
    });
    if (changedEntries.length === 0) return toast.error("No changes detected in display orders.");
    if (!confirm("Are you sure you want to update the display orders?")) return;

    const actionPromise = Promise.all(changedEntries.map(([id, val]) =>
      updateStatus({
        whereIDData: `NGOID IN (${id})`,
        whereActiveStatus: `DisplayOrder=${val}`,
        updatedBy: adminUserName
      }).unwrap()
    ));

    await handleApiAction(actionPromise, "Display orders updated successfully.");
  }, [displayOrders, ngoData, updateStatus, adminUserName, handleApiAction, pagePermission]);

  const textCell = (value) => (
    <div style={{ display: "flex", flexDirection: "column", padding: '8px 0' }}>
      <span style={{ fontSize: '13px', color: '#333' }}>{value || ""}</span>
    </div>
  );

  const columns = useMemo(() => [
    {
      name: "NGO Name",
      selector: (row) => row.NGOName,
      sortable: true,
      cell: (row) => (
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div className="user-image" style={{ width: "40px", height: "40px", flexShrink: 0 }}>
            {row.NGOLogo ? (
              <img
                src={`/onlineImages/NGOImages/${row.NGOLogo}`}
                alt="Logo"
                style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "4px" }}
                onError={(e) => { e.target.src = ""; }}
              />
            ) : (
              <div className="user-image-none" style={{ width: "100%", height: "100%" }}>{row.RowNumber || row.SerialNo}</div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontWeight: 600 }}>{row.NGOName}</span>
            {row.NGOEstablished && <small style={{ color: "#777" }}>Est: {row.NGOEstablished}</small>}
          </div>
        </div>
      ),
      width: "28%",
    },
    { name: "Established Date", cell: (row) => textCell(row.NGOEstablished), sortable: true, width: "150px" },
    { name: "State", cell: (row) => textCell(row.StateName), sortable: true, width: "110px" },
    { name: "City", cell: (row) => textCell(row.CityName), sortable: true, width: "110px" },
    ...(pagePermission?.CanWrite === 1 ? [
      {
        name: "Display Order",
        selector: (row) => row.DisplayOrder,
        cell: (row) => (
          <input
            type="number"
            value={displayOrders[row.NGOID] ?? ""}
            onChange={(e) => handleDisplayOrderChange(row.NGOID, e.target.value)}
            className="form-control"
            style={{ width: "65px", textAlign: "center", border: "1px solid #ddd", borderRadius: "4px", backgroundColor: "white" }}
          />
        ),
        sortable: true,
        width: "130px",
      },
      {
        name: "Status",
        cell: (row) => (
          <span style={{ color: row.ActiveStatus ? "green" : "red" }}>
            {row.ActiveStatus ? "Active" : "Inactive"}
          </span>
        ),
        width: "100px",
      },
      {
        name: "Status As",
        cell: (row) => (
          <button
            className="approve-btn"
            style={{
              color: "#fff",
              background: row.ActiveStatus ? "#dc2626" : "#16a34a",
              border: "none",
              borderRadius: "4px",
              padding: "8px 10px",
              cursor: "pointer",
              fontSize: "12px",
            }}
            onClick={() => handleStatusUpdate([row], row.ActiveStatus ? 0 : 1)}
          >
            {row.ActiveStatus ? "Inactive" : "Active"}
          </button>
        ),
        width: "120px",
      },
    ] : []),
    {
      name: "Action",
      cell: (row) => (
        <div style={{ display: "flex", gap: "10px" }}>
          {pagePermission?.CanWrite === 1 && (
            <Link href={`/donify-admin/add-ngo?ID=${row.NGOID}`} className="edit-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><g fill="currentColor">
                <path fillRule="evenodd" d="M13.198 1.22L3.12 11.298a1 1 0 0 0-.282.555l-.705 4.594a1 1 0 0 0 1.14 1.14l4.595-.705a1 1 0 0 0 .555-.281L18.501 6.523a1 1 0 0 0 0-1.414l-3.89-3.89a1 1 0 0 0-1.413 0M4.317 15.404l.448-2.924l9.14-9.14l2.475 2.476l-9.14 9.14z" clipRule="evenodd" /><path d="m11.442 5.247l1.06-1.061l3.242 3.24l-1.061 1.061z" /></g></svg>
            </Link>
          )}
        </div>
      ),
      width: "80px",
    },
    {
      name: "Created",
      cell: (row) => (
        <div style={{ display: "flex", flexDirection: "column", padding: '8px 0' }}>
          <span style={{ fontSize: '13px', color: '#333' }}>{row.CreatedOn || ""}</span>
          {row.CreatedBy && <small style={{ color: '#6b7280', fontSize: '11px' }}>By {row.CreatedBy}</small>}
        </div>
      ),
      sortable: true,
      width: "150px",
    },
    {
      name: "Updated",
      cell: (row) => (
        <div style={{ display: "flex", flexDirection: "column", padding: '8px 0' }}>
          <span style={{ fontSize: '13px', color: '#333' }}>{row.UpdatedOn || ""}</span>
          {row.UpdatedBy && <small style={{ color: '#6b7280', fontSize: '11px' }}>By {row.UpdatedBy}</small>}
        </div>
      ),
      sortable: true,
      width: "150px",
    },
  ], [displayOrders, handleDisplayOrderChange, handleStatusUpdate, pagePermission]);

  const subHeaderComponent = useMemo(() => (
    <div className="subheader-container">
      <div className="colA">
        <select value={selectedStatus} onChange={(e) => { setSelectedStatus(e.target.value); setCurrentPage(1); }} className="dropdown">
          <option value="">Select Status</option>
          <option value="1">Active</option>
          <option value="0">Inactive</option>
        </select>
        <select
          value={selectedState}
          onChange={(e) => { setSelectedState(e.target.value); setSelectedCity(""); setCurrentPage(1); }}
          className="dropdown"
        >
          <option value="">Select State</option>
          {stateOptions.map((s) => (
            <option key={s.StateID} value={s.StateID}>{s.StateName}</option>
          ))}
        </select>
        <select
          value={selectedCity}
          onChange={(e) => { setSelectedCity(e.target.value); setCurrentPage(1); }}
          className="dropdown"
        >
          <option value="">Select City</option>
          {cityOptions.map((c) => (
            <option key={c.CityID} value={c.CityID}>{c.CityName}</option>
          ))}
        </select>
        <input type="text" placeholder="Search NGOs" value={filterText} onChange={(e) => { setFilterText(e.target.value); setCurrentPage(1); }} className="searchinput" />
      </div>
      <div className="colB">
        {pagePermission?.CanWrite === 1 && (
          <button
            className="update-display"
            onClick={handleUpdateDisplayOrder}
            style={{ marginRight: '10px', background: '#d56a0f', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer' }}
          >
            Update Display
          </button>
        )}
        {pagePermission?.CanAdd === 1 && (
          <Link href={"/donify-admin/add-ngo"} className="addnew-btn" style={{ width: "110px" }}><span>+</span> Add New</Link>
        )}
      </div>
    </div>
  ), [selectedStatus, selectedState, selectedCity, stateOptions, cityOptions, filterText, pagePermission, handleUpdateDisplayOrder]);

  const tableData = useMemo(() => {
    if (isError || !ngoData?.success || !ngoData?.data) return [];
    return ngoData.data;
  }, [ngoData, isError]);

  return (
    <main style={{ padding: "24px", position: 'relative', paddingBottom: selectedRows.length > 0 ? '94px' : '24px' }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: "24px" }}>
        <h1 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
          Manage NGOs
        </h1>
        <DataTable
          title=""
          columns={columns}
          data={tableData}
          striped
          pagination
          paginationServer
          paginationTotalRows={ngoData?.totalRecords || ngoData?.data?.[0]?.RecordCount || 0}
          highlightOnHover
          selectableRows={pagePermission?.CanWrite === 1 || pagePermission?.CanDelete === 1}
          onSelectedRowsChange={({ selectedRows: sRows }) => setSelectedRows(sRows)}
          clearSelectedRows={toggleCleared}
          subHeader
          subHeaderComponent={subHeaderComponent}
          paginationRowsPerPageOptions={[10, 25, 50, 100, 500, 1000]}
          paginationPerPage={rowsPerPage}
          onChangeRowsPerPage={(n) => { setRowsPerPage(n); setCurrentPage(1); }}
          onChangePage={(p) => setCurrentPage(p)}
          progressPending={isLoading || isFetching}
          progressComponent={<div>{[...Array(5)].map((_, i) => <ServiceSkeleton key={i} />)}</div>}
          customStyles={customStyles}
          noDataComponent={
            <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
              {!isLoading && !isFetching && (isError ? "No record found" : (ngoData?.message || "No record found"))}
            </div>
          }
        />
        {selectedRows.length > 0 && pagePermission?.CanWrite === 1 && (
          <div style={{ zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', padding: '10px 32px' }}>
            <span style={{ fontWeight: 600, color: '#555', fontSize: '13px' }}>{selectedRows.length} selected:</span>
            <button onClick={() => handleStatusUpdate(selectedRows, 1)} style={{ padding: '7px 18px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Active</button>
            <button onClick={() => handleStatusUpdate(selectedRows, 0)} style={{ padding: '7px 18px', background: '#f97316', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Inactive</button>
          </div>
        )}
      </div>
    </main>
  );
}