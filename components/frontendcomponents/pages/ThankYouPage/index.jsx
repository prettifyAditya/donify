"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useSelector } from "react-redux";
import { useGetDonateByOrderNoQuery } from "@/store/backendSlice/customerDonateAPISlice";
import {
    DonationInvoiceHiddenTemplate,
    downloadDonationInvoicePdf,
} from "@/components/frontendcomponents/molecules/DonationInvoiceModal";

const ThankYouContent = () => {
    const searchParams = useSearchParams();
    const type = searchParams ? searchParams.get("type") : null;
    const nameParam = searchParams ? searchParams.get("name") : null;
    const orderNoParam = searchParams ? searchParams.get("orderNo") : null;
    const authUser = useSelector((state) => state.auth?.user);
    const [isDownloading, setIsDownloading] = useState(false);

    const { data: orderResponse, isLoading: isOrderLoading } =
        useGetDonateByOrderNoQuery(orderNoParam, {
            skip: !orderNoParam,
        });

    const rawOrderData = orderResponse?.data;
    const rawDonationItem = Array.isArray(rawOrderData)
        ? rawOrderData[0]
        : rawOrderData || null;

    const donationItem = rawDonationItem
        ? {
            ...rawDonationItem,
            CustomerName:
                rawDonationItem.ReceiptName ||
                rawDonationItem.CustomerName ||
                nameParam ||
                "",
            CustomerEmailID:
                rawDonationItem.CustomerEmailID ||
                rawDonationItem.ReceiptEmail ||
                "",
            CustomerMobileNo:
                rawDonationItem.CustomerMobileNo ||
                rawDonationItem.ReceiptMobileNo ||
                "",
            isAnonymous:
                Number(rawDonationItem.IsAnonymous) === 1 ||
                Boolean(rawDonationItem.isAnonymous),
        }
        : null;

    const receiptUser = {
        ...(authUser || {}),
        UserFullName:
            authUser?.UserFullName ||
            authUser?.CustomerName ||
            donationItem?.CustomerName ||
            nameParam ||
            "",
        CustomerName:
            authUser?.CustomerName ||
            authUser?.UserFullName ||
            donationItem?.CustomerName ||
            nameParam ||
            "",
        name:
            authUser?.name ||
            donationItem?.CustomerName ||
            nameParam ||
            "",
        CustomerEmailID:
            authUser?.CustomerEmailID || donationItem?.CustomerEmailID || "",
        CustomerMobileNo:
            authUser?.CustomerMobileNo || donationItem?.CustomerMobileNo || "",
        CustomerPanCardNo:
            authUser?.CustomerPanCardNo || donationItem?.CustomerPanCardNo || "",
        CustomerFullAddress:
            authUser?.CustomerFullAddress ||
            donationItem?.CustomerFullAddress ||
            "",
    };

    const handleDownloadInvoice = async () => {
        if (!donationItem || isOrderLoading) return;
        setIsDownloading(true);
        try {
            await downloadDonationInvoicePdf(
                "hidden-donation-invoice-thankyou",
                donationItem?.OrderNo || orderNoParam || "Receipt"
            );
        } finally {
            setIsDownloading(false);
        }
    };

    const userName =
        nameParam ||
        donationItem?.CustomerName ||
        authUser?.name ||
        (authUser?.firstName
            ? `${authUser.firstName} ${authUser.lastName || ""}`.trim()
            : "");
    const formattedName = userName ? ` ${userName.toUpperCase()}` : "";

    const isDonation = type === "donation" || type === "monthly";
    const isVoice = type === "voice";
    const isNgoSupport = type === "ngo-support";
    const isNgoRegistration = type === "ngo-registration";
    const isDonorSupport = type === "donor-support";

    let badgeText = "INQUIRY RECEIVED";
    let heading = `THANK YOU${formattedName} FOR CONNECTING WITH US!`;
    let message =
        "We’ve received your enquiry and a team member will get back to you shortly.";
    let primaryButton = { label: "Back to Home", href: "/" };
    let secondaryButton = { label: "Contact Support", href: "/contact-us" };

    if (isDonation) {
        badgeText = "DONATION SUCCESSFUL";
        heading = `THANK YOU${formattedName} FOR YOUR GENEROSITY!`;
        message =
            "Your gift means so much more than a number on a page; it puts real support right where it’s needed most.";
        primaryButton = {
            label: "View My Contributions",
            href: "/?openEnrollNGO=true",
        };
        secondaryButton = { label: "Back to Home", href: "/" };
    } else if (isVoice) {
        badgeText = "VOICE OF SUPPORT RECEIVED";
        heading = `THANK YOU${formattedName} FOR SHARING YOUR VOICE!`;
        message =
            "Your words inspire hope and drive change. Thank you for standing with our causes and making a meaningful impact.";
        primaryButton = { label: "Back to Home", href: "/" };
        secondaryButton = { label: "Explore Causes", href: "/campaign" };
    } else if (isNgoSupport) {
        badgeText = "PARTNER NGO QUERY RECEIVED";
        heading = `THANK YOU${formattedName} FOR CONNECTING WITH US!`;
        message =
            "We’ve received your enquiry and a team member will get back to you shortly.";
        primaryButton = { label: "Back to Home", href: "/" };
        secondaryButton = { label: "Enroll Your NGO", href: "/enroll-your-ngo" };
    } else if (isNgoRegistration) {
        badgeText = "NGO REGISTRATION RECEIVED";
        heading = `Thank you ${formattedName} for registering your NGO with Donify.`;
        message = "We have successfully received your NGO registration request. Our team will review the information and documents submitted by you.\n\n You will receive an email once the review process is completed. If any additional information or documents are required, our team will contact you.\n\nThank you for your interest in partnering with Donify.";
        primaryButton = { label: "Back to Home", href: "/" };
        secondaryButton = { label: "Explore Causes", href: "/campaign" };
    } else if (isDonorSupport) {
        badgeText = "DONOR SUPPORT QUERY RECEIVED";
        heading = `THANK YOU${formattedName} FOR CONNECTING WITH US!`;
        message =
            "We’ve received your enquiry and a team member will get back to you shortly.";
        primaryButton = { label: "Back to Home", href: "/" };
        secondaryButton = { label: "Explore Causes", href: "/donate-now" };
    }

    return (
        <>

            <div className="content text-center" style={{ padding: "40px 15px", maxWidth: "800px", margin: "0 auto" }} >
                <style
                    dangerouslySetInnerHTML={{
                        __html: `
                    @keyframes donifyRevolvingSpin {
                        from { transform: rotate(0deg); }
                        to { transform: rotate(360deg); }
                    }
                `,
                    }}
                />

                {/* Revolving Donify Logo */}
                <div
                    style={{
                        position: "relative",
                        width: "110px",
                        height: "110px",
                        margin: "0 auto 24px auto",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    <Image
                        src="/assets/images/logo/logo-donify-circle.svg"
                        width={110}
                        height={110}
                        alt="Donify Circle"
                        priority
                        style={{
                            width: "100%",
                            height: "100%",
                            animation: "donifyRevolvingSpin 25s linear infinite",
                            objectFit: "contain",
                        }}
                    />
                    <Image
                        src="/assets/images/logo/logo-donify-d.svg"
                        width={36}
                        height={38}
                        alt="Donify D Logo"
                        priority
                        style={{
                            position: "absolute",
                            top: "50%",
                            left: "50%",
                            transform: "translate(-50%, -50%)",
                            width: "32%",
                            height: "auto",
                            objectFit: "contain",
                        }}
                    />
                </div>

                {/* Status Badge with Green Checkmark */}
                <div
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        backgroundColor: "#ecfdf5",
                        color: "#059669",
                        fontSize: "14px",
                        fontWeight: "700",
                        padding: "6px 16px",
                        borderRadius: "20px",
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        marginBottom: "16px",
                        border: "1px solid #a7f3d0",
                    }}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <circle
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="#059669"
                            strokeWidth="2.5"
                            fill="#d1fae5"
                        />
                        <path
                            d="M8 12.5L10.8 15.3L16 9.5"
                            stroke="#059669"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                    <span>{badgeText}</span>
                </div>

                {/* Heading */}
                <h1
                    style={{
                        fontSize: "30px",
                        fontWeight: "700",
                        color: "#1c2f63",
                        marginBottom: "14px",
                        lineHeight: "1.3",
                    }}
                >
                    {heading}
                </h1>

                {/* Description */}
                <p
                    style={{
                        maxWidth: "630px",
                        margin: "0 auto 28px auto",
                        color: "#475569",
                        fontSize: "16px",
                        lineHeight: "1.6",
                        whiteSpace: isNgoRegistration ? "pre-line" : "normal",
                    }}
                >
                    {message}
                </p>

                {/* Action Buttons */}
                <div
                    style={{
                        display: "flex",
                        gap: "14px",
                        justifyContent: "center",
                        alignItems: "center",
                        flexWrap: "wrap",
                        marginTop: "20px",
                    }}
                >
                    {isDonation ? (
                        <>
                            {donationItem && (
                                <button
                                    type="button"
                                    onClick={handleDownloadInvoice}
                                    disabled={isDownloading || isOrderLoading}
                                    title="Download Donation Receipt"
                                    style={{
                                        padding: "12px 24px",
                                        backgroundColor: "#fff7ed",
                                        color: "#ea580c",
                                        borderRadius: "8px",
                                        fontWeight: "600",
                                        border: "1px solid #fed7aa",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "8px",
                                        cursor: isDownloading ? "not-allowed" : "pointer",
                                        boxShadow: "0 2px 4px rgba(234, 88, 12, 0.1)",
                                        fontSize: "15px",
                                        opacity: isDownloading ? 0.7 : 1,
                                        transition: "all 0.2s ease",
                                    }}
                                >
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="18"
                                        height="18"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                        <polyline points="7 10 12 15 17 10" />
                                        <line x1="12" y1="15" x2="12" y2="3" />
                                    </svg>
                                    <span>
                                        {isOrderLoading
                                            ? "Loading Receipt..."
                                            : isDownloading
                                                ? "Generating PDF..."
                                                : "Download Receipt"}
                                    </span>
                                </button>
                            )}
                            <Link
                                href={primaryButton.href}
                                style={{
                                    padding: "12px 28px",
                                    backgroundColor: "#f97316",
                                    color: "#ffffff",
                                    borderRadius: "8px",
                                    fontWeight: "600",
                                    textDecoration: "none",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "8px",
                                    boxShadow: "0 2px 4px rgba(249, 115, 22, 0.2)",
                                }}
                            >
                                {primaryButton.label}
                            </Link>
                        </>
                    ) : (
                        <>
                            <Link
                                href={primaryButton.href}
                                style={{
                                    padding: "12px 28px",
                                    backgroundColor: "#f97316",
                                    color: "#ffffff",
                                    borderRadius: "8px",
                                    fontWeight: "600",
                                    textDecoration: "none",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    boxShadow: "0 2px 4px rgba(249, 115, 22, 0.2)",
                                }}
                            >
                                {primaryButton.label}
                            </Link>
                        </>
                    )}
                </div>
            </div>
            {donationItem && (
                <DonationInvoiceHiddenTemplate
                    item={donationItem}
                    user={receiptUser}
                    elementId="hidden-donation-invoice-thankyou"
                    showTipBreakdown={true}
                    Type="Thankyou"
                />
            )}
        </>
    );
};

const ThankYouPage = () => {
    return (
        <section>
            <div className="not-found-banner">
                <Suspense
                    fallback={
                        <div
                            className="content text-center"
                            style={{ padding: "40px 15px" }}
                        >
                            <h1 style={{ color: "#1c2f63" }}>THANK YOU!</h1>
                        </div>
                    }
                >
                    <ThankYouContent />
                </Suspense>
            </div>
        </section>

    );
};

export default ThankYouPage;
