"use client";

import dynamic from "next/dynamic";

const MapComponent = dynamic(() => import("./MapComponent"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        width: "100%",
        height: "560px",
        minHeight: "560px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#0d1322",
        borderRadius: "12px",
        color: "#9ca3af",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            width: "32px",
            height: "32px",
            border: "3px solid rgba(56, 189, 248, 0.2)",
            borderTop: "3px solid #38bdf8",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
            margin: "0 auto 12px auto",
          }}
        />
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <span>Loading Interactive Geospatial Map...</span>
      </div>
    </div>
  ),
});

export default MapComponent;
