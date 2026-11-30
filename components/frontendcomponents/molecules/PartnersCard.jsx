import React from 'react'
import Image from 'next/image'

const PartnersCard = ({
    TestimonialDescription = "",
    TestimonialImage,
    TestimonialTitle,
    TestimonialPunchline
}) => {
    const firstLetter = TestimonialTitle?.trim()?.charAt(0)?.toUpperCase() || "?";
    return (
        <>
            <div className="partners-card">
                <div className="col">
                    <div className="qoma">
                        <Image src="/assets/icon/qoma.svg" height="32" width="43" alt='qoma ico'></Image>
                    </div>
                    <div className="desc">
                        {TestimonialDescription}
                    </div>
                </div>

                <div className="col">
                    <figure>
                        {TestimonialImage ? (
                            <Image
                                src={`/onlineImages/TestimonialImages/${TestimonialImage}`}
                                height="64"
                                width="64"
                                alt={TestimonialTitle}
                            />
                        ) : (
                            <> {firstLetter}</>
                        )}
                    </figure>
                    <figcaption>
                        <h4 className='user-name'>{TestimonialTitle}</h4>
                        <p className='user-designation'>{TestimonialPunchline}</p>
                    </figcaption>
                </div>
            </div>
        </>
    )
}

export default PartnersCard