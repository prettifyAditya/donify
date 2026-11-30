import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import "@/uploads/styles/component/component.css"

const BlogsCard = ({
    BlogLogo,
    BlogName,
    PostedDate,
    BlogNameURL
}) => {
    return (
        <>
            <Link href={`/blogs/${BlogNameURL}`} className="blogs-card">
                <figure>
                    <Image src={`/onlineImages/BlogImages/${BlogLogo}`} width={380} height={254} alt={BlogNameURL} unoptimized></Image>
                </figure>
                <figcaption>
                    <h4>{BlogName}</h4>
                    <p>{PostedDate}</p>
                </figcaption>
            </Link>
        </>
    )
}

export default BlogsCard