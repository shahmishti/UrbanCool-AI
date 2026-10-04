"""
Verification test script for Human Thermal Stress Engine (SIH26083)
Matches the TypeScript implementation in frontend/src/services/thermal-stress/
"""
import math

# --- 1. HEAT INDEX (NOAA Rothfusz) ---
def c_to_f(c): return (c * 9.0) / 5.0 + 32.0
def f_to_c(f): return ((f - 32.0) * 5.0) / 9.0

C1 = -42.379
C2 = 2.04901523
C3 = 10.14333127
C4 = -0.22475541
C5 = -6.83783e-3
C6 = -5.481717e-2
C7 = 1.22874e-3
C8 = 8.5282e-4
C9 = -1.99e-6

def simple_hi(tf, rh):
    return 0.5 * (tf + 61.0 + (tf - 68.0) * 1.2 + rh * 0.094)

def calculate_hi(tc, rh):
    if not (isinstance(tc, (int, float)) and isinstance(rh, (int, float))):
        return None, "Unavailable", "Unavailable"
    if math.isnan(tc) or math.isnan(rh) or rh < 0 or rh > 100 or tc < -50 or tc > 70:
        return None, "Insufficient Data", "Unavailable"
    
    tf = c_to_f(tc)
    hi_simple_f = simple_hi(tf, rh)
    avg_f = (hi_simple_f + tf) / 2.0
    
    if avg_f < 80.0:
        hi_c = f_to_c(hi_simple_f)
        status = "Estimated"
    else:
        hi_f = (C1 + C2*tf + C3*rh + C4*tf*rh + C5*tf*tf + C6*rh*rh +
                C7*tf*tf*rh + C8*tf*rh*rh + C9*tf*tf*rh*rh)
        hi_c = f_to_c(hi_f)
        status = "Calculated"
        if rh < 13 and 80 <= tf <= 112:
            adj = ((13 - rh) / 4) * math.sqrt((17 - abs(tf - 95)) / 17)
            hi_c = f_to_c(hi_f - adj)
        elif rh > 85 and 80 <= tf <= 87:
            adj = ((rh - 85) / 10) * ((87 - tf) / 5)
            hi_c = f_to_c(hi_f + adj)
            
    hi_c_round = round(hi_c, 1)
    if hi_c_round < 27: cat = "Normal"
    elif hi_c_round < 32: cat = "Caution"
    elif hi_c_round < 39: cat = "Extreme Caution"
    elif hi_c_round < 51: cat = "Danger"
    else: cat = "Extreme Danger"
    return hi_c_round, cat, status

# --- 2. WBGT (Stull 2011 + ISO 7243) ---
def stull_twb(ta, rh):
    return (ta * math.atan(0.151977 * math.sqrt(rh + 8.313659)) +
            math.atan(ta + rh) - math.atan(rh - 1.676331) +
            0.00391838 * (rh**1.5) * math.atan(0.023101 * rh) - 4.686035)

def estimate_tg(ta, sr, v_ms):
    wind_cooling = 1.0 / (1.0 + 0.25 * v_ms)
    k = 0.04 * wind_cooling
    return ta + k * math.sqrt(max(0, sr))

def calculate_wbgt(tc, rh, v_kmh, sr):
    if any(math.isnan(x) for x in (tc, rh, v_kmh, sr)) or rh < 0 or rh > 100 or v_kmh < 0 or sr < 0:
        return None, "Unavailable", "Unavailable"
    v_ms = v_kmh / 3.6
    twb = stull_twb(tc, rh)
    tg = estimate_tg(tc, sr, v_ms)
    wbgt = 0.7 * twb + 0.2 * tg + 0.1 * tc
    wbgt_round = round(wbgt, 1)
    if wbgt_round < 25: cat = "Low Heat Stress"
    elif wbgt_round < 28: cat = "Moderate Heat Stress"
    elif wbgt_round < 32: cat = "High Heat Stress"
    elif wbgt_round < 35: cat = "Very High Heat Stress"
    else: cat = "Extreme Heat Stress"
    return wbgt_round, cat, "Estimated"

# --- 3. UTCI (Brode 2012 Polynomial) ---
def vapour_pressure(ta, rh):
    es = 6.1078 * (10 ** ((7.5 * ta) / (237.3 + ta)))
    return (rh / 100.0) * es

def estimate_tmrt(ta, sr, v_ms):
    sigma = 5.67e-8
    alpha = 0.7
    Fp = 0.22
    eps = 0.97
    delta_t = (alpha * Fp * sr) / (eps * sigma * ((ta + 273.15)**3))
    wind_red = 1.0 / (1.0 + 0.3 * math.sqrt(v_ms))
    return ta + delta_t * wind_red

