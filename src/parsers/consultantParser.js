import { extractTextFromPdf } from "./pdfUtils";
import { MONTHS } from "../constants";

const NAME_MAP = {
  "ARTUR SAIDOV": "Артур Саидов",
  "FILIPP MOSKALYOV": "Филипп Москалёв",
  "DENIS POPOV": "Денис Попов",
  "SOFYA SYCHEVA": "Софья Сычёва",
  "VALERIA PAIS": "Валерия Паис",
  "VERONIKA GUZHOVA": "Вероника Гужова",
  "ANASTASIYA ANTONOVA": "Анастасия Антонова",
  "VICTORIIA PANTELEEVA": "Виктория Пантелеева",
  "ARTEM KOLDUNOV": "Артём Колдунов",
  "EVGENIY TAGIROV": "Евгений Тагиров",
  "VADIM ZHIGALEV": "Вадим Жигалёв",
  "KOVALEV VASILII": "Василий Ковалёв",
};

/**
 * Parse a consultant PDF (all meetings+sales or hot meetings+sales).
 * Returns { consultants: { "Name": { team, meetings: {}, sales: {} } }, warnings: [], rawText: string }
 */
export async function parseConsultantPdf(file, isHot = false) {
  const text = await extractTextFromPdf(file);
  const warnings = [];
  const consultants = {};

  // Log raw text for debugging
  console.log("[PDF Parser] Raw text (first 2000 chars):", text.substring(0, 2000));
  console.log("[PDF Parser] Full text length:", text.length);

  // Find all Latin names present in the text
  const foundNames = [];
  for (const [latinName, russianName] of Object.entries(NAME_MAP)) {
    if (text.toUpperCase().includes(latinName)) {
      foundNames.push({ latinName, russianName });
    }
  }
  console.log("[PDF Parser] Found names:", foundNames.map(n => n.russianName));

  // Split text into sections per consultant
  // Each section starts with a team + type header like "MS1 Встречи ..." or contains "CUSTOM PERIOD"
  for (const [latinName, russianName] of Object.entries(NAME_MAP)) {
    const team = extractTeam(text, russianName);

    // Try multiple strategies to find meetings data
    const meetingsData = extractValuesMultiStrategy(text, latinName, russianName, isHot ? "hot_meetings" : "meetings", warnings);
    const salesData = extractValuesMultiStrategy(text, latinName, russianName, isHot ? "hot_sales" : "sales", warnings);

    if (meetingsData || salesData) {
      consultants[russianName] = {
        team: team || "MS1",
        meetings: meetingsData || {},
        sales: salesData || {},
      };
    }
  }

  console.log("[PDF Parser] Parsed consultants:", Object.keys(consultants));
  for (const [name, data] of Object.entries(consultants)) {
    const mCount = Object.values(data.meetings).filter(v => v > 0).length;
    const sCount = Object.values(data.sales).filter(v => v > 0).length;
    console.log(`  ${name}: ${mCount} months with meetings, ${sCount} months with sales`);
  }

  return { consultants, warnings, rawText: text };
}

