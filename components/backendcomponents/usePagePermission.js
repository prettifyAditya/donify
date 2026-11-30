import { useMemo } from "react";
import { usePathname } from "next/navigation";
import AdminStaticData from "@/components/backendcomponents/AdminStaticData.json";
import { useGetUserPermissionsQuery } from "@/store/backendSlice/authAPISlice";

export function usePagePermission(checkData) {
  const pathname = usePathname();
  const userID = checkData?.user?.UserID || checkData?.user?.userID;

  const { data: permsData, isLoading: isServerLoading } = useGetUserPermissionsQuery(userID, {
    skip: !userID,
    pollingInterval: 30000,
  });

  const getSlug = (url) => {
    if (!url) return "";
    const clean = url.split("?")[0].replace(/\/$/, "");
    return clean.split("/").pop() || "";
  };

  const pagePermission = useMemo(() => {
    const defaultPermission = {
      PageID: 0,
      CanRead: 0,
      CanWrite: 0,
      CanDelete: 0,
      CanAdd: 0,
      isLoading: true
    };

    if (!checkData || !checkData.loggedIn) {
      return { ...defaultPermission, isLoading: false };
    }

    const { user } = checkData;
    const Menu = AdminStaticData.Menu.items;
    const currentSlug = getSlug(pathname);

    const findPage = (items) => {
      for (const item of items) {
        const urlSlug = getSlug(item.url);
        const addUrlSlug = getSlug(item.addurl);

        if (urlSlug === currentSlug || addUrlSlug === currentSlug) {
          return item;
        }

        if (item.MoreItem) {
          const subPage = findPage(item.MoreItem);
          if (subPage) return subPage;
        }
      }
      return null;
    };

    const currentPage = findPage(Menu);

    if (!currentPage) {
      // If page is not in static data, we allow read but no actions by default, 
      // or we can treat it as no permission. Usually, dashboard etc might not be in Menu strictly.
      return { ...defaultPermission, isLoading: false };
    }

    // Super Admin check
    if (user?.RoleID === 1 || user?.Role === "Super Admin") {
      return {
        PageID: currentPage.PageID,
        CanRead: 1,
        CanWrite: 1,
        CanDelete: 1,
        CanAdd: 1,
        isLoading: false
      };
    }

    // Wait for server permissions to load
    if (isServerLoading) {
      return {
        ...defaultPermission,
        isLoading: true
      };
    }

    if (permsData?.success && permsData.data) {
      const perm = permsData.data.find(
        (p) => Number(p.PageID) === Number(currentPage.PageID)
      );

      if (perm) {
        return {
          PageID: currentPage.PageID,
          CanRead: perm.CanRead ?? 0,
          CanWrite: perm.CanWrite ?? 0,
          CanDelete: perm.CanDelete ?? 0,
          CanAdd: perm.CanAdd ?? 0,
          isLoading: false
        };
      }
    }

    // If we finished loading and found no permission entry, it means no access
    return {
      PageID: currentPage.PageID,
      CanRead: 0,
      CanWrite: 0,
      CanDelete: 0,
      CanAdd: 0,
      isLoading: false
    };
  }, [pathname, checkData, permsData, isServerLoading]);

  return pagePermission;
}
