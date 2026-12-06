"use client";
import dynamic from "next/dynamic";
import Header from "@/components/Header";

const Map = dynamic(() => import("@/components/Map"), { ssr: false });

export default function MapPage() {
  return (
    <>
      <Header />
      <Map />
    </>
  );
}
