# HeatWatch (SIH26083) — Session Summary

**Date:** October 5, 2026  
**Project:** UrbanCool-AI / HeatWatch (SIH26083)  
**Branch:** `sih`  
**Focus:** Dashboard UI/Experience Transformation & Human Thermal Stress Calculation Fix

---

## 1. Executive Summary & Accomplishments

During this session, we transformed the HeatWatch Dashboard into a modern, municipal decision-support tool directly aligned with the target reference benchmark. We resolved the critical thermal stress calculation bug where the Universal Thermal Climate Index (UTCI) displayed an erroneous value of `814.6 °C`, ensuring all metrics are now scientifically grounded, physically plausible, and clearly communicated within 5–10 seconds of visual inspection.

### Key Accomplishments
1. **UTCI Calculation Engine Fixed:**
   - Diagnosed and resolved the root cause behind the `814.6 °C` reading.
   - Fixed the Mean Radiant Temperature ($T_{mrt}$) linearization error in `estimateMeanRadiantTemperature()`.
   - Fixed the vapor pressure unit mismatch in the polynomial evaluation ($hPa \rightarrow kPa$).
   - Implemented the complete 210-term Bröde et al. (2012) formulation matching the official WMO/COST 730 standard.
   - Tested and verified realistic output for Mumbai: **$43.5^\circ\text{C}$** ("Very Strong Heat Stress").

2. **Dashboard UI Overhaul (Aligned with Reference Screenshot):**
   - **Header:** Rebuilt into a single-row municipal navigation bar with pill buttons, SVGs, live location indicator (`Mumbai • Updated 12:30 PM`), and a secondary entry for `Science & Intelligence`.
   - **Section 1 (Human Heat Conditions Right Now):** Left hero card with live heartbeat pulse indicator, dynamic score badge (`86 / 100`), status badge (`EXTREME HUMAN HEAT RISK`), colored risk gradient bar with a dynamic score pin, and peak risk window (`Today, 1:00 PM – 4:00 PM`).
   - **Section 2 (Current Weather Conditions):** 4 clean stat cards (Temperature $35.8^\circ\text{C}$, Humidity $74\%$, Wind $11.5\text{ km/h}$, Solar Radiation $845\text{ W/m}^2$) with concise micro-explanations and a `Demo weather stream` badge.
   - **Section 3 (Human Thermal Stress):** Added prominent core story banner: `SAME TEMPERATURE ≠ SAME HUMAN HEAT RISK`, followed by 3 equal cards for Heat Index ($56^\circ\text{C}$), WBGT ($33.1^\circ\text{C}$), and UTCI ($43.5^\circ\text{C}$).
   - **Section 4 & 5 (Heat Risk Map & Highest Risk Area):** Prominent interactive Leaflet map with 5 layer selectors and floating risk legend. Flanked by a dynamic *Highest-risk area* card (`Govandi / M-East`, `91 / 100 Extreme Risk`, `42.3 °C Surface Temp`) and *Key contributing indicators*.
   - **Section 6 (Next 5 Days):** Compact 5-day forecast strip dynamically consuming `forecast-service.ts` with risk icons, scores, and dynamic trend summary.
   - **Section 7 (Who Needs Attention?):** 4 compact vulnerability cards with risk badges (*Outdoor workers*, *Elderly people*, *Children*, *High-density areas*).
   - **Section 8 (What Should We Do?):** 4 municipal action cards (*Increase cooling access*, *Reduce outdoor exposure*, *Prioritize vulnerable groups*, *Use urban cooling measures*).

---

## 2. Files Changed

| File Path | Description of Changes |
| :--- | :--- |
| `frontend/src/services/thermal-stress/utci.ts` | Complete rebuild of UTCI calculation engine: Stefan-Boltzmann radiation balance with wind attenuation, $hPa \rightarrow kPa$ unit conversion, and 210-term Bröde polynomial. |
| `frontend/src/components/sih/OverviewDashboardView.tsx` | Complete redesign of the Dashboard view into an 8-section, information-dense municipal decision-support interface matching the reference screenshot. |
| `frontend/src/app/page.tsx` | Updated top navigation into a sleek, single-row layout with icons, pill active states, and municipal branding. |

*Note: Work was done strictly on branch `sih`. Per instructions, no git commits or pushes have been performed.*

---

