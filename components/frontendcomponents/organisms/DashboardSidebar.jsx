"use client";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { useSelector, useDispatch } from "react-redux";
import { logout, switchProfile, setAccounts, updateUser } from "@/store/slices/authSlice";
import { useLoginwithotpMutation, useLazyGetCustomerByIDQuery } from "@/store/backendSlice/customerAPISlice";
import { useModalStore } from "@/store/modelStore";
import toast from "react-hot-toast";

const switchProfileSvg = (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={20}
    height={20}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const profileNavItem = {
  label: "My Profile",
  href: "/my-profile",
  svgPath: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={20}
      height={20}
      viewBox="0 0 1024 1024"
    >
      <path
        fill="currentColor"
        d="M858.5 763.6a374 374 0 0 0-80.6-119.5a375.6 375.6 0 0 0-119.5-80.6c-.4-.2-.8-.3-1.2-.5C719.5 518 760 444.7 760 362c0-137-111-248-248-248S264 225 264 362c0 82.7 40.5 156 102.8 201.1c-.4.2-.8.3-1.2.5c-44.8 18.9-85 46-119.5 80.6a375.6 375.6 0 0 0-80.6 119.5A371.7 371.7 0 0 0 136 901.8a8 8 0 0 0 8 8.2h60c4.4 0 7.9-3.5 8-7.8c2-77.2 33-149.5 87.8-204.3c56.7-56.7 132-87.9 212.2-87.9s155.5 31.2 212.2 87.9C779 752.7 810 825 812 902.2c.1 4.4 3.6 7.8 8 7.8h60a8 8 0 0 0 8-8.2c-1-47.8-10.9-94.3-29.5-138.2M512 534c-45.9 0-89.1-17.9-121.6-50.4S340 407.9 340 362s17.9-89.1 50.4-121.6S466.1 190 512 190s89.1 17.9 121.6 50.4S684 316.1 684 362s-17.9 89.1-50.4 121.6S557.9 534 512 534"
      ></path>
    </svg>
  ),
};

const ngoNavItems = [
  {
    label: "NGO",
    href: "/my-ngo",
    svgPath: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={20}
        height={20}
        viewBox="0 0 24 24"
      >
        <path d="M0 0h24v24H0z" fill="none" />
        <g
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.5"
        >
          <path
            strokeLinejoin="round"
            d="M7 19h10m2-3c.777.023 1.24.11 1.56.431c.44.44.44 1.148.44 2.565c0 1.416 0 2.124-.44 2.564c-.439.44-1.146.44-2.56.44H6c-1.414 0-2.121 0-2.56-.44S3 20.412 3 18.996s0-2.125.44-2.565c.32-.32.783-.408 1.56-.431"
          />
          <path d="M14.315 19a3.39 3.39 0 0 0 1.185-2.571C15.5 14.535 13.933 13 12 13s-3.5 1.535-3.5 3.429A3.39 3.39 0 0 0 9.685 19" />
          <path
            strokeLinejoin="round"
            d="M20 10h-2.395c-.294 0-.584-.066-.847-.194l-2.042-.988a1.95 1.95 0 0 0-.848-.193h-1.042C11.818 8.625 11 7.834 11 6.858c0-.04.027-.074.066-.085l2.541-.702a1.95 1.95 0 0 1 1.368.123l2.183 1.056M11 7.5L6.407 8.911a1.985 1.985 0 0 1-2.204-.753c-.369-.51-.219-1.242.319-1.552l7.515-4.337a2 2 0 0 1 1.568-.187L20 3.98"
          />
        </g>
      </svg>
    ),
  },
  {
    label: "Fundraisers",
    href: "/fundraisers",
    svgPath: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={20}
        height={20}
        viewBox="0 0 16 16"
      >
        <path d="M0 0h16v16H0z" fill="none" />
        <path
          fill="currentColor"
          d="M13.5 1h-5A1.5 1.5 0 0 0 7 2.5V3H2.5A1.5 1.5 0 0 0 1 4.5v7A1.5 1.5 0 0 0 2.5 13H4v.5A1.5 1.5 0 0 0 5.5 15h5a1.5 1.5 0 0 0 1.5-1.5V11h1.5A1.5 1.5 0 0 0 15 9.5v-7A1.5 1.5 0 0 0 13.5 1m-11 11a.5.5 0 0 1-.5-.5v-7a.5.5 0 0 1 .5-.5H7v1H5.5A1.5 1.5 0 0 0 4 6.5V12zm8.5 1.5a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5v-7a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 .5.5zm3-4a.5.5 0 0 1-.5.5H12V6.5A1.5 1.5 0 0 0 10.5 5H8V2.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 .5.5z"
        />
      </svg>
    ),
    activeOn: ["/fundraisers", "/add-fundraisers"],
  },
];

