"use client";
import { useSelector, useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { setIsModal } from "@/store/slices/modalSlice";
import Loader from "@/app/loading";

const AuthGuard = ({ children }) => {
  const { isLoggedIn } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const router = useRouter();
  useEffect(() => {
    if (!isLoggedIn) {
      dispatch(setIsModal("auth"));
      router.replace("/");
    }
  }, [isLoggedIn]);
  if (!isLoggedIn) {
    return (
      <Loader />
    );
  }
  return <>{children}</>;
};


export default AuthGuard;
