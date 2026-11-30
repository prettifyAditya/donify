import Link from 'next/link';

const UnderConstruction = () => {

    return (
        <>
            <style>
                {`

                .social-icon{
                    display: flex
                    align-items: center
                    gap: 10px
                    @include media(1024)
                        margin: 10px auto 30px
                        width: fit-content
                    @include media(540)
                        margin: 10px 0 30px
                    a
                        display: inline-flex
                        vertical-align: middle
                        align-items: center
                        justify-content: center
                        height: 40px
                        width: 40px
                        border-radius: 50%
                        line-height: 0
                        overflow: hidden
                        @include before($gradient-a)
                        color: $black
                        padding: 10px
                        border: 1px solid $secondary
                        &:hover
                            background: $secondary
                            svg
                                path
                                    fill: $white
                        &::before
                            border-radius: 50%
                            transform: scale(1.5)
                            z-index: -1
                            opacity: 0
                            transition: .2s ease
                        svg
                            width: 24px
                            height: 24px
                            path
                                fill: $secondary
                    
                }
                .under-construction-page {
                    height: 100vh;
                    position: relative;
                    overflow: hidden;
                }
                .under-construction-page .top-bar {
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    padding: 20px 40px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    z-index: 2;
                }
                .under-construction-page .top-bar .logo {
                    height: 90px;
                    width: auto;
                }
                .under-construction-page .top-bar .contact-email {
                    color: white;
                    font-size: 18px;
                    font-weight: 500;
                    text-decoration: none;
                }
                @media (max-width: 768px) {
                    .under-construction-page .top-bar {
                        padding: 20px;
                    }
                    .under-construction-page .top-bar .contact-email {
                        font-size: 14px;
                    }
                }
                .under-construction-page::before {
                    content: "";
                    background: linear-gradient(181deg, #6660 52.88% 52.88%, #000c 86.58%);
                    width: 100%;
                    height: 100%;
                    position: absolute;
                    top: 0;
                    left: 0;
                    z-index: 1;
                }
                .under-construction-page .bg-video {
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }
                .under-construction-page .bg-video video {
                    height: 100%;
                    width: 100%;
                    object-fit: cover;
                }
                @media (max-width: 540px) {
                    .under-construction-page .container {
                        padding: 0;
                    }
                }
                .under-construction-page .container .bg-wrapper {
                    position: absolute;
                    z-index: 1;
                    width: 90%;
                    left: 50%;
                    bottom: 15%;
                    transform: translateX(-50%);
                    text-align: center;
                }
                @media (max-width: 1024px) {
                    .under-construction-page .container .bg-wrapper {
                        bottom: 10%;
                        width: 60%;
                    }
                }
                @media (max-width: 768px) {
                    .under-construction-page .container .bg-wrapper {
                        width: 70%;
                    }
                }
                @media (max-width: 540px) {
                    .under-construction-page .container .bg-wrapper {
                        bottom: 40%;
                        margin-left: 0;
                        width: 100%;
                    }
                }
                .under-construction-page .container .bg-wrapper h1 {
                    max-width: 642px;
                    margin: 0 auto 20px;
                    color: white;
                }
                @media (max-width: 1024px) {
                    .under-construction-page .container .bg-wrapper h1 {
                        max-width: 100%;
                        line-height: 1.2;
                        font-size: 40px;
                        margin-left: 0;
                        text-align: center;
                    }
                }
                @media (max-width: 540px) {
                    .under-construction-page .container .bg-wrapper h1 {
                        max-width: 100%;
                        font-size: 26px;
                        line-height: 1.1;
                        text-align: center;
                        padding: 0 20px;
                        margin-bottom: 20px;
                    }
                }
                .under-construction-page .container .bg-wrapper p {
                    font-weight: 500;
                    font-size: 16px;
                    line-height: 1.4;
                    color: white;
                    max-width: 422px;
                    margin: 0 auto;
                }
                .under-construction-page .bottom-right {
                    position: absolute;
                    bottom: 40px;
                    right: 40px;
                    z-index: 2;
                }
                
                .under-construction-page .social-icons {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                @media (max-width: 1024px) {
                    .under-construction-page .social-icons {
                        margin: 10px auto 30px;
                        width: fit-content;
                    }
                    .under-construction-page .bottom-right {
                        bottom: 20px;
                        right: 20px;
                    }
                }
                @media (max-width: 540px) {
                    .under-construction-page .social-icons {
                        margin: 10px 0 30px;
                    }
                    .under-construction-page .bottom-right {
                        position: absolute;
                        bottom: 0;
                        left: 50%;
                        width: 100%;
                        transform: translateX(-50%);
                        max-width: fit-content;
                    }
                }
                .under-construction-page .social-icons a {
                    display: inline-flex;
                    vertical-align: middle;
                    align-items: center;
                    justify-content: center;
                    height: 40px;
                    width: 40px;
                    border-radius: 50%;
                    line-height: 0;
                    overflow: hidden;
                    color: #000;
                    padding: 10px;
                    border: 1px solid white;
                    position: relative;
                }
                .under-construction-page .social-icons a:hover {
                    background: white;
                }
                .under-construction-page .social-icons a:hover svg path {
                    fill: #f36e2a;
                }
                .under-construction-page .social-icons a svg {
                    width: 24px;
                    height: 24px;
                }
                .under-construction-page .social-icons a svg path {
                    fill: white;
                }
                .under-construction-page .social-icons .youtube-ico svg path {
                    fill: rgb(23, 50, 84);
                }
                .under-construction-page .social-icons .youtube-ico:hover svg path {
                    fill: #fff;
                }
            `}
            </style>
            <section>
                <div className="under-construction-page">
                    <div className="top-bar">
                        <img src="/assets/logo.svg" alt="Donify Logo" className="logo" />
                        <a href="mailto:info@donify.in" className="contact-email">info@donify.in</a>
                    </div>
                    <div className="bg-video">
                        <video autoPlay muted playsInline loop className="bg-video">
                            <source src="/assets/video/home-banner.mp4" type="video/mp4" />
                        </video>
                    </div>
                    <div className="container">
                        <div className="bg-wrapper">
                            <h1>Transforming New Website Soon</h1>
                            <p>We are excited to announce that a brand new Donify website is currently under development, and we can’t wait to share it with you soon!</p>
                        </div>
                    </div>
                    <div className="bottom-right">
                        <div className="social-icons">
                            <Link href="https://www.facebook.com/share/1G3FatCsht/" target="_blank" rel="noopener noreferrer">
                                <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4z"></path></svg>
                            </Link>
                            <Link href="https://www.instagram.com/donifyindia/" target="_blank" rel="noopener noreferrer">
                                <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24"><path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4zm9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8A1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5a5 5 0 0 1-5 5a5 5 0 0 1-5-5a5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3a3 3 0 0 0 3 3a3 3 0 0 0 3-3a3 3 0 0 0-3-3"></path></svg>
                            </Link>
                            <Link href="https://www.linkedin.com/company/donify-india/?viewAsMember=true" target="_blank" rel="noopener noreferrer">
                                <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24"><path d="M6.94 5a2 2 0 1 1-4-.002a2 2 0 0 1 4 .002M7 8.48H3V21h4zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91z"></path></svg>
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </>
    )
}

export default UnderConstruction