const contributionsNavItems = [
  {
    label: "Contribution",
    href: "/my-contributions",
    svgPath: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={20}
        height={20}
        viewBox="0 0 16 16"
      >
        <path
          fill="currentColor"
          d="M4 3.06h2.726c1.22 0 2.12.575 2.325 1.724H4v1.051h5.051C8.855 7.001 8 7.558 6.788 7.558H4v1.317L8.437 14h2.11L6.095 8.884h.855c2.316-.018 3.465-1.476 3.688-3.049H12V4.784h-1.345c-.08-.778-.357-1.335-.793-1.732H12V2H4z"
        ></path>
      </svg>
    ),
  },
  // {
  //   label: "Monthly Contribution",
  //   href: "/my-monthly-contributions",
  //   svgPath: (
  //     <svg
  //       xmlns="http://www.w3.org/2000/svg"
  //       width={20}
  //       height={20}
  //       viewBox="0 0 24 24"
  //     >
  //       <g
  //         fill="none"
  //         stroke="currentColor"
  //         strokeLinecap="round"
  //         strokeLinejoin="round"
  //         strokeWidth={1.5}
  //       >
  //         <rect width={20} height={18} x={2} y={4} rx={4}></rect>
  //         <path d="M8 2v4m8-4v4M2 10h20"></path>
  //       </g>
  //     </svg>
  //   ),
  // },
];

const supportTicketNavItem = {
  label: "Support Ticket",
  href: "/my-support-ticket",
  svgPath: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={20}
      height={20}
      viewBox="0 0 14 14"
    >
      <path d="M0 0h14v14H0z" fill="none" />
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2.739 10.548C1.845 10.464 1.094 9.81.97 8.922a22.7 22.7 0 0 1 .01-6.4c.12-.83.798-1.457 1.632-1.544A42 42 0 0 1 7 .75c1.501 0 2.948.085 4.358.23a1.854 1.854 0 0 1 1.659 1.572a23 23 0 0 1 .233 3.231c0 1.096-.093 2.161-.239 3.196a1.886 1.886 0 0 1-1.686 1.605a43 43 0 0 1-4.432.232c-1.049 1.206-1.853 1.803-3.258 2.434v-2.62l-.68-.062z" />
        <path d="M7 6.228c0-.336.274-.542.756-.864c.448-.3.684-.687.579-1.215A1.39 1.39 0 0 0 7.266 3.08A1.374 1.374 0 0 0 5.64 4.414M7 8.556v-.25" />
      </g>
    </svg>
  ),
};
const donationsNavItem = { label: "My Donations", href: "/my-donations" };
const paymentsNavItem = {
  label: "Settlement Details",
  href: "/my-payment",
  svgPath: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={20}
      height={20}
      viewBox="0 0 32 32"
    >
      <path d="M0 0h32v32H0z" fill="none" />
      <path
        fill="currentColor"
        d="M2 9.5A4.5 4.5 0 0 1 6.5 5h19A4.5 4.5 0 0 1 30 9.5v13a4.5 4.5 0 0 1-4.5 4.5h-19A4.5 4.5 0 0 1 2 22.5zM6.5 7A2.5 2.5 0 0 0 4 9.5V11h24V9.5A2.5 2.5 0 0 0 25.5 7zM4 22.5A2.5 2.5 0 0 0 6.5 25h19a2.5 2.5 0 0 0 2.5-2.5V13H4zM21 19h3a1 1 0 1 1 0 2h-3a1 1 0 1 1 0-2"
      />
    </svg>
  ),
};

