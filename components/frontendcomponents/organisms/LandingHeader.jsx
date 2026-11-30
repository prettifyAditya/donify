"use client";

import Link from "next/link";
import Image from "next/image";
import "@/uploads/styles/header/header.css";
import { useModalStore } from "@/store/modelStore";
import { useSelector, useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { logout, setAccounts } from "@/store/slices/authSlice";
import { useLoginwithotpMutation } from "@/store/backendSlice/customerAPISlice";
import React, { useState, useEffect, useRef } from "react";

const Header = () => {
  const openLogin = useModalStore((state) => state.openLogin);
  const openEnrollNGO = useModalStore((state) => state.openEnrollNGO);
  const openSwitchProfile = useModalStore((state) => state.openSwitchProfile);
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, isLoggedIn, accounts: reduxAccounts, loginMethod } = useSelector((state) => state.auth);
  const [fetchAccountsApi] = useLoginwithotpMutation();
  const [localAccounts, setLocalAccounts] = useState(reduxAccounts || []);
  const fetchedAccountsRef = useRef(false);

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
        const payload = email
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

  const isNGO = user?.CustomerType === "NGO";
  const handleLogout = () => {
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
            <li className="mob-hide">
              <Link href="#How_It_Works" className="slideto">
                How it Works
              </Link>
            </li>
            <li className="mob-hide">
              <Link href="#Ngo_Network" className="slideto">
                NGO Network
              </Link>
            </li>
            <li className="mob-hide">
              <Link href="#Testimonials" className="slideto">
                Testimonials
              </Link>
            </li>
            <li className="mob-hide">
              <Link href="#Faqs" className="slideto">
                FAQ's
              </Link>
            </li>
            {isLoggedIn ? (
              <li className="login-wrapper">
                <Image src="/assets/images/user-ico.png" width={33} height={33} alt="ico" ></Image>
                <Link className="login" href="#">My Account</Link>
                <div className="login-dropdown">
                  <span className="arrow"></span>
                  <ul>
                    <li><Link href="/my-dashboard">My Dashboard</Link></li>
                    {!isNGO ? (
                      <li><Link href="/my-profile">My Profile</Link></li>
                    ) : (
                      <>
                        <li><Link href="/my-ngo">My NGO</Link></li>
                        <li><Link href="/fundraisers">My Fundraisers</Link></li>
                        <li><Link href="/my-payment">My Payments</Link></li>
                      </>
                    )}
                    <li><Link href="/my-contributions">Contribution</Link></li>
                    <li><Link href="/my-monthly-contributions">Monthly Contribution</Link></li>
                    {!isNGO ? (
                      <></>
                    ) : (
                      <li><Link href="/my-support-ticket">Support Ticket</Link></li>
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
            ) : (
              <li>
                <button className="btn primary-btn" onClick={openEnrollNGO}>
                  Enroll your NGO on Donify
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>
    </header>
  );
};

export default Header;