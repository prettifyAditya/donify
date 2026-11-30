'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from 'next/navigation';
import { useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import Link from "next/link";
import toast from "react-hot-toast";
import { useGetAllGalleryQuery, useDeleteGalleryItemMutation } from "@/store/backendSlice/galleryAPISlice";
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

export default function ManageGallery() {
  const router = useRouter();
  const [filterText, setFilterText] = useState("");
  const [selectedRows, setSelectedRows] = useState([]);
  const [toggleCleared, setToggleCleared] = useState(false);
  const [activeVideo, setActiveVideo] = useState(null);

  const adminUserName = useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
      refetchOnMountOrArgChange: true,
      pollingInterval: 180000, // 3 minutes
      skipPollingIfUnfocused: true,
    },);

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const { data: galleryData, refetch, isLoading, isFetching, isError } = useGetAllGalleryQuery(undefined, { refetchOnMountOrArgChange: true });

  const [deleteGallery] = useDeleteGalleryItemMutation();

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) window.location.href = "/donify-admin/login";
  }, [isAuthCheckSuccess, checkData]);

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

    for (const row of rows) {
      await handleApiAction(
        deleteGallery(row.GalleryID).unwrap(),
        "Item deleted successfully."
      );
    }
    setSelectedRows([]);
    setToggleCleared(p => !p);
  }, [deleteGallery, handleApiAction]);

  const getAutoplayUrl = (url) => {
    if (!url) return "";
    let finalUrl = url;
    if (finalUrl.includes("youtube.com/embed/")) {
      finalUrl += finalUrl.includes("?") ? "&autoplay=1" : "?autoplay=1";
    }
    return finalUrl;
  };

  const columns = useMemo(() => [
    {
      name: "Gallery Information",
      selector: (row) => row.GalleryTitle,
      sortable: true,
      cell: (row) => (
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            onClick={() => row.GalleryType === "Video" && setActiveVideo(row.GalleryVideoURL)}
            style={{ position: 'relative', width: '40px', height: '40px', borderRadius: '4px', overflow: 'hidden', cursor: row.GalleryType === "Video" ? 'pointer' : 'default' }}
          >
            <img
              src={`/uploads/onlineImages/GalleryImages/${row.GalleryImage}`}
              alt={"Img"}
              style={{ width: '40px', height: '40px', objectFit: 'cover' }}
              onError={(e) => {
                e.target.src = "/icon/donify.svg";
              }}
            />
            {row.GalleryType === "Video" && (
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z" /></svg>
              </div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontWeight: 600 }}>{row.GalleryTitle || "Untitled"}</span>
            <small style={{ color: '#666' }}>Type: {row.GalleryType}</small>
          </div>
        </div>
      ),
      width: "72%",
    },
    {
      name: "Status",
      cell: (row) => (
        <span style={{ color: row.ActiveStatus ? "green" : "red" }}>{row.ActiveStatus ? "Active" : "Inactive"}</span>
      ),
      width: "120px",
    },
    {
      name: "Manage Media",
      cell: (row) => (
        row.GalleryType === "Image" ? (
          <a href={`/donify-admin/manage-photos?GalleryID=${row.GalleryID}`} style={{ color: '#F48120', fontWeight: '500', fontSize: '12px', border: '1px solid #F48120', padding: '4px 8px', borderRadius: '4px', textDecoration: 'none' }}>
            Manage Photos
          </a>
        ) : (
          <button
            onClick={() => setActiveVideo(row.GalleryVideoURL)}
            style={{ color: '#007bff', background: 'none', border: '1px solid #007bff', fontWeight: '500', fontSize: '12px', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            Play Video
          </button>
        )
      ),
      width: "150px"
    },
    ...(pagePermission?.CanWrite === 1 || pagePermission?.CanDelete === 1 ? [
      {
        name: "Action",
        cell: (row) => (
          <div style={{ display: "flex", gap: "10px" }}>
            {pagePermission?.CanWrite === 1 && (
              <a href={`/donify-admin/add-gallery?ID=${row.GalleryID}`} className="edit-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><g fill="currentColor">
                  <path fillRule="evenodd" d="M13.198 1.22L3.12 11.298a1 1 0 0 0-.282.555l-.705 4.594a1 1 0 0 0 1.14 1.14l4.595-.705a1 1 0 0 0 .555-.281L18.501 6.523a1 1 0 0 0 0-1.414l-3.89-3.89a1 1 0 0 0-1.413 0M4.317 15.404l.448-2.924l9.14-9.14l2.475 2.476l-9.14 9.14z" clipRule="evenodd" /><path d="m11.442 5.247l1.06-1.061l3.242 3.24l-1.061 1.061z" /></g></svg>
              </a>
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
    ] : [])
  ], [handleDelete]);

  const filteredData = useMemo(() => {
    if (isError || !galleryData?.success || !galleryData?.data) return [];
    return galleryData.data.filter(item =>
      (item.GalleryTitle?.toLowerCase().includes(filterText.toLowerCase()))
    );
  }, [galleryData, filterText, isError]);

  const subHeaderComponent = useMemo(() => (
    <div className="subheader-container">
      <div className="colA">
        <input type="text" placeholder="Search Gallery" value={filterText} onChange={(e) => setFilterText(e.target.value)} className="searchinput" />
      </div>
      <div className="colB">
        {pagePermission?.CanAdd === 1 && (
          <a href={"/donify-admin/add-gallery"} className="addnew-btn" style={{ width: "110px", textDecoration: 'none' }}><span>+</span> Add New</a>
        )}
      </div>
    </div>
  ), [filterText]);

  return (
    <main style={{ padding: "24px", position: 'relative', paddingBottom: selectedRows.length > 0 ? '94px' : '24px' }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: "24px" }}>
        <h1 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
          Manage Gallery
        </h1>
        <DataTable
          title=""
          columns={columns}
          data={filteredData}
          striped
          pagination
          paginationRowsPerPageOptions={[10, 25, 50, 100, 500, 1000, 5000, 7000, 10000, 15000, 20000]}
          highlightOnHover
          selectableRows={pagePermission?.CanDelete === 1}
          onSelectedRowsChange={({ selectedRows: sRows }) => setSelectedRows(sRows)}
          clearSelectedRows={toggleCleared}
          subHeader
          subHeaderComponent={subHeaderComponent}
          progressPending={isLoading || isFetching}
          progressComponent={<div>{[...Array(5)].map((_, i) => <ServiceSkeleton key={i} />)}</div>}
          customStyles={customStyles}
          noDataComponent={
            <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
              {!isLoading && !isFetching && (isError ? "No record found" : (galleryData?.message || "No record found"))}
            </div>
          }
        />
        {selectedRows.length > 0 && pagePermission?.CanDelete === 1 && (
          <div style={{ zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', padding: '10px 32px' }}>
            <span style={{ fontWeight: 600, color: '#555', fontSize: '13px' }}>{selectedRows.length} selected:</span>
            <button onClick={() => handleDelete(selectedRows)} style={{ padding: '7px 18px', background: 'red', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Delete</button>
          </div>
        )}

        {/* Inline Video Popup */}
        {activeVideo && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: '800px', aspectRatio: '16/9', backgroundColor: '#000', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
              <button
                onClick={() => setActiveVideo(null)}
                style={{ position: 'absolute', top: '10px', right: '10px', width: '30px', height: '30px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', cursor: 'pointer', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}
              >
                ✕
              </button>
              <iframe
                src={getAutoplayUrl(activeVideo)}
                style={{ width: '100%', height: '100%', border: 'none' }}
                allow="autoplay; encrypted-media"
                allowFullScreen
              ></iframe>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
