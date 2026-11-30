import React from 'react'
import Button from '../../atoms/Button'
import Image from 'next/image'
import Accordion from '../../molecules/Accordion'

const FaqSection = ({data}) => {
    return (
        <>
            <section>
                <div className="faq-sec">
                    <div className="vector-img rotate-infinite">
                        <Image className='' src="/assets/vector/logo-vector.png" width={436} height={404} alt='vector'></Image>
                    </div>
                    <div className="container">
                        <div className="flex-box">
                            <div className="col">
                                <h2>Frequently Asked Questions</h2>
                                <Button href='/contact-us' className='btn secondary-border'>Contact Us</Button>
                            </div>

                            <div className="col">
                                <Accordion data={data} />
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    )
}

export default FaqSection