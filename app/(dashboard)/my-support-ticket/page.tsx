import React from "react";
import { Metadata } from "next";
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);
const CANONICAL_BASE =
  process.env.NEXT_PUBLIC_CANONICAL_URL ?? "https://localhost:5003";
import DashboardSupportTicket from "@/components/frontendcomponents/pages/Dashboards/MySupportTicket";
const fetchStaticData = async (id: string) => {
  try {
    const url = `${apiUrl}/Static/GetStaticByID/${id}`;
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
  const id = "";
  const data = await fetchStaticData(id);
  if (!data || Object.keys(data).length === 0) {
    return { title: "Support Ticket", description: "" };
  }
  return {
    title: data?.MetaTitle || "Support Ticket",
    description: data?.MetaDescriptions || "",
    keywords: data?.MetaKeywords || "",
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      type: "website",
      url: `${CANONICAL_BASE}/my-support-ticket`,
      title: data?.MetaTitle || "Support Ticket",
      description: data?.MetaDescriptions || "",
      images: [
        {
          url: "https://www.donify.in/OGImage/donify-foundation-trust.png",
          width: 1200,
          height: 630,
          alt: "Support Ticket",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@Donify",
      title: data?.MetaTitle || "Support Ticket",
      description: data?.MetaDescriptions || "",
      images: ["https://www.donify.in/OGImage/donify-foundation-trust.png"],
    },
    alternates: {
      canonical: `${CANONICAL_BASE}/my-support-ticket`,
    },
    icons: {
      icon: "",
    },
  };
}
const page = () => {
  return (
    <>
      <DashboardSupportTicket />
    </>
  );
};

export default page;