function extractTeam(text, russianName) {
  const escaped = russianName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(MS[1-3])\\s+(?:Горячие\\s+)?(?:Встречи|Продажи)[^\\n]*?${escaped}`, "i");
  const match = text.match(regex);
  if (match) return match[1];

  // Also try: russianName appears near MS{N}
  const nearbyRegex = new RegExp(`(MS[1-3])[^]{0,100}${escaped}`, "i");
  const nearbyMatch = text.match(nearbyRegex);
  return nearbyMatch ? nearbyMatch[1] : null;
}

/**
 * Try multiple strategies to extract values for a consultant.
 * type: "meetings" | "sales" | "hot_meetings" | "hot_sales"
 */
function extractValuesMultiStrategy(text, latinName, russianName, type, warnings) {
  const isHot = type.startsWith("hot_");
  const isSales = type.includes("sales");

  // Strategy 1: Find via Russian header + Latin name in CUSTOM PERIOD line
  const typeLabels = getTypeLabels(isHot, isSales);
  for (const typeLabel of typeLabels) {
    const result = extractViaHeaderAndLatinName(text, latinName, russianName, typeLabel, warnings);
    if (result && Object.keys(result).length > 0) {
      console.log(`[PDF Parser] Strategy 1 (header+latin) worked for ${russianName} ${type}`);
      return result;
    }
  }

  // Strategy 2: Find Latin name, then extract numbers after it
  const result2 = extractViaLatinNameOnly(text, latinName, russianName, type, warnings);
  if (result2 && Object.keys(result2).length > 0) {
    console.log(`[PDF Parser] Strategy 2 (latin-only) worked for ${russianName} ${type}`);
    return result2;
  }

  // Strategy 3: Find Russian name in context
  const result3 = extractViaRussianName(text, russianName, type, warnings);
  if (result3 && Object.keys(result3).length > 0) {
    console.log(`[PDF Parser] Strategy 3 (russian-name) worked for ${russianName} ${type}`);
    return result3;
  }

  return null;
}

function getTypeLabels(isHot, isSales) {
  if (isHot && isSales) return ["Горячие продажи из встреч", "Горячие продажи", "Hot sales"];
  if (isHot && !isSales) return ["Горячие встречи", "Hot meetings"];
  if (!isHot && isSales) return ["Продажи из встреч", "Продажи", "Sales"];
  return ["Встречи", "Meetings"];
}

// Strategy 1: header + CUSTOM PERIOD + latin name
function extractViaHeaderAndLatinName(text, latinName, russianName, typeLabel, warnings) {
  const escaped = russianName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const typeEscaped = typeLabel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Try: "{typeLabel} {russianName} ... {LATIN_NAME} {total}"
  const blockRegex = new RegExp(
    `${typeEscaped}[^]*?${escaped}[^]*?${latinName.replace(/\s+/g, "[\\s]+")}\\s+(\\d+)`,
    "is"
  );
  const blockMatch = text.match(blockRegex);
  if (!blockMatch) return null;

  const afterTotal = text.substring(blockMatch.index + blockMatch[0].length);
  return parseNumbersFromText(afterTotal);
}

// Strategy 2: find all occurrences of the latin name and look at numbers nearby
function extractViaLatinNameOnly(text, latinName, russianName, type, warnings) {
  const isSales = type.includes("sales");
  const isHot = type.startsWith("hot_");

  // Find the latin name occurrence that's in the right context
  const upperText = text.toUpperCase();
  const upperLatin = latinName.toUpperCase();

  let searchFrom = 0;
  const occurrences = [];
  while (true) {
    const idx = upperText.indexOf(upperLatin, searchFrom);
    if (idx === -1) break;
    occurrences.push(idx);
    searchFrom = idx + upperLatin.length;
  }

  // Each consultant appears multiple times (meetings + sales sections)
  // For "meetings" we want the 1st occurrence, for "sales" the 2nd
  // For hot PDFs it's the same pattern
  const targetIdx = isSales ? 1 : 0;
  if (occurrences.length <= targetIdx) return null;

  const startIdx = occurrences[targetIdx] + upperLatin.length;
  const afterName = text.substring(startIdx);

  // Skip the total number (first number right after name) then get sequence
  const firstNumMatch = afterName.match(/\s+(\d+)/);
  if (!firstNumMatch) return null;

  const afterFirstNum = afterName.substring(firstNumMatch.index + firstNumMatch[0].length);
  return parseNumbersFromText(afterFirstNum);
}

// Strategy 3: find Russian name in specific context
function extractViaRussianName(text, russianName, type, warnings) {
  const isSales = type.includes("sales");
  const isHot = type.startsWith("hot_");
  const escaped = russianName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Match pattern like "Встречи {name}" or "Продажи из встреч {name}"
  const labels = getTypeLabels(isHot, isSales);
  for (const label of labels) {
    const labelEscaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`${labelEscaped}\\s+${escaped}`, "i");
    const match = text.match(regex);
    if (!match) continue;

    // Look for numbers after this match (skip month labels and header text)
    const afterMatch = text.substring(match.index + match[0].length);
    const result = parseNumbersFromText(afterMatch);
    if (result && Object.keys(result).length > 0) return result;
  }

  return null;
}

/**
 * Extract a sequence of integers from text, mapping them to MONTHS.
 * Skips month labels (like окт'24), percentage signs, etc.
 */
function parseNumbersFromText(text) {
  const tokens = text.split(/\s+/).filter(Boolean);
  const numbers = [];
  let startedNumbers = false;
  let skippedTokens = 0;

  for (const token of tokens) {
    // Stop conditions: new section header
    if (/^(MS[1-3])\b/i.test(token) && startedNumbers) break;
    if (/^(CUSTOM)\b/i.test(token) && startedNumbers) break;

    // Skip month labels like "окт'24", "ноя", "дек'24", etc.
    if (/^[а-яА-Яa-zA-Z]/.test(token)) {
      if (startedNumbers) {
        skippedTokens++;
        if (skippedTokens > 5) break; // Too many non-numbers, probably new section
      }
      continue;
    }

    // Skip tokens that contain % or other non-numeric chars
    if (/[%,.]/.test(token)) continue;

    // Check if it's an integer
    const num = parseInt(token, 10);
    if (!isNaN(num) && num >= 0 && /^\d+$/.test(token)) {
      numbers.push(num);
      startedNumbers = true;
      skippedTokens = 0;
    } else if (startedNumbers) {
      skippedTokens++;
      if (skippedTokens > 3) break;
    }

    if (numbers.length >= MONTHS.length) break;
  }

  if (numbers.length === 0) return null;

  // Map to MONTHS
  const result = {};
  const len = Math.min(numbers.length, MONTHS.length);
  for (let i = 0; i < len; i++) {
    result[MONTHS[i]] = numbers[i];
  }
  return result;
}

/**
 * Merge parsed PDF data into the existing D array format.
 */
export function mergeConsultantData(allParsed, hotParsed, existingD) {
  const warnings = [];
  const result = [];

  const allNames = new Set([
    ...Object.keys(allParsed?.consultants || {}),
    ...Object.keys(hotParsed?.consultants || {}),
    ...existingD.map((d) => d.name),
  ]);

  for (const name of allNames) {
    const allData = allParsed?.consultants?.[name];
    const hotData = hotParsed?.consultants?.[name];
    const existing = existingD.find((d) => d.name === name);

    const meetings = allData?.meetings || existing?.meetings || {};
    const sales = allData?.sales || existing?.sales || {};
    const hotM = hotData?.meetings || existing?.hotM || {};
    const hotS = hotData?.sales || existing?.hotS || {};
    const team = allData?.team || hotData?.team || existing?.team || "MS1";

    // Validate: hot meetings <= all meetings
    for (const m of Object.keys(hotM)) {
      if ((hotM[m] || 0) > (meetings[m] || 0)) {
        warnings.push(`${name} ${m}: горячие (${hotM[m]}) > все (${meetings[m] || 0})`);
      }
    }

    result.push({ name, team, meetings, sales, hotM, hotS });
  }

  return { data: result, warnings };
}
