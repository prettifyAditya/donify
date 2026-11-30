"use client"
import React from 'react'
import Button from '../../atoms/Button'
import Image from 'next/image'
import { useModalStore } from '@/store/modelStore'

const Hero = () => {
    const openEnrollNGO = useModalStore((state) => state.openEnrollNGO);

    return (
        <>
            <div className="ngo-landing-banner">
                <div className="container">
                    <div className="flex-box">
                        <figcaption>
                            <h1>Turn Your Cause Into Impact<span> Start Raising Funds Today</span></h1>
                            <p>Partner with <strong>Donify</strong> to amplify your reach and fund the initiatives that matter most</p>
                            <button className='btn secondary-btn' href='/' onClick={openEnrollNGO}>Enroll your NGO on Donify</button>
                        </figcaption>
                        <figure>
                            <Image src='/assets/images/NGO-Landing/landing-banner-handshake.png' height={480} width={480} alt="user ico" ></Image>
                            <div className="vector-img rotate-infinite">
                                <Image className='' src="/assets/vector/logo-vector.png" width={436} height={404} alt='vector'></Image>
                            </div>
                        </figure>
                    </div>
                </div>
            </div>
        </>
    )
}

export default Hero