export function gM(d, filter) {
  if (filter === "hot") return d.hotM || {};
  if (filter === "cold") {
    const all = d.meetings || {};
    const hot = d.hotM || {};
    const result = {};
    Object.keys(all).forEach(k => {
      result[k] = (all[k] || 0) - (hot[k] || 0);
    });
    return result;
  }
  return d.meetings || {};
}

export function gS(d, filter) {
  if (filter === "hot") return d.hotS || {};
  if (filter === "cold") {
    const all = d.sales || {};
    const hot = d.hotS || {};
    const result = {};
    Object.keys(all).forEach(k => {
      result[k] = (all[k] || 0) - (hot[k] || 0);
    });
    return result;
  }
  return d.sales || {};
}

export function cv(meetings, sales) {
  if (!meetings || meetings === 0) return 0;
  return ((sales / meetings) * 100);
}

export function pConv(d, type) {
  let totalM = 0, totalS = 0;
  const meetings = type === "hot" ? (d.hotM || {}) : type === "cold" ? coldM(d) : (d.meetings || {});
  const sales = type === "hot" ? (d.hotS || {}) : type === "cold" ? coldS(d) : (d.sales || {});

  for (let m = 1; m <= 12; m++) {
    const key = `2025-${String(m).padStart(2, "0")}`;
    totalM += meetings[key] || 0;
    totalS += sales[key] || 0;
  }
  return cv(totalM, totalS);
}

function coldM(d) {
  const all = d.meetings || {};
  const hot = d.hotM || {};
  const result = {};
  Object.keys(all).forEach(k => { result[k] = (all[k] || 0) - (hot[k] || 0); });
  return result;
}

function coldS(d) {
  const all = d.sales || {};
  const hot = d.hotS || {};
  const result = {};
  Object.keys(all).forEach(k => { result[k] = (all[k] || 0) - (hot[k] || 0); });
  return result;
}

export function avg3(d, type) {
  const meetings = type === "hot" ? (d.hotM || {}) : type === "cold" ? coldM(d) : (d.meetings || {});
  const keys = Object.keys(meetings).sort();
  const last3 = keys.slice(-3);
  if (last3.length === 0) return 0;
  const sum = last3.reduce((s, k) => s + (meetings[k] || 0), 0);
  return sum / last3.length;
}

export function sumObj(obj, keys) {
  if (!keys) keys = Object.keys(obj || {});
  return keys.reduce((s, k) => s + (obj[k] || 0), 0);
}

export function sumForPeriod(data, filter, months, getter) {
  return data.reduce((sum, d) => {
    const obj = getter(d, filter);
    return sum + months.reduce((s, m) => s + (obj[m] || 0), 0);
  }, 0);
}
