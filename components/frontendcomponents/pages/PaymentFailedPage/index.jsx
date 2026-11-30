'use client';

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useSelector } from "react-redux";

const PaymentFailedContent = () => {
    const searchParams = useSearchParams();
    const router = useRouter();
    const nameParam = searchParams ? searchParams.get("name") : null;
    const reasonParam = searchParams ? searchParams.get("reason") : null;
    const authUser = useSelector((state) => state.auth?.user);

    const userName = nameParam || authUser?.name || (authUser?.firstName ? `${authUser.firstName} ${authUser.lastName || ''}`.trim() : "");
    const formattedName = userName ? ` ${userName.toUpperCase()}` : "";

    const failureReason = reasonParam ? decodeURIComponent(reasonParam) : "";

    return (
        <div className="content text-center" style={{ padding: "50px 15px", maxWidth: "800px", margin: "0 auto" }}>
            <style dangerouslySetInnerHTML={{
                __html: `
                    @keyframes donifyRevolvingSpin {
                        from { transform: rotate(0deg); }
                        to { transform: rotate(360deg); }
                    }
                `
            }} />

            {/* Revolving Donify Logo */}
            <div style={{
                position: "relative",
                width: "110px",
                height: "110px",
                margin: "0 auto 24px auto",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
            }}>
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

            {/* Status Badge with Red Exclamation / Cross */}
            <div style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                backgroundColor: "#fef2f2",
                color: "#dc2626",
                fontSize: "13px",
                fontWeight: "700",
                padding: "6px 18px",
                borderRadius: "20px",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                marginBottom: "18px",
                border: "1px solid #fecaca",
            }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="#dc2626" strokeWidth="2.5" fill="#fee2e2" />
                    <path d="M15 9L9 15M9 9L15 15" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>PAYMENT FAILED</span>
            </div>

            {/* Heading */}
            <h1 style={{
                fontSize: "30px",
                fontWeight: "700",
                color: "#1c2f63",
                marginBottom: "14px",
                lineHeight: "1.3",
            }}>
                TRANSACTION COULD NOT BE COMPLETED{formattedName ? `, ${formattedName.trim()}` : ""}
            </h1>

            {/* Description */}
            <p style={{
                maxWidth: "620px",
                margin: "0 auto 20px auto",
                color: "#475569",
                fontSize: "16px",
                lineHeight: "1.6",
            }}>
                We were unable to process your donation. If any amount has been deducted from your bank account or card, it will be automatically refunded by your bank within 3–5 business days.
            </p>

            {failureReason && (
                <div style={{
                    maxWidth: "520px",
                    margin: "0 auto 28px auto",
                    padding: "12px 18px",
                    backgroundColor: "#fff1f2",
                    borderRadius: "8px",
                    border: "1px solid #ffe4e6",
                    color: "#9f1239",
                    fontSize: "14px",
                    fontWeight: "500",
                }}>
                    Reason: {failureReason}
                </div>
            )}

            {/* Action Buttons */}
            <div style={{
                display: "flex",
                gap: "14px",
                justifyContent: "center",
                alignItems: "center",
                flexWrap: "wrap",
                marginTop: "24px",
            }}>
                <button
                    type="button"
                    onClick={() => {
                        if (typeof window !== "undefined" && window.history.length > 1) {
                            router.back();
                        } else {
                            router.push("/");
                        }
                    }}
                    style={{
                        padding: "12px 28px",
                        backgroundColor: "#f97316",
                        color: "#ffffff",
                        borderRadius: "8px",
                        fontWeight: "600",
                        fontSize: "15px",
                        border: "none",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        boxShadow: "0 2px 6px rgba(249, 115, 22, 0.3)",
                        transition: "background-color 0.2s ease",
                    }}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                        <path d="M3 3v5h5" />
                    </svg>
                    Try Again
                </button>

                <Link
                    href="/"
                    style={{
                        padding: "12px 24px",
                        backgroundColor: "#f1f5f9",
                        color: "#1c2f63",
                        borderRadius: "8px",
                        fontWeight: "600",
                        fontSize: "15px",
                        textDecoration: "none",
                        border: "1px solid #cbd5e1",
                        display: "inline-flex",
                        alignItems: "center",
                    }}
                >
                    Back to Home
                </Link>

                <Link
                    href="/contact-us"
                    style={{
                        padding: "12px 20px",
                        backgroundColor: "transparent",
                        color: "#64748b",
                        borderRadius: "8px",
                        fontWeight: "500",
                        fontSize: "14px",
                        textDecoration: "underline",
                        display: "inline-flex",
                        alignItems: "center",
                    }}
                >
                    Need Help? Contact Support
                </Link>
            </div>
        </div>
    );
};

const PaymentFailedPage = () => {
    return (
        <section>
            <div className="not-found-banner">
                <Suspense fallback={
                    <div className="content text-center" style={{ padding: "40px 15px" }}>
                        <h1 style={{ color: "#1c2f63" }}>PAYMENT FAILED</h1>
                    </div>
                }>
                    <PaymentFailedContent />
                </Suspense>
            </div>
        </section>
    );
};

export default PaymentFailedPage;
