import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;

const CANONICAL_URL = process.env.NEXT_PUBLIC_CANONICAL_URL || 'https://www.donify.in';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

function getPriorityFromPath(pathStr: string) {
    if (pathStr === "/") return "1.00";
    if (pathStr.startsWith("/blogs/")) return "0.64";
    const statics = ["/gallery", "/result", "/faculty", "/e-books", "/privacy-policy", "/terms-and-conditions", "/refund-policy", "/shipping-policy"];
    if (statics.includes(pathStr)) return "0.51";
    return "0.80";
}

function getChangeFreqFromPath(pathStr: string) {
    return "daily";
}

async function fetchItems(endpoint: string, params: any = {}) {
    try {
        const headers: HeadersInit = {
            'Content-Type': 'application/json',
        };
        if (username && password) {
            const basicAuth = Buffer.from(`${username}:${password}`).toString('base64');
            headers['Authorization'] = `Basic ${basicAuth}`;
        }
        const url = new URL(`${API_BASE_URL}${endpoint}`);
        Object.keys(params).forEach(key => url.searchParams.append(key, params[key]));
        const response = await fetch(url.toString(), {
            cache: 'no-store',
            headers: headers
        });
        if (!response.ok) {
            console.error(`Failed to fetch from ${endpoint}:`, response.statusText);
            return [];
        }
        const json = await response.json();
        const data = json?.data || json?.result || json;
        return Array.isArray(data) ? data : (data?.data || []);
    } catch (error) {
        console.error(`Error fetching from ${endpoint}:`, error);
        return [];
    }
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const action = searchParams.get("action");
        const now = new Date().toISOString();

        const staticPaths = [
            "/",
            "/about-us",
            "/ebooks",
            "/college-predictor",
            "/contact-us",
            "/services",
            "/courses",
            "/exams",
            "/counselling",
            "/colleges",
            "/career-counselling",
            "/test-series",
            "/webinar",
            "/latest-updates",
            "/blogs",
            "/gallery",
            "/result",
            "/faculty",
            "/e-books",
            "/privacy-policy",
            "/terms-and-conditions",
            "/refund-policy",
            "/shipping-policy"
        ];

        const blacklist = [
            "/search-result",
            "/user-dashboard",
            "/tetsing-here",
            "/something-went-wrong",
            "/test"
        ];

        // Fetch dynamic items
        const getUrlSlug = (text: string) => {
            if (!text) return '';
            return text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
        };

        const latestUpdateCategories = await fetchItems("/CategoryLatestUpdate/GetAllCategoryLatestUpdateList", { pageSize: 5000 });
        const latestUpdates: any[] = [];
        await Promise.all(latestUpdateCategories.map(async (cat: any) => {
            if (cat.CategoryLatestUpdateID) {
                const updates = await fetchItems(`/LatestUpdate/GetLatestUpdatesByCategory/${cat.CategoryLatestUpdateID}`);
                const catSlug = cat.CategoryLatestUpdateNameUrl || cat.CategoryLatestUpdateNameURL || getUrlSlug(cat.CategoryLatestUpdateName);
                if (catSlug) {
                    updates.forEach((u: any) => {
                        latestUpdates.push({ ...u, InjectedCategorySlug: catSlug });
                    });
                }
            }
        }));

        const [
            colleges,
            blogs,
            counselings,
            webinars,
            careerCounsellings,
            admissions,
            programs,
            programTypes,
            testSeries,
            services,
            entranceExams,
            statics
        ] = await Promise.all([
            fetchItems("/College/GetAllActiveCollegeList", { pageSize: 5000 }),
            fetchItems("/Blog/GetAllActiveBlogs", { pageSize: 5000 }),
            fetchItems("/Counseling/GetCounselingListing"),
            fetchItems("/Webinar/GetWebinarListing"),
            fetchItems("/CareerCounselling/GetCareerCounsellingListing", { pageSize: 5000 }),
            fetchItems("/Admisson/GetAllActiveAdmissonList", { pageSize: 5000 }),
            fetchItems("/Program/GetAllActiveProgramList", { pageSize: 5000 }),
            fetchItems("/ProgramType/GetAllProgramTypeList", { pageSize: 5000 }),
            fetchItems("/TestSeries/GetAllActiveTestSeriesList"),
            fetchItems("/Service/GetLatestAllActiveService"),
            fetchItems("/EntranceExam/GetAllActiveEntranceExamList", { pageSize: 5000 }),
            fetchItems("/Static/GetAllStaticList", { pageSize: 5000 })
        ]);

        const getSlug = (item: any, entity: string) => {
            const possibleKeys = [
                `${entity}NameURL`,
                `${entity}NameUrl`,
                'PageURL',
                'BlogNameURL',
                'BlogNameUrl',
                'CollegeNameUrl',
                'CollegeNameURL',
                'CounselingNameUrl',
                'CounselingNameURL',
                'WebinarNameUrl',
                'WebinarNameURL',
                'ProgramNameUrl',
                'ProgramNameURL',
                'LatestUpdateNameURL',
                'LatestUpdateNameUrl',
                'ServiceNameUrl',
                'ServiceNameURL',
                'EntranceExamNameUrl',
                'EntranceExamNameURL',
                'AdmissonNameUrl',
                'AdmissonNameURL',
                'CareerCounsellingNameUrl',
                'CareerCounsellingNameURL',
                'CategoryLatestUpdateNameUrl',
                'ProgramTypeNameUrl'
            ];
            for (const key of possibleKeys) {
                if (item[key]) return item[key];
            }
            return null;
        };

        const programCategoryMap = new Map();
        programTypes.forEach((type: any) => {
            const id = type.ProgramTypeID;
            const slug = type.ProgramTypeNameUrl || type.ProgramTypeNameURL;
            if (id && slug) programCategoryMap.set(id, slug);
        });

        const latestUpdateCategoryMap = new Map();
        latestUpdateCategories.forEach((cat: any) => {
            const id = cat.CategoryLatestUpdateID;
            const slug = cat.CategoryLatestUpdateNameUrl || cat.CategoryLatestUpdateNameURL || getUrlSlug(cat.CategoryLatestUpdateName);
            if (id && slug) latestUpdateCategoryMap.set(id, slug);
        });

        const dynamicPaths: string[] = [];

        colleges.forEach((item: any) => { const slug = getSlug(item, 'College'); if (slug) dynamicPaths.push(`/${slug}`); });
        blogs.forEach((item: any) => { const slug = getSlug(item, 'Blog'); if (slug) dynamicPaths.push(`/blogs/${slug}`); });
        counselings.forEach((item: any) => { const slug = getSlug(item, 'Counseling'); if (slug) dynamicPaths.push(`/counselling/${slug}`); });
        webinars.forEach((item: any) => { const slug = getSlug(item, 'Webinar'); if (slug) dynamicPaths.push(`/webinar/${slug}`); });
        careerCounsellings.forEach((item: any) => { const slug = getSlug(item, 'CareerCounselling'); if (slug) dynamicPaths.push(`/career-counselling/${slug}`); });
        admissions.forEach((item: any) => { const slug = getSlug(item, 'Admisson'); if (slug) dynamicPaths.push(`/admission/${slug}`); });

        // Latest Update Categories (Listing Pages)
        latestUpdateCategories.forEach((cat: any) => {
            const slug = cat.CategoryLatestUpdateNameUrl || cat.CategoryLatestUpdateNameURL || getUrlSlug(cat.CategoryLatestUpdateName);
            if (slug) dynamicPaths.push(`/latest-updates/${slug}`);
        });

        // Latest Update Detail Pages
        latestUpdates.forEach((item: any) => {
            const slug = getSlug(item, 'LatestUpdate');
            let catSlug = item.InjectedCategorySlug || item.CategoryLatestUpdateNameUrl || item.CategoryLatestUpdateNameURL;
            if (!catSlug && item.CategoryLatestUpdateID) catSlug = latestUpdateCategoryMap.get(item.CategoryLatestUpdateID);
            if (!catSlug) catSlug = 'news'; // Fallback

            if (slug && catSlug) dynamicPaths.push(`/latest-updates/${catSlug}/${slug}`);
        });

        // Courses
        programs.forEach((item: any) => {
            const slug = getSlug(item, 'Program');
            // Try explicit slug, then map, then fallback
            let catSlug = item.ProgramTypeNameUrl || item.ProgramTypeNameURL;
            if (!catSlug && item.ProgramTypeID) catSlug = programCategoryMap.get(item.ProgramTypeID);
            if (!catSlug) catSlug = 'academic-course';

            if (slug) dynamicPaths.push(`/courses/${catSlug}/${slug}`);
        });

        testSeries.forEach((item: any) => { const slug = getSlug(item, 'TestSeries'); if (slug) dynamicPaths.push(`/test-series/${slug}`); });

        services.forEach((item: any) => { const slug = getSlug(item, 'Service'); if (slug) dynamicPaths.push(`/services/${slug}`); });
        entranceExams.forEach((item: any) => { const slug = getSlug(item, 'EntranceExam'); if (slug) dynamicPaths.push(`/exams/${slug}`); });

        statics.forEach((item: any) => {
            const slug = getSlug(item, 'Static');
            if (slug && !staticPaths.includes(`/${slug}`) && !slug.includes(' ')) {
                dynamicPaths.push(`/${slug}`);
            }
        });

        function getPathGroupIndex(pathStr: string) {
            if (pathStr === "/") return 10;
            if (pathStr === "/about-us") return 20;
            if (pathStr === "/ebooks") return 30;
            if (pathStr === "/college-predictor") return 40;
            if (pathStr === "/contact-us") return 50;

            if (pathStr === "/services") return 60;
            if (pathStr.startsWith("/services/")) return 70;

            if (pathStr === "/courses") return 80;
            if (pathStr.startsWith("/courses/")) return 90;

            if (pathStr === "/exams") return 100;
            if (pathStr.startsWith("/exams/")) return 110;

            if (pathStr === "/counselling") return 120;
            if (pathStr.startsWith("/counselling/")) return 130;

            if (pathStr === "/colleges") return 140;

            if (pathStr === "/career-counselling") return 160;
            if (pathStr.startsWith("/career-counselling/")) return 170;

            if (pathStr === "/test-series") return 180;
            if (pathStr.startsWith("/test-series/")) return 190;

            if (pathStr === "/webinar") return 200;
            if (pathStr.startsWith("/webinar/")) return 210;

            if (pathStr === "/latest-updates") return 220;
            if (pathStr.startsWith("/latest-updates/")) return 230;

            if (pathStr === "/blogs") return 240;
            if (pathStr.startsWith("/blogs/")) return 250;

            const statics = ["/gallery", "/result", "/faculty", "/e-books", "/privacy-policy", "/terms-and-conditions", "/refund-policy", "/shipping-policy"];
            if (statics.includes(pathStr)) return 260 + statics.indexOf(pathStr);

            // Colleges and other top level slugs
            return 150;
        }

        const allPaths = Array.from(new Set([...staticPaths, ...dynamicPaths]))
            .filter(p => !blacklist.some(b => p.toLowerCase() === b.toLowerCase()))
            .sort((a, b) => getPathGroupIndex(a) - getPathGroupIndex(b));


        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" 
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 
                            http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
<!-- Sitemap created by SEO Team of www.prettifycreative.com -->
${allPaths.map((pathStr) => {
            const priority = getPriorityFromPath(pathStr);
            const changefreq = getChangeFreqFromPath(pathStr);
            return `<url>
<loc>${CANONICAL_URL}${pathStr}</loc>
<lastmod>${now}</lastmod>
<changefreq>${changefreq}</changefreq>
<priority>${priority}</priority>
</url>`;
        }).join("\n")}
</urlset>`;

        if (action === "save") {
            try {
                // Save to public for standard access
                const publicDir = path.join(process.cwd(), "public");
                const uploadsDir = path.join(process.cwd(), "uploads");

                const sitemapPublicPath = path.join(publicDir, "sitemap.xml");
                const sitemapUploadsPath = path.join(uploadsDir, "sitemap.xml");

                if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
                if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

                fs.writeFileSync(sitemapPublicPath, xml, "utf8");
                fs.writeFileSync(sitemapUploadsPath, xml, "utf8");

                return NextResponse.json({
                    success: true,
                    message: "Sitemap saved successfully",
                    timestamp: now,
                    totalURLs: allPaths.length,
                    details: {
                        colleges: colleges.length,
                        blogs: blogs.length,
                        programs: programs.length,
                        others: allPaths.length - staticPaths.length - colleges.length - blogs.length - programs.length
                    }
                });
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : "Unknown error";
                return NextResponse.json({ success: false, message: "Failed to save sitemap", error: errorMessage }, { status: 500 });
            }
        }

        return new NextResponse(xml, {
            headers: {
                "Content-Type": "application/xml",
                "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400"
            },
        });
    } catch (error) {
        console.error("Sitemap error:", error);
        return new NextResponse(
            `<?xml version="1.0" encoding="UTF-8"?><error>Failed to generate sitemap</error>`,
            { status: 500, headers: { "Content-Type": "application/xml" } }
        );
    }
}
