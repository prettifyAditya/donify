"use client"
import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link';
import Image from 'next/image';
import "@/uploads/styles/header/header.css"
import { useModalStore } from '@/store/modelStore';
import { useGetHomePageQuery } from '@/store/frontendSlice/frontEndHomeAPISlice';

const HamburgerModel = () => {
    const isOpen = useModalStore((state) => state.isHamOpen)
    const closeHam = useModalStore((state) => state.closeHam)

    const { data: homePageData } = useGetHomePageQuery();
    const nGOFundTypes = homePageData?.nGOFundTypes || [];

    const [isDonateOpen, setIsDonateOpen] = useState(false);

    useEffect(() => {
        if (!isOpen) {
            setIsDonateOpen(false);
        }
    }, [isOpen]);

    const ngoTypeImages = useMemo(() => {
        const map = {};
        (homePageData?.ngoFund || []).forEach((item) => {
            if (item.NGOTypeID && item.NGOTypeImage) {
                map[item.NGOTypeID] = item.NGOTypeImage;
            }
        });
        return map;
    }, [homePageData?.ngoFund]);

    const menuItems = [
        // { id: 1, title: "Enroll your NGO", href: "/enroll-your-ngo", targetBlank: true },
        // { id: 2, title: "Donate Monthly", href: "/donate" },
        // { id: 3, title: "Fundraisers", href: "/donate-now" },
        { id: 4, title: "NGOs", href: "/ngo" },
        { id: 6, title: "About Donify", href: "/about-us" },
        { id: 7, title: "Blogs", href: "/blogs" },
        { id: 8, title: "FAQ's", href: "/faq" },
        { id: 9, title: "Contact Us", href: "/contact-us" },
    ];

    return (
        <>

            <div className={`model ham-pop ${isOpen ? "is-open" : ""}`}>

                <div className="left-col">
                    <Image
                        className="ham-left-img"
                        src="/assets/images/hamburger/ham-pop-img.png"
                        width={3000}
                        height={4500}
                        alt="Featured Cause"
                    />

                    <div className="btm-side">
                        <div className="featured-cause">
                            <span className="featured-label">
                                ★ Transparent Giving
                            </span>

                            <h3>Empowering Lives Across India</h3>

                            <p>A purpose driven platform for verified medical, educational, and community initiatives across India backed by complete, ground level transparency.</p>

                            <div className="cause-stats">
                                <div className="stat">
                                    <strong>100%</strong>
                                    <span>Verified Causes</span>
                                </div>

                                <div className="stat">
                                    <strong>0</strong>
                                    <span>Intermediaries</span>
                                </div>

                                <div className="stat">
                                    <strong>Nationwide</strong>
                                    <span>Grassroot support</span>
                                </div>
                            </div>

                            <Link href="/donate-now" onClick={closeHam} className="donate-btn">
                                ♥ Donate Now
                                <span>→</span>
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="right-col">
                    <button className="close" onClick={closeHam}>
                        <svg width={26} height={26} viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M0.5 0.5L25.5 25.5M0.5 25.5L25.5 0.5" stroke="black" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>

                    <div className="model-body">
                        <div className="icon">
                            <div className="logo-wrapper">
                                <div className="circle-wrapper">
                                    <Image className="rotate-infinite-slow" src="/assets/images/logo/logo-donify-circle.svg" width={405} height={372} alt="circle-logo"></Image>
                                    <Image className="d-donify" src="/assets/images/logo/logo-donify-d.svg" width={121} height={131} alt="d-logo"></Image>
                                </div>
                            </div>

                            <Image className='logo-text' src="/assets/images/logo/logo-donify-connecting-communities-2.svg" width={240} height={100} alt="logo"></Image>
                        </div>

                        <nav>
                            <ul className="nav-list">
                                <li>
                                    <Link
                                        href="/enroll-your-ngo"
                                        onClick={closeHam}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        Enroll your NGO
                                    </Link>
                                </li>
                                <li className='display-none-sec'>
                                    <Link
                                        href="/donate"
                                        onClick={closeHam}
                                        className='donate-monthly'
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 1024 1024">
                                            <path d="M0 0h1024v1024H0z" fill="none" />
                                            <path fill="#fff" d="M923 283.6a260 260 0 0 0-56.9-82.8a264.4 264.4 0 0 0-84-55.5A265.3 265.3 0 0 0 679.7 125c-49.3 0-97.4 13.5-139.2 39q-15 9.15-28.5 20.1q-13.5-10.95-28.5-20.1c-41.8-25.5-89.9-39-139.2-39c-35.5 0-69.9 6.8-102.4 20.3c-31.4 13-59.7 31.7-84 55.5a258.4 258.4 0 0 0-56.9 82.8c-13.9 32.3-21 66.6-21 101.9c0 33.3 6.8 68 20.3 103.3c11.3 29.5 27.5 60.1 48.2 91c32.8 48.9 77.9 99.9 133.9 151.6c92.8 85.7 184.7 144.9 188.6 147.3l23.7 15.2c10.5 6.7 24 6.7 34.5 0l23.7-15.2c3.9-2.5 95.7-61.6 188.6-147.3c56-51.7 101.1-102.7 133.9-151.6c20.7-30.9 37-61.5 48.2-91c13.5-35.3 20.3-70 20.3-103.3c.1-35.3-7-69.6-20.9-101.9" />
                                        </svg>
                                        Donate Monthly
                                    </Link>
                                </li>

                                <li className={`has-dropdown ${isDonateOpen ? "is-active" : ""}`}>
                                    <div
                                        className="dropdown-trigger"
                                        onClick={() => setIsDonateOpen(prev => !prev)}
                                    >
                                        <span>Donate Now</span>
                                        <span className={`arrow-icon ${isDonateOpen ? "open" : ""}`}>
                                            <svg width="14" height="9" viewBox="0 0 14 9" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                <path d="M1 1.5L7 7.5L13 1.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                        </span>
                                    </div>

                                    <div className={`ham-dropdown ${isDonateOpen ? "slide-down" : ""}`}>
                                        <ul>
                                            <li>
                                                <Link
                                                    href="/donate-now"
                                                    onClick={closeHam}
                                                >
                                                    <span>All Causes</span>
                                                </Link>
                                            </li>
                                            {nGOFundTypes.map((item, index) => {
                                                const iconName = item.NGOTypeImage || ngoTypeImages[item.NGOTypeID] || item.NGOTypeHomeImage;
                                                return (
                                                    <li key={item.NGOTypeID || index}>
                                                        <Link
                                                            href={`/donate-now/${item.NGOTypeNameURL || item.NGOTypeID}`}
                                                            onClick={closeHam}
                                                        >
                                                            <span>{item.NGOTypeName}</span>
                                                        </Link>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                </li>
                                {menuItems.map((item) => (
                                    <li key={item.id}>
                                        <Link
                                            href={item.href}
                                            onClick={closeHam}
                                            target={item.targetBlank ? "_blank" : "_self"}
                                            rel={item.targetBlank ? "noopener noreferrer" : undefined}
                                        >
                                            {item.title}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>

                        <div className="bottom-list">
                            {/* <div className="social-icons">
                                <a href="https://www.youtube.com/@DONIFYINDIA-b6r" target="_blank" rel="noopener noreferrer" title="Youtube">
                                    <svg xmlns="http://www.w3.org/2000/svg" width={30} height={30} viewBox="0 0 1024 1024">
                                        <path d="M0 0h1024v1024H0z" fill="none" />
                                        <path fill="#000" d="M960 509.2c0-2.2 0-4.7-.1-7.6c-.1-8.1-.3-17.2-.5-26.9c-.8-27.9-2.2-55.7-4.4-81.9c-3-36.1-7.4-66.2-13.4-88.8a139.52 139.52 0 0 0-98.3-98.5c-28.3-7.6-83.7-12.3-161.7-15.2c-37.1-1.4-76.8-2.3-116.5-2.8c-13.9-.2-26.8-.3-38.4-.4h-29.4c-11.6.1-24.5.2-38.4.4c-39.7.5-79.4 1.4-116.5 2.8c-78 3-133.5 7.7-161.7 15.2A139.35 139.35 0 0 0 82.4 304C76.3 326.6 72 356.7 69 392.8c-2.2 26.2-3.6 54-4.4 81.9c-.3 9.7-.4 18.8-.5 26.9c0 2.9-.1 5.4-.1 7.6v5.6c0 2.2 0 4.7.1 7.6c.1 8.1.3 17.2.5 26.9c.8 27.9 2.2 55.7 4.4 81.9c3 36.1 7.4 66.2 13.4 88.8c12.8 47.9 50.4 85.7 98.3 98.5c28.2 7.6 83.7 12.3 161.7 15.2c37.1 1.4 76.8 2.3 116.5 2.8c13.9.2 26.8.3 38.4.4h29.4c11.6-.1 24.5-.2 38.4-.4c39.7-.5 79.4-1.4 116.5-2.8c78-3 133.5-7.7 161.7-15.2c47.9-12.8 85.5-50.5 98.3-98.5c6.1-22.6 10.4-52.7 13.4-88.8c2.2-26.2 3.6-54 4.4-81.9c.3-9.7.4-18.8.5-26.9c0-2.9.1-5.4.1-7.6zm-72 5.2c0 2.1 0 4.4-.1 7.1c-.1 7.8-.3 16.4-.5 25.7c-.7 26.6-2.1 53.2-4.2 77.9c-2.7 32.2-6.5 58.6-11.2 76.3c-6.2 23.1-24.4 41.4-47.4 47.5c-21 5.6-73.9 10.1-145.8 12.8c-36.4 1.4-75.6 2.3-114.7 2.8c-13.7.2-26.4.3-37.8.3h-28.6l-37.8-.3c-39.1-.5-78.2-1.4-114.7-2.8c-71.9-2.8-124.9-7.2-145.8-12.8c-23-6.2-41.2-24.4-47.4-47.5c-4.7-17.7-8.5-44.1-11.2-76.3c-2.1-24.7-3.4-51.3-4.2-77.9c-.3-9.3-.4-18-.5-25.7c0-2.7-.1-5.1-.1-7.1v-4.8c0-2.1 0-4.4.1-7.1c.1-7.8.3-16.4.5-25.7c.7-26.6 2.1-53.2 4.2-77.9c2.7-32.2 6.5-58.6 11.2-76.3c6.2-23.1 24.4-41.4 47.4-47.5c21-5.6 73.9-10.1 145.8-12.8c36.4-1.4 75.6-2.3 114.7-2.8c13.7-.2 26.4-.3 37.8-.3h28.6l37.8.3c39.1.5 78.2 1.4 114.7 2.8c71.9 2.8 124.9 7.2 145.8 12.8c23 6.2 41.2 24.4 47.4 47.5c4.7 17.7 8.5 44.1 11.2 76.3c2.1 24.7 3.4 51.3 4.2 77.9c.3 9.3.4 18 .5 25.7c0 2.7.1 5.1.1 7.1zM423 646l232-135l-232-133z" />
                                    </svg>
                                </a>
                                <a href="https://www.facebook.com/share/1G3FatCsht/" target="_blank" rel="noopener noreferrer" title="Facebook">
                                    <Image src="/assets/icon/facebook.svg" width={25} height={25} alt="Facebook" />
                                </a>
                                <a href="https://www.instagram.com/donifyindia/" target="_blank" rel="noopener noreferrer" title="Instagram">
                                    <Image src="/assets/icon/instagram.svg" width={25} height={25} alt="Instagram" />
                                </a>
                                <a href='https://www.linkedin.com/company/donify-india/?viewAsMember=true' target="_blank">
                                    <Image src="/assets/icon/linkedin.svg" width={25} height={25} alt="LinkedIn" />
                                </a>
                                <a href="#" target="_blank" rel="noopener noreferrer" title="Whatsapp">
                                    <Image src="/assets/icon/whatsapp.svg" width={25} height={25} alt="WhatsApp" />
                                </a>
                            </div> */}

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
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}

export default HamburgerModel;
