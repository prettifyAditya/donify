"use client";
import AdminStaticData from "./AdminStaticData.json";
import { useEffect, useState } from "react";
import parse from "html-react-parser";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import toast from "react-hot-toast";
import {
  useLogoutMutation,
  useCheckLoginQuery,
  useGetUserPermissionsQuery,
  useUpdatePasswordMutation,
} from "../../store/backendSlice/authAPISlice";
import { validateFields } from "@/utils/validateFields";
import Loader from "@/app/loading";

export default function SideNav() {
  const [logout] = useLogoutMutation();
  const [openIndex, setOpenIndex] = useState(null);
  const [isPasswordPopupOpen, setIsPasswordPopupOpen] = useState(false);
  const Menu = AdminStaticData.Menu.items;
  const pathname = usePathname();
  const [allowedMenu, setAllowedMenu] = useState([]);
  const router = useRouter();

  const { data: checkData, isSuccess: isAuthSuccess } = useCheckLoginQuery(
    undefined,
    {
      refetchOnMountOrArgChange: true,
    },
  );

  const userID = checkData?.user?.UserID || checkData?.user?.userID;
  const { data: permsData, isSuccess: isPermsSuccess } =
    useGetUserPermissionsQuery(userID, {
      skip: !userID,
    });

  useEffect(() => {
    if (isAuthSuccess && checkData && !checkData.loggedIn) {
      router.push("/donify-admin/login");
    }
  }, [isAuthSuccess, checkData, router]);

  useEffect(() => {
    if (!isAuthSuccess || !checkData?.loggedIn) return;

    const storedUser = checkData.user;
    const permissions = permsData?.success ? permsData.data : [];

    let filtered = [];
    if (storedUser?.RoleID === 1) {
      filtered = Menu;
    } else {
      Menu.forEach((item) => {
        // Hide super-admin-only items from everyone else
        if (item.SuperAdminOnly) return;

        // Dashboard is usually always visible
        if (item.PageID === 1) {
          filtered.push(item);
          return;
        }

        const perm = permissions.find((p) => p.PageID === item.PageID);
        const allowedSubItems = item.MoreItem
          ? item.MoreItem.filter((sub) => {
              const subPerm = permissions.find((p) => p.PageID === sub.PageID);
              return subPerm && subPerm.CanRead === 1;
            })
          : [];

        if ((perm && perm.CanRead === 1) || allowedSubItems.length > 0) {
          filtered.push({ ...item, MoreItem: allowedSubItems });
        }
      });
    }
    setAllowedMenu(filtered);
  }, [isAuthSuccess, checkData, isPermsSuccess, permsData, pathname]);

  const handleLogout = async () => {
    try {
      await logout().unwrap();
      router.push("/donify-admin/login");
    } catch (error) {
      console.error("Logout error:", error);
      alert("Something went wrong while logging out.");
    }
  };

  const handleUpdateSitemap = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      toast.loading("Saving sitemap...", { id: "sitemap" });
      const response = await fetch("/api/sitemap?action=save");
      const result = await response.json();

      if (result.success) {
        toast.success("Sitemap saved successfully", { id: "sitemap" });
        setTimeout(() => {
          window.open("/sitemap.xml", "_blank");
        }, 500);
      } else {
        toast.error(result.message || "Failed to save sitemap", {
          id: "sitemap",
        });
      }
    } catch (error) {
      toast.error("Error saving sitemap", { id: "sitemap" });
      console.error("Sitemap error:", error);
    }
  };

  return (
    <>
      <aside className="">
        <div className="aside-wrap">
          <div className="aside-col">
            <ul className="Header_nav_Active">
              {allowedMenu
                .filter((item) => item.Show === "1")
                .map((item, index) => {
                  const subItems =
                    item.MoreItem?.filter((sub) => sub.Show === "1") || [];
                  const subUrls =
                    subItems.flatMap((sub) => [sub.url, sub.addurl]) || [];
                  const isActive =
                    pathname === item.url ||
                    pathname === item.addurl ||
                    subUrls.includes(pathname);
                  const isDropdownOpen = openIndex === index;
                  return (
                    <li
                      key={index}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setOpenIndex(openIndex === index ? null : index);
                      }}
                    >
                      {item.title === "Update Sitemap" ? (
                        <div className="nav-item-wrap">
                          <Link
                            href="#"
                            onClick={handleUpdateSitemap}
                            className={isActive ? "active" : ""}
                          >
                            {parse(item.icon || "")} {item.title}
                          </Link>
                        </div>
                      ) : (
                        <div
                          className={`nav-item-wrap ${subItems.length > 0 ? "hasDropdown" : ""}`}
                        >
                          <Link
                            href={item.PageID === 56 ? "#" : item.url}
                            className={isActive ? "active" : ""}
                            onClick={(e) => {
                              if (item.PageID === 56) {
                                e.preventDefault();
                                e.stopPropagation();
                                setIsPasswordPopupOpen(true);
                              }
                            }}
                          >
                            {parse(item.icon)} {item.title}
                          </Link>
                        </div>
                      )}
                      {subItems.length > 0 && (
                        <ul
                          className={`aside-dropdown ${isDropdownOpen ? "open" : ""}`}
                        >
                          {subItems.map((subItem, subIndex) => (
                            <li key={subIndex}>
                              {subItem.title === "Update Sitemap" ? (
                                <Link
                                  href="#"
                                  onClick={handleUpdateSitemap}
                                  className={
                                    pathname === subItem.url ? "active" : ""
                                  }
                                >
                                  {subItem.icon && parse(subItem.icon)}
                                  {subItem.title}
                                </Link>
                              ) : (
                                <Link
                                  href={
                                    subItem.PageID === 56 ? "#" : subItem.url
                                  }
                                  className={
                                    pathname === subItem.url ? "active" : ""
                                  }
                                  onClick={(e) => {
                                    if (subItem.PageID === 56) {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setIsPasswordPopupOpen(true);
                                    }
                                  }}
                                >
                                  {subItem.icon && parse(subItem.icon)}
                                  {subItem.title}
                                </Link>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              <li>
                <a
                  onClick={() => {
                    const confirmed = confirm(
                      "Are you sure you want to log out?",
                    );
                    if (confirmed) handleLogout();
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    xmlnsXlink="http://www.w3.org/1999/xlink"
                    aria-hidden="true"
                    role="img"
                    className="iconify iconify--hugeicons"
                    width="1em"
                    height="1em"
                    preserveAspectRatio="xMidYMid meet"
                    viewBox="0 0 24 24"
                    data-icon="hugeicons:logout-04"
                  >
                    <path
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.5"
                      d="M7.023 5.5a9 9 0 1 0 9.953 0M12 2v8"
                      color="currentColor"
                    ></path>
                  </svg>
                  Log Out
                </a>
              </li>
            </ul>
          </div>
        </div>
      </aside>

      {isPasswordPopupOpen && (
        <PasswordChangePopup
          userID={userID}
          onClose={() => setIsPasswordPopupOpen(false)}
          onSuccess={() => {
            setIsPasswordPopupOpen(false);
            toast.success("Password changed successfully!");
          }}
        />
      )}
    </>
  );
}

function PasswordChangePopup({ userID, onClose, onSuccess }) {
  const [updatePassword, { isLoading }] = useUpdatePasswordMutation();
  const [formData, setFormData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [showPasswords, setShowPasswords] = useState({
    old: false,
    new: false,
    confirm: false,
  });
  const handleInput = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };
  const togglePasswordVisibility = (field) => {
    setShowPasswords((prev) => ({ ...prev, [field]: !prev[field] }));
  };
  const validationRules = {
    oldPassword: {
      required: true,
      requiredMessage: "Please enter old password.",
    },
    newPassword: {
      required: true,
      requiredMessage: "Please enter new password.",
    },
    confirmPassword: {
      required: true,
      requiredMessage: "Please enter confirm password.",
    },
  };
  const handleSubmit = async () => {
    const { oldPassword, newPassword, confirmPassword } = formData;
    const errors = validateFields(formData, validationRules);
    if (newPassword && confirmPassword && newPassword !== confirmPassword) {
      errors.confirmPassword =
        "New password and confirm password do not match.";
    }
    if (oldPassword && newPassword && oldPassword === newPassword) {
      errors.newPassword = "New password must be different from old password.";
    }
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    try {
      const res = await updatePassword({
        userID,
        oldPassword,
        newPassword,
      }).unwrap();

      if (res.success || res.status) {
        onSuccess();
      } else {
        toast.error(res.message || "Password change failed");
      }
    } catch (error) {
      if (error?.data?.message) {
        toast.error(error.data.message);
      } else if (error?.message) {
        toast.error(error.message);
      } else {
        toast.error("Something went wrong");
      }
    }
  };

  const PasswordToggleButton = ({ show, onClick }) => (
    <button
      type="button"
      onClick={onClick}
      style={{
        position: "absolute",
        right: "10px",
        top: "50%",
        transform: "translateY(-50%)",
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: "5px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {show ? (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24px"
          height="24px"
          viewBox="0 0 24 24"
        >
          <path
            fill="#666"
            d="M10.94 6.08A7 7 0 0 1 12 6c3.18 0 6.17 2.29 7.91 6a15 15 0 0 1-.9 1.64a1 1 0 0 0-.16.55a1 1 0 0 0 1.86.5a16 16 0 0 0 1.21-2.3a1 1 0 0 0 0-.79C19.9 6.91 16.1 4 12 4a8 8 0 0 0-1.4.12a1 1 0 1 0 .34 2ZM3.71 2.29a1 1 0 0 0-1.42 1.42l3.1 3.09a14.6 14.6 0 0 0-3.31 4.8a1 1 0 0 0 0 .8C4.1 17.09 7.9 20 12 20a9.26 9.26 0 0 0 5.05-1.54l3.24 3.25a1 1 0 0 0 1.42 0a1 1 0 0 0 0-1.42Zm6.36 9.19l2.45 2.45A1.8 1.8 0 0 1 12 14a2 2 0 0 1-2-2a1.8 1.8 0 0 1 .07-.52M12 18c-3.18 0-6.17-2.29-7.9-6a12.1 12.1 0 0 1 2.7-3.79L8.57 10A4 4 0 0 0 14 15.43L15.59 17A7.24 7.24 0 0 1 12 18"
          />
        </svg>
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24px"
          height="24px"
          viewBox="0 0 24 24"
        >
          <g
            fill="none"
            stroke="#666"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
          >
            <path d="M15 12a3 3 0 1 1-6 0a3 3 0 0 1 6 0" />
            <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7s-8.268-2.943-9.542-7" />
          </g>
        </svg>
      )}
    </button>
  );

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
      }}
    >
      <div
        style={{
          background: "white",
          padding: "30px",
          borderRadius: "8px",
          maxWidth: "500px",
          width: "95%",
          maxHeight: "90vh",
          overflowY: "auto",
          position: "relative",
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: "14px",
            right: "13px",
            background: "none",
            border: "none",
            fontSize: "24px",
            cursor: "pointer",
            color: "#666",
          }}
        >
          ×
        </button>
        <h2 style={{ marginBottom: "25px", color: "#333", fontSize: "1.5rem" }}>
          Change Password
        </h2>
        <div style={{ marginBottom: "20px" }}>
          <label
            style={{
              display: "block",
              marginBottom: "6px",
              color: "#555",
              fontSize: "0.9rem",
            }}
          >
            Old Password*
          </label>
          <div style={{ position: "relative" }}>
            <input
              type={showPasswords.old ? "text" : "password"}
              placeholder="Please enter old password"
              value={formData.oldPassword}
              onChange={(e) => {
                handleInput("oldPassword", e.target.value);
                setFormErrors((prev) => ({ ...prev, oldPassword: "" }));
              }}
              style={{
                width: "100%",
                padding: "10px 40px 10px 12px",
                border: "1px solid #ddd",
                borderRadius: "6px",
                fontSize: "0.95rem",
                outline: "none",
              }}
            />
            {formErrors.oldPassword && (
              <p style={{ color: "red", fontSize: "12px", marginTop: "4px" }}>
                {formErrors.oldPassword}
              </p>
            )}
            <PasswordToggleButton
              show={showPasswords.old}
              onClick={() => togglePasswordVisibility("old")}
            />
          </div>
        </div>

        <div style={{ marginBottom: "20px" }}>
          <label
            style={{
              display: "block",
              marginBottom: "6px",
              color: "#555",
              fontSize: "0.9rem",
            }}
          >
            New Password*
          </label>
          <div style={{ position: "relative" }}>
            <input
              type={showPasswords.new ? "text" : "password"}
              placeholder="Please enter new password"
              value={formData.newPassword}
              onChange={(e) => {
                handleInput("newPassword", e.target.value);
                setFormErrors((prev) => ({ ...prev, newPassword: "" }));
              }}
              style={{
                width: "100%",
                padding: "10px 40px 10px 12px",
                border: "1px solid #ddd",
                borderRadius: "6px",
                fontSize: "0.95rem",
                outline: "none",
              }}
            />
            {formErrors.newPassword && (
              <p style={{ color: "red", fontSize: "12px", marginTop: "4px" }}>
                {formErrors.newPassword}
              </p>
            )}
            <PasswordToggleButton
              show={showPasswords.new}
              onClick={() => togglePasswordVisibility("new")}
            />
          </div>
        </div>

        <div style={{ marginBottom: "30px" }}>
          <label
            style={{
              display: "block",
              marginBottom: "6px",
              color: "#555",
              fontSize: "0.9rem",
            }}
          >
            Confirm Password*
          </label>
          <div style={{ position: "relative" }}>
            <input
              type={showPasswords.confirm ? "text" : "password"}
              placeholder="Please enter confirm password"
              value={formData.confirmPassword}
              onChange={(e) => {
                handleInput("confirmPassword", e.target.value);
                setFormErrors((prev) => ({ ...prev, confirmPassword: "" }));
              }}
              style={{
                width: "100%",
                padding: "10px 40px 10px 12px",
                border: "1px solid #ddd",
                borderRadius: "6px",
                fontSize: "0.95rem",
                outline: "none",
              }}
            />
            {formErrors.confirmPassword && (
              <p style={{ color: "red", fontSize: "12px", marginTop: "4px" }}>
                {formErrors.confirmPassword}
              </p>
            )}
            <PasswordToggleButton
              show={showPasswords.confirm}
              onClick={() => togglePasswordVisibility("confirm")}
            />
          </div>
        </div>

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            style={{
              flex: "1 1 200px",
              padding: "12px 20px",
              background: isLoading ? "#9e8ab3" : "#f36e2a",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: isLoading ? "not-allowed" : "pointer",
              fontSize: "1rem",
            }}
          >
            {isLoading ? "Updating..." : "Update Password"}
          </button>
          <button
            onClick={onClose}
            disabled={isLoading}
            style={{
              flex: "1 1 200px",
              padding: "12px 20px",
              background: "#6c757d",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: isLoading ? "not-allowed" : "pointer",
              fontSize: "1rem",
            }}
          >
            Cancel
          </button>
        </div>
        {isLoading && <Loader />}
      </div>
    </div>
  );
}
