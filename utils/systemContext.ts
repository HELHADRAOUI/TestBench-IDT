
// Simulated "Static Knowledge" - In a real app, this comes from Vector DB (RAG)
export const MAINTENANCE_MANUAL_CONTEXT = `
MAINTENANCE MANUAL EXCERPT - EV POWERTRAIN TEST BENCH

SECTION 4.2: VIBRATION ANALYSIS
- Normal Operating Range: < 2.5 mm/s
- Warning Threshold: 2.5 mm/s - 4.0 mm/s
- Critical Threshold: > 4.0 mm/s

Common Causes for High Vibration:
1. Misalignment (Code VIB-01): Characterized by high 1X and 2X RPM frequency components.
2. Bearing Wear (Code VIB-02): High frequency non-synchronous peaks.
3. Unbalance (Code VIB-03): High 1X RPM amplitude proportional to speed.

SECTION 5.1: BEARING TEMPERATURE
- Normal Range: 40°C - 70°C
- Critical Limit: 85°C
- Action: If Temp > 75°C, check lubrication level immediately. If > 85°C, initiate emergency stop.

SECTION 6.3: REMAINING USEFUL LIFE (RUL)
- RUL < 24 hours: IMMEDIATE ACTION REQUIRED. Schedule replacement. Do not run unsupervised.
- RUL < 168 hours (1 week): Plan maintenance during next shift.

REPAIR PROCEDURES:
- Procedure P-101 (Motor Mount): Torque bolts to 35-36 Nm. Check soft foot.
- Procedure P-102 (Bearing Lubrication): Apply 15g of Lithium complex grease.
`;

// Simulated "Live Tool" - Fetches current state of the machine
export const getLiveSystemState = () => {
  return {
    timestamp: new Date().toISOString(),
    globalHealth: "92%",
    components: {
      "Motor 1": {
        status: "Warning",
        sensors: {
          vibration: "2.3 mm/s",
          temperature: "67°C",
          current: "43.6 A",
          voltage: "299 V",
          speed: "1780 RPM"
        },
        activeAlerts: ["Vibration trend upward", "Current imbalance detected"]
      },
      "Bearing 1 (Drive)": {
        status: "Healthy",
        sensors: {
          vibration: "1.89 mm/s",
          temperature: "65.8°C"
        },
        RUL: "950 hours"
      },
      "Bearing 2 (Non-D)": {
        status: "Healthy",
        sensors: {
          vibration: "3.12 mm/s",
          temperature: "72.1°C"
        },
        RUL: "840 hours"
      },
      "Reduction Gear": {
        status: "Warning",
        sensors: {
          vibration: "4.21 mm/s", // Critical based on manual
          temperature: "78.5°C"
        },
        RUL: "18 hours" // Intentionally low to trigger critical warning logic
      }
    }
  };
};
