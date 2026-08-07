import { extractTextFromPdf } from "./pdfUtils";
import { MONTHS } from "../constants";

/**
 * Parse aggregate meetings PDF.
 * Expects sections "Горячие встречи" and "Холодные встречи" with monthly values.
 * Returns { hot: { "2024-10": N, ... }, cold: { "2024-10": N, ... }, warnings: [] }
 */
export async function parseAggregatePdf(file) {
  const text = await extractTextFromPdf(file);
  const warnings = [];

  const hot = extractSection(text, "Горячие встречи", warnings);
  const cold = extractSection(text, "Холодные встречи", warnings);

  if (!hot) warnings.push("Не найдена секция «Горячие встречи»");
  if (!cold) warnings.push("Не найдена секция «Холодные встречи»");

  return { hot: hot || {}, cold: cold || {}, warnings };
}

function extractSection(text, header, warnings) {
  const escaped = header.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const idx = text.search(new RegExp(escaped, "i"));
  if (idx === -1) return null;

  const afterHeader = text.substring(idx + header.length);
  const tokens = afterHeader.split(/\s+/).filter(Boolean);
  const numbers = [];

  let startedNumbers = false;
  for (const token of tokens) {
    if (/^[а-яА-Яa-zA-Z]/.test(token) && !startedNumbers) continue;

    const num = parseInt(token, 10);
    if (!isNaN(num) && num >= 0 && String(num) === token) {
      numbers.push(num);
      startedNumbers = true;
    } else if (startedNumbers) {
      if (/^(Горячие|Холодные|CUSTOM|SG|MS)/i.test(token)) break;
      if (/^[а-яА-Яa-zA-Z]/.test(token)) continue;
      break;
    }

    if (numbers.length >= MONTHS.length) break;
  }

  if (numbers.length !== MONTHS.length) {
    warnings.push(
      `${header}: ожидалось ${MONTHS.length} значений, получено ${numbers.length}`
    );
  }

  const result = {};
  const len = Math.min(numbers.length, MONTHS.length);
  for (let i = 0; i < len; i++) {
    result[MONTHS[i]] = numbers[i];
  }
  return result;
}
