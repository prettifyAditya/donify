import React from 'react'
import Image from 'next/image'
import "@/uploads/styles/ContactUs/ContactUs.css"
import Button from '../../atoms/Button'
import Link from 'next/link'
import FormSec from './FormSec'
import Map from './Map'
import "@/uploads/styles/component/custom-dropdown/custom-dropdown.css"

const ContactUsPage = () => {
    return (
        <>
            <section>
                <div className="contact-secA">
                    <div className="container">
                        <div className="flex-box">
                            <div className="col">
                                <h1>Contact Us</h1>
                                <div className="col-flex">
                                    <figure>
                                        <Image src="/assets/icon/location.svg" width={35} height={35} alt='logo ico'></Image>
                                    </figure>
                                    <div className="dec">
                                        <p>WeWork Eldeco Centre, Malviya Nagar, Delhi – 110017, India</p>
                                        {/* <Button className='btn secondary-border' href='/'> Get Direction</Button> */}
                                    </div>
                                </div>
                                <div className="col-flex">
                                    <figure>
                                        <Image src="/assets/icon/mail.svg" width={35} height={35} alt='logo ico'></Image>
                                    </figure>
                                    <div className="dec">
                                        <Link href="mailto:info@donify.in" className='action'>info@donify.in</Link>
                                    </div>
                                </div>
                                <div className="col-flex">
                                    <figure>
                                        <Image src="/assets/icon/call.svg" width={35} height={35} alt='logo ico'></Image>
                                    </figure>
                                    <div className="dec">
                                        <Link href="tel:+91-8796174455" className='action'>+91-8796174455</Link>
                                    </div>
                                </div>
                            </div>

                            <div className="col">
                                <figure>
                                    <div className="logo-wrapper">
                                        <div className="circle-wrapper">
                                            <Image className="rotate-infinite-slow" src="/assets/images/logo/logo-donify-circle.svg" width={405} height={372} alt="circle-logo"></Image>
                                            <Image className="d-donify" src="/assets/images/logo/logo-donify-d.svg" width={121} height={131} alt="d-logo"></Image>
                                        </div>
                                    </div>
                                    {/* <Image src="/assets/images/donify-ico.svg" width={359} height={332} alt='logo ico'></Image> */}
                                </figure>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
            <section>
                <div className="banner contact-secB">
                    <Image src="/assets/images/contact/banner.jpg" width={1280} height={626} alt="ico"></Image>
                    <div className="banner-wrapper">
                        <div className="container">
                            <FormSec title="Take the First Step Towards Change" />
                        </div>
                    </div>
                </div>
            </section>
            {/* <Map /> */}
        </>
    )
}

export default ContactUsPage