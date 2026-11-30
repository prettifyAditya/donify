"use client"
import React, { useState } from 'react'
import Image from 'next/image'

const MissionVision = () => {
    const [tabActive, setTabActive] = useState("mission")

    const handleTabActive = (tab) => {
        setTabActive(tab)
    }

    return (
        <>
            <section>
                <div className="about-secB">
                    <div className="banner">
                        <Image
                            src="/assets/images/about/vision-mission1.jpg"
                            height={654}
                            width={1280}
                            alt="banner-ico"
                        />

                        <div className="banner-wrapper">
                            <div className="container">

                                <ul className="tab-nav">
                                    <li
                                        className={tabActive === "mission" ? "active" : ""} onClick={() => handleTabActive("mission")}>
                                        Mission
                                    </li>
                                    <li
                                        className={tabActive === "vision" ? "active" : ""} onClick={() => handleTabActive("vision")}>
                                        Vision
                                    </li>
                                </ul>

                                <div className="tab-nav-content">
                                    {tabActive === "mission" && (
                                        <div className="tabs active">
                                            <p>To be the first name that comes to mind whenever a donor thinks of transparent, high-impact change.</p>
                                        </div>
                                    )}

                                    {tabActive === "vision" && (
                                        <div className="tabs active">
                                            <p>To be a trusted home where compassionate donors and dedicated frontline teams unite—ensuring grassroots causes are fully supported and every gift brings visible, lasting change.</p>
                                        </div>
                                    )}
                                </div>

                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    )
}

export default MissionVision