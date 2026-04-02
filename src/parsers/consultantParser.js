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

// Reverse map for lookup
const REVERSE_NAME_MAP = {};
Object.entries(NAME_MAP).forEach(([lat, rus]) => {
  REVERSE_NAME_MAP[rus] = lat;
});

const TEAM_PATTERN = /MS([1-3])/;

/**
 * Parse a consultant PDF (all meetings+sales or hot meetings+sales).
 * Returns { consultants: { "Name": { team, meetings: {}, sales: {} } }, warnings: [] }
 *
 * The PDF has blocks like:
 *   MS1 Встречи Артур Саидов     (or "MS1 Горячие встречи Артур Саидов")
 *   CUSTOM PERIOD SG-СЕГМЕНТ ARTUR SAIDOV 385
 *   {month labels}
 *   {values}
 *   MS1 Продажи из встреч Артур Саидов  (or "Горячие продажи из встреч")
 *   ...
 */
export async function parseConsultantPdf(file, isHot = false) {
  const text = await extractTextFromPdf(file);
  const warnings = [];
  const consultants = {};

  // Split text into tokens
  const tokens = text.split(/\s+/).filter(Boolean);

  // Find consultant blocks by scanning for known patterns
  const meetingPrefix = isHot ? "Горячие встречи" : "Встречи";
  const salesPrefix = isHot ? "Горячие продажи из встреч" : "Продажи из встреч";

  // Strategy: find each Latin name in the text and extract numbers after it
  // The PDF text appears as: MS{N} {type} {RussianName} CUSTOM PERIOD SG-СЕГМЕНТ {LATIN_NAME} {total} {values...}

  for (const [latinName, russianName] of Object.entries(NAME_MAP)) {
    // Find meetings block
    const meetingsData = extractValues(text, latinName, meetingPrefix, russianName, warnings);
    const salesData = extractValues(text, latinName, salesPrefix, russianName, warnings);
    const team = extractTeam(text, russianName);

    if (meetingsData || salesData) {
      consultants[russianName] = {
        team: team || "MS1",
        meetings: meetingsData || {},
        sales: salesData || {},
      };
    }
  }

  // Check for unrecognized names
  const allLatinNames = Object.keys(NAME_MAP).map((n) => n.toUpperCase());
  const textUpper = text.toUpperCase();
  // Try to find any CUSTOM PERIOD blocks with unknown names
  const customPeriodRegex = /CUSTOM\s+PERIOD\s+SG-СЕГМЕНТ\s+([A-Z\s]+?)\s+\d/gi;
  let match;
  while ((match = customPeriodRegex.exec(text)) !== null) {
    const found = match[1].trim().toUpperCase();
    if (!allLatinNames.some((n) => found.includes(n))) {
      warnings.push(`Неизвестный консультант: ${match[1].trim()}`);
    }
  }

  return { consultants, warnings };
}

function extractTeam(text, russianName) {
  // Find "MS{N} ... {russianName}" pattern
  const escaped = russianName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(MS[1-3])\\s+(?:Горячие\\s+)?(?:Встречи|Продажи).*?${escaped}`, "i");
  const match = text.match(regex);
  return match ? match[1] : null;
}

function extractValues(text, latinName, typePrefix, russianName, warnings) {
  // Look for the Latin name in context of CUSTOM PERIOD, then extract numbers after it
  // Pattern: ... {typePrefix} {russianName} ... CUSTOM PERIOD SG-СЕГМЕНТ {LATIN_NAME} {total} ... {numbers}

  // Find the block starting from the type prefix and Russian name
  const escaped = russianName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const typeEscaped = typePrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const blockRegex = new RegExp(
    `${typeEscaped}\\s+${escaped}.*?${latinName.replace(/\s+/g, "\\s+")}\\s+(\\d+)`,
    "is"
  );
  const blockMatch = text.match(blockRegex);
  if (!blockMatch) return null;

  // After the total number, extract all subsequent numbers until we hit a non-number pattern
  // that looks like a new section header
  const afterTotal = text.substring(blockMatch.index + blockMatch[0].length);

  // Extract numbers - these are the monthly values
  // They appear after month labels. We need to find a sequence of integers.
  const numberSequence = extractNumberSequence(afterTotal, MONTHS.length);

  if (!numberSequence || numberSequence.length === 0) {
    warnings.push(`Не удалось извлечь значения для ${russianName} (${typePrefix})`);
    return null;
  }

  if (numberSequence.length !== MONTHS.length) {
    warnings.push(
      `${russianName} (${typePrefix}): ожидалось ${MONTHS.length} значений, получено ${numberSequence.length}`
    );
  }

  const result = {};
  const len = Math.min(numberSequence.length, MONTHS.length);
  for (let i = 0; i < len; i++) {
    result[MONTHS[i]] = numberSequence[i];
  }
  return result;
}

function extractNumberSequence(text, expectedCount) {
  // Skip month labels and extract integers
  // Month labels look like: окт'24 ноя'24 дек'24 ...
  // Then values follow as integers

  const tokens = text.split(/\s+/).filter(Boolean);
  const numbers = [];
  let startedNumbers = false;

  for (const token of tokens) {
    // Skip month labels like окт'24, ноя'24, etc.
    if (/^[а-яА-Яa-zA-Z]/.test(token) && !startedNumbers) continue;

    // Check if it's a number
    const num = parseInt(token, 10);
    if (!isNaN(num) && num >= 0 && String(num) === token) {
      numbers.push(num);
      startedNumbers = true;
    } else if (startedNumbers) {
      // Hit a non-number after we started collecting — might be done
      // But could also be a month label in between (skip those)
      if (/^[а-яА-Яa-zA-Z]/.test(token)) {
        // Could be next section header — check if it's a known header word
        if (/^(MS|CUSTOM|Встречи|Продажи|Горячие|Холодные|SG)/i.test(token)) {
          break;
        }
        // Otherwise skip (might be month label embedded)
        continue;
      }
      // Non-integer number or other token
      break;
    }

    if (numbers.length >= expectedCount) break;
  }

  return numbers;
}

/**
 * Merge parsed PDF data into the existing D array format.
 * allParsed = result from all meetings PDF
 * hotParsed = result from hot meetings PDF
 * existingD = current D array (for fallback)
 */
export function mergeConsultantData(allParsed, hotParsed, existingD) {
  const warnings = [];
  const result = [];

  // Get union of all consultant names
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
        warnings.push(`${name} ${m}: горячие встречи (${hotM[m]}) > все встречи (${meetings[m] || 0})`);
      }
    }

    result.push({ name, team, meetings, sales, hotM, hotS });
  }

  return { data: result, warnings };
}
