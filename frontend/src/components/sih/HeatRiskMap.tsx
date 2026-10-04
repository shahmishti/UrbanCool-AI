"use client";

import dynamic from "next/dynamic";

const HeatRiskMapComponent = dynamic(() => import("./HeatRiskMapComponent"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        width: "100%",
        height: "580px",
        minHeight: "580px",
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
            border: "3px solid rgba(244, 63, 94, 0.2)",
            borderTop: "3px solid #f43f5e",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
            margin: "0 auto 12px auto",
          }}
        />
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <span>Loading Mumbai Human Heat Risk Map...</span>
      </div>
    </div>
  ),
});

export default HeatRiskMapComponent;