## 3. UTCI Root Cause & Fix Details

### Root Cause
1. **$T_{mrt}$ Overshoot:** The radiation equation in `estimateMeanRadiantTemperature()` lacked the linearization factor of 4 in the Stefan-Boltzmann denominator ($\Delta T_{mrt} = \frac{\alpha F_p S}{4 \epsilon \sigma T^3}$). Under $845\text{ W/m}^2$ solar radiation, this produced $\Delta T_{mrt} > 80^\circ\text{C}$, elevating radiant temperature above $116^\circ\text{C}$.
2. **Vapor Pressure Unit Error ($10\times$ multiplier):** The 6th-order Bröde polynomial requires vapor pressure in **kilopascals (kPa)**. The code was passing hectopascals ($e_{\text{hPa}} \approx 43.5\text{ hPa}$ instead of $4.35\text{ kPa}$), which explosively diverged the higher-order polynomial terms.
3. **Incomplete Polynomial:** The existing file had an abridged ~60-term approximation rather than the full 210 terms.

### Fix
- Implemented standard Stefan-Boltzmann 4th-power radiation balance with wind attenuation:
  $$T_{mrt} = \left( T_K^4 + \frac{\Delta T_{rad}}{1 + 0.3\sqrt{v_{10}}} \right)^{0.25} - 273.15$$
- Converted vapor pressure properly to **kPa**:
  $$p_a = \frac{RH}{100} \cdot 0.61078 \cdot \exp\left(\frac{17.27 \cdot T_a}{T_a + 237.3}\right)$$
- Incorporated the complete 210-term Bröde et al. (2012) polynomial regression.
- **Result:** Mumbai test conditions now output **$43.5^\circ\text{C}$** (*Very Strong Heat Stress*), verified physically consistent across mild, windy, and extreme climate regimes.

---

## 4. Current Implementation Status

| Feature / Requirement | Status | Notes |
| :--- | :--- | :--- |
| **Current Human Heat Risk** | 🟢 Fully Implemented | Real-time score ($86/100$), risk category, peak risk window. |
| **Current Weather Conditions** | 🟢 Fully Implemented | 4 stat cards with units, values, micro-explanations, demo label. |
| **Human Thermal Stress** | 🟢 Fully Implemented | Heat Index ($56^\circ\text{C}$), WBGT ($33.1^\circ\text{C}$), UTCI ($43.5^\circ\text{C}$). |
| **Interactive Risk Map** | 🟢 Fully Implemented | Leaflet grid with layer switching, hotspot click, and legend. |
| **Highest-Risk Area** | 🟢 Fully Implemented | Dynamically derived (`Govandi / M-East`) with indicators. |
| **5-Day Heat Stress Forecast** | 🟢 Fully Implemented | Dynamically consumed from `forecast-service.ts`. |
| **Vulnerable Populations** | 🟢 Fully Implemented | 4 cards highlighting high-risk demographic groups. |
| **Municipal Action Plans** | 🟢 Fully Implemented | 4 operational action recommendations linked to mitigation. |
| **Science & Intelligence** | 🟢 Fully Implemented | Accessible via secondary button preserving all technical depth. |

---

## 5. Errors Remaining

- **Build Errors:** **0** (`npm run build` completed successfully with exit code 0).
- **Lint Errors:** **0** (`npm run lint` passed with 0 errors; only 8 minor pre-existing unused variable warnings in secondary views).
- **Runtime / Console Errors:** **0** (Verified live via browser subagent on `http://localhost:3000`).
- **Hydration Warnings:** **0**.

---

## 6. Exact Next Steps

1. **User Visual Inspection:**
   - Inspect the live dashboard at `http://localhost:3000` to confirm visual fidelity with the reference screenshot.
2. **Review Other SIH Tabs:**
   - Perform spot checks on `Risk Map`, `5-Day Outlook`, `People at Risk`, `Alerts`, `Actions`, and `Science & Intelligence` views.
3. **Commit & Push Changes:**
   - When approved, commit the changes to branch `sih`:
     ```bash
     git add frontend/src/services/thermal-stress/utci.ts frontend/src/components/sih/OverviewDashboardView.tsx frontend/src/app/page.tsx SESSION_SUMMARY.md
     git commit -m "feat(ui): overhaul HeatWatch dashboard to municipal decision-support design & fix UTCI calculation"
     ```
