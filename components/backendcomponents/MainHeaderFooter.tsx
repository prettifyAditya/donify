"use client";
import Header from "./Header";
import SideNav from "./SideNav";
import { usePathname } from "next/navigation";

export default function MainHeaderFooter({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const hideLayout = ["/donify-admin/login"];
  const shouldHideLayout = hideLayout.some((path) =>
    pathname?.startsWith(path),
  );
  return (
    <>
      {!shouldHideLayout ? (
        <div style={{ display: "flex" }}>
          <Header />
          <SideNav />
          {children}
        </div>
      ) : (
        children
      )}
    </>
  );
}
