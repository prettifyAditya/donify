"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  useGetAllNGOFundListQuery,
  useLazyGetNGOFundByIDQuery,
  useDeleteNGOFundMutation,
  useUpdateNGOFundStatusMutation,
} from "@/store/backendSlice/ngoFundAPISlice";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import ServiceSkeleton from "@/components/backendcomponents/listskeleton";
import {
  useLazyGetNGOByIDQuery,
  useGetAllNGOForDropdownQuery,
} from "@/store/backendSlice/ngoAPISlice";
import { useLazyGetCustomerByIDQuery } from "@/store/backendSlice/customerAPISlice";
import { useEmailSender } from "@/utils/email";

const customStyles = {
  header: { style: { minHeight: "56px" } },
  headRow: {
    style: {
      borderTopStyle: "solid",
      borderTopWidth: "1px",
      borderTopColor: "#f1f1f1",
    },
  },
  rows: {
    style: { minHeight: "45px", paddingTop: "9px", paddingBottom: "9px" },
  },
  noData: { style: { padding: "28px", textAlign: "center" } },
  contextMenu: { style: { display: "none" } },
};

export default function ManageNGOFundraiser() {
  const router = useRouter();
  const [filterText, setFilterText] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedNGO, setSelectedNGO] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRows, setSelectedRows] = useState([]);
  const [toggleCleared, setToggleCleared] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [displayOrders, setDisplayOrders] = useState({});

  const adminUserName =
    useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";
  const { sendEmail } = useEmailSender();
  const [getNGOFundByID] = useLazyGetNGOFundByIDQuery();
  const [getNGOByID] = useLazyGetNGOByIDQuery();
  const [getCustomerByID] = useLazyGetCustomerByIDQuery();
  const { data: ngoDropdown } = useGetAllNGOForDropdownQuery();

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(
    undefined,
    {
      refetchOnMountOrArgChange: true,
      pollingInterval: 180000, // 3 minutes
      skipPollingIfUnfocused: true,
    },
  );
  const whereCondition = useMemo(() => {
    const conditions = [];
    if (selectedStatus) conditions.push(`ActiveStatus=${selectedStatus}`);
    if (selectedNGO) conditions.push(`NGOID=${selectedNGO}`);
    if (filterText) conditions.push(`NGOFundName LIKE '%${filterText}%'`);
    return conditions.length > 0 ? ` AND ${conditions.join(" AND ")}` : "";
  }, [selectedStatus, selectedNGO, filterText]);
  const {
    data: fundData,
    refetch,
    isLoading,
    isFetching,
    isError,
  } = useGetAllNGOFundListQuery(
    {
      pageSize: rowsPerPage,
      pageIndex: currentPage,
      whereCondition: whereCondition,
    },
    { refetchOnMountOrArgChange: true },
  );
  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady =
    isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;
  const handleApiAction = useCallback(
    async (actionPromise, successMsg, cb) => {
      try {
        const res = await actionPromise;
        if (res.success) {
          toast.success(res.message || successMsg);
          await cb?.();
          await refetch();
        } else {
          toast.error(res.message || "Network error resolved in mins.");
        }
      } catch (error) {
        console.error("Action error:", error);
        toast.error("An unexpected error occurred.");
      }
    },
    [refetch],
  );

  const [deleteNGOFund] = useDeleteNGOFundMutation();
  const [updateStatus] = useUpdateNGOFundStatusMutation();
  useEffect(() => {
    if (fundData?.data) {
      const initialOrders = {};
      fundData.data.forEach((item) => {
        initialOrders[item.NGOFundID] = item.DisplayOrder;
      });
      setDisplayOrders(initialOrders);
    }
  }, [fundData]);

  const handleDisplayOrderChange = useCallback((NGOFundID, value) => {
    setDisplayOrders((prev) => ({
      ...prev,
      [NGOFundID]: value === "" ? "" : parseInt(value, 10),
    }));
  }, []);

  const handleUpdateDisplayOrder = useCallback(async () => {
    if (pagePermission?.CanWrite !== 1) {
      toast.error("You do not have permission to update display order");
      return;
    }

    const changedEntries = Object.entries(displayOrders).filter(([id, val]) => {
      const original = fundData?.data?.find(
        (d) => d.NGOFundID === parseInt(id),
      )?.DisplayOrder;
      return val !== "" && val != original;
    });

    if (changedEntries.length === 0)
      return toast.error("No changes detected in display orders.");

    if (!confirm("Are you sure you want to update the display orders?")) return;

    const actionPromise = Promise.all(
      changedEntries.map(([id, val]) =>
        updateStatus({
          whereIDData: `NGOFundID IN (${id})`,
          whereActiveStatus: `DisplayOrder=${val}`,
          updatedBy: adminUserName,
        }).unwrap(),
      ),
    );

    await handleApiAction(
      actionPromise,
      "Display orders updated successfully.",
    );
  }, [
    displayOrders,
    fundData,
    updateStatus,
    adminUserName,
    handleApiAction,
    pagePermission,
  ]);

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn)
      router.push("/donify-admin/login");
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (
      isPermissionsReady &&
      !pagePermission.isLoading &&
      pagePermission.CanRead !== 1
    ) {
      toast.error("You do not have permission to view this page");
      router.push("/donify-admin/dashboard");
    }
  }, [isPermissionsReady, pagePermission, router]);

  const handleDelete = useCallback(
    async (rows) => {
      if (!rows?.length) return toast.error("No items selected");
      if (!confirm("Are you sure?")) return;
      const idString = rows.map((r) => r.NGOFundID).join(",");
      await handleApiAction(
        deleteNGOFund({
          whereIDData: `NGOFundID IN (${idString})`,
          updatedBy: adminUserName,
        }).unwrap(),
        "NGO Fundraiser(s) deleted successfully.",
        () => {
          setSelectedRows([]);
          setToggleCleared((p) => !p);
        },
      );
    },
    [deleteNGOFund, handleApiAction, adminUserName],
  );

  const sendCampaignStatusEmail = useCallback(
    async (row, targetStatus) => {
      try {
        const fundraiserResponse = row.NGOID || row.ngoid
          ? row
          : await getNGOFundByID(row.NGOFundID).unwrap();
        const fundraiser = fundraiserResponse?.data || fundraiserResponse;
        const ngoID = fundraiser?.NGOID || fundraiser?.ngoid;
        if (!ngoID) {
          toast.error("Status updated, but no NGO was found for this campaign.");
          return;
        }
        const ngoResponse = await getNGOByID(ngoID).unwrap();
        const ngo = ngoResponse?.data || ngoResponse;
        const customerID = ngo?.CustomerID || ngo?.customerID;
        let customer;
        if (customerID) {
          const customerResponse = await getCustomerByID(customerID).unwrap();
          customer = customerResponse?.data || customerResponse;
        }
        const recipientEmail =
          customer?.CustomerEmailID ||
          customer?.customerEmailID ||
          ngo?.CustomerEmailID ||
          ngo?.customerEmailID ||
          ngo?.EmailID ||
          ngo?.emailID;
        if (!recipientEmail) {
          toast.error("Status updated, but the NGO contact email was not found.");
          return;
        }

        const result = await sendEmail(
          Number(targetStatus) === 1
            ? "campaign_approved"
            : "campaign_rejected",
          recipientEmail,
          {
            NGOName: ngo?.NGOName || fundraiser?.NGOName || "NGO",
            CampaignName: fundraiser?.NGOFundName || "",
            CampaignID: fundraiser?.NGOFundID || row.NGOFundID,
            ApprovalDate: new Date().toLocaleDateString("en-IN"),
            CampaignEndDate: fundraiser?.NGOFundEndDate || "",
            Reason:
              "The campaign is inactive and is not currently published on Donify.",
          },
        );
        if (!result.success) {
          console.error("Campaign status email failed:", result.error);
          toast.error("Status updated, but the campaign notification email failed to send.");
        }
      } catch (error) {
        console.error("Unable to send campaign status email:", error);
        toast.error("Status updated, but the campaign notification email failed to send.");
      }
    },
    [getNGOFundByID, getNGOByID, getCustomerByID, sendEmail],
  );

  const handleStatusUpdate = useCallback(
    async (rows, targetStatus) => {
      const needsUpdate = rows.filter(
        (row) => Number(row.ActiveStatus) !== Number(targetStatus),
      );
      if (needsUpdate.length === 0)
        return toast.error(
          `Item Already ${targetStatus === 1 ? "Active" : "Inactive"}`,
        );
      if (!confirm(`Are you sure you want to update status?`)) return;
      const idString = needsUpdate.map((row) => row.NGOFundID).join(",");
      await handleApiAction(
        updateStatus({
          whereIDData: `NGOFundID IN (${idString})`,
          whereActiveStatus: `ActiveStatus=${targetStatus}`,
          updatedBy: adminUserName,
        }).unwrap(),
        "Status updated successfully.",
        async () => {
          for (const row of needsUpdate) {
            await sendCampaignStatusEmail(row, targetStatus);
          }
          if (rows.length > 1) {
            setSelectedRows([]);
            setToggleCleared((prev) => !prev);
          }
        },
      );
    },
    [adminUserName, updateStatus, handleApiAction, sendCampaignStatusEmail],
  );

  const columns = useMemo(
    () => [
      {
        name: "NGO Fund Name",
        selector: (row) => row.NGOFundName,
        sortable: true,
        cell: (row) => (
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              className="user-image"
              style={{ width: "40px", height: "40px", flexShrink: 0 }}
            >
              {row.NGOFundImage ? (
                <img
                  src={`/uploads/onlineImages/NGOFundImages/${String(row.NGOFundImage).replace(/^\/+/, "").replace(/^(uploads\/)?onlineImages\/NGOFundImages\//i, "")}`}
                  alt={row.NGOFundName || "Logo"}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    borderRadius: "4px",
                  }}
                  onError={(e) => {
                    const clean = String(row.NGOFundImage || "")
                      .replace(/^\/+/, "")
                      .replace(/^(uploads\/)?onlineImages\/NGOFundImages\//i, "");
                    if (clean && !e.target.dataset.triedRemote) {
                      e.target.dataset.triedRemote = "true";
                      e.target.src = `https://www.donify.in/uploads/onlineImages/NGOFundImages/${clean}`;
                    } else {
                      e.target.src = "/admin-assets/images/no-image.png";
                    }
                  }}
                />
              ) : (
                <div
                  className="user-image-none"
                  style={{ width: "100%", height: "100%" }}
                >
                  {row.RowNumber || row.SerialNo}
                </div>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontWeight: 600 }}>{row.NGOFundName}</span>
            </div>
          </div>
        ),
        width: "37%",
      },
      {
        name: "NGO  Name",
        selector: (row) => row.NGOName,
        sortable: true,
        cell: (row) => (
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontWeight: 600 }}>{row.NGOName}</span>
            </div>
          </div>
        ),
        width: "15%",
      },
      ...(pagePermission?.CanWrite === 1
        ? [
          {
            name: "Display Order",
            selector: (row) => row.DisplayOrder,
            cell: (row) => (
              <input
                type="number"
                value={displayOrders[row.NGOFundID] ?? ""}
                onChange={(e) =>
                  handleDisplayOrderChange(row.NGOFundID, e.target.value)
                }
                className="form-control"
                disabled={pagePermission?.CanWrite !== 1}
                style={{
                  width: "65px",
                  textAlign: "center",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                  backgroundColor:
                    pagePermission?.CanWrite !== 1 ? "#f5f5f5" : "white",
                }}
              />
            ),
            sortable: true,
            width: "130px",
          },
        ]
        : []),
      ...(pagePermission?.CanWrite === 1
        ? [
          {
            name: "Status",
            cell: (row) => (
              <span style={{ color: row.ActiveStatus ? "green" : "red" }}>
                {row.ActiveStatus ? "Active" : "Inactive"}
              </span>
            ),
            width: "100px",
          },
        ]
        : []),
      ...(pagePermission?.CanWrite === 1
        ? [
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
                onClick={() =>
                  handleStatusUpdate([row], row.ActiveStatus ? 0 : 1)
                }
              >
                {row.ActiveStatus ? "Inactive" : "Active"}
              </button>
            ),
            width: "120px",
          },
        ]
        : []),
      ...(pagePermission?.CanWrite === 1 || pagePermission?.CanDelete === 1
        ? [
          {
            name: "Action",
            cell: (row) => (
              <div style={{ display: "flex", gap: "10px" }}>
                {pagePermission?.CanWrite === 1 && (
                  <Link
                    href={`/donify-admin/add-ngo-fundraiser?ID=${row.NGOFundID}`}
                    className="edit-icon"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                    >
                      <g fill="currentColor">
                        <path
                          fillRule="evenodd"
                          d="M13.198 1.22L3.12 11.298a1 1 0 0 0-.282.555l-.705 4.594a1 1 0 0 0 1.14 1.14l4.595-.705a1 1 0 0 0 .555-.281L18.501 6.523a1 1 0 0 0 0-1.414l-3.89-3.89a1 1 0 0 0-1.413 0M4.317 15.404l.448-2.924l9.14-9.14l2.475 2.476l-9.14 9.14z"
                          clipRule="evenodd"
                        />
                        <path d="m11.442 5.247l1.06-1.061l3.242 3.24l-1.061 1.061z" />
                      </g>
                    </svg>
                  </Link>
                )}
                {pagePermission?.CanDelete === 1 && (
                  <button
                    onClick={() => handleDelete([row])}
                    className="edit-icon"
                    style={{ color: "red" }}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="3 6 5 6 21 6"></polyline>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                      <line x1="10" y1="11" x2="10" y2="17"></line>
                      <line x1="14" y1="11" x2="14" y2="17"></line>
                    </svg>
                  </button>
                )}
              </div>
            ),
            width: "120px",
          },
        ]
        : []),
      {
        name: "Create By",
        cell: (row) => (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "8px 0",
            }}
          >
            <span style={{ fontSize: "13px", color: "#333" }}>
              {row.CreatedOn || ""}
            </span>
            {row.CreatedBy && (
              <small style={{ color: "#6b7280", fontSize: "11px" }}>
                By {row.CreatedBy}
              </small>
            )}
          </div>
        ),
        sortable: true,
        width: "120px",
      },
      {
        name: "Updated By",
        cell: (row) => (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "8px 0",
            }}
          >
            <span style={{ fontSize: "13px", color: "#333" }}>
              {row.UpdatedOn || ""}
            </span>
            {row.UpdatedBy && (
              <small style={{ color: "#6b7280", fontSize: "11px" }}>
                By {row.UpdatedBy}
              </small>
            )}
          </div>
        ),
        sortable: true,
        width: "120px",
      },
    ],
    [
      pagePermission,
      displayOrders,
      handleDisplayOrderChange,
      handleStatusUpdate,
      handleDelete,
      pagePermission,
      handleStatusUpdate,
      handleDelete,
    ],
  );

  const subHeaderComponent = useMemo(
    () => (
      <div className="subheader-container">
        <div className="colA">
          <select
            value={selectedNGO}
            onChange={(e) => {
              setSelectedNGO(e.target.value);
              setCurrentPage(1);
            }}
            className="dropdown"
          >
            <option value="">Select NGO</option>
            {(ngoDropdown?.data || []).map((n) => (
              <option key={n.NGOID} value={n.NGOID}>
                {n.NGOName}
              </option>
            ))}
          </select>
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="dropdown"
          >
            <option value="">Select Status</option>
            <option value="1">Active</option>
            <option value="0">Inactive</option>
          </select>
          <input
            type="text"
            placeholder="Search NGO Fundraisers"
            value={filterText}
            onChange={(e) => {
              setFilterText(e.target.value);
              setCurrentPage(1);
            }}
            className="searchinput"
          />
        </div>
        <div className="colB">
          {pagePermission?.CanWrite === 1 && (
            <button
              className="update-display"
              onClick={handleUpdateDisplayOrder}
              style={{
                marginRight: "10px",
                background: "#d56a0f",
                color: "white",
                border: "none",
                padding: "8px 12px",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Update Display
            </button>
          )}
          {pagePermission?.CanAdd === 1 && (
            <Link
              href={"/donify-admin/add-ngo-fundraiser"}
              className="addnew-btn"
              style={{ width: "110px" }}
            >
              <span>+</span> Add New
            </Link>
          )}
        </div>
      </div>
    ),
    [
      selectedNGO,
      ngoDropdown,
      selectedStatus,
      filterText,
      pagePermission,
      handleUpdateDisplayOrder,
    ],
  );



  const tableData = useMemo(() => {
    if (isError || !fundData?.success || !fundData?.data) return [];
    return fundData.data;
  }, [fundData, isError]);

  return (
    <main
      style={{
        padding: "24px",
        position: "relative",
        paddingBottom: selectedRows.length > 0 ? "94px" : "24px",
      }}
    >
      <div
        style={{
          backgroundColor: "#fff",
          borderRadius: "8px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
          padding: "24px",
        }}
      >
        <h1
          style={{
            fontSize: "18px",
            fontWeight: "600",
            color: "#0f172a",
            marginBottom: "20px",
            paddingBottom: "12px",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          Manage NGO Fundraisers
        </h1>
        <DataTable
          title=""
          columns={columns}
          data={tableData}
          striped
          pagination
          paginationServer
          paginationTotalRows={
            fundData?.data?.[0]?.totalAllData ||
            fundData?.data?.[0]?.RecordCount ||
            0
          }
          highlightOnHover
          selectableRows={
            pagePermission?.CanWrite === 1 || pagePermission?.CanDelete === 1
          }
          onSelectedRowsChange={({ selectedRows: sRows }) =>
            setSelectedRows(sRows)
          }
          clearSelectedRows={toggleCleared}
          subHeader
          subHeaderComponent={subHeaderComponent}
          paginationRowsPerPageOptions={[
            10, 25, 50, 100, 500, 1000, 5000, 7000, 10000, 15000, 20000,
          ]}
          paginationPerPage={rowsPerPage}
          onChangeRowsPerPage={(n) => {
            setRowsPerPage(n);
            setCurrentPage(1);
          }}
          onChangePage={(p) => setCurrentPage(p)}
          progressPending={isLoading || isFetching}
          progressComponent={
            <div>
              {[...Array(5)].map((_, i) => (
                <ServiceSkeleton key={i} />
              ))}
            </div>
          }
          customStyles={customStyles}
          noDataComponent={
            <div
              style={{ padding: "20px", textAlign: "center", color: "#6b7280" }}
            >
              {!isLoading &&
                !isFetching &&
                (isError
                  ? "No record found"
                  : fundData?.message || "No record found")}
            </div>
          }
        />
        {selectedRows.length > 0 &&
          (pagePermission?.CanWrite === 1 ||
            pagePermission?.CanDelete === 1) && (
            <div
              style={{
                zIndex: 1000,
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: "10px",
                padding: "10px 32px",
              }}
            >
              <span
                style={{ fontWeight: 600, color: "#555", fontSize: "13px" }}
              >
                {selectedRows.length} selected:
              </span>
              {pagePermission?.CanWrite === 1 && (
                <>
                  <button
                    onClick={() => handleStatusUpdate(selectedRows, 1)}
                    style={{
                      padding: "7px 18px",
                      background: "#16a34a",
                      color: "white",
                      border: "none",
                      borderRadius: "5px",
                      cursor: "pointer",
                    }}
                  >
                    Active
                  </button>
                  <button
                    onClick={() => handleStatusUpdate(selectedRows, 0)}
                    style={{
                      padding: "7px 18px",
                      background: "#f97316",
                      color: "white",
                      border: "none",
                      borderRadius: "5px",
                      cursor: "pointer",
                    }}
                  >
                    Inactive
                  </button>
                </>
              )}
              {pagePermission?.CanDelete === 1 && (
                <button
                  onClick={() => handleDelete(selectedRows)}
                  style={{
                    padding: "7px 18px",
                    background: "red",
                    color: "white",
                    border: "none",
                    borderRadius: "5px",
                    cursor: "pointer",
                  }}
                >
                  Delete
                </button>
              )}
            </div>
          )}
      </div>
    </main>
  );
}
