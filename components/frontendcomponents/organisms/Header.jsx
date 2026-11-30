"use client";

import Link from "next/link";
import Image from "next/image";
import "@/uploads/styles/header/header.css"
import Button from "../atoms/Button";
import { useModalStore } from "@/store/modelStore";
import { useSelector, useDispatch } from "react-redux";
import { useRouter } from 'next/navigation';
import { logout, setAccounts } from "@/store/slices/authSlice";
import { useLoginwithotpMutation } from "@/store/backendSlice/customerAPISlice";
import { useGetHomePageQuery } from "@/store/frontendSlice/frontEndHomeAPISlice";
import React, { useState, useEffect, useRef } from "react";

const Header = () => {
    const { data: homePageData, isLoading } = useGetHomePageQuery();
    const nGOFundTypes = homePageData?.nGOFundTypes || [];

    const ngoTypeImages = React.useMemo(() => {
        const map = {};
        (homePageData?.ngoFund || []).forEach((item) => {
            if (item.NGOTypeID && item.NGOTypeImage) {
                map[item.NGOTypeID] = item.NGOTypeImage;
            }
        });
        return map;
    }, [homePageData?.ngoFund]);
    const router = useRouter();
    const dispatch = useDispatch();
    const { user, isLoggedIn, accounts: reduxAccounts, loginMethod } = useSelector((state) => state.auth);
    const [fetchAccountsApi] = useLoginwithotpMutation();
    const [localAccounts, setLocalAccounts] = useState(reduxAccounts || []);
    const fetchedAccountsRef = useRef(false);

    const openHam = useModalStore((state) => state.openHam);
    const openLogin = useModalStore((state) => state.openLogin);
    const openSwitchProfile = useModalStore((state) => state.openSwitchProfile);

    useEffect(() => {
        if (reduxAccounts && reduxAccounts.length > 0) {
            setLocalAccounts(reduxAccounts);
        }
    }, [reduxAccounts]);

    useEffect(() => {
        if (!isLoggedIn || !user) {
            fetchedAccountsRef.current = false;
            return;
        }

        // Avoid infinite loop: fetch only once per login session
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
                const payload =
                    (loginMethod === "phone" || loginMethod === "mobile") && mobile
                        ? { customerEmailID: "", customerMobileNo: mobile }
                        : email
                            ? { customerEmailID: email, customerMobileNo: "" }
                            : { customerEmailID: "", customerMobileNo: mobile };
                const res = await fetchAccountsApi(payload).unwrap();
                if (res?.success && Array.isArray(res?.data) && res.data.length > 0) {
                    setLocalAccounts(res.data);
                    dispatch(setAccounts(res.data));
                }
            } catch {
                // ignore error silently
            }
        };
        fetchAccounts();
    }, [user?.CustomerID, user?.CustomerEmailID, user?.CustomerMobileNo, isLoggedIn]);

    const allAccounts =
        localAccounts && localAccounts.length > 0
            ? localAccounts
            : reduxAccounts || [];
    const hasMultipleAccounts = allAccounts.length > 1;

    const handleLogout = (e) => {
        e.stopPropagation();
        const confirmed = window.confirm("Are you sure you want to log out?");
        if (!confirmed) return;
        dispatch(logout());
        router.push("/");
    };
    return (
        <header className="header-fixed">
            <div className="container-fluid header-wrapper">
                <div className="colA">
                    <Link href="/" className="logo">
                        <div className="logo-wrapper">
                            <div className="circle-wrapper">
                                <Image className="rotate-infinite-slow" src="/assets/images/logo/logo-donify-circle.svg" width={405} height={372} alt="circle-logo"></Image>
                                <Image className="d-donify" src="/assets/images/logo/logo-donify-d.svg" width={121} height={131} alt="d-logo"></Image>
                            </div>
                            <Image className="connecting-communitites-donify" src="/assets/images/logo/logo-donify-connecting-communities-2.svg" width={313} height={86} alt="d-logo"></Image>
                        </div>
                    </Link>
                </div>
                <div className="colB">
                    <ul>
                        <li className="mob-hide"><Button className="btn secondary-border" href="/enroll-your-ngo" isTargetBlank>Enroll your NGO</Button></li>
                        <li className="mob-hide donate-dropdown-wrapper">
                            <Button className="btn primary-btn" href="/donate-now">Donate Now</Button>
                            {nGOFundTypes && nGOFundTypes.length > 0 && (
                                <div className="donate-dropdown">
                                    <span className="arrow"></span>
                                    <ul>
                                        {nGOFundTypes.map((item, index) => {
                                            const iconName = item.NGOTypeImage || ngoTypeImages[item.NGOTypeID] || item.NGOTypeHomeImage;
                                            const iconSrc = iconName ? `/onlineImages/NGOTypeImages/${iconName}` : null;
                                            return (
                                                <li key={item.NGOTypeID || index}>
                                                    <Link href={`/donate-now/${item.NGOTypeNameURL || item.NGOTypeID}`}>
                                                        {iconSrc && (
                                                            <span className="type-icon">
                                                                <img
                                                                    src={iconSrc}
                                                                    alt={item.NGOTypeName || "icon"}
                                                                    width={22}
                                                                    height={22}
                                                                    onError={(e) => {
                                                                        e.target.style.display = 'none';
                                                                    }}
                                                                />
                                                            </span>
                                                        )}
                                                        <span>{item.NGOTypeName}</span>
                                                    </Link>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>
                            )}
                        </li>
                        <li className="mob-hide display-none-sec"><Button className="btn gradient-btn" href="/donate">Donate Monthly</Button></li>
                        {isLoggedIn ? (
                            <li className="login-wrapper">
                                {/* <Image src="/assets/images/user-ico.png" width={33} height={33} alt="ico" ></Image> */}
                                <span className="user-image">
                                    <Image
                                        src={
                                            user?.CustomerType === "NGO"
                                                ? user?.CustomerImage
                                                    ? `/uploads/onlineImages/NGOImages/${user.CustomerImage}`
                                                    : "/assets/images/user-ico.png"
                                                : user?.CustomerImage
                                                    ? `/uploads/onlineImages/CustomerImages/${user.CustomerImage}`
                                                    : "/assets/images/user-ico.png"
                                        }
                                        width={33}
                                        height={33}
                                        alt="ico"
                                        unoptimized
                                    />
                                </span>
                                <Link className="login" href="">My Account</Link>
                                <div className="login-dropdown">
                                    <span className="arrow"></span>
                                    <ul>
                                        {/* <li><Link href="/my-profile">My Profile</Link></li> */}
                                        {user?.CustomerType === "NGO" ? (
                                            <>
                                                <li><Link href="/my-dashboard">My Dashboard</Link></li>
                                                <li><Link href="/my-ngo">My NGO</Link></li>
                                                <li><Link href="/fundraisers">My Fundraisers</Link></li>
                                                <li><Link href="/my-payment">My Settlement</Link></li>
                                                <li><Link href="/my-contributions">Contribution</Link></li>
                                                {/* <li><Link href="/my-monthly-contributions">Monthly Contribution</Link></li> */}
                                                <li><Link href="/my-support-ticket">Support Ticket</Link></li>
                                            </>
                                        ) : (
                                            <>
                                                <li><Link href="/my-dashboard">Dashboard</Link></li>
                                                <li><Link href="/my-profile">My Profile</Link></li>
                                                <li><Link href="/my-contributions">Contribution</Link></li>
                                                {/* <li><Link href="/my-monthly-contributions">Monthly Contribution</Link></li> */}
                                            </>
                                        )}
                                        {hasMultipleAccounts && (
                                            <li>
                                                <Link
                                                    href="#"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        openSwitchProfile();
                                                    }}
                                                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
                                                >
                                                    <span>Switch Profile</span>
                                                    <span
                                                        style={{
                                                            fontSize: "11px",
                                                            fontWeight: "700",
                                                            background: "#ffdbcf80",
                                                            color: "#f36e2a",
                                                            padding: "1px 6px",
                                                            borderRadius: "8px",
                                                            marginLeft: "6px"
                                                        }}
                                                    >
                                                        {allAccounts.length}
                                                    </span>
                                                </Link>
                                            </li>
                                        )}
                                        <li><Link href="#" onClick={handleLogout}>Log Out</Link></li>
                                    </ul>
                                </div>
                            </li>
                        )
                            :
                            (
                                <li className="login-wrapper">
                                    <Image src="/assets/images/user-ico.png" width={33} height={33} alt="ico" ></Image>
                                    <Link href="/" className="login" onClick={(e) => { e.preventDefault(); openLogin(); }}>Login/ Join Us</Link>
                                </li>
                            )
                        }
                        <li className="ham-parent">
                            <button type="button" className="ham-btn" onClick={openHam}>
                                <span></span>
                                <span></span>
                                <span></span>
                            </button>
                        </li>
                    </ul>
                </div>
            </div>
        </header >
    )
}
export default Header