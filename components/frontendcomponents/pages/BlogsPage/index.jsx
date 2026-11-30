"use client";
import React from "react";
import "@/uploads/styles/blogs/blogs.css";
import BlogsCard from "../../molecules/BlogsCard";
import { useGetAllActiveBlogsQuery } from "@/store/backendSlice/blogAPISlice";
import Loader from "../../atoms/Loader";

const BlogsPage = () => {
    const { data: blogResult, isLoading, isError } = useGetAllActiveBlogsQuery();
    const blogs = blogResult?.data || blogResult?.result || [];
    isLoading ? <Loader show={true} /> : null;

    return (
        <>
            <section>
                <div className="blogs-banner">
                    <h1>Blogs</h1>
                    <p>Explore Stories That Inspire Change and Make a Difference.</p>
                </div>
            </section>
            {blogs.length > 0 && (
                <>
                    <section>
                        <div className="container">
                            <div className="blog-listing-grid">
                                {blogs.map((item, index) => {
                                    return <BlogsCard key={index} {...item} />;
                                })}
                            </div>
                        </div>
                    </section>
                </>
            )}
        </>
    );
};

export default BlogsPage;
