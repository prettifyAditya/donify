'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from 'next/navigation';
import DataTable from "react-data-table-component";
import Link from "next/link";
import toast from "react-hot-toast";
import "react-loading-skeleton/dist/skeleton.css";
import {
  useGetAllStaticListQuery,
} from "@/store/backendSlice/staticAPISlice";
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

export default function ManageStatics() {
  const router = useRouter();
  const [filterText, setFilterText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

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

  const { data: staticData, isLoading, isFetching, isError } = useGetAllStaticListQuery({
    pageSize: rowsPerPage,
    pageIndex: currentPage,
    whereCondition: "",
    updatedBy: ""
  }, { refetchOnMountOrArgChange: true });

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

  const columns = useMemo(() => [
    {
      name: "Static Name",
      selector: (row) => row.StaticName,
      sortable: true,
      cell: (row) => (
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div className="user-image-none">{row.RowNumber || row.SerialNo}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span>{row.StaticName}</span>
          </div>
        </div>
      ),
      width: "92%",
    },
    ...(pagePermission?.CanWrite === 1 ? [{
      name: "Action",
      cell: (row) => (
        <div style={{ display: "flex", gap: "10px" }}>
          <Link href={`/donify-admin/add-statics?ID=${row.StaticID}`} className="edit-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20">
              <g fill="currentColor">
                <path fillRule="evenodd" d="M13.198 1.22L3.12 11.298a1 1 0 0 0-.282.555l-.705 4.594a1 1 0 0 0 1.14 1.14l4.595-.705a1 1 0 0 0 .555-.281L18.501 6.523a1 1 0 0 0 0-1.414l-3.89-3.89a1 1 0 0 0-1.413 0M4.317 15.404l.448-2.924l9.14-9.14l2.475 2.476l-9.14 9.14z" clipRule="evenodd" />
                <path d="m11.442 5.247l1.06-1.061l3.242 3.24l-1.061 1.061z" />
              </g>
            </svg>
          </Link>
        </div>
      ),
      width: "5%",
    }] : []),
  ], [pagePermission]);

  const subHeaderComponent = useMemo(() => (
    <div className="subheader-container">
      <div className="colA">
        <input
          type="text"
          placeholder="Search Keywords"
          value={filterText}
          onChange={(e) => { setFilterText(e.target.value); setCurrentPage(1); }}
          className="searchinput"
        />
      </div>
      {/* <div className="colB">
        {pagePermission?.CanAdd === 1 && (
          <Link href={"/donify-admin/add-statics"} className="addnew-btn" style={{ width: "110px" }}>
            <span>+</span> Add New
          </Link>
        )}
      </div> */}
    </div>
  ), [filterText]);

  const SkeletonLoader = useCallback(() => (
    <div>
      {[...Array(10)].map((_, i) => (
        <ServiceSkeleton key={i} />
      ))}
    </div>
  ), []);

  const tableData = useMemo(() => {
    if (isError || !staticData?.success || !staticData?.data) return [];
    const rawData = staticData.data;
    return rawData.filter((item) => {
      const searchText = filterText.toLowerCase();
      const matchesText =
        item.StaticName?.toLowerCase().includes(searchText) ||
        item.MetaTitle?.toLowerCase().includes(searchText) ||
        item.MetaKeywords?.toLowerCase().includes(searchText);
      return matchesText;
    });
  }, [staticData, filterText, isError]);

  return (
    <main style={{ padding: "24px" }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: "24px" }}>
        <h1 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
          Manage Static Pages
        </h1>
      <DataTable
        title=""
        columns={columns}
        data={tableData}
        striped
        pagination
        paginationServer
        paginationTotalRows={staticData?.data?.[0]?.totalAllData || staticData?.data?.[0]?.RecordCount || 0}
        highlightOnHover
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
            {!isLoading && !isFetching && (isError ? "No record found" : (staticData?.message || "No record found"))}
          </div>
        }
        contextMessage={{ singular: '', plural: '', message: '' }}
        customStyles={customStyles}
      />
      </div>
    </main>
  );
}
