"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import DataTable, { TableColumn } from "react-data-table-component";
import Link from "next/link";
import toast from "react-hot-toast";
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
import AdminStaticData from "@/components/backendcomponents/AdminStaticData.json";
import { useCheckLoginQuery, useGetUsersQuery, useGetUserByIdQuery, useSavePermissionMutation, useGetUserPermissionsQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";

const STBG_TEAL = "#016F6C";
const STBG_ORANGE = "#F48120";

type User = {
  UserID: number;
  UserFullName: string;
  Role: string;
  RoleID?: number;
  UserEmailID: string;
  UserMobileNo: string;
  ProfileImage: string;
  UserName: string;
  Passwords?: string;
  Password?: string;
  ActiveStatus: number;
};

type Permissions = {
  CanRead: number;
  CanWrite: number;
  CanDelete: number;
  CanAdd: number;
};

type Page = {
  PageID: string | number;
  Header: string;
  PageName: string;
  PageIcon: string;
  PageRoute: string;
};

export default function ManageUserData() {
  const router = useRouter();
  const Menu = AdminStaticData.Menu.items;
  const [pages, setPages] = useState<Page[]>([]);
  const [UserData, setUserData] = useState<User[]>([]);
  const [filterText, setFilterText] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userPermissions, setUserPermissions] = useState<{ [pageId: string]: Permissions }>({});
  const [savePermission, { isLoading: isSavingPermission }] = useSavePermissionMutation();
  const userID = selectedUser?.UserID ?? null;

  const { data: checkData, isSuccess: isAuthSuccess } = useCheckLoginQuery(undefined, {
    refetchOnMountOrArgChange: true,
    pollingInterval: 10000,
  });

  const pagePermission = usePagePermission(checkData);
  const { data: users, refetch } = useGetUsersQuery(undefined);
  const { data: userData } = useGetUserByIdQuery(userID, {
    skip: !userID,
  });
  const { data: userPermissionsData } = useGetUserPermissionsQuery(userID, {
    skip: !userID,
  });



  useEffect(() => {
    if (isAuthSuccess && !checkData?.loggedIn) {
      router.push("/donify-admin/login");
    }
  }, [isAuthSuccess, checkData, router]);

  useEffect(() => {
    if (checkData?.loggedIn && pagePermission && !pagePermission.isLoading && pagePermission.CanRead !== 1) {
      toast.error("You do not have permission to view this page");
      router.push("/donify-admin/dashboard");
    }
  }, [checkData, pagePermission, router]);

  useEffect(() => {
    if (userID && userPermissionsData && userPermissionsData.success) {
      const perms: { [pageId: string]: Permissions } = {};
      userPermissionsData.data.forEach((p: any) => {
        perms[p.PageID.toString()] = {
          CanRead: p.CanRead,
          CanWrite: p.CanWrite,
          CanDelete: p.CanDelete,
          CanAdd: p.CanAdd,
        };
      });
      setUserPermissions(perms);
    }
  }, [userID, userPermissionsData]);

  useEffect(() => {
    const mappedPages: Page[] = Menu.flatMap((item) => {
      const basePage: Page = {
        PageID: item.PageID,
        Header: "",
        PageName: item.title,
        PageIcon: item.icon,
        PageRoute: item.url,
      };

      const childPages: Page[] =
        item.MoreItem?.map((sub: any) => ({
          PageID: sub.PageID,
          Header: item.title,
          PageName: sub.title,
          PageIcon: sub.icon,
          PageRoute: sub.url,
        })) || [];

      return [basePage, ...childPages];
    });
    setPages(mappedPages);
  }, [Menu]);

  useEffect(() => {
    if (users && users.success) {
      setUserData(users.data);
    }
  }, [users]);

  const handlePermissionChange = (pageId: string, perm: keyof Permissions, checked: boolean) => {
    setUserPermissions((prev) => ({
      ...prev,
      [pageId]: {
        ...prev[pageId] || { CanRead: 0, CanWrite: 0, CanDelete: 0, CanAdd: 0 },
        [perm]: checked ? 1 : 0,
      },
    }));
  };

  const handleSelectAll = (checked: boolean) => {
    const newPermissions = { ...userPermissions };
    const filteredPages = pages.filter(p => p.PageRoute !== "#" && p.PageID !== 54);

    filteredPages.forEach(page => {
      newPermissions[page.PageID.toString()] = {
        CanRead: checked ? 1 : 0,
        CanAdd: checked ? 1 : 0,
        CanWrite: checked ? 1 : 0,
        CanDelete: checked ? 1 : 0,
      };
    });

    setUserPermissions(newPermissions);
  };

  const handleSavePermissions = async () => {
    if (!selectedUser) return;
    if (pagePermission?.CanWrite !== 1) {
      toast.error("You do not have permission to update permissions");
      return;
    }

    try {
      const permissionPromises = pages.filter(p => p.PageRoute !== "#").map((page) => {
        const p = userPermissions[page.PageID.toString()] || {
          CanRead: 0,
          CanAdd: 0,
          CanWrite: 0,
          CanDelete: 0,
        };
        return savePermission({
          pageID: Number(page.PageID),
          userID: Number(selectedUser.UserID),
          canRead: p.CanRead ?? 0,
          canAdd: p.CanAdd ?? 0,
          canWrite: p.CanWrite ?? 0,
          canDelete: p.CanDelete ?? 0,
          updatedBy: (checkData as any)?.user?.UserFullName || "Admin"
        }).unwrap();
      });

      await Promise.all(permissionPromises);
      toast.success("Permissions updated successfully");
      await refetch();
      setIsPopupOpen(false);
    } catch (error) {
      console.error("Error updating permissions:", error);
      toast.error("Error updating permissions");
    }
  };

  const openMessagePopup = (user: User) => {
    setSelectedUser(user);
    setIsPopupOpen(true);
  };

  const handleApprove = async (id: number, currentStatus: number) => {
    if (pagePermission?.CanWrite !== 1) {
      toast.error("You do not have permission to update status");
      return;
    }
    const confirmed = confirm("Are you sure you want to update this status?");
    if (!confirmed) return;
    try {
      const updatedStatus = currentStatus === 1 ? 0 : 1;
      const response = await axios.post(
        `${apiUrl}/auth/update-status`,
        {
          loginID: id,
          ActiveStatus: updatedStatus,
        },
        { withCredentials: true }
      );

      if (response.data.success) {
        toast.success("Status updated successfully");
        await refetch();
      } else {
        toast.error("Failed to update status");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Error updating status");
    }
  };

  const columns: TableColumn<User>[] = [
    {
      name: "User Details",
      selector: (row) => row.UserFullName,
      sortable: true,
      cell: (row) => (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "4px 0" }}>
          {row.ProfileImage ? (
            <img src={`/OnlineImages/AuthImages/${row.ProfileImage}`} alt={row.UserName} className="user-image" style={{ width: "35px", height: "35px", borderRadius: "50%", objectFit: "cover" }} />
          ) : (
            <div className="user-image-none" style={{ width: "35px", height: "35px", borderRadius: "50%", backgroundColor: STBG_TEAL, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", fontWeight: "600" }}>{row.UserFullName ? row.UserFullName[0].toUpperCase() : "U"}</div>
          )}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontWeight: "600", color: "#333", fontSize: "13px" }}>{row.UserFullName}</span>
            <span style={{ color: "#777", fontSize: "11px" }}>{row.UserName}</span>
          </div>
        </div>
      ),
      width: "68%",
    },
    {
      name: "Role",
      selector: (row) => row.Role || "",
      sortable: true,
      cell: (row) => (
        <span style={{
          padding: "2px 8px",
          borderRadius: "12px",
          fontSize: "11px",
          backgroundColor: row.RoleID === 1 ? "#ffe5d0" : row.RoleID === 2 ? "#e0f2f2" : "#f1f5f9",
          color: row.RoleID === 1 ? "#d35400" : row.RoleID === 2 ? "#016fb9" : "#64748b",
          fontWeight: "500"
        }}>
          {row.Role || (
            row.RoleID === 1 ? "Admin" :
              row.RoleID === 2 ? "Donate Monthly" :
                row.RoleID === 3 ? "NGO" :
                  row.RoleID === 4 ? "Customer" :
                    row.RoleID === 5 ? "Website" :
                      row.RoleID === 6 ? "Lead" :
                        row.RoleID === 7 ? "SEO" : "N/A"
          )}
        </span>
      ),
      width: "120px",
    },
    {
      name: "Permissions",
      cell: (row) => (
        <button onClick={() => openMessagePopup(row)} className="message-btn" style={{ fontSize: "10px", padding: "4px 8px" }}>
          View/Edit
        </button>
      ),
      width: "120px",
    },
    {
      name: "Status",
      cell: (row) => (
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{
            color: row.ActiveStatus ? "#27ae60" : "#e74c3c",
            fontSize: "11px",
            fontWeight: "600",
            textTransform: "uppercase"
          }}>
            {row.ActiveStatus ? "Active" : "Inactive"}
          </span>
          {pagePermission?.CanWrite === 1 && (
            <button
              className="approve-btn"
              style={{ color: row.ActiveStatus ? "#e74c3c" : "#27ae60", padding: 0, background: "none", border: "none" }}
            >
            </button>
          )}
        </div>
      ),
      width: "130px",
    },
    ...(pagePermission?.CanWrite === 1
      ? [{
        name: "Edit",
        cell: (row: User) => (
          <Link href={`/donify-admin/addupd-user?UserID=${row.UserID}`} className="edit-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20">
              <g fill="currentColor">
                <path fillRule="evenodd" d="M13.198 1.22L3.12 11.298a1 1 0 0 0-.282.555l-.705 4.594a1 1 0 0 0 1.14 1.14l4.595-.705a1 1 0 0 0 .555-.281L18.501 6.523a1 1 0 0 0 0-1.414l-3.89-3.89a1 1 0 0 0-1.413 0M4.317 15.404l.448-2.924l9.14-9.14l2.475 2.476l-9.14 9.14z" clipRule="evenodd" />
                <path d="m11.442 5.247l1.06-1.061l3.242 3.24l-1.061 1.061z" />
              </g>
            </svg>
          </Link>
        ),
        width: "135px",
      }]
      : []),
  ];

  const filteredData = UserData.filter((item) => {
    const searchText = filterText.toLowerCase();
    const matchesText = item.UserFullName?.toLowerCase().includes(searchText) || item.UserName?.toLowerCase().includes(searchText) || item.UserEmailID?.toLowerCase().includes(searchText);
    const matchesStatus = !selectedStatus || item.ActiveStatus.toString() === selectedStatus;
    const matchesRole = !selectedRole || item.RoleID?.toString() === selectedRole;
    return matchesText && matchesStatus && matchesRole;
  });

  const subHeaderComponent = (
    <div className="subheader-container" style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "15px", flexWrap: "wrap", marginBottom: "15px" }}>
      <div className="colA" style={{ display: "flex", gap: "10px", flex: 1 }}>
        <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className="dropdown" style={{ height: "35px", fontSize: "12px" }}>
          <option value="">Select Status</option>
          <option value="1">Active</option>
          <option value="0">Inactive</option>
        </select>
        <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className="dropdown" style={{ height: "35px", fontSize: "12px" }}>
          <option value="">Select Role</option>
          <option value="1">Admin</option>
          <option value="2">Donate Monthly</option>
          <option value="3">NGO</option>
          <option value="4">Customer</option>
          <option value="5">Website</option>
          <option value="6">Lead</option>
          <option value="7">SEO</option>
        </select>
        <input type="text" placeholder="Search by name, username, email..." value={filterText} onChange={(e) => setFilterText(e.target.value)} className="searchinput" style={{ flex: 1, maxWidth: "300px", height: "35px", fontSize: "12px" }} />
      </div>
      <div className="colB">
        {pagePermission?.CanAdd === 1 && (
          <Link href={"/donify-admin/addupd-user"} className="addnew-btn" style={{ width: "110px" }}>
            <span>+</span> Add New
          </Link>
        )}
      </div>
    </div>
  );

  const customStyles = {
    headCells: {
      style: {
        fontSize: '15px',
        fontWeight: 'bold',
        backgroundColor: '#f4f7f6',
        color: '#333',
      },
    },
    cells: {
      style: {
        fontSize: '11.5px',
        color: '#555',
      },
    },
  };

  return (
    <main style={{ padding: "24px" }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: "24px" }}>
        <h1 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
          Manage User Access
        </h1>
      <DataTable
        title=""
        columns={columns}
        data={filteredData}
        striped
        pagination
        highlightOnHover
        selectableRowsHighlight
        subHeader
        subHeaderComponent={subHeaderComponent}
        paginationRowsPerPageOptions={[10, 30, 50, 100]}
        subHeaderWrap
        responsive
        customStyles={customStyles as any}
      />
      {isPopupOpen && selectedUser && (
        <div className="popup-overlay manage_user_pop">
          <div className="popup-box">
            <button className="close-btn" onClick={() => setIsPopupOpen(false)}>×</button>
            <h2>User Details</h2>
            <div style={{ marginBottom: "5px" }}>
              <p><strong>Name:</strong> {selectedUser.UserFullName}</p>
              <p><strong>Role:</strong>
                {selectedUser.Role || (
                  selectedUser.RoleID === 2 ? "Admin" :
                    selectedUser.RoleID === 3 ? "SEO" :
                      selectedUser.RoleID === 4 ? "NGO" :
                        selectedUser.RoleID === 5 ? "Program" :
                          selectedUser.RoleID === 6 ? "Fundraiser" :
                            selectedUser.RoleID === 7 ? "Latest Updates" :
                              selectedUser.RoleID === 8 ? "Website Master" :
                                selectedUser.RoleID === 9 ? "Doner" :
                                  selectedUser.RoleID === 10 ? "Sales" :
                                    selectedUser.RoleID === 11 ? "Finance Manager" :
                                      selectedUser.RoleID === 12 ? "HR Manager" :
                                        selectedUser.RoleID === 13 ? "Marketing Executive" :
                                          selectedUser.RoleID === 14 ? "Content Manager" :
                                            selectedUser.RoleID === 15 ? "Guest User" : "N/A"
                )}
              </p>
              <p><strong>Email:</strong> {selectedUser.UserEmailID}</p>
              <p><strong>Phone:</strong> {selectedUser.UserMobileNo}</p>
              <p><strong>UserName:</strong> {selectedUser.UserName}</p>
              <p><strong>Password:</strong> {selectedUser.Password || selectedUser.Passwords}</p>
            </div>
            <h2 style={{ marginTop: "2rem" }}>Pages Permission</h2>
            <div style={{ maxHeight: "700px", overflowY: "auto", border: "1px solid #eee", borderRadius: "8px" }}>
              <table className="inputTable" style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                <thead style={{ position: "sticky", top: 0, backgroundColor: "#fafafa", zIndex: 1 }}>
                  <tr>
                    <th style={{ border: "1px solid #eee", padding: "8px", textAlign: "left" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <input
                          type="checkbox"
                          onChange={(e) => handleSelectAll(e.target.checked)}
                          title="Select/Deselect All Permissions"
                          style={{ cursor: "pointer" }}
                        />
                        Page Name
                      </div>
                    </th>
                    <th style={{ border: "1px solid #eee", padding: "8px", textAlign: "center" }}>Read</th>
                    <th style={{ border: "1px solid #eee", padding: "8px", textAlign: "center" }}>Write</th>
                    <th style={{ border: "1px solid #eee", padding: "8px", textAlign: "center" }}>Delete</th>
                    <th style={{ border: "1px solid #eee", padding: "8px", textAlign: "center" }}>Add</th>
                  </tr>
                </thead>
                <tbody>
                  {pages
                    .filter((page) => page.PageRoute !== "#" && page.PageID !== 54)
                    .map((page) => {
                      const perms = userPermissions[page.PageID.toString()] || {
                        CanRead: 0,
                        CanWrite: 0,
                        CanDelete: 0,
                        CanAdd: 0,
                      };
                      return (
                        <tr key={`${page.PageID}`} style={{ transition: "background 0.2s" }} onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#fcfcfc")} onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "transparent")}>
                          <td style={{ border: "1px solid #eee", padding: "6px 8px" }}>{page.PageName}</td>
                          <td style={{ border: "1px solid #eee", padding: "6px", textAlign: "center" }}>
                            <input type="checkbox" checked={perms.CanRead === 1} onChange={(e) => handlePermissionChange(page.PageID.toString(), "CanRead", e.target.checked)} disabled={pagePermission?.CanWrite !== 1} />
                          </td>
                          <td style={{ border: "1px solid #eee", padding: "6px", textAlign: "center" }}>
                            <input type="checkbox" checked={perms.CanWrite === 1} onChange={(e) => handlePermissionChange(page.PageID.toString(), "CanWrite", e.target.checked)} disabled={pagePermission?.CanWrite !== 1} />
                          </td>
                          <td style={{ border: "1px solid #eee", padding: "6px", textAlign: "center" }}>
                            <input type="checkbox" checked={perms.CanDelete === 1} onChange={(e) => handlePermissionChange(page.PageID.toString(), "CanDelete", e.target.checked)} disabled={pagePermission?.CanWrite !== 1} />
                          </td>
                          <td style={{ border: "1px solid #eee", padding: "6px", textAlign: "center" }}>
                            <input type="checkbox" checked={perms.CanAdd === 1} onChange={(e) => handlePermissionChange(page.PageID.toString(), "CanAdd", e.target.checked)} disabled={pagePermission?.CanWrite !== 1} />
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            <div className="colB" style={{ marginTop: "1rem" }}>
              {pagePermission?.CanWrite === 1 && (
                <button className="message-btn" style={{ width: "110px" }} onClick={handleSavePermissions} disabled={isSavingPermission}>
                  {isSavingPermission ? "Saving..." : "Update"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </main>
  );
}
