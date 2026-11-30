'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from 'next/navigation';
import { useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import Link from "next/link";
import toast from "react-hot-toast";
import "react-loading-skeleton/dist/skeleton.css";
import {
  useGetAllTestimonialListQuery,
  useDeleteTestimonialMutation,
  useUpdateTestimonialStatusMutation,
  useUpdateDisplayOrderTestimonialMutation
} from "@/store/backendSlice/testimonialAPISlice";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import ServiceSkeleton from "@/components/backendcomponents/listskeleton";

const PAGINATION_PREFIX = 'pagination_';

const getStorageKey = (pathname) => {
  const [path] = pathname.split('?');
  const match = path.match(/\/donify-admin\/(manage-[^\/]+|add-[^\/]+)/);
  if (match) {
    const pageIdentifier = match[1];
    const normalizedKey = pageIdentifier.replace('add-', 'manage-');
    return `${PAGINATION_PREFIX}${normalizedKey}`;
  }
  return null;
};

const customStyles = {
  header: {
    style: { minHeight: '56px' },
  },
  headRow: {
    style: {
      borderTopStyle: 'solid',
      borderTopWidth: '1px',
      borderTopColor: '#f1f1f1',
    },
  },
  rows: {
    style: {
      minHeight: '45px',
      paddingTop: '9px',
      paddingBottom: '9px',
    },
  },
  noData: {
    style: {
      padding: '28px',
      textAlign: 'center',
    },
  },
  contextMenu: {
    style: { display: 'none' },
  },
};

export default function ManageTestimonials() {
  const router = useRouter();
  const [filterText, setFilterText] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRows, setSelectedRows] = useState([]);
  const [toggleCleared, setToggleCleared] = useState(false);
  const [displayOrders, setDisplayOrders] = useState({});

  const adminUserName = useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
    refetchOnMountOrArgChange: true,
    pollingInterval: 180000, // 3 minutes
    skipPollingIfUnfocused: true,
  },);

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const [rowsPerPage, setRowsPerPage] = useState(() => {
    if (typeof window !== 'undefined') {
      const storageKey = getStorageKey(window.location.pathname);
      if (storageKey) {
        const stored = localStorage.getItem(storageKey);
        return stored ? parseInt(stored, 10) : 10;
      }
    }
    return 10;
  });

  const whereCondition = useMemo(() => {
    const conditions = [];
    if (selectedStatus) conditions.push(`ActiveStatus=${selectedStatus}`);
    if (selectedType) conditions.push(`TestimonialType='${selectedType}'`);
    conditions.push(`TestimonialType != 'Transformative'`);
    if (filterText) conditions.push(`(TestimonialTitle LIKE '%${filterText}%' OR TestimonialType LIKE '%${filterText}%')`);
    return conditions.length > 0 ? ` AND ${conditions.join(" AND ")}` : "";
  }, [selectedStatus, selectedType, filterText]);

  const { data: listData, refetch, isLoading, isFetching, isError } = useGetAllTestimonialListQuery({
    pageSize: rowsPerPage,
    pageIndex: currentPage,
    whereCondition: whereCondition,
    updatedBy: ""
  }, { refetchOnMountOrArgChange: true });

  const [deleteData] = useDeleteTestimonialMutation();
  const [updateStatus] = useUpdateTestimonialStatusMutation();
  const [updateDisplayOrder] = useUpdateDisplayOrderTestimonialMutation();

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) {
      router.push("/donify-admin/login");
    }
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading && pagePermission.CanRead !== 1) {
      toast.error("You do not have permission to view this page");
      router.push("/donify-admin/dashboard");
    }
  }, [isPermissionsReady, pagePermission, router]);

  useEffect(() => {
    if (listData?.data) {
      const initialOrders = {};
      listData.data.forEach(item => {
        initialOrders[item.TestimonialID] = item.DisplayOrder;
      });
      setDisplayOrders(initialOrders);
    }
  }, [listData]);

  const handleDisplayOrderChange = useCallback((id, value) => {
    setDisplayOrders(prev => ({ ...prev, [id]: value === "" ? "" : parseInt(value, 10) }));
  }, []);

  const handleApiAction = async (actionPromise, successMsg, onSuccessCallback) => {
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
        onSuccessCallback?.();
        await refetch();
      } else {
        toast.error(msg || "Operation failed.");
      }
    } catch (error) {
      console.error("Action error:", error);
      toast.error("An unexpected error occurred.");
    }
  };

  const handleUpdateDisplayOrder = async () => {
    const changedEntries = Object.entries(displayOrders).filter(([id, val]) => {
      const original = listData?.data?.find(c => c.TestimonialID === parseInt(id))?.DisplayOrder;
      return val != original;
    });
    if (changedEntries.length === 0) return toast.error("No changes detected in display orders.");
    if (!confirm("Are you sure you want to update the display orders?")) return;

    const actionPromise = Promise.all(changedEntries.map(([id, val]) => {
      const item = listData.data.find(c => c.TestimonialID === parseInt(id));
      return updateDisplayOrder({
        testimonialID: parseInt(id),
        displayOrder: val === "" ? item.DisplayOrder : parseInt(val, 10)
      }).unwrap();
    }));

    await handleApiAction(actionPromise, "Display orders updated successfully");
  };

  const handleStatusUpdate = async (rows, targetStatus) => {
    const needsUpdate = rows.filter(row => row.ActiveStatus !== targetStatus);
    if (needsUpdate.length === 0) return toast.error(`Item Already ${targetStatus === 1 ? "Active" : "Inactive"}`);
    const isSingle = rows.length === 1;
    if (!confirm(`Are you sure you want to update status for ${isSingle ? "this item" : `${needsUpdate.length} items`}?`)) return;

    const actionPromise = updateStatus({
      whereIDData: `TestimonialID IN (${needsUpdate.map(row => row.TestimonialID).join(',')})`,
      whereActiveStatus: `ActiveStatus=${targetStatus}`,
      updatedBy: adminUserName
    }).unwrap();

    await handleApiAction(actionPromise, "Status updated successfully.", () => {
      if (!isSingle) {
        setSelectedRows([]);
        setToggleCleared(prev => !prev);
      }
    });
  };

  const handleDelete = async (rows) => {
    if (!rows || rows.length === 0) return toast.error("No items selected");
    if (!confirm(`Are you sure you want to delete ${rows.length > 1 ? "these testimonials" : "this testimonial"}?`)) return;
    const validIds = rows.map(r => r.TestimonialID).join(',');
    const actionPromise = deleteData({
      whereIDData: `TestimonialID IN (${validIds})`,
      updatedBy: adminUserName
    }).unwrap();
    await handleApiAction(actionPromise, "Testimonial deleted successfully.", () => {
      setSelectedRows([]);
      setToggleCleared(prev => !prev);
    });
  };



  const columns = useMemo(() => [
    {
      name: "Testimonial Title",
      selector: (row) => row.TestimonialTitle,
      sortable: true,
      cell: (row) => (
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div className="user-image-none" style={{ width: "40px", height: "40px", flexShrink: 0 }}>
            {row.TestimonialImage ? (
              <img src={`/uploads/onlineImages/TestimonialImages/${row.TestimonialImage}`} alt="" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
            ) : (row.RowNumber || row.SerialNo)}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontWeight: 600 }}>{row.TestimonialTitle}</span>
            <span style={{ fontSize: '11px', color: '#666' }}>{row.TestimonialType}</span>
          </div>
        </div>
      ),
      width: "50%",
    },
    ...(pagePermission?.CanWrite === 1 ? [
      {
        name: "Display Order",
        selector: (row) => row.DisplayOrder,
        cell: (row) => (
          <input
            type="number"
            value={displayOrders[row.TestimonialID] !== undefined ? displayOrders[row.TestimonialID] : ""}
            onChange={(e) => handleDisplayOrderChange(row.TestimonialID, e.target.value)}
            className="form-control"
            style={{ width: "65px", textAlign: "center", border: "1px solid #ddd", borderRadius: "4px" }}
          />
        ),
        sortable: true,
        width: "130px",
      },
      ...(pagePermission?.CanWrite === 1 ? [
        {
          name: "Status",
          cell: (row) => (
            <span style={{ color: row.ActiveStatus ? "green" : "red" }}>
              {row.ActiveStatus ? "Active" : "Inactive"}
            </span>
          ),
          width: "100px",
        }
      ] : []),
      ...(pagePermission?.CanWrite === 1 ? [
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
        }
      ] : []),
      {
        name: "Action",
        cell: (row) => (
          <div style={{ display: "flex", gap: "10px" }}>
            <Link href={`/donify-admin/add-testimonials?ID=${row.TestimonialID}`} className="edit-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20">
                <g fill="currentColor">
                  <path fillRule="evenodd" d="M13.198 1.22L3.12 11.298a1 1 0 0 0-.282.555l-.705 4.594a1 1 0 0 0 1.14 1.14l4.595-.705a1 1 0 0 0 .555-.281L18.501 6.523a1 1 0 0 0 0-1.414l-3.89-3.89a1 1 0 0 0-1.413 0M4.317 15.404l.448-2.924l9.14-9.14l2.475 2.476l-9.14 9.14z" clipRule="evenodd" />
                  <path d="m11.442 5.247l1.06-1.061l3.242 3.24l-1.061 1.061z" />
                </g>
              </svg>
            </Link>
          </div>
        ),
        width: "120px",
      }
    ] : []),
    {
      name: "Create By",
      cell: (row) => (
        <div style={{ display: "flex", flexDirection: "column", padding: '8px 0' }}>
          <span style={{ fontSize: '13px', color: '#333' }}>{row.CreatedOn || ""}</span>
          {row.CreatedBy && <small style={{ color: '#6b7280', fontSize: '11px' }}>By {row.CreatedBy}</small>}
        </div>
      ),
      sortable: true,
      width: "120px",
    },
    {
      name: "Updated By",
      cell: (row) => (
        <div style={{ display: "flex", flexDirection: "column", padding: '8px 0' }}>
          <span style={{ fontSize: '13px', color: '#333' }}>{row.UpdatedOn || ""}</span>
          {row.UpdatedBy && <small style={{ color: '#6b7280', fontSize: '11px' }}>By {row.UpdatedBy}</small>}
        </div>
      ),
      sortable: true,
      width: "120px",
    },
  ], [displayOrders, handleDisplayOrderChange, handleStatusUpdate, pagePermission]);

  const subHeaderComponent = useMemo(() => (
    <div className="subheader-container">
      <div className="colA">
        <select
          value={selectedStatus}
          onChange={(e) => { setSelectedStatus(e.target.value); setCurrentPage(1); }}
          className="dropdown"
        >
          <option value="">Select Status</option>
          <option value="1">Active</option>
          <option value="0">Inactive</option>
        </select>
        <select
          value={selectedType}
          onChange={(e) => { setSelectedType(e.target.value); setCurrentPage(1); }}
          className="dropdown"
        >
          <option value="">Select Type</option>
          <option value="Donors">Donors</option>
          <option value="NGO Partners">NGO Partners</option>
          <option value="Impact Beneficiaries">Impact Beneficiaries</option>
          <option value="Volunteers">Volunteers</option>
        </select>
        <input
          type="text"
          placeholder="Search Testimonials"
          value={filterText}
          onChange={(e) => { setFilterText(e.target.value); setCurrentPage(1); }}
          className="searchinput"
        />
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
          <Link href={"/donify-admin/add-testimonials"} className="addnew-btn" style={{ width: "110px" }}>
            <span>+</span> Add New
          </Link>
        )}
      </div>
    </div>
  ), [selectedStatus, selectedType, filterText, handleUpdateDisplayOrder]);

  const tableData = useMemo(() => {
    if (isError || !listData?.success || !listData?.data) return [];
    return listData.data;
  }, [listData, isError]);

  const SkeletonLoader = useCallback(() => (
    <div>
      {[...Array(10)].map((_, i) => (
        <ServiceSkeleton key={i} />
      ))}
    </div>
  ), []);

  return (
    <main style={{ padding: "24px", position: 'relative', paddingBottom: selectedRows.length > 0 ? '94px' : '24px' }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: "24px" }}>
        <h1 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
          Manage Testimonials
        </h1>
        <DataTable
          title=""
          columns={columns}
          data={tableData}
          striped
          pagination
          paginationServer
          paginationTotalRows={listData?.data?.[0]?.totalAllData || listData?.data?.[0]?.RecordCount || 0}
          highlightOnHover
          selectableRows={pagePermission?.CanWrite === 1 || pagePermission?.CanDelete === 1}
          onSelectedRowsChange={({ selectedRows: sRows }) => setSelectedRows(sRows)}
          clearSelectedRows={toggleCleared}
          selectableRowsHighlight
          subHeader
          subHeaderComponent={subHeaderComponent}
          paginationRowsPerPageOptions={[10, 25, 50, 100, 500, 1000, 5000, 7000, 10000, 15000, 20000]}
          paginationPerPage={rowsPerPage}
          onChangeRowsPerPage={(newPerPage) => {
            setRowsPerPage(newPerPage);
            setCurrentPage(1);
            const storageKey = getStorageKey(window.location.pathname);
            if (storageKey) localStorage.setItem(storageKey, newPerPage.toString());
          }}
          onChangePage={(page) => setCurrentPage(page)}
          subHeaderWrap
          progressPending={isLoading || isFetching}
          progressComponent={<SkeletonLoader />}
          responsive
          noDataComponent={
            <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
              {!isLoading && !isFetching && (isError ? "No record found" : (listData?.message || "No record found"))}
            </div>
          }
          customStyles={customStyles}
        />
        {selectedRows.length > 0 && (pagePermission?.CanWrite === 1 || pagePermission?.CanDelete === 1) && (
          <div style={{
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '10px',
            padding: '10px 32px',
            animation: 'slideUp 0.2s ease',
          }}>
            <span style={{
              fontWeight: 600,
              color: '#555',
              fontSize: '13px',
              marginRight: '6px',
            }}>
              {selectedRows.length} item{selectedRows.length > 1 ? 's' : ''} selected:
            </span>
            {pagePermission?.CanWrite === 1 && (
              <>
                <button
                  onClick={() => handleStatusUpdate(selectedRows, 1)}
                  style={{
                    padding: '7px 18px',
                    background: '#16a34a',
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  Active
                </button>
                <button
                  onClick={() => handleStatusUpdate(selectedRows, 0)}
                  style={{
                    padding: '7px 18px',
                    background: '#f97316',
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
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
                  padding: '7px 18px',
                  background: '#dc2626',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                Delete
              </button>
            )}
          </div>
        )}
        <style jsx global>{`
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
      </div>
    </main>
  );
}