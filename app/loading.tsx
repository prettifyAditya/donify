"use client";
import Loader from "@/components/frontendcomponents/atoms/Loader";
import { useEffect, useState } from "react";

const Loading = ({ show }: any) => {
  return (
    <Loader show={show} />
  );
};

export default Loading;