export const dynamic = "force-dynamic";
import { Metadata } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);
const CANONICAL_BASE =
  process.env.NEXT_PUBLIC_CANONICAL_URL ?? "https://localhost:5003";
import FundraiserListingPage from "@/components/frontendcomponents/pages/FundraiserListingPage";
const fetchStaticData = async (id: string) => {
  try {
    const url = `${apiUrl}/Static/GetStaticByID/${id}`;
    if (url.includes("localhost") || url.includes("127.0.0.1")) {
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
    }
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      console.error(`API error (${response.status}) for ${url}`);
      return null;
    }

    const json = await response.json();
    let result = json?.result || json?.data || json;
    if (Array.isArray(result)) return result[0] || {};
    return result || {};
  } catch (error: any) {
    console.error(`Failed to fetch static data for ID ${id}:`, error.message);
    return null;
  }
};

export async function generateMetadata(): Promise<Metadata> {
  const id = "11";
  const data = await fetchStaticData(id);

  if (!data || Object.keys(data).length === 0) {
    return { title: "Donate Now", description: "" };
  }

  return {
    title: data?.MetaTitle || "Donate Now",
    description: data?.MetaDescriptions || "",
    keywords: data?.MetaKeywords || "",
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      type: "website",
      url: `${CANONICAL_BASE}/donate-now`,
      title: data?.MetaTitle || "Donate Now",
      description: data?.MetaDescriptions || "",
      images: [
        {
          url: "https://www.donify.in/OGImage/donify-foundation-trust.png",
          width: 1200,
          height: 630,
          alt: "Donate Now",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@Donify",
      title: data?.MetaTitle || "Donate Now",
      description: data?.MetaDescriptions || "",
      images: ["https://www.donify.in/OGImage/donify-foundation-trust.png"],
    },
    alternates: {
      canonical: `${CANONICAL_BASE}/donate-now`,
    },
    icons: {
      icon: "",
    },
  };
}

export default async function DonateNowPage() {
  const id = "0";
  const name = "Find Fundraisers";
  const image = "/assets/images/Fundraisers-Page/product-listing-banner.png";
  const description = "";
  return (
    <FundraiserListingPage
      id={id}
      name={name}
      image={image}
      description={description}
    />
  );
}
