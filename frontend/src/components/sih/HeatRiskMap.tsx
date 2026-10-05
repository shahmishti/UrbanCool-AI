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
        backgroundColor: "#FFFFFF",
        borderRadius: "14px",
        border: "1px solid #DCE5ED",
        color: "#52667A",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            width: "32px",
            height: "32px",
            border: "3px solid rgba(239, 68, 68, 0.2)",
            borderTop: "3px solid #EF4444",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
            margin: "0 auto 12px auto",
          }}
        />
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>Loading Mumbai Human Heat Risk Map...</span>
      </div>
    </div>
  ),
});

export default HeatRiskMapComponent;
