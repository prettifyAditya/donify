import Image from 'next/image'
import Button from '@/components/frontendcomponents/atoms/Button'
import Link from 'next/link'

const Hero = () => {
    return (
        <section>
            <div className="about-banner">
                <div className="container">
                    <div className="flex-box">
                        <div className="col">
                            {/* <h2>Don<span>ify</span></h2> */}
                            <h1>Don<span>ify</span> – a Platform Built to Empower <span>Change and Inspire Giving</span></h1>
                            {/* <Link href="/donate-now" className='btn secondary-btn' >Start a fundraiser</Link> */}
                        </div>
                        <div className="col">
                            <figure>
                                <Image src="/assets/images/about/about-banner.jpg" width={546} height={362} alt="ico" ></Image>
                            </figure>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}

export default Hero