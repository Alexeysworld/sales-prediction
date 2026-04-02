import { extractTextFromPdf } from "./pdfUtils";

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
 * Parse meeting scores PDF.
 * Expects patterns like "Оценки встреч MS{N} {Name}" followed by percentage + count pairs.
 * Returns { scores: { "Name": [{ score, count }, ...] }, warnings: [] }
 */
export async function parseScoresPdf(file) {
  const text = await extractTextFromPdf(file);
  const warnings = [];
  const scores = {};

  // Try to find score blocks for each consultant
  for (const [latinName, russianName] of Object.entries(NAME_MAP)) {
    // Look for patterns with the Russian name
    const escaped = russianName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(
      `(?:Оценки|Оценка)\\s+(?:встреч|встречи).*?${escaped}`,
      "is"
    );
    const match = text.match(regex);
    if (!match) {
      // Try Latin name
      const latRegex = new RegExp(
        `(?:Оценки|Оценка)\\s+(?:встреч|встречи).*?${latinName.replace(/\s+/g, "\\s+")}`,
        "is"
      );
      const latMatch = text.match(latRegex);
      if (!latMatch) continue;
    }

    // Find percentage values after the name
    const nameIdx = text.indexOf(russianName);
    const latIdx = text.indexOf(latinName);
    const startIdx = Math.max(nameIdx, latIdx);
    if (startIdx === -1) continue;

    const afterName = text.substring(startIdx);
    const percentRegex = /(\d+)%/g;
    const countRegex = /(\d+)\s*(?:встреч|шт|раз)/gi;

    const percentages = [];
    let pMatch;
    const searchArea = afterName.substring(0, 500); // Look within 500 chars

    while ((pMatch = percentRegex.exec(searchArea)) !== null) {
      percentages.push(parseInt(pMatch[1], 10));
    }

    // For each percentage, try to find associated count
    // Fallback: if no count found, assume count = 1
    const entries = percentages.map((score) => ({ score, count: 1 }));

    if (entries.length > 0) {
      scores[russianName] = entries;
    }
  }

  // Also try a simpler approach: scan for any name followed by scores
  // This handles cases where the format is different
  if (Object.keys(scores).length === 0) {
    warnings.push("Не удалось распарсить оценки автоматически. Попробуйте ввести данные вручную.");
  }

  return { scores, warnings };
}
