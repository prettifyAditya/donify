'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from 'next/navigation';
import DataTable from "react-data-table-component";
import Link from "next/link";
import toast from "react-hot-toast";
import "react-loading-skeleton/dist/skeleton.css";
import {
  useGetAllCityListQuery,
  useDeleteCityMutation,
  useUpdateCityStatusMutation
} from "@/store/backendSlice/cityAPISlice";
import { useGetAllCountryForDropdownQuery } from "@/store/backendSlice/countryAPISlice";
import { useGetAllStateForDropdownQuery } from "@/store/backendSlice/stateAPISlice";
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

export default function ManageCity() {
  const router = useRouter();
  const [filterText, setFilterText] = useState("");
  const [selectedOption, setSelectedOption] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRows, setSelectedRows] = useState([]);
  const [toggleCleared, setToggleCleared] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
      refetchOnMountOrArgChange: true,
      pollingInterval: 180000, // 3 minutes
      skipPollingIfUnfocused: true,
    },);

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const whereCondition = useMemo(() => {
    const conditions = [];
    if (selectedOption) conditions.push(`ActiveStatus=${selectedOption}`);
    if (selectedCountry) conditions.push(`CountryName='${selectedCountry}'`);
    if (selectedState) conditions.push(`StateName='${selectedState}'`);
    if (filterText) conditions.push(`(CityName LIKE '%${filterText}%' OR StateName LIKE '%${filterText}%' OR CountryName LIKE '%${filterText}%')`);
    return conditions.length > 0 ? ` AND ${conditions.join(" AND ")}` : "";
  }, [selectedOption, selectedCountry, selectedState, filterText]);

  const { data: cityData, refetch, isLoading, isFetching, isError } = useGetAllCityListQuery(
    { pageSize: rowsPerPage, pageIndex: currentPage, whereCondition: whereCondition, updatedBy: "" },
    { refetchOnMountOrArgChange: true }
  );

  const { data: countryDD } = useGetAllCountryForDropdownQuery();

  // Get the CountryID from the selected country name for state dropdown
  const selectedCountryID = useMemo(() => {
    if (!selectedCountry || !countryDD?.data) return null;
    const found = countryDD.data.find(c => c.CountryName === selectedCountry);
    return found?.CountryID || null;
  }, [selectedCountry, countryDD]);

  const { data: stateDD } = useGetAllStateForDropdownQuery(selectedCountryID, {
    skip: !selectedCountryID,
  });

  const [deleteCity] = useDeleteCityMutation();
  const [updateStatus] = useUpdateCityStatusMutation();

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
      const ok = typeof res === 'object' ? res.success !== false : true;
      const msg = typeof res === 'object' ? res.message : successMsg;
      if (ok) {
        toast.success(msg || successMsg);
        cb?.();
        await refetch();
      } else {
        toast.error(msg || "Failed.");
      }
    } catch (e) {
      if (e?.status === 'PARSING_ERROR' && e?.originalStatus === 200) {
        toast.success(successMsg);
        cb?.();
        await refetch();
      } else {
        toast.error("Error occurred.");
      }
    }
  }, [refetch]);

  const handleDelete = useCallback(async (rows) => {
    if (!rows?.length) return toast.error("No items selected");
    if (!confirm("Are you sure?")) return;
    const idString = rows.map(r => r.CityID).join(',');
    await handleApiAction(
      deleteCity({ whereIDData: `CityID IN (${idString})`, updatedBy: "Admin" }).unwrap(),
      "City deleted.",
      () => { setSelectedRows([]); setToggleCleared(p => !p); }
    );
  }, [deleteCity, handleApiAction]);

  const handleStatusUpdate = useCallback(async (rows, targetStatus) => {
    const needsUpdate = rows.filter(r => r.ActiveStatus !== targetStatus);
    if (!needsUpdate.length) return toast.error(`Already ${targetStatus ? "Active" : "Inactive"}`);
    if (!confirm("Update status?")) return;
    const idString = needsUpdate.map(r => r.CityID).join(',');
    await handleApiAction(
      updateStatus({ whereIDData: `CityID IN (${idString})`, whereActiveStatus: `ActiveStatus=${targetStatus}`, updatedBy: "Admin" }).unwrap(),
      "Status updated.",
      () => { if (rows.length > 1) { setSelectedRows([]); setToggleCleared(p => !p); } }
    );
  }, [updateStatus, handleApiAction]);

  const columns = useMemo(() => [
    {
      name: "City Name",
      selector: (row) => row.CityName,
      sortable: true,
      cell: (row) => (
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div className="user-image-none">{row.RowNumber || row.SerialNo}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span>{row.CityName}</span>
            <small style={{ color: "#999" }}>
              {row.StateName || ""}{row.CountryName ? `, ${row.CountryName}` : ""}
            </small>
          </div>
        </div>
      ),
      width: "60%",
    },
    ...(pagePermission?.CanWrite === 1 ? [
      {
        name: "Status",
        cell: (row) => (
          <>
            <span style={{ color: row.ActiveStatus ? "green" : "red" }}>
              {row.ActiveStatus ? "Active" : "Inactive"}
            </span>
            <button
              className="approve-btn"
              style={{ color: row.ActiveStatus ? "red" : "green", marginLeft: "12px" }}
              onClick={() => handleStatusUpdate([row], row.ActiveStatus ? 0 : 1)}
            >
              {row.ActiveStatus ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15l-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152l2.758 3.15a1.2 1.2 0 0 1 0 1.698" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21 7L9 19l-5.5-5.5l1.41-1.41L9 16.17L19.59 5.59z" />
                </svg>
              )}
            </button>
          </>
        ),
        width: "120px",
      },
      {
        name: "Action",
        cell: (row) => (
          <Link href={`/donify-admin/add-city?ID=${row.CityID}`} className="edit-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20">
              <g fill="currentColor">
                <path fillRule="evenodd" d="M13.198 1.22L3.12 11.298a1 1 0 0 0-.282.555l-.705 4.594a1 1 0 0 0 1.14 1.14l4.595-.705a1 1 0 0 0 .555-.281L18.501 6.523a1 1 0 0 0 0-1.414l-3.89-3.89a1 1 0 0 0-1.413 0M4.317 15.404l.448-2.924l9.14-9.14l2.475 2.476l-9.14 9.14z" clipRule="evenodd" />
                <path d="m11.442 5.247l1.06-1.061l3.242 3.24l-1.061 1.061z" />
              </g>
            </svg>
          </Link>
        ),
        width: "80px",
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
      width: "180px",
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
      width: "150px",
    },
  ], [handleStatusUpdate, pagePermission]);

  const subHeaderComponent = useMemo(() => (
    <div className="subheader-container">
      <div className="colA">
        <select
          value={selectedOption}
          onChange={(e) => { setSelectedOption(e.target.value); setCurrentPage(1); }}
          className="dropdown"
        >
          <option value="">Select Status</option>
          <option value="1">Active</option>
          <option value="0">Inactive</option>
        </select>
        <select
          value={selectedCountry}
          onChange={(e) => {
            setSelectedCountry(e.target.value);
            setSelectedState("");
            setCurrentPage(1);
          }}
          className="dropdown"
        >
          <option value="">Select Country</option>
          {(countryDD?.data || []).map((c) => (
            <option key={c.CountryID} value={c.CountryName}>{c.CountryName}</option>
          ))}
        </select>
        <select
          value={selectedState}
          onChange={(e) => { setSelectedState(e.target.value); setCurrentPage(1); }}
          className="dropdown"
          disabled={!selectedCountry}
        >
          <option value="">Select State</option>
          {(stateDD?.data || []).map((s) => (
            <option key={s.StateID} value={s.StateName}>{s.StateName}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Search Keywords"
          value={filterText}
          onChange={(e) => { setFilterText(e.target.value); setCurrentPage(1); }}
          className="searchinput"
        />
      </div>
      <div className="colB">
        {pagePermission?.CanAdd === 1 && (
          <Link href="/donify-admin/add-city" className="addnew-btn" style={{ width: "110px" }}>
            <span>+</span> Add New
          </Link>
        )}
      </div>
    </div>
  ), [selectedOption, selectedCountry, selectedState, filterText, countryDD, stateDD]);

  const SkeletonLoader = useCallback(() => (
    <div>
      {[...Array(10)].map((_, i) => (
        <ServiceSkeleton key={i} />
      ))}
    </div>
  ), []);

  const tableData = useMemo(() => {
    if (isError || !cityData?.success || !cityData?.data) return [];
    return cityData.data;
  }, [cityData, isError]);

  return (
    <main style={{ padding: "24px", position: 'relative', paddingBottom: selectedRows.length > 0 ? '94px' : '24px' }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: "24px" }}>
        <h1 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
          Manage City
        </h1>
        <DataTable
          title=""
          columns={columns}
          data={tableData}
          striped
          pagination
          paginationServer
          paginationTotalRows={cityData?.data?.[0]?.totalAllData || cityData?.data?.[0]?.RecordCount || 0}
          highlightOnHover
          selectableRows={pagePermission?.CanWrite === 1}
          onSelectedRowsChange={({ selectedRows: s }) => setSelectedRows(s)}
          clearSelectedRows={toggleCleared}
          selectableRowsHighlight
          subHeader
          subHeaderComponent={subHeaderComponent}
          paginationRowsPerPageOptions={[10, 25, 50, 100, 500, 1000, 5000, 7000, 10000, 15000, 20000]}
          paginationPerPage={rowsPerPage}
          onChangeRowsPerPage={(n) => { setRowsPerPage(n); setCurrentPage(1); }}
          onChangePage={(p) => setCurrentPage(p)}
          subHeaderWrap
          progressPending={isLoading || isFetching}
          progressComponent={<SkeletonLoader />}
          responsive
          noDataComponent={
            <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
              {!isLoading && !isFetching && (isError ? "No record found" : (cityData?.message || "No record found"))}
            </div>
          }
          contextMessage={{ singular: '', plural: '', message: '' }}
          customStyles={customStyles}
        />
        {selectedRows.length > 0 && (
          <div style={{ zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', padding: '10px 32px' }}>
            <span style={{ fontWeight: 600, color: '#555', fontSize: '13px', marginRight: '6px' }}>
              {selectedRows.length} selected:
            </span>
            <button
              onClick={() => handleStatusUpdate(selectedRows, 1)}
              style={{ padding: '7px 18px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '5px', fontSize: '13px', cursor: 'pointer' }}
            >
              Active
            </button>
            <button
              onClick={() => handleStatusUpdate(selectedRows, 0)}
              style={{ padding: '7px 18px', background: '#f97316', color: 'white', border: 'none', borderRadius: '5px', fontSize: '13px', cursor: 'pointer' }}
            >
              Inactive
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
