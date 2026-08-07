import { useState, useCallback } from "react";
import { D as DEFAULT_D } from "../data/consultants";
import { HIST_HOT as DEFAULT_HOT, HIST_COLD as DEFAULT_COLD } from "../data/meetings";
import { SCORES_DATA as DEFAULT_SCORES } from "../data/scores";

const KEYS = {
  consultants: "sg-consultants",
  histHot: "sg-hist-hot",
  histCold: "sg-hist-cold",
  scores: "sg-scores",
};

function load(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    if (stored) return JSON.parse(stored);
  } catch (e) {
    console.warn(`Failed to load ${key} from localStorage:`, e);
  }
  return fallback;
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn(`Failed to save ${key} to localStorage:`, e);
  }
}

export function usePersistedData() {
  const [consultants, setConsultantsState] = useState(() =>
    load(KEYS.consultants, DEFAULT_D)
  );
  const [histHot, setHistHotState] = useState(() =>
    load(KEYS.histHot, DEFAULT_HOT)
  );
  const [histCold, setHistColdState] = useState(() =>
    load(KEYS.histCold, DEFAULT_COLD)
  );
  const [scores, setScoresState] = useState(() =>
    load(KEYS.scores, DEFAULT_SCORES)
  );

  const setConsultants = useCallback((data) => {
    setConsultantsState(data);
    save(KEYS.consultants, data);
  }, []);

  const setHistHot = useCallback((data) => {
    setHistHotState(data);
    save(KEYS.histHot, data);
  }, []);

  const setHistCold = useCallback((data) => {
    setHistColdState(data);
    save(KEYS.histCold, data);
  }, []);

  const setScores = useCallback((data) => {
    setScoresState(data);
    save(KEYS.scores, data);
  }, []);

  const resetToDefaults = useCallback(() => {
    setConsultantsState(DEFAULT_D);
    setHistHotState(DEFAULT_HOT);
    setHistColdState(DEFAULT_COLD);
    setScoresState(DEFAULT_SCORES);
    Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
  }, []);

  const isCustom =
    localStorage.getItem(KEYS.consultants) !== null ||
    localStorage.getItem(KEYS.histHot) !== null ||
    localStorage.getItem(KEYS.histCold) !== null ||
    localStorage.getItem(KEYS.scores) !== null;

  return {
    consultants,
    histHot,
    histCold,
    scores,
    setConsultants,
    setHistHot,
    setHistCold,
    setScores,
    resetToDefaults,
    isCustom,
  };
}

/**
 * Derive MONTHS list from actual data (union of all months in consultants).
 */
export function deriveMonths(consultants) {
  const monthSet = new Set();
  consultants.forEach((d) => {
    Object.keys(d.meetings || {}).forEach((m) => monthSet.add(m));
    Object.keys(d.sales || {}).forEach((m) => monthSet.add(m));
    Object.keys(d.hotM || {}).forEach((m) => monthSet.add(m));
    Object.keys(d.hotS || {}).forEach((m) => monthSet.add(m));
  });
  return [...monthSet].sort();
}
