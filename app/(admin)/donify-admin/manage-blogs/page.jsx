'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from 'next/navigation';
import { useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import Link from "next/link";
import toast from "react-hot-toast";
import { useGetAllBlogListQuery, useDeleteBlogMutation, useUpdateBlogStatusMutation } from "@/store/backendSlice/blogAPISlice";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import ServiceSkeleton from "@/components/backendcomponents/listskeleton";

const customStyles = {
  header: { style: { minHeight: '56px' } },
  headRow: { style: { borderTopStyle: 'solid', borderTopWidth: '1px', borderTopColor: '#f1f1f1' } },
  rows: { style: { minHeight: '45px', paddingTop: '9px', paddingBottom: '9px' } },
  noData: { style: { padding: '28px', textAlign: 'center' } },
  contextMenu: { style: { display: 'none' } },
};

export default function ManageBlogs() {
  const router = useRouter();
  const [filterText, setFilterText] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRows, setSelectedRows] = useState([]);
  const [toggleCleared, setToggleCleared] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const adminUserName = useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
    refetchOnMountOrArgChange: true,
    pollingInterval: 180000, // 3 minutes
    skipPollingIfUnfocused: true,
  },);

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const whereCondition = useMemo(() => {
    const conditions = [];
    if (selectedStatus) conditions.push(`ActiveStatus=${selectedStatus}`);
    if (filterText) conditions.push(`BlogName LIKE '%${filterText}%'`);
    return conditions.length > 0 ? ` AND ${conditions.join(" AND ")}` : "";
  }, [selectedStatus, filterText]);

  const { data: blogData, refetch, isLoading, isFetching, isError } = useGetAllBlogListQuery({
    pageSize: rowsPerPage,
    pageIndex: currentPage,
    whereCondition: whereCondition,
    updatedBy: ""
  }, { refetchOnMountOrArgChange: true });

  const [deleteBlog] = useDeleteBlogMutation();
  const [updateStatus] = useUpdateBlogStatusMutation();

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) router.push("/donify-admin/login");
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading && pagePermission.CanRead !== 1) {
      toast.error("You do not have permission to view this page");
      router.push("/donify-admin/dashboard");
    }
  }, [isPermissionsReady, pagePermission, router]);

  const handleApiAction = useCallback(async (actionPromise, successMsg, cb) => {
    try {
      const res = await actionPromise;
      if (res.success) {
        toast.success(res.message || successMsg);
        cb?.();
        await refetch();
      } else {
        toast.error(res.message || "Operation failed.");
      }
    } catch (error) {
      console.error("Action error:", error);
      toast.error("An unexpected error occurred.");
    }
  }, [refetch]);

  const handleDelete = useCallback(async (rows) => {
    if (!rows?.length) return toast.error("No items selected");
    if (!confirm("Are you sure?")) return;
    const idString = rows.map(r => r.BlogID).join(',');
    await handleApiAction(
      deleteBlog({ whereIDData: `BlogID IN (${idString})`, updatedBy: adminUserName }).unwrap(),
      "Blog(s) deleted successfully.",
      () => { setSelectedRows([]); setToggleCleared(p => !p); }
    );
  }, [deleteBlog, handleApiAction, adminUserName]);

  const handleStatusUpdate = useCallback(async (rows, targetStatus) => {
    const needsUpdate = rows.filter(row => row.ActiveStatus !== targetStatus);
    if (needsUpdate.length === 0) return toast.error(`Item Already ${targetStatus === 1 ? "Active" : "Inactive"}`);
    if (!confirm(`Are you sure you want to update status?`)) return;

    const idString = needsUpdate.map(row => row.BlogID).join(',');
    await handleApiAction(
      updateStatus({ whereIDData: `BlogID IN (${idString})`, whereActiveStatus: `ActiveStatus=${targetStatus}`, updatedBy: adminUserName }).unwrap(),
      "Status updated successfully.",
      () => { if (rows.length > 1) { setSelectedRows([]); setToggleCleared(prev => !prev); } }
    );
  }, [adminUserName, updateStatus, handleApiAction]);

  const columns = useMemo(() => [
    {
      name: "Blog Name",
      selector: (row) => row.BlogName,
      sortable: true,
      cell: (row) => (
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div className="user-image" style={{ width: "40px", height: "40px", flexShrink: 0 }}>
            {row.BlogLogo ? (
              <img
                src={`/onlineImages/BlogImages/${row.BlogLogo}`}
                alt="Logo"
                style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "4px" }}
                onError={(e) => { e.target.src = "/admin-assets/images/no-image.png"; }}
              />
            ) : (
              <div className="user-image-none" style={{ width: "100%", height: "100%" }}>{row.RowNumber || row.SerialNo}</div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontWeight: 600 }}>{row.BlogName}</span>
          </div>
        </div>
      ),
      width: "58%",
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
    ...(pagePermission?.CanWrite === 1 || pagePermission?.CanDelete === 1 ? [
      {
        name: "Action",
        cell: (row) => (
          <div style={{ display: "flex", gap: "10px" }}>
            {pagePermission?.CanWrite === 1 && (
              <Link href={`/donify-admin/add-blog?ID=${row.BlogID}`} className="edit-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><g fill="currentColor">
                  <path fillRule="evenodd" d="M13.198 1.22L3.12 11.298a1 1 0 0 0-.282.555l-.705 4.594a1 1 0 0 0 1.14 1.14l4.595-.705a1 1 0 0 0 .555-.281L18.501 6.523a1 1 0 0 0 0-1.414l-3.89-3.89a1 1 0 0 0-1.413 0M4.317 15.404l.448-2.924l9.14-9.14l2.475 2.476l-9.14 9.14z" clipRule="evenodd" /><path d="m11.442 5.247l1.06-1.061l3.242 3.24l-1.061 1.061z" /></g></svg>
              </Link>
            )}
            {pagePermission?.CanDelete === 1 && (
              <button onClick={() => handleDelete([row])} className="edit-icon" style={{ color: 'red' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
              </button>
            )}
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
  ], [handleStatusUpdate, handleDelete, pagePermission]);

  const subHeaderComponent = useMemo(() => (
    <div className="subheader-container">
      <div className="colA">
        <select value={selectedStatus} onChange={(e) => { setSelectedStatus(e.target.value); setCurrentPage(1); }} className="dropdown">
          <option value="">Select Status</option>
          <option value="1">Active</option>
          <option value="0">Inactive</option>
        </select>
        <input type="text" placeholder="Search Blogs" value={filterText} onChange={(e) => { setFilterText(e.target.value); setCurrentPage(1); }} className="searchinput" />
      </div>
      <div className="colB">
        {pagePermission?.CanAdd === 1 && (
          <Link href={"/donify-admin/add-blog"} className="addnew-btn" style={{ width: "110px" }}><span>+</span> Add New</Link>
        )}
      </div>
    </div>
  ), [selectedStatus, filterText]);

  const tableData = useMemo(() => {
    if (isError || !blogData?.success || !blogData?.data) return [];
    return blogData.data;
  }, [blogData, isError]);

  return (
    <main style={{ padding: "24px", position: 'relative', paddingBottom: selectedRows.length > 0 ? '94px' : '24px' }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: "24px" }}>
        <h1 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
          Manage Blogs
        </h1>
        <DataTable
          title=""
          columns={columns}
          data={tableData}
          striped
          pagination
          paginationServer
          paginationTotalRows={blogData?.data?.[0]?.totalAllData || blogData?.data?.[0]?.RecordCount || 0}
          highlightOnHover
          selectableRows={pagePermission?.CanWrite === 1 || pagePermission?.CanDelete === 1}
          onSelectedRowsChange={({ selectedRows: sRows }) => setSelectedRows(sRows)}
          clearSelectedRows={toggleCleared}
          subHeader
          subHeaderComponent={subHeaderComponent}
          paginationRowsPerPageOptions={[10, 25, 50, 100, 500, 1000, 5000, 7000, 10000, 15000, 20000]}
          paginationPerPage={rowsPerPage}
          onChangeRowsPerPage={(n) => { setRowsPerPage(n); setCurrentPage(1); }}
          onChangePage={(p) => setCurrentPage(p)}
          progressPending={isLoading || isFetching}
          progressComponent={<div>{[...Array(5)].map((_, i) => <ServiceSkeleton key={i} />)}</div>}
          customStyles={customStyles}
          noDataComponent={
            <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
              {!isLoading && !isFetching && (isError ? "No record found" : (blogData?.message || "No record found"))}
            </div>
          }
        />
        {selectedRows.length > 0 && (pagePermission?.CanWrite === 1 || pagePermission?.CanDelete === 1) && (
          <div style={{ zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', padding: '10px 32px' }}>
            <span style={{ fontWeight: 600, color: '#555', fontSize: '13px' }}>{selectedRows.length} selected:</span>
            {pagePermission?.CanWrite === 1 && (
              <>
                <button onClick={() => handleStatusUpdate(selectedRows, 1)} style={{ padding: '7px 18px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Active</button>
                <button onClick={() => handleStatusUpdate(selectedRows, 0)} style={{ padding: '7px 18px', background: '#f97316', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Inactive</button>
              </>
            )}
            {pagePermission?.CanDelete === 1 && (
              <button onClick={() => handleDelete(selectedRows)} style={{ padding: '7px 18px', background: 'red', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Delete</button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