const changePasswordNavItem = {
  label: "Change Password",
  href: "/change-password",
  svgPath: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={20}
      height={20}
      viewBox="0 0 24 24"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
      >
        <rect width={18} height={11} x={3} y={11} rx={2}></rect>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        <path d="M12 15v3"></path>
      </g>
    </svg>
  ),
};

const DashboardSidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, isLoggedIn, accounts: reduxAccounts } = useSelector((state) => state.auth);
  const [fetchAccountsApi] = useLoginwithotpMutation();
  const [triggerGetCustomerByID] = useLazyGetCustomerByIDQuery();
  const openSwitchProfile = useModalStore((state) => state.openSwitchProfile);

  const [localAccounts, setLocalAccounts] = useState(reduxAccounts || []);
  const fetchedAccountsRef = useRef(false);

  // Sync with redux accounts whenever updated
  useEffect(() => {
    if (reduxAccounts && reduxAccounts.length > 0) {
      setLocalAccounts(reduxAccounts);
    }
  }, [reduxAccounts]);

  // If user is logged in and accounts are not yet loaded, query by email or mobile
  useEffect(() => {
    if (!isLoggedIn || !user) {
      fetchedAccountsRef.current = false;
      return;
    }

    if (fetchedAccountsRef.current) return;
    if (reduxAccounts && reduxAccounts.length > 1) return;

    const email = (
      user?.CustomerEmailID ||
      user?.customerEmailID ||
      user?.CustomerEmail ||
      user?.Email ||
      ""
    ).trim();
    const mobile = (
      user?.CustomerMobileNo ||
      user?.customerMobileNo ||
      user?.CustomerMobile ||
      ""
    )
      .trim()
      .replace(/^\+91\s?/, "");

    if (!email && !mobile) return;

    fetchedAccountsRef.current = true;

    const fetchAccounts = async () => {
      try {
        const payload = email
          ? { customerEmailID: email, customerMobileNo: "" }
          : { customerEmailID: "", customerMobileNo: mobile };
        const res = await fetchAccountsApi(payload).unwrap();
        if (res?.success && Array.isArray(res?.data) && res.data.length > 0) {
          setLocalAccounts(res.data);
          dispatch(setAccounts(res.data));
        }
      } catch {
        // silently ignore error
      }
    };
    fetchAccounts();
  }, [user?.CustomerID, user?.CustomerEmailID, user?.CustomerMobileNo, isLoggedIn]);

  // Fetch full customer profile via GetCustomerByID whenever the user/profile changes
  useEffect(() => {
    if (!isLoggedIn || !user) return;
    const customerId = user?.CustomerID ?? user?.CustomerId ?? user?.customerID;
    if (!customerId) return;

    const fetchFullProfile = async () => {
      try {
        const res = await triggerGetCustomerByID(customerId).unwrap();
        if (res?.success && res?.data) {
          // Update the Redux store with full customer data
          dispatch(updateUser(res.data));
        }
      } catch (err) {
        console.error("Failed to fetch full customer profile:", err);
      }
    };
    fetchFullProfile();
  }, [user?.CustomerID, user?.CustomerId, user?.customerID, isLoggedIn, dispatch, triggerGetCustomerByID]);

  const allAccounts =
    localAccounts && localAccounts.length > 0
      ? localAccounts
      : reduxAccounts || [];
  const hasMultipleAccounts = allAccounts.length > 1;

  const currentCustomerId =
    user?.CustomerID ?? user?.CustomerId ?? user?.customerID;

  const isNGO = user?.CustomerType === "NGO";

  const baseNavItems = [
    {
      label: isNGO ? "NGO Dashboard" : "Donor Dashboard",
      href: "/my-dashboard",
      svgPath: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={20}
          height={20}
          viewBox="0 0 24 24"
        >
          <g
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
          >
            <path d="M21 19v-6.733a4 4 0 0 0-1.245-2.9L13.378 3.31a2 2 0 0 0-2.755 0L4.245 9.367A4 4 0 0 0 3 12.267V19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2"></path>
            <path d="M9 15a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6H9z"></path>
          </g>
        </svg>
      ),
    },
  ];

  const navItems = isNGO
    ? [...baseNavItems, ...ngoNavItems]
    : [...baseNavItems, profileNavItem, ...contributionsNavItems];

  const handleLogout = () => {
    const confirmed = window.confirm("Are you sure you want to log out?");
    if (!confirmed) return;
    dispatch(logout());
    router.push("/");
  };

  const isItemActive = (item) => {
    const activePaths = item.activeOn || [item.href];
    return activePaths.includes(pathname);
  };

  return (
    <aside className="sidebar" style={{ zIndex: "20" }}>
      <div className="sidebar-logo">
        <Image
          src="/assets/logo.svg"
          width={80}
          height={77}
          alt="Donify logo"
        ></Image>
      </div>
      <ul>
        {navItems.map((item) => (
          <li
            key={item.href}
            className={`sidebar-item${isItemActive(item) ? " sidebar-item-active" : ""}`}
          >
            <Link href={item.href}>
              {item.svgPath}
              <span>{item.label}</span>
            </Link>
          </li>
        ))}

        {isNGO && (
          <>
            <li
              key={paymentsNavItem.href}
              className={`sidebar-item${isItemActive(paymentsNavItem) ? " sidebar-item-active" : ""}`}
            >
              <Link href={paymentsNavItem.href}>
                {paymentsNavItem.svgPath}
                <span>{paymentsNavItem.label}</span>
              </Link>
            </li>
            {contributionsNavItems.map((item) => (
              <li
                key={item.href}
                className={`sidebar-item${isItemActive(item) ? " sidebar-item-active" : ""}`}
              >
                <Link href={item.href}>
                  {item.svgPath}
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}

            <li
              key={supportTicketNavItem.href}
              className={`sidebar-item${isItemActive(supportTicketNavItem) ? " sidebar-item-active" : ""}`}
            >
              <Link href={supportTicketNavItem.href}>
                {supportTicketNavItem.svgPath}
                <span>{supportTicketNavItem.label}</span>
              </Link>
            </li>
          </>
        )}

        {isNGO && (
          <li
            key={changePasswordNavItem.href}
            className={`sidebar-item${isItemActive(changePasswordNavItem) ? " sidebar-item-active" : ""}`}
          >
            <Link href={changePasswordNavItem.href}>
              {changePasswordNavItem.svgPath}
              <span>{changePasswordNavItem.label}</span>
            </Link>
          </li>
        )}

        {hasMultipleAccounts && (
          <li className="sidebar-item switch-profile-item">
            <button
              type="button"
              className="switch-profile-btn"
              onClick={openSwitchProfile}
            >
              <div className="switch-profile-btn-content">
                {switchProfileSvg}
                <span>Switch Profile</span>
              </div>
              <span className="switch-profile-badge">{allAccounts.length}</span>
            </button>
          </li>
        )}

        <li key="Log-Out">
          <Link href="#" onClick={handleLogout}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width={20}
              height={20}
              viewBox="0 0 32 32"
            >
              <path
                fill="currentColor"
                d="M6 30h12a2 2 0 0 0 2-2v-3h-2v3H6V4h12v3h2V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v24a2 2 0 0 0 2 2"
              ></path>
              <path
                fill="currentColor"
                d="M20.586 20.586L24.172 17H10v-2h14.172l-3.586-3.586L22 10l6 6l-6 6z"
              ></path>
            </svg>
            <span>Log Out</span>
          </Link>
        </li>
      </ul>
    </aside>
  );
};

export default DashboardSidebar;
