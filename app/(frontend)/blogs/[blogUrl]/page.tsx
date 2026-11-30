export const dynamic = "force-dynamic";
import { Metadata } from "next";
import BlogsDetailPage from "@/components/frontendcomponents/pages/BlogsDetailPage";
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);
const CANONICAL_BASE =
  process.env.NEXT_PUBLIC_CANONICAL_URL ?? "https://localhost:5003";
import { redirect } from "next/navigation";
const fetchBlogData = async (blogUrl: string) => {
  try {
    const url = `${apiUrl}/Blog/GetBlogByUrl?blogNameUrl=${blogUrl}`;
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
    // if (!json || (json.result && Object.keys(json.result).length === 0) || (json.data && Object.keys(json.data).length === 0)) {
    //   redirect("/something-went-wrong?Msg=Blog not found");
    // }
    return json?.result || json?.data || json;
  } catch (error: any) {
    console.error(
      `Failed to fetch blog data for URL ${blogUrl}:`,
      error.message,
    );
    return null;
  }
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ blogUrl: string }>;
}): Promise<Metadata> {
  const { blogUrl } = await params;
  const data = await fetchBlogData(blogUrl);

  if (!data || Object.keys(data).length === 0) {
    return { title: "Blog", description: "" };
  }

  return {
    title: data?.MetaTitle || data?.BlogName || "Blog",
    description: data?.MetaDescriptions || "",
    keywords: data?.MetaKeywords || "",
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      type: "article",
      url: `${CANONICAL_BASE}/blogs/${blogUrl}`,
      title: data?.MetaTitle || data?.BlogName || "Blog",
      description: data?.MetaDescriptions || "",
      images: [
        {
          url: data?.BlogImage
            ? `/uploads/onlineImages/BlogImages/${data?.BlogImage}`
            : "https://www.donify.in/OGImage/donify-foundation-trust.png",
          width: 1200,
          height: 630,
          alt: data?.BlogName,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@Donify",
      title: data?.MetaTitle || data?.BlogName || "Blog",
      description: data?.MetaDescriptions || "",
      images: [
        data?.BlogImage
          ? `/uploads/onlineImages/BlogImages/${data?.BlogImage}`
          : "https://www.donify.in/OGImage/donify-foundation-trust.png",
      ],
    },
    alternates: {
      canonical: `${CANONICAL_BASE}/blogs/${blogUrl}`,
    },
    icons: {
      icon: "",
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ blogUrl: string }>;
}) {
  const { blogUrl } = await params;
  const data = await fetchBlogData(blogUrl);
  if (
    !data ||
    (data.result && Object.keys(data.result).length === 0) ||
    (data.data && Object.keys(data.data).length === 0)
  ) {
    redirect(
      `/something-went-wrong?Msg=${encodeURIComponent("Blog not found")}`,
    );
  }
  return <BlogsDetailPage slug={blogUrl} initialData={data} />;
}
