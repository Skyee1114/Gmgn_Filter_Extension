/**
 * Utility functions for GMGN Helper extension.
 * Loaded before content.js via manifest.
 */

/** Compact age/duration like gmgn-filter-eth (12px overlay boxes). */
const formatTokenAge = (ageInSeconds) => {
  const s = Math.floor(Number(ageInSeconds) || 0);
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (s > 60) return `${minutes}m ${seconds}s`;
  return `${s}s`;
};

/** Format raw USD MC like gmgn-filter-eth. */
const formatATH = (value) => {
  const n = Number(value);
  if (!n) return "0";
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toFixed(2);
};

const formatPNL = (value) => {
  const n = Number(value);
  if (!n) return "0";
  if (n >= 1000000) return "+" + (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return "+" + (n / 1000).toFixed(1) + "K";
  if (n > 0) return "+" + n;
  return String(n);
};

const formatUTCTime = (timestamp) => {
  if (!timestamp) return "";
  const date = new Date(timestamp * 1000);
  const hours = date.getUTCHours().toString().padStart(2, "0");
  const minutes = date.getUTCMinutes().toString().padStart(2, "0");
  return `${hours}:${minutes}`;
};

const parseDurationToSeconds = (durationText) => {
  if (!durationText) return 0;
  const match = String(durationText)
    .trim()
    .toLowerCase()
    .match(/(\d+(?:\.\d+)?)\s*([dhms])/);
  if (!match) return 0;
  const value = parseFloat(match[1]);
  switch (match[2]) {
    case "d":
      return value * 86400;
    case "h":
      return value * 3600;
    case "m":
      return value * 60;
    case "s":
      return value;
    default:
      return 0;
  }
};

const calculateAverageDuration = (buyPoints, sellPoints) => {
  const allPoints = [...buyPoints, ...sellPoints].sort(
    (a, b) => a.timestamp - b.timestamp,
  );
  let durations = [];
  let i = 0;
  while (i < allPoints.length) {
    while (i < allPoints.length && allPoints[i].event_type !== "buy") {
      i++;
    }
    const buyPoint = allPoints[i];
    i++;
    let lastSell = null;
    while (i < allPoints.length && allPoints[i].event_type !== "buy") {
      if (allPoints[i].event_type === "sell") {
        lastSell = allPoints[i];
      }
      i++;
    }
    if (buyPoint && lastSell) {
      const duration = lastSell.timestamp - buyPoint.timestamp;
      durations.push(duration);
    }
  }
  return durations.length > 0
    ? durations.reduce((a, b) => a + b, 0) / durations.length
    : 0;
};

const calculateAvarageDuration = calculateAverageDuration;

const convertTimeValueToTimestamp = (timeValue) => {
  if (timeValue == null || timeValue === "") return null;
  const raw = String(timeValue).trim().toLowerCase();
  if (!raw) return null;

  // Bare number = seconds (e.g. "5" → 5s)
  if (/^\d+(\.\d+)?$/.test(raw)) {
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n : null;
  }

  const timeUnit = raw.slice(-1);
  const timeNumber = parseFloat(raw.slice(0, -1));
  if (!Number.isFinite(timeNumber)) return null;

  let multiplier = 1;
  switch (timeUnit) {
    case "s":
      multiplier = 1;
      break;
    case "m":
      multiplier = 60;
      break;
    case "h":
      multiplier = 60 * 60;
      break;
    case "d":
      multiplier = 24 * 60 * 60;
      break;
    case "w":
      multiplier = 7 * 24 * 60 * 60;
      break;
    default:
      return null;
  }
  return timeNumber * multiplier;
};

const formatAgeForCopy = (timeValue) => {
  const raw = String(timeValue || "").trim();
  if (!raw) return "";
  if (/^\d+(\.\d+)?$/.test(raw)) return `${raw}s`;
  return raw;
};

const createNewImgElement = (src, size = "11px", title = "") => {
  const newImg = document.createElement("img");
  newImg.style.height = size;
  newImg.style.width = size;
  newImg.src = src;
  newImg.title = title;
  return newImg;
};

const parseSettingString = (settingString) => {
  if (!settingString) return {};
  const result = {};
  const lines = String(settingString)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line);
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower.startsWith("invest:")) {
      const investMatch = line.match(
        /Invest:\s*([\d.]+)\s*\/\s*([\d.]+)\s*\/\s*([\d.]+)/i,
      );
      if (investMatch) {
        result.invest = parseFloat(investMatch[1]);
        result.Tip = parseFloat(investMatch[2]);
        result.Fee = parseFloat(investMatch[3]);
      } else {
        const investOnly = line.match(/Invest:\s*([\d.]+)/i);
        if (investOnly) result.invest = parseFloat(investOnly[1]);
      }
    } else if (lower.startsWith("min mc")) {
      const match = line.match(/min mc\s*:\s*([^\s]+)/i);
      if (match) result.min_mc = match[1].replace(/k$/i, "");
    } else if (lower.startsWith("max mc")) {
      const match = line.match(/max mc\s*:\s*([^\s]+)/i);
      if (match) result.max_mc = match[1].replace(/k$/i, "");
    } else if (lower.startsWith("min trigger")) {
      const match = line.match(/min trigger(?:\s+buy)?\s*:\s*([^\s]+)/i);
      if (match) result.min_trigger = match[1];
    } else if (lower.startsWith("max trigger")) {
      const match = line.match(/max trigger(?:\s+buy)?\s*:\s*([^\s]+)/i);
      if (match) result.max_trigger = match[1];
    } else if (lower.startsWith("min token age") || lower.startsWith("min age")) {
      const match = line.match(/min (?:token )?age\s*:\s*(\S+)/i);
      if (match) result.min_age = match[1].trim();
    } else if (lower.startsWith("max token age") || lower.startsWith("max age")) {
      const match = line.match(/max (?:token )?age\s*:\s*(\S+)/i);
      if (match) result.max_age = match[1].trim();
    }
  }
  return result;
};
