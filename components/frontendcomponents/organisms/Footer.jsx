"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import Button from "../atoms/Button";
import "@/uploads/styles/header/header.css";
import HamburgerModel from "./Modal/HamburgerModel";
import Overlay from "../atoms/Overlay";
import VideoPop from "./Modal/VideoPop";
import LoginPop from "./Modal/LoginPop";
import EnrollNGOPop from "./Modal/EnrollNGOPop";
import EnquirePop from "./Modal/EnquirePop";
import { useModalStore } from "@/store/modelStore";
import TestimonialMessagePop from "./Modal/TestimonialMessagePop";
import SwitchProfilePop from "./Modal/SwitchProfilePop";
import CookiePopup from "./Modal/CookiePopup";



const Footer = () => {
    const pathname = usePathname();
    const openEnquire = useModalStore((state) => state.openEnquire);

    const handleLogoClick = (e) => {
        if (pathname === "/" || (typeof window !== "undefined" && window.location.pathname === "/")) {
            e.preventDefault();
            window.scrollTo({
                top: 0,
                behavior: "smooth",
            });
        }
    };
    return (
        <>
            <footer style={{ "zIndex": "1" }}>
                <div className="top-sec">
                    <div className="container flex-box">
                        <h3>Need help to setup your fundraiser?</h3>
                        <div className="btn-group">
                            <Button className="btn white-btn" href="/enroll-your-ngo">
                                Enroll your NGO
                            </Button>
                            <Button className="btn primary-btn" href="/donate-now">
                                Donate Now
                            </Button>
                        </div>
                    </div>
                </div>
                <div className="bottom-sec">
                    <div className="container">
                        <div className="grid-box">
                            <div className="grid-box-item">
                                <Link href="/" className="logo-wrapper" onClick={handleLogoClick}>
                                    <div className="circle-wrapper">
                                        <Image className="rotate-infinite-slow" src="/assets/images/logo/logo-donify-circle.svg" width={405} height={372} alt="circle-logo"></Image>
                                        <Image className="d-donify" src="/assets/images/logo/logo-donify-d.svg" width={121} height={131} alt="d-logo"></Image>
                                    </div>
                                    <Image className="connecting-communitites-donify" src="/assets/images/logo/logo-donify-connecting-communities-2.svg" width={313} height={86} alt="d-logo"></Image>
                                </Link>
                            </div>
                            <div className="grid-box-item">
                                <div className="col-md bt1">
                                    <h6>About Us</h6>
                                    <ul>
                                        <li><Link href="/about-us">About Donify</Link></li>
                                        <li><Link href="/blogs">Blogs</Link></li>
                                        <li><Link href="/testimonials">Testimonials</Link></li>
                                        <li><Link href="/contact-us">Contact Us</Link></li>
                                    </ul>
                                </div>
                                <div className="col-md bt2">
                                    <h6>Partner NGO Support</h6>
                                    <ul>
                                        <li><Link href="/enroll-your-ngo" target="_blank">Enroll Your NGO</Link></li>
                                        <li><Link href="/ngo">NGOs</Link></li>
                                        <li>
                                            <Link
                                                href="/enroll-your-ngo#Faqs" target="_blank"
                                                onClick={() => {
                                                    if (typeof window !== 'undefined' && window.location.pathname === '/enroll-your-ngo') {
                                                        const el = document.getElementById('Faqs');
                                                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                                                    }
                                                }}
                                            >
                                                FAQ's
                                            </Link>
                                        </li>
                                        <li><Link href="#" onClick={(e) => { e.preventDefault(); openEnquire("Partner NGO Support", "Support Query"); }}>NGO Support Form</Link></li>
                                    </ul>
                                </div>

                                <div className="col-md bt3">
                                    <h6>Donor Support</h6>
                                    <ul>
                                        <li><Link href="javascript:void(0)">Donation</Link></li>
                                        <li><Link href="/donate-now">Cause</Link></li>
                                        <li><Link href="/faq">FAQ's</Link></li>
                                        <li><Link href="#" onClick={(e) => { e.preventDefault(); openEnquire("Donor Support", "Support Query"); }}>Donor Support Form</Link></li>
                                    </ul>
                                </div>
                                <div className="col-md bt4">
                                    <div className="social-icons">
                                        <Link href="https://youtube.com/@donifyindia?si=4zfzVfoIBZGz-YGa" target="_blank" className="youtube-ico" rel="noopener noreferrer">
                                            <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24">
                                                <path d="M0 0h24v24H0z" fill="none" />
                                                <g fill="none">
                                                    <g clipPath="url(#SVGXv8lpc2Y)">
                                                        <path fill="#173254" d="M23.5 6.507a2.8 2.8 0 0 0-.766-1.27a3.05 3.05 0 0 0-1.338-.742C19.518 4 11.994 4 11.994 4a77 77 0 0 0-9.39.47a3.16 3.16 0 0 0-1.338.76c-.37.356-.638.795-.778 1.276A29 29 0 0 0 0 12c-.012 1.841.151 3.68.488 5.494c.137.479.404.916.775 1.269s.833.608 1.341.743c1.903.494 9.39.494 9.39.494a77 77 0 0 0 9.402-.47a3.05 3.05 0 0 0 1.338-.742a2.8 2.8 0 0 0 .765-1.27A28.4 28.4 0 0 0 24 12.023a26.6 26.6 0 0 0-.5-5.517M9.602 15.424V8.577l6.26 3.424z" />
                                                    </g>
                                                    <defs>
                                                        <clipPath id="SVGXv8lpc2Y">
                                                            <path fill="#fff" d="M0 0h24v24H0z" />
                                                        </clipPath>
                                                    </defs>
                                                </g>
                                            </svg>
                                        </Link>
                                        <Link href="https://www.facebook.com/share/1G3FatCsht/" target="_blank" rel="noopener noreferrer">
                                            <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4z"></path></svg>
                                        </Link>
                                        <Link href="https://www.instagram.com/donifyindia/" target="_blank" rel="noopener noreferrer">
                                            <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24"><path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4zm9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8A1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5a5 5 0 0 1-5 5a5 5 0 0 1-5-5a5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3a3 3 0 0 0 3 3a3 3 0 0 0 3-3a3 3 0 0 0-3-3"></path></svg>
                                        </Link>
                                        <Link href="https://www.linkedin.com/company/donify-india/?viewAsMember=true" target="_blank" rel="noopener noreferrer">
                                            <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24"><path d="M6.94 5a2 2 0 1 1-4-.002a2 2 0 0 1 4 .002M7 8.48H3V21h4zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91z"></path></svg>
                                        </Link>
                                        <Link href="/contact-us" rel="noopener noreferrer">
                                            <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24"><path fill="#ffffff" d="M19.05 4.91A9.82 9.82 0 0 0 12.04 2c-5.46 0-9.91 4.45-9.91 9.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91c0-2.65-1.03-5.14-2.9-7.01m-7.01 15.24c-1.48 0-2.93-.4-4.2-1.15l-.3-.18l-3.12.82l.83-3.04l-.2-.31a8.26 8.26 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24c2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c.02 4.54-3.68 8.23-8.22 8.23m4.52-6.16c-.25-.12-1.47-.72-1.69-.81c-.23-.08-.39-.12-.56.12c-.17.25-.64.81-.78.97c-.14.17-.29.19-.54.06c-.25-.12-1.05-.39-1.99-1.23c-.74-.66-1.23-1.47-1.38-1.72c-.14-.25-.02-.38.11-.51c.11-.11.25-.29.37-.43s.17-.25.25-.41c.08-.17.04-.31-.02-.43s-.56-1.34-.76-1.84c-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31c-.22.25-.86.85-.86 2.07s.89 2.4 1.01 2.56c.12.17 1.75 2.67 4.23 3.74c.59.26 1.05.41 1.41.52c.59.19 1.13.16 1.56.1c.48-.07 1.47-.6 1.67-1.18c.21-.58.21-1.07.14-1.18s-.22-.16-.47-.28" /></svg>
                                        </Link>
                                    </div>
                                    <div className="payment-method">
                                        <Image
                                            src="/assets/images/Footer/icons.png"
                                            height={73}
                                            width={600}
                                            alt="payment-method"
                                            title="payment-git"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="bottom-footer">
                    <div className="flex-box">
                        <p>© 2026 Donify , All rights reserved.</p>
                    </div>
                    <ul>
                        <li><Link href="/privacy-policy">Privacy Policy</Link></li>
                        <li><Link href="/terms-and-conditions">Terms</Link></li>
                        <li><Link href="/cookie-policy">Cookie Policy</Link></li>
                    </ul>
                </div>
            </footer>
            <HamburgerModel />
            <Overlay />
            <VideoPop />
            <LoginPop />
            <EnrollNGOPop />
            <EnquirePop />
            <TestimonialMessagePop />
            <SwitchProfilePop />
            <CookiePopup />
        </>
    );
};

export default Footer;