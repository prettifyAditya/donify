"use client";
import { useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  useGetCustomerByIDQuery,
  useUpdateCustomerStatusMutation,
} from "@/store/backendSlice/customerAPISlice";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import Loader from "@/app/loading";

const InfoField = ({ label, value }) => {
  if (!value && value !== 0) return null;
  return (
    <div>
      <p
        style={{
          fontSize: "12px",
          fontWeight: 600,
          color: "#6b7280",
          marginBottom: "2px",
          textTransform: "uppercase",
          letterSpacing: "0.5px",
        }}
      >
        {label}
      </p>
      <p style={{ fontSize: "14px", color: "#1d1d1d", fontWeight: 500 }}>
        {value}
      </p>
    </div>
  );
};

export default function ViewCustomer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const CustomerID = searchParams.get("ID");

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(
    undefined,
    {
      refetchOnMountOrArgChange: true,
      pollingInterval: 180000, // 3 minutes
      skipPollingIfUnfocused: true,
    },
  );

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady =
    isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const {
    data: apiResponse,
    isLoading,
    error,
    refetch,
  } = useGetCustomerByIDQuery(CustomerID, {
    skip: !CustomerID,
    refetchOnMountOrArgChange: true,
  });

  const [updateStatus] = useUpdateCustomerStatusMutation();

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
      toast.error("You do not have permission to view customer details");
      router.push("/donify-admin/dashboard");
    }
  }, [isPermissionsReady, pagePermission, router]);

  useEffect(() => {
    if (!CustomerID) router.push("/donify-admin/manage-customer");
    if (error) toast.error("Failed to fetch customer details.");
  }, [CustomerID, error, router]);

  const customer = apiResponse?.data;

  const handleStatusToggle = useCallback(async () => {
    if (!customer) return;
    const newStatus = customer.ActiveStatus ? 0 : 1;
    const label = newStatus === 1 ? "activate" : "deactivate";
    if (!confirm(`Are you sure you want to ${label} this customer?`)) return;
    try {
      const res = await updateStatus({
        whereIDData: `CustomerID=${CustomerID}`,
        whereActiveStatus: `ActiveStatus=${newStatus}`,
        updatedBy: "admin",
      }).unwrap();
      if (res.success !== false) {
        toast.success(`Customer ${label}d successfully.`);
        refetch();
      } else {
        toast.error(res.message || "Failed to update status.");
      }
    } catch {
      toast.error("Error updating status.");
    }
  }, [customer, CustomerID, updateStatus, refetch]);

  const formatDate = (dateStr) => {
    if (!dateStr) return null;
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const initials = customer
    ? (customer.CustomerName ||
        customer.CustomerEmailID ||
        "C")[0].toUpperCase()
    : "C";

  if (isLoading) return <Loader />;

  return (
    <main className="add_update container">
      <div className="form-box">
        {/* Page Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "20px",
          }}
        >
          <h1 style={{ margin: 0 }}>Customer Details</h1>
          <Link href="/donify-admin/manage-customer" className="back-btn">
            ← Back
          </Link>
        </div>

        {!customer ? (
          <div
            style={{ padding: "40px", textAlign: "center", color: "#9ca3af" }}
          >
            Customer not found.
          </div>
        ) : (
          <div
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: "8px",
              overflow: "hidden",
            }}
          >
            {/* Top Card: Avatar + Summary + Fields */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "260px 1fr",
                borderBottom: "1px solid #e5e7eb",
              }}
            >
              {/* Left: Avatar & basic info */}
              <div
                style={{
                  padding: "24px",
                  borderRight: "1px solid #e5e7eb",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "12px",
                  background: "#fafafa",
                }}
              >
                <div
                  style={{
                    width: "80px",
                    height: "80px",
                    borderRadius: "50%",
                    background: "#e0f2fe",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "30px",
                    fontWeight: 700,
                    color: "#0369a1",
                    border: "3px solid #bae6fd",
                    overflow: "hidden",
                  }}
                >
                  {customer.CustomerDP ? (
                    <img
                      src={`/uploads/onlineImages/CustomerImages/${customer.CustomerDP}`}
                      alt="Customer"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  ) : (
                    initials
                  )}
                </div>
                <div style={{ textAlign: "center" }}>
                  <p
                    style={{
                      fontWeight: 700,
                      fontSize: "16px",
                      color: "#111827",
                      margin: 0,
                    }}
                  >
                    {customer.CustomerName || "N/A"}
                  </p>
                </div>
                {/* Status Badge */}
                <span
                  style={{
                    padding: "4px 14px",
                    borderRadius: "20px",
                    fontWeight: 600,
                    fontSize: "12px",
                    background: customer.ActiveStatus ? "#dcfce7" : "#fee2e2",
                    color: customer.ActiveStatus ? "#16a34a" : "#dc2626",
                  }}
                >
                  {customer.ActiveStatus ? "Active" : "Inactive"}
                </span>

                {/* Stats Row */}
                <div style={{ display: "flex", gap: "20px", marginTop: "8px" }}>
                  <div style={{ textAlign: "center" }}>
                    <p
                      style={{ fontSize: "13px", color: "#6b7280", margin: 0 }}
                    >
                      Registered
                    </p>
                    <p
                      style={{
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#374151",
                        margin: "2px 0 0",
                      }}
                    >
                      {formatDate(customer.RegistrationDate) || "—"}
                    </p>
                  </div>
                </div>

                {/* Action Button */}
                {pagePermission?.CanWrite === 1 && (
                  <button
                    onClick={handleStatusToggle}
                    style={{
                      marginTop: "8px",
                      padding: "8px 20px",
                      width: "100%",
                      background: customer.ActiveStatus ? "#fee2e2" : "#dcfce7",
                      color: customer.ActiveStatus ? "#dc2626" : "#16a34a",
                      border: `1px solid ${customer.ActiveStatus ? "#fca5a5" : "#86efac"}`,
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontWeight: 600,
                      fontSize: "13px",
                    }}
                  >
                    {customer.ActiveStatus ? "Deactivate" : "Activate"}
                  </button>
                )}
              </div>
              {/* Right: Info Fields in 2-col grid */}
              <div
                style={{
                  padding: "24px",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  columnGap: "32px",
                }}
              >
                <InfoField label="Full Name" value={customer.CustomerName} />
                <InfoField
                  label="Email Address"
                  value={customer.CustomerEmailID}
                />
                <InfoField
                  label="Mobile Number"
                  value={customer.CustomerMobileNo}
                />
                <InfoField
                  label="Register By"
                  value={customer.CustomerRegisterBy}
                />
                <InfoField
                  label="Highest Education"
                  value={customer.CustomerCompanyName}
                />
                <InfoField
                  label="Passout Year"
                  value={customer.CustomerGSTNo}
                />
                <InfoField
                  label="Registered On"
                  value={formatDate(customer.RegistrationDate)}
                />
                <InfoField
                  label="Last Login"
                  value={formatDate(customer.LastLoginDate)}
                />
                {/* <InfoField label="Updated By" value={customer.UpdatedBy} />
                <InfoField label="Updated On" value={formatDate(customer.UpdatedOn)} /> */}
                <InfoField label="Facebook ID" value={customer.FBID} />
                <InfoField label="Twitter ID" value={customer.TwitterID} />
                <InfoField label="Google ID" value={customer.GoogleID} />
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
