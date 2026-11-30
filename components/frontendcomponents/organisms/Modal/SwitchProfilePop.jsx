"use client";
import React, { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { useSelector, useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { useModalStore } from "@/store/modelStore";
import { switchProfile, setAccounts } from "@/store/slices/authSlice";
import { useLoginwithotpMutation } from "@/store/backendSlice/customerAPISlice";
import toast from "react-hot-toast";

const SwitchProfilePop = () => {
    const router = useRouter();
    const dispatch = useDispatch();

    const isOpen = useModalStore((state) => state.isSwitchProfileOpen);
    const closeSwitchProfile = useModalStore((state) => state.closeSwitchProfile);

    const { user, isLoggedIn, accounts: reduxAccounts } = useSelector(
        (state) => state.auth
    );
    const [fetchAccountsApi] = useLoginwithotpMutation();
    const [localAccounts, setLocalAccounts] = useState(reduxAccounts || []);
    const isFetchingRef = useRef(false);

    useEffect(() => {
        if (reduxAccounts && reduxAccounts.length > 0) {
            setLocalAccounts(reduxAccounts);
        }
    }, [reduxAccounts]);

    // Only fetch when the modal is actually open and accounts are not yet available
    useEffect(() => {
        if (!isOpen || !isLoggedIn || !user) {
            isFetchingRef.current = false;
            return;
        }

        if (isFetchingRef.current) return;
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

        isFetchingRef.current = true;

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
            } catch (err) {
                console.warn("Failed to fetch linked profiles:", err);
            }
        };
        fetchAccounts();
    }, [isOpen, user?.CustomerID, user?.CustomerEmailID, user?.CustomerMobileNo, isLoggedIn]);

    const allAccounts =
        localAccounts && localAccounts.length > 0
            ? localAccounts
            : reduxAccounts || [];

    const currentCustomerId =
        user?.CustomerID ?? user?.CustomerId ?? user?.customerID;

    const handleSwitch = (selectedAccount) => {
        const selectedId =
            selectedAccount?.CustomerID ??
            selectedAccount?.CustomerId ??
            selectedAccount?.customerID;

        if (String(selectedId) === String(currentCustomerId)) {
            closeSwitchProfile();
            return;
        }

        dispatch(switchProfile(selectedAccount));

        const targetName =
            selectedAccount.CustomerType === "NGO" && selectedAccount.NGOName
                ? selectedAccount.NGOName
                : selectedAccount.CustomerName || "Profile";

        toast.success(
            `Switched to ${targetName} (${selectedAccount.CustomerType || "Account"})`
        );

        closeSwitchProfile();
        router.push("/my-dashboard");
    };

    return (
        <div
            className={`model switch-profile-pop ${isOpen ? "is-open" : ""}`}
        >
            <button
                className="close"
                type="button"
                onClick={closeSwitchProfile}
                aria-label="Close"
            >
                <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <path
                        d="M0.75 0.75L23.25 23.25M0.75 23.25L23.25 0.75"
                        stroke="black"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </button>

            <div className="model-body">
                <div className="multiple-account-section" style={{ marginTop: 0 }}>

                    <div className="switch-profile-pop-header">
                        <h3 className="multiple-account-title">Switch Your Profile</h3>
                        <p className="multiple-account-description">
                            Select which profile you would like to view and manage.
                        </p>
                    </div>

                    <div className="switch-profile-list" style={{ maxHeight: "calc(80vh - 270px)" }}>
                        {allAccounts.map((account, index) => {
                            const accountId =
                                account.CustomerID ??
                                account.CustomerId ??
                                account.customerID ??
                                index;

                            const isCurrent =
                                String(accountId) === String(currentCustomerId);

                            const isNgoAcc = account.CustomerType === "NGO";

                            const accountName =
                                isNgoAcc && account.NGOName
                                    ? account.NGOName
                                    : account.CustomerName ||
                                    account.CustomerFullName ||
                                    account.customerName ||
                                    (isNgoAcc ? "NGO Account" : "Donor Account");

                            const accountEmail =
                                account.CustomerEmailID ??
                                account.CustomerEmail ??
                                account.customerEmailID ??
                                "";

                            const accountMobile =
                                account.CustomerMobileNo ??
                                account.CustomerMobile ??
                                account.customerMobileNo ??
                                "";

                            const initial =
                                accountName.trim().charAt(0).toUpperCase() || "U";

                            return (
                                <button
                                    type="button"
                                    key={accountId}
                                    className={`switch-profile-card ${isCurrent ? "is-active" : ""}`}
                                    onClick={() => handleSwitch(account)}
                                >
                                    <div className="switch-profile-card-left">
                                        <div
                                            className={`switch-profile-avatar ${isNgoAcc ? "ngo-avatar" : "donor-avatar"
                                                }`}
                                        >
                                            {initial}
                                        </div>
                                        <div className="switch-profile-info">
                                            <span className="switch-profile-name" title={accountName}>
                                                {accountName}
                                            </span>
                                            <div className="switch-profile-meta">
                                                <span
                                                    className={`switch-profile-type-badge ${isNgoAcc ? "type-ngo" : "type-donor"
                                                        }`}
                                                >
                                                    {isNgoAcc ? "NGO" : "Donor"}
                                                </span>
                                                {(accountEmail || accountMobile) && (
                                                    <span
                                                        className="switch-profile-subtitle"
                                                        style={{ fontSize: "11px" }}
                                                    >
                                                        {accountEmail || accountMobile}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {isCurrent ? (
                                        <span className="switch-profile-active-tag">
                                            <span className="switch-profile-active-dot" />
                                            Active
                                        </span>
                                    ) : (
                                        <span className="switch-profile-switch-btn">Switch</span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <div className="switch-profile-footer" style={{ marginTop: "16px" }}>
                        <svg
                            width={14}
                            height={14}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="16" x2="12" y2="12" />
                            <line x1="12" y1="8" x2="12.01" y2="8" />
                        </svg>
                        <span>Click any profile above to instantly switch and close</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SwitchProfilePop;
