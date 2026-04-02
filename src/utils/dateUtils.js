import { ML, CURRENT_MONTH } from "../constants";

export function addMo(ym, offset) {
  const [y, m] = ym.split("-").map(Number);
  const total = y * 12 + (m - 1) + offset;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${String(nm).padStart(2, "0")}`;
}

export function fmL(ym) {
  const [y, m] = ym.split("-");
  const label = ML[m] || m;
  return `${label}'${y.slice(2)}`;
}

export function fmQ(ym) {
  const [y, m] = ym.split("-").map(Number);
  const q = Math.ceil(m / 3);
  return `Q${q}'${String(y).slice(2)}`;
}

export function moN(ym) {
  const m = ym.split("-")[1];
  return ML[m] || m;
}

export function actMo(data, filter) {
  const allMonths = new Set();
  data.forEach(d => {
    const m = gMKeys(d, filter);
    const s = gSKeys(d, filter);
    [...m, ...s].forEach(k => allMonths.add(k));
  });
  return [...allMonths].sort();
}

function gMKeys(d, filter) {
  if (filter === "hot") return Object.keys(d.hotM || {});
  if (filter === "cold") {
    const allK = Object.keys(d.meetings || {});
    return allK;
  }
  return Object.keys(d.meetings || {});
}

function gSKeys(d, filter) {
  if (filter === "hot") return Object.keys(d.hotS || {});
  if (filter === "cold") {
    const allK = Object.keys(d.sales || {});
    return allK;
  }
  return Object.keys(d.sales || {});
}

export function isCurrent(ym) {
  return ym === CURRENT_MONTH;
}

export function getQuarters(months) {
  const qMap = {};
  months.forEach(m => {
    const q = fmQ(m);
    if (!qMap[q]) qMap[q] = [];
    qMap[q].push(m);
  });
  return Object.entries(qMap).map(([label, ms]) => ({ label, months: ms }));
}
