
export const dynamic = "force-dynamic";

import { Metadata } from "next";
import FundraiserDetailPage from "@/components/frontendcomponents/pages/FundraiserDetailPage";
import FundraiserListingPage from "@/components/frontendcomponents/pages/FundraiserListingPage";
import { redirect } from "next/navigation";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;

const authHeader = "Basic " + Buffer.from(`${username}:${password}`).toString("base64");
const CANONICAL_BASE = process.env.NEXT_PUBLIC_CANONICAL_URL ?? "https://localhost:5003";
interface PageProps {params: Promise<{donatenowUrl: string;}>;}
// Fetch NGO Fund / NGO Type Data
const fetchDonateData = async (donatenowUrl: string) => {
    try {
        const url = `${apiUrl}/FrontEndHome/GetNGOFundDetails/${encodeURIComponent(donatenowUrl)}`;
        const response = await fetch(url, {
            method: "GET",
            headers: {
                Authorization: authHeader,
                Accept: "application/json",
            },
            cache: "no-store",
        });
        if (!response.ok) {
            console.error(`API error (${response.status}) for ${url}`);
            return null;
        }
        const json = await response.json();
        return json?.result || json?.data || json;
    } catch (error: any) {
        console.error(
            `Failed to fetch NGO data for URL ${donatenowUrl}:`,
            error.message
        );
        return null;
    }
};
// Get SEO Image URL
const getImageUrl = (data: any, isListing: boolean) => {
    const image = isListing ? data?.NGOTypeBannerImage || data?.NGOTypeImage : data?.NGOFundImage;
    if (!image) {
        return "https://www.donify.in/OGImage/donify-foundation-trust.png";
    }
    if (isListing) {
        return `${CANONICAL_BASE}/onlineImages/NGOTypeImages/${image}`;
    }
    return `${CANONICAL_BASE}/onlineImages/NGOFundImages/${image}`;
};
// Generate Dynamic Metadata
export async function generateMetadata({
    params,
}: PageProps): Promise<Metadata> {

    const { donatenowUrl } = await params;

    const json = await fetchDonateData(donatenowUrl);

    const data = json?.ngoFund?.[0];

    if (!data) {
        return {
            title: "Donify Foundation",
            description: "",
        };
    }

    const isListing = data.DetailType === "Listing";

    const title =
        data?.MetaTitle ||
        (isListing ? data?.NGOTypeName : data?.NGOFundName) ||
        "Donify Foundation";

    const description = data?.MetaDescriptions || "";

    const imageUrl = getImageUrl(data, isListing);

    return {
        title,
        description,
        keywords: data?.MetaKeywords || "",

        robots: {
            index: true,
            follow: true,
        },

        openGraph: {
            type: "website",
            url: `${CANONICAL_BASE}/donate/${donatenowUrl}`,
            title,
            description,
            images: [
                {
                    url: imageUrl,
                    width: 1200,
                    height: 630,
                    alt: title,
                },
            ],
        },

        twitter: {
            card: "summary_large_image",
            site: "@Donify",
            title,
            description,
            images: [imageUrl],
        },

        alternates: {
            canonical: `${CANONICAL_BASE}/donate/${donatenowUrl}`,
        },

        icons: {
            icon: imageUrl,
        },
    };
}

// Main Page Component
export default async function MonthlyDonorDetail({params, }: PageProps) {
    const { donatenowUrl } = await params;
    const json = await fetchDonateData(donatenowUrl);
    const data = json?.ngoFund?.[0];
    // No Data Found
    if (!data || Object.keys(data).length === 0) {
        redirect(`/something-went-wrong?Msg=${encodeURIComponent("NGO Fund not found")}`);
    }
    // Condition 1: NGO Type Listing
    if (data.DetailType === "Listing") {
        const id = data?.NGOTypeID || "0";
        const name = data?.NGOTypeName || "Find Fundraisers";
        const image = data?.NGOTypeBannerImage ? `/onlineImages/NGOTypeImages/${data.NGOTypeBannerImage}` : "/assets/images/Fundraisers-Page/product-listing-banner.png";
        const description = data?.Description || "";
        return <FundraiserListingPage id={id} name={name} image={image} description={description} />;
    }
    // Condition 2: NGO Fund Detail
    if (data.DetailType === "Detail") {
        return (
            <FundraiserDetailPage slug={donatenowUrl} initialData={data} />
        );
    }
    // Invalid Detail Type
    redirect(`/something-went-wrong?Msg=${encodeURIComponent("Invalid data type")}`);
}
