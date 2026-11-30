"use client";

import React, { useState } from "react";
import Button from "@/components/frontendcomponents/atoms/Button";
import Image from "next/image";
import { useSelector } from "react-redux";
import Select from "@/components/frontendcomponents/atoms/Select";
import {
    useGetAllNGOFundListQuery,
    useDeleteNGOFundMutation,
    useUpdateNGOFundStatusMutation,
} from "@/store/backendSlice/ngoFundAPISlice";
const DashboardFundraisers = () => {
    const user = useSelector((state) => state.auth?.user);
    const ngoID = user?.NGOName || null;
    const {
        data: fundData, refetch, isLoading, isFetching, isError, } = useGetAllNGOFundListQuery({ whereCondition: ` AND NGOID IN(${ngoID}) `, }, { refetchOnMountOrArgChange: true, },);
    const [formData, setFromData] = useState({
        category: "",
        status: "",
    });
    const [searchTerm, setSearchTerm] = useState("");
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFromData({
            ...formData,
            [name]: value,
        });
    };
    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const rawList = fundData?.data || [];

    /*
     * Get current date
     */
    const today = new Date();

    /*
     * Remove time from today's date
     * so date comparison works properly.
     */
    today.setHours(0, 0, 0, 0);

    /*
     * Convert API date safely
     */
    const parseDate = (dateValue) => {
        if (!dateValue) return null;

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) {
            return null;
        }

        date.setHours(0, 0, 0, 0);

        return date;
    };

    /*
     * Prepare Cards
     */
    const cards = rawList.map((item) => {
        const startDate = parseDate(item.NGOFundStartDate);
        const endDate = parseDate(item.NGOFundEndDate);

        let fundStatus = "";

        /*
         * STATUS LOGIC
         *
         * Active:
         * ActiveStatus = 1
         * AND StartDate <= Today
         * AND EndDate >= Today
         *
         * Closed:
         * ActiveStatus = 1
         * AND StartDate completed OR EndDate completed
         *
         * In-Active:
         * ActiveStatus = 0
         */

        if (Number(item.ActiveStatus) === 0) {
            fundStatus = "In-Active";
        } else if (Number(item.ActiveStatus) === 1) {
            /*
             * If Start Date has not arrived
             */
            if (startDate && today < startDate) {
                fundStatus = "Active";
            }
            /*
             * If End Date has passed
             */
            else if (endDate && today > endDate) {
                fundStatus = "Closed";
            }
            /*
             * Campaign is currently running
             */
            else {
                fundStatus = "Active";
            }
        }

        /*
         * Fallback
         */
        if (!fundStatus) {
            fundStatus = Number(item.ActiveStatus) === 1 ? "Active" : "In-Active";
        }

        const cleanImg = String(item.NGOFundImage || "")
            .replace(/^\/+/, "")
            .replace(/^(uploads\/)?onlineImages\/NGOFundImages\//i, "");

        return {
            id: item.NGOFundID,

            CardImg: cleanImg
                ? `/uploads/onlineImages/NGOFundImages/${cleanImg}`
                : "/assets/images/fundraisers-card/1.jpg",
            rawImage: cleanImg,

            CategoryName: item.NGOTypeName || "General",

            CardHeading: item.NGOFundName || "",

            author: item.NGOName || "",

            startDate: item.NGOFundStartDate || "",

            endDate: item.NGOFundEndDate || "",

            verified: !!item.ActiveStatus,

            /*
             * New calculated status
             */
            status: fundStatus,

            /*
             * Display status
             */
            statusText:
                fundStatus === "Active"
                    ? "Published"
                    : fundStatus === "Closed"
                        ? "Closed"
                        : "Under Review",

            taxBenefit: true,

            CardBtnText: "Donate Now",

            detailLink: `/donate-now/${item.NGOFundNameURL}`,

            Datacategory: (item.NGOTypeName || "").toLowerCase(),
        };
    });

    /*
     * Category Dropdown Options
     */
    const categoryOptions = [
        ...new Set(rawList.map((item) => item.NGOTypeName).filter(Boolean)),
    ];

    /*
     * Status Dropdown Options
     */
    const statusOptions = ["Active", "In-Active", "Closed"];

    /*
     * Apply Filters
     *
     * 1. Category
     * 2. Status
     * 3. Search
     */
    const filteredCards = cards
        .filter((c) =>
            formData.category ? c.CategoryName === formData.category : true,
        )
        .filter((c) => (formData.status ? c.status === formData.status : true))
        .filter((c) =>
            c.CardHeading.toLowerCase().includes(searchTerm.toLowerCase()),
        );

    return (
        <>
            <div className="my-fundraisers">
                <div className="flex-box">
                    <h2>My Fundraisers</h2>

                    <div className="right">
                        {/* Search */}
                        <div className="custom-search">
                            <figure className="search-icon-wrap">
                                <Image
                                    src="/assets/icon/search-gray.svg"
                                    alt="search"
                                    width={20}
                                    height={20}
                                />
                            </figure>

                            <input
                                type="search"
                                placeholder="Search"
                                className="search-input-field"
                                value={searchTerm}
                                onChange={handleSearchChange}
                            />
                        </div>

                        {/* Category Filter */}
                        <Select
                            variant="quinary"
                            label="Category"
                            name="category"
                            className="category-dropdown"
                            id="category"
                            value={formData.category}
                            onChange={handleChange}
                            options={categoryOptions}
                        />

                        {/* Status Filter */}
                        <Select
                            variant="quinary"
                            label="Status"
                            name="status"
                            className="category-dropdown"
                            id="status"
                            value={formData.status}
                            onChange={handleChange}
                            options={statusOptions}
                        />

                        {/* Add Fundraiser */}
                        <Button className="btn secondary-btn" href="/add-fundraisers">
                            Add Fundraisers
                        </Button>
                    </div>
                </div>

                {/* No Data */}
                {filteredCards.length === 0 ? (
                    <div className="not-found">
                        <figure>
                            <Image
                                src="/assets/images/not-found.gif"
                                width="120"
                                height="120"
                                alt="not found"
                            />
                        </figure>

                        <p className="no-data">No fundraisers available</p>
                    </div>
                ) : (
                    /* Fundraiser Grid */
                    <div className="grid-box">
                        {filteredCards.map((item) => {
                            return (
                                <div className="dash-fundraisers-card" key={item.id}>
                                    {/* Image */}
                                    <div className="figure">
                                        <Image
                                            src={item.CardImg}
                                            width={381}
                                            height={226}
                                            alt={item.CardHeading || "img"}
                                            unoptimized
                                            onError={(e) => {
                                                if (item.rawImage && !e.currentTarget.dataset.triedRemote) {
                                                    e.currentTarget.dataset.triedRemote = "true";
                                                    e.currentTarget.src = `https://www.donify.in/uploads/onlineImages/NGOFundImages/${item.rawImage}`;
                                                } else {
                                                    e.currentTarget.src = "/assets/images/fundraisers-card/1.jpg";
                                                }
                                            }}
                                        />

                                        <div className="category">{item.CategoryName}</div>
                                    </div>

                                    <figcaption>
                                        {/* Badges */}
                                        <div className="badge-wrap">
                                            {item.verified && (
                                                <span className="verified">
                                                    <span className="icon">✔</span>
                                                    Verified
                                                </span>
                                            )}

                                            <span className="status-status">{item.statusText}</span>

                                            {item.taxBenefit && (
                                                <span className="tax">Tax benefits available</span>
                                            )}
                                        </div>

                                        {/* Heading */}
                                        <div>
                                            <h4>{item.CardHeading}</h4>
                                        </div>

                                        {/* Author */}
                                        <div className="meta">
                                            <span>{item.author}</span>
                                        </div>

                                        {/* Dates */}
                                        <div className="fund-dates">
                                            {item.startDate && (
                                                <span className="start-date">
                                                    <strong>Start:</strong> {item.startDate}
                                                </span>
                                            )}

                                            {item.endDate && (
                                                <span className="end-date">
                                                    <strong>End:</strong> {item.endDate}
                                                </span>
                                            )}
                                        </div>
                                        {/* Buttons */}
                                        <div className="btn-group">
                                            {item.statusText !== "Published" && (
                                                <Button className="btn primary-btn" href={`/add-fundraisers?ID=${item.id}`}>
                                                    Edit Info
                                                </Button>
                                            )}
                                            <Button className="btn secondary-border" href={item.detailLink} target="_blank">
                                                View Details
                                            </Button>
                                        </div>
                                    </figcaption>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </>
    );
};

export default DashboardFundraisers;