def calculate_utci_approx(ta, rh, v_kmh, sr):
    if any(math.isnan(x) for x in (ta, rh, v_kmh, sr)):
        return None, "Unavailable", "Unavailable"
    v_ms = max(0.5, min(17.0, v_kmh / 3.6))
    tmrt = estimate_tmrt(ta, sr, v_ms)
    va = v_ms
    D = tmrt - ta
    ehpa = vapour_pressure(ta, rh)
    
    # Core polynomial terms
    offset = (
        0.607562052
        - 0.0227712343 * ta
        + 8.06470249e-4 * ta * ta
        - 1.54271372e-4 * ta * ta * ta
        - 3.24651986e-6 * ta * ta * ta * ta
        + 7.32602852e-8 * ta * ta * ta * ta * ta
        + 1.35959073e-9 * ta * ta * ta * ta * ta * ta
        - 2.25836520 * va
        + 0.0880326035 * ta * va
        + 0.00216844454 * ta * ta * va
        - 1.53347087e-5 * ta * ta * ta * va
        - 5.72983704e-7 * ta * ta * ta * ta * va
        - 2.55090145e-9 * ta * ta * ta * ta * ta * va
        - 0.0435929533 * D
        + 0.00287826904 * ta * D
        - 0.00161309224 * va * D
        + 0.0107495779 * ehpa
    )
    utci_val = round(ta + offset, 1)
    if utci_val < 9: cat = "No Heat Stress"
    elif utci_val <= 26: cat = "No Heat Stress"
    elif utci_val <= 32: cat = "Moderate Heat Stress"
    elif utci_val <= 38: cat = "Strong Heat Stress"
    elif utci_val <= 46: cat = "Very Strong Heat Stress"
    else: cat = "Extreme Heat Stress"
    return utci_val, cat, "Estimated"

# --- 4. OVERALL NORMALIZED ASSESSMENT ---
def overall_stress(hi_cat, wbgt_cat, utci_cat):
    hi_map = {"Normal": 10, "Caution": 30, "Extreme Caution": 50, "Danger": 75, "Extreme Danger": 95}
    wbgt_map = {"Low Heat Stress": 15, "Moderate Heat Stress": 35, "High Heat Stress": 60, "Very High Heat Stress": 80, "Extreme Heat Stress": 97}
    utci_map = {"No Heat Stress": 5, "Moderate Heat Stress": 30, "Strong Heat Stress": 55, "Very Strong Heat Stress": 78, "Extreme Heat Stress": 95}
    
    s_hi = hi_map.get(hi_cat, 50)
    s_wbgt = wbgt_map.get(wbgt_cat, 50)
    s_utci = utci_map.get(utci_cat, 50)
    
    score = round(s_hi * 0.45 + s_wbgt * 0.35 + s_utci * 0.20)
    if score < 20: level = "LOW"
    elif score < 40: level = "MODERATE"
    elif score < 60: level = "HIGH"
    elif score < 80: level = "VERY HIGH"
    else: level = "EXTREME"
    return level, score

# --- 5. TEST SUITE ---
def run_tests():
    print("=" * 60)
    print("HUMAN THERMAL STRESS ENGINE VERIFICATION (SIH26083)")
    print("=" * 60)
    
    cases = [
        ("Test A", 35, 40, 15, 500),
        ("Test B", 35, 75, 5, 800),
        ("Test C", 40, 70, 3, 900),
    ]
    
    results = {}
    for name, tc, rh, v, sr in cases:
        hi, hi_cat, hi_st = calculate_hi(tc, rh)
        wbgt, wbgt_cat, wbgt_st = calculate_wbgt(tc, rh, v, sr)
        utci, utci_cat, utci_st = calculate_utci_approx(tc, rh, v, sr)
        level, score = overall_stress(hi_cat, wbgt_cat, utci_cat)
        results[name] = {"hi": hi, "wbgt": wbgt, "utci": utci, "level": level, "score": score}
        print(f"\n[{name}] {tc}°C, {rh}% RH, {v} km/h wind, {sr} W/m²")
        print(f"  Heat Index: {hi}°C ({hi_cat}) [{hi_st}]")
        print(f"  WBGT:       {wbgt}°C ({wbgt_cat}) [{wbgt_st}]")
        print(f"  UTCI:       {utci}°C ({utci_cat}) [{utci_st}]")
        print(f"  Overall:    {level} (Score: {score}/100)")
        assert not any(math.isnan(x) for x in (hi, wbgt, utci)), f"NaN found in {name}"
        assert not any(math.isinf(x) for x in (hi, wbgt, utci)), f"Inf found in {name}"

    # Verify USP: Same 35C, but Test B (high humidity, low wind, high solar) > Test A
    score_a = results["Test A"]["score"]
    score_b = results["Test B"]["score"]
    print(f"\n[USP Demonstration] Same Temperature (35 deg C) != Same Human Risk:")
    print(f"  Scenario A (40% RH, 15 km/h, 500 W/m2): Score = {score_a}/100 ({results['Test A']['level']})")
    print(f"  Scenario B (75% RH, 5 km/h,  800 W/m2): Score = {score_b}/100 ({results['Test B']['level']})")
    assert score_b > score_a, f"USP failed: Scenario B ({score_b}) should be higher than A ({score_a})"
    print(f"  => VERIFIED: Scenario B has substantially higher stress ({score_b} vs {score_a})!")

    # Verify Invalid Inputs
    hi_inv, _, _ = calculate_hi(-999, 150)
    assert hi_inv is None, "Invalid HI failed"
    wbgt_inv, _, _ = calculate_wbgt(35, -10, -5, -100)
    assert wbgt_inv is None, "Invalid WBGT failed"
    print("\n[Input Robustness] Invalid/Out-of-range inputs handled safely without crashes.")
    print("\n ALL VERIFICATION TESTS PASSED SUCCESSFULLY.")

if __name__ == "__main__":
    run_tests()
