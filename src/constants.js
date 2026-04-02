export const MONTHS = [
  "2024-10","2024-11","2024-12",
  "2025-01","2025-02","2025-03","2025-04","2025-05","2025-06",
  "2025-07","2025-08","2025-09","2025-10","2025-11","2025-12",
  "2026-01","2026-02","2026-03"
];

export const ML = {
  "01":"янв","02":"фев","03":"мар","04":"апр","05":"май","06":"июн",
  "07":"июл","08":"авг","09":"сен","10":"окт","11":"ноя","12":"дек"
};

export const MNS = ["янв","фев","мар","апр","май","июн","июл","авг","сен","окт","ноя","дек"];

export const TEAMS = ["MS1","MS2","MS3"];

export const TC = { MS1: "#378ADD", MS2: "#EF9F27", MS3: "#1D9E75" };

export const PAL = {
  total: "var(--color-text-primary)",
  MS1: "#378ADD",
  MS2: "#EF9F27",
  MS3: "#1D9E75",
};

export const CURRENT_MONTH = "2026-03";

export const FORECAST_MONTHS = ["2026-04","2026-05","2026-06","2026-07","2026-08","2026-09"];

export const DEFAULT_SCENARIOS = {
  pessimistic: {
    name: "Пессимистичный",
    color: "#E24B4A",
    hotConv: 14,
    coldConv: 5.3,
    hotMeetings: 40,
    coldMeetings: 110,
    hotCycle: [14.3, 32.7, 12.2, 18.4, 10.2, 2.0, 8.2, 2.0, 0.0],
    coldCycle: [14.6, 29.2, 12.5, 14.6, 8.3, 8.3, 10.4, 0.0, 2.1],
    seasonality: [1, 1, 1, 1, 0.9, 1.2, 1.1, 1, 1.3, 1.5, 1.5, 1.6],
  },
  realistic: {
    name: "Реалистичный",
    color: "#EF9F27",
    hotConv: 19,
    coldConv: 8,
    hotMeetings: 36,
    coldMeetings: 140,
    hotCycle: [14.3, 32.7, 12.2, 18.4, 10.2, 2.0, 8.2, 2.0, 0.0],
    coldCycle: [14.6, 29.2, 12.5, 14.6, 8.3, 8.3, 10.4, 0.0, 2.1],
    seasonality: [1, 1, 1, 1, 0.9, 1.2, 1.1, 1, 1.3, 1.5, 1.5, 1.6],
  },
  optimistic: {
    name: "Оптимистичный",
    color: "#1D9E75",
    hotConv: 22,
    coldConv: 8.5,
    hotMeetings: 47,
    coldMeetings: 165,
    hotCycle: [14.3, 32.7, 12.2, 18.4, 10.2, 2.0, 8.2, 2.0, 0.0],
    coldCycle: [14.6, 29.2, 12.5, 14.6, 8.3, 8.3, 10.4, 0.0, 2.1],
    seasonality: [1, 1, 1, 1, 0.9, 1.2, 1.1, 1, 1.3, 1.5, 1.5, 1.6],
  },
};
