"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import AdminStaticData from "@/components/backendcomponents/AdminStaticData.json";
import { useGetUserByIdQuery, useSaveAdminUserMutation, useUpdateAdminUserMutation, useSavePermissionMutation, useCheckLoginQuery, useGetUserPermissionsQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
const defaultPermissions = {};

export default function AddUpdUser() {
  const router = useRouter();
  const [pages, setPages] = useState([]);
  const Menu = AdminStaticData.Menu.items;
  const searchParams = useSearchParams();
  const userID = searchParams ? searchParams.get("UserID") : null;
  const [showPassword, setShowPassword] = useState(false);
  const [saveAdminUser, { isLoading: isSavingNew }] = useSaveAdminUserMutation();
  const [updateAdminUser, { isLoading: isUpdating }] = useUpdateAdminUserMutation();
  const isSavingAdmin = isSavingNew || isUpdating;

  const [savePermission] = useSavePermissionMutation();
  const [previewImage, setPreviewImage] = useState("");

  const { data: userData, isLoading: isUserLoading } = useGetUserByIdQuery(userID, {
    skip: !userID,
  });

  const { data: userPermissionsData } = useGetUserPermissionsQuery(userID, {
    skip: !userID,
  });

  const { data: checkData, isSuccess: isAuthSuccess } = useCheckLoginQuery(undefined, {
      refetchOnMountOrArgChange: true,
      pollingInterval: 180000, // 3 minutes
      skipPollingIfUnfocused: true,
    },);

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = isAuthSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0 && !pagePermission?.isLoading;
  const [formData, setFormData] = useState({
    FullName: "",
    EmailID: "",
    PhoneNumber: "",
    Role: "",
    ProfileImage: "",
    UserName: "",
    Passwords: "",
    ActiveStatus: true,
    permissions: defaultPermissions,
  });
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    if (isAuthSuccess && !checkData?.loggedIn) {
      router.push("/donify-admin/login");
    }
  }, [isAuthSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady) {
      const requiredPermission = userID ? pagePermission.CanWrite : pagePermission.CanAdd;
      if (requiredPermission !== 1) {
        toast.error(`You do not have permission to ${userID ? 'edit' : 'add'} user`);
        router.push("/donify-admin/manage-user");
      }
    }
  }, [isPermissionsReady, pagePermission, userID, router]);

  useEffect(() => {
    if (userID && userData && userData.success) {
      const data = userData.data;
      const roleMappingReverse = {
        1: "Admin",
        2: "Donate Monthly",
        3: "NGO",
        4: "Customer",
        5: "Website",
        6: "Lead",
        7: "SEO"
      };
      setFormData(prev => ({
        ...prev,
        FullName: data.UserFullName || data.FullName || "",
        EmailID: data.UserEmailID || data.EmailID || "",
        PhoneNumber: data.UserMobileNo || data.PhoneNumber || "",
        Role: data.Role || roleMappingReverse[data.RoleID] || "",
        ProfileImage: data.ProfileImage || "",
        UserName: data.UserName || "",
        Passwords: data.Password || data.Passwords || "",
        ActiveStatus: data.ActiveStatus === 1,
      }));
      if (data.ProfileImage) {
        setPreviewImage(`/OnlineImages/AuthImages/${data.ProfileImage}`);
      }
    } else if (userID && userData && !userData.success) {
      toast.error("Failed to fetch user details.");
    }
  }, [userID, userData]);

  useEffect(() => {
    if (userID && userPermissionsData && userPermissionsData.success) {
      const perms = {};
      userPermissionsData.data.forEach(p => {
        perms[p.PageID.toString()] = {
          CanRead: p.CanRead,
          CanWrite: p.CanWrite,
          CanDelete: p.CanDelete,
          CanAdd: p.CanAdd,
        };
      });
      setFormData(prev => ({ ...prev, permissions: perms }));
    }
  }, [userID, userPermissionsData]);

  useEffect(() => {
    const mappedPages = Menu.flatMap((item) => {
      const basePage = {
        PageID: item.PageID,
        Header: "",
        PageName: item.title,
        PageIcon: item.icon,
        PageRoute: item.url,
      };
      const childPages = item.MoreItem?.map((sub) => ({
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

  const handleInput = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const handlePermissionChange = (pageId, perm, checked) => {
    setFormData((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [pageId]: {
          ...prev.permissions[pageId],
          [perm]: checked ? 1 : 0,
        },
      },
    }));
  };

  const handleSelectAll = (checked) => {
    const newPermissions = { ...formData.permissions };
    const filteredPages = pages.filter(p => p.PageRoute !== "#" && p.PageID !== 54);
    filteredPages.forEach(page => {
      newPermissions[page.PageID.toString()] = {
        CanRead: checked ? 1 : 0,
        CanAdd: checked ? 1 : 0,
        CanWrite: checked ? 1 : 0,
        CanDelete: checked ? 1 : 0,
      };
    });
    setFormData(prev => ({ ...prev, permissions: newPermissions }));
  };

  const generatePassword = () => {
    const name = formData.FullName.trim().replace(/\s+/g, "");
    const role = formData.Role.trim().replace(/\s+/g, "").replace(/user/gi, "");
    return name && role ? `${name}@${role}` : "123456";
  };

  const generateUserName = () => {
    const name = formData.FullName.trim().replace(/\s+/g, ".");
    const role = formData.Role.trim().replace(/\s+/g, ".").replace(/\.?user/gi, "");
    return name && role ? `${name}.${role}`.toLowerCase() : "";
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.Role.trim()) errors.Role = "Please select user type.";
    if (!formData.FullName.trim()) errors.FullName = "Please enter full name.";
    if (!formData.EmailID.trim()) errors.EmailID = "Please enter email.";
    if (!formData.PhoneNumber.trim()) errors.PhoneNumber = "Please enter phone number.";
    return errors;
  };

  const handleSubmit = async () => {
    const requiredPermission = userID ? pagePermission.CanWrite : pagePermission.CanAdd;
    if (requiredPermission !== 1) {
      toast.error(`You do not have permission to ${userID ? 'edit' : 'add'} user`);
      return;
    }

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});

    const roleMapping = {
      "Admin": 1,
      "Donate Monthly": 2,
      "NGO": 3,
      "Customer": 4,
      "Website": 5,
      "Lead": 6,
      "SEO": 7
    };
    const isUpdate = !!userID;
    const adminUserData = isUpdate ? {
      userID: Number(userID),
      roleID: roleMapping[formData.Role] || 0,
      userFullName: formData.FullName,
      userMobileNo: formData.PhoneNumber,
      userEmailID: formData.EmailID,
      activeStatus: formData.ActiveStatus ? 1 : 0,
      userName: formData.UserName,
      password: formData.Passwords,
      updatedBy: checkData?.user?.UserFullName || "Admin",
    } : {
      userID: 0,
      roleID: roleMapping[formData.Role] || 0,
      userFullName: formData.FullName,
      userMobileNo: formData.PhoneNumber,
      userEmailID: formData.EmailID,
      activeStatus: formData.ActiveStatus ? 1 : 0,
      createdBy: checkData?.user?.UserFullName || "Admin",
      UserName: generateUserName(),
      Passwords: formData.Passwords || generatePassword(),
    };
    try {
      const result = isUpdate
        ? await updateAdminUser(adminUserData).unwrap()
        : await saveAdminUser(adminUserData).unwrap();
      if (result.success) {
        const finalUserID = userID || result.id || result.UserID || result.userID || result.data?.UserID || result.data?.userID;
        if (!finalUserID) {
          toast.error("User saved but ID not returned. Cannot save permissions.");
          return;
        }
        const permissionPromises = pages.filter(p => p.PageRoute !== "#").map((page) => {
          const p = formData.permissions[page.PageID.toString()] || {
            CanRead: 0,
            CanAdd: 0,
            CanWrite: 0,
            CanDelete: 0,
          };
          return savePermission({
            pageID: Number(page.PageID),
            userID: Number(finalUserID),
            canRead: p.CanRead ?? 0,
            canAdd: p.CanAdd ?? 0,
            canWrite: p.CanWrite ?? 0,
            canDelete: p.CanDelete ?? 0,
            updatedBy: checkData?.user?.UserFullName || "Admin"
          }).unwrap();
        });

        await Promise.all(permissionPromises.filter(p => p !== undefined));

        toast.success(result.message || "User and permissions saved successfully");
        router.push("/donify-admin/manage-user");
      } else {
        toast.error(result.message || "Save failed");
      }
    } catch (error) {
      console.error("Submit error:", error);
      toast.error(error?.data?.message || "Something went wrong");
    }
  };

  if (isUserLoading && userID) {
    return <main className="add_update container"><p>Loading user data...</p></main>;
  }

  return (
    <main className="add_update container" style={{ padding: "24px" }}>
      <div className="form-box">
        <h1>{userID ? "Edit User" : "Add User"}</h1>
        <div className="form-group-row" style={{ display: "flex", gap: "1rem", marginBottom: "1rem" }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label>User Role*</label>
            <select
              value={formData.Role}
              onChange={(e) => handleInput("Role", e.target.value)}
              className="form-group"
              style={{ marginBottom: "4px" }}
            >
              <option value="">Select User Type</option>
              <option value="Admin">Admin</option>
              <option value="Donate Monthly">Donate Monthly</option>
              <option value="NGO">NGO</option>
              <option value="Customer">Customer</option>
              <option value="Website">Website</option>
              <option value="Lead">Lead</option>
              <option value="SEO">SEO</option>
            </select>
            {formErrors.Role && <p className="error">{formErrors.Role}</p>}
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Full Name*</label>
            <input
              type="text"
              value={formData.FullName}
              onChange={(e) => handleInput("FullName", e.target.value)}
              placeholder="Ex: John Doe"
            />
            {formErrors.FullName && <p className="error">{formErrors.FullName}</p>}
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Email ID*</label>
            <input
              type="email"
              value={formData.EmailID}
              onChange={(e) => handleInput("EmailID", e.target.value)}
              placeholder="Ex: john@example.com"
            />
            {formErrors.EmailID && <p className="error">{formErrors.EmailID}</p>}
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Phone Number*</label>
            <input
              type="tel"
              value={formData.PhoneNumber}
              onChange={(e) => handleInput("PhoneNumber", e.target.value)}
              maxLength={14}
              placeholder="Ex: +91 9999999999"
            />
            {formErrors.PhoneNumber && <p className="error">{formErrors.PhoneNumber}</p>}
          </div>
        </div>
        {userID && (
          <div className="form-group-row" style={{ display: "flex", gap: "1rem", marginBottom: "1rem" }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label>UserName</label>
              <input
                type="text"
                value={formData.UserName}
                style={{ backgroundColor: "#f9f9f9" }}
                placeholder="Username"
                readOnly
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Password</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  value={formData.Passwords}
                  onChange={(e) => handleInput("Passwords", e.target.value)}
                  placeholder="Enter Password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#666"
                  }}
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                  )}
                </button>
              </div>
            </div>
            <div className="form-group-row statusac" style={{ marginBottom: "1rem" }}>
              <input
                type="checkbox"
                id="chkActiveStatus"
                checked={formData.ActiveStatus}
                onChange={(e) => handleInput("ActiveStatus", e.target.checked)}
                style={{ marginRight: "0.5rem" }}
              />
              <label htmlFor="chkActiveStatus">Active Status</label>
            </div>
            <div style={{ flex: 2 }}></div>
          </div>
        )}
        <h2 style={{ marginTop: "2rem", marginBottom: "1rem" }}>Page Permissions</h2>
        <div style={{ maxHeight: "700px", overflowY: "auto", border: "1px solid #eee", borderRadius: "8px" }}>
          <table className="inputTable" style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
            <thead style={{ position: "sticky", top: 0, backgroundColor: "#f8f9fa", zIndex: 1 }}>
              <tr>
                <th style={{ border: "1px solid #eee", padding: "10px", textAlign: "left" }}>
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
                <th style={{ border: "1px solid #eee", padding: "10px", textAlign: "center", width: "80px" }}>Read</th>
                <th style={{ border: "1px solid #eee", padding: "10px", textAlign: "center", width: "80px" }}>Add</th>
                <th style={{ border: "1px solid #eee", padding: "10px", textAlign: "center", width: "80px" }}>Update</th>
                <th style={{ border: "1px solid #eee", padding: "10px", textAlign: "center", width: "80px" }}>Delete</th>
              </tr>
            </thead>
            <tbody>
              {pages
                .filter((page) => page.PageRoute !== "#" && page.PageID !== 54)
                .map((page) => {
                  const perms = formData.permissions[page.PageID.toString()] || {
                    CanRead: 0,
                    CanWrite: 0,
                    CanDelete: 0,
                    CanAdd: 0
                  };
                  return (
                    <tr key={`${page.PageID}`} style={{ transition: "background 0.2s" }} onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#fcfcfc")} onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "transparent")}>
                      <td style={{ border: "1px solid #eee", padding: "8px 10px", color: "#444" }}>{page.PageName}</td>
                      <td style={{ border: "1px solid #eee", padding: "8px", textAlign: "center" }}>
                        <input type="checkbox" checked={perms.CanRead === 1} onChange={(e) => handlePermissionChange(page.PageID.toString(), "CanRead", e.target.checked)} style={{ cursor: "pointer" }} />
                      </td>
                      <td style={{ border: "1px solid #eee", padding: "8px", textAlign: "center" }}>
                        <input type="checkbox" checked={perms.CanAdd === 1} onChange={(e) => handlePermissionChange(page.PageID.toString(), "CanAdd", e.target.checked)} style={{ cursor: "pointer" }} />
                      </td>
                      <td style={{ border: "1px solid #eee", padding: "8px", textAlign: "center" }}>
                        <input type="checkbox" checked={perms.CanWrite === 1} onChange={(e) => handlePermissionChange(page.PageID.toString(), "CanWrite", e.target.checked)} style={{ cursor: "pointer" }} />
                      </td>
                      <td style={{ border: "1px solid #eee", padding: "8px", textAlign: "center" }}>
                        <input type="checkbox" checked={perms.CanDelete === 1} onChange={(e) => handlePermissionChange(page.PageID.toString(), "CanDelete", e.target.checked)} style={{ cursor: "pointer" }} />
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
        <div>
          <button className="submit-btn" onClick={handleSubmit} disabled={isSavingAdmin}>
            {isSavingAdmin ? "Saving..." : "Submit"}
          </button>
          <Link href="/donify-admin/manage-user" className="back-btn">Back</Link>
        </div>
      </div>
    </main>
  );
}
