/**
 * Utility functions for GMGN Helper extension.
 * Loaded before content.js via manifest.
 */

const convertMCtoString = (price, decimals = 1) => {
  if (price >= 1000000) return (price / 1000000).toFixed(decimals) + "B";
  if (price >= 1000) return (price / 1000).toFixed(decimals) + "M";
  if (price < 1000) {
    return (
      (price % 1 === 0 && decimals === 1 ? price : price.toFixed(decimals)) +
      "K"
    );
  }
  return price;
};

const calculateAvarageDuration = (buyPoints, sellPoints) => {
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

const convertToTimestamp = (dateString) => {
  if (!dateString) return null;
  return new Date(dateString).getTime() / 1000;
};

const convertTimeValueToTimestamp = (timeValue) => {
  if (!timeValue) return null;
  const timeUnit = timeValue.slice(-1);
  const timeNumber = parseInt(timeValue.slice(0, -1));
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
      throw new Error("Invalid time unit");
  }
  return timeNumber * multiplier;
};

const convertTimestampToTimeValue = (timestamp) => {
  if (!timestamp) return null;
  const days = Math.floor(timestamp / (24 * 60 * 60));
  const hours = Math.floor((timestamp % (24 * 60 * 60)) / (60 * 60));
  const minutes = Math.floor((timestamp % (60 * 60)) / 60);
  const seconds = Math.floor(timestamp % 60);
  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0) parts.push(`${seconds}s`);
  return parts.join(" ");
};

const createNewPElement = (text, size = "11px", color = "#A0A0A0") => {
  const newP = document.createElement("p");
  newP.style.color = color;
  newP.style.fontSize = size;
  newP.textContent = text;
  return newP;
};

const createNewImgElement = (src, size = "11px", title = "") => {
  const newImg = document.createElement("img");
  newImg.style.height = size;
  newImg.style.width = size;
  newImg.src = src;
  newImg.title = title;
  return newImg;
};

const convertDateToShow = (date) => {
  if (!date) return null;
  const options = {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  };
  return new Date(date).toLocaleString(undefined, options);
};

const convertFiltertimeToTimestamp = (filterTime) => {
  const now = new Date();
  let startFiltertime, endFiltertime;
  switch (filterTime) {
    case "1":
      startFiltertime = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 1,
      ).getTime() / 1000;
      endFiltertime = now.getTime() / 1000;
      break;
    case "3":
      startFiltertime = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 3,
      ).getTime() / 1000;
      endFiltertime = now.getTime() / 1000;
      break;
    case "7":
      startFiltertime = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 7,
      ).getTime() / 1000;
      endFiltertime = now.getTime() / 1000;
      break;
    case "10":
      startFiltertime = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 10,
      ).getTime() / 1000;
      endFiltertime = now.getTime() / 1000;
      break;
    case "30":
      startFiltertime = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 30,
      ).getTime() / 1000;
      endFiltertime = now.getTime() / 1000;
      break;
    case "this_week": {
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      startFiltertime = startOfWeek.getTime() / 1000;
      endFiltertime = now.getTime() / 1000;
      break;
    }
    case "1_week_ago": {
      const startOfLastWeek = new Date(now);
      startOfLastWeek.setDate(now.getDate() - now.getDay() - 7);
      startOfLastWeek.setHours(0, 0, 0, 0);
      const endOfLastWeek = new Date(startOfLastWeek);
      endOfLastWeek.setDate(startOfLastWeek.getDate() + 6);
      endOfLastWeek.setHours(23, 59, 59, 999);
      startFiltertime = startOfLastWeek.getTime() / 1000;
      endFiltertime = endOfLastWeek.getTime() / 1000;
      break;
    }
    case "2_week_ago": {
      const startOfTwoWeeksAgo = new Date(now);
      startOfTwoWeeksAgo.setDate(now.getDate() - now.getDay() - 14);
      startOfTwoWeeksAgo.setHours(0, 0, 0, 0);
      const endOfTwoWeeksAgo = new Date(startOfTwoWeeksAgo);
      endOfTwoWeeksAgo.setDate(startOfTwoWeeksAgo.getDate() + 6);
      endOfTwoWeeksAgo.setHours(23, 59, 59, 999);
      startFiltertime = startOfTwoWeeksAgo.getTime() / 1000;
      endFiltertime = endOfTwoWeeksAgo.getTime() / 1000;
      break;
    }
    case "3_week_ago": {
      const startOfThreeWeeksAgo = new Date(now);
      startOfThreeWeeksAgo.setDate(now.getDate() - now.getDay() - 21);
      startOfThreeWeeksAgo.setHours(0, 0, 0, 0);
      const endOfThreeWeeksAgo = new Date(startOfThreeWeeksAgo);
      endOfThreeWeeksAgo.setDate(startOfThreeWeeksAgo.getDate() + 6);
      endOfThreeWeeksAgo.setHours(23, 59, 59, 999);
      startFiltertime = startOfThreeWeeksAgo.getTime() / 1000;
      endFiltertime = endOfThreeWeeksAgo.getTime() / 1000;
      break;
    }
    case "4_week_ago": {
      const startOfFourWeeksAgo = new Date(now);
      startOfFourWeeksAgo.setDate(now.getDate() - now.getDay() - 28);
      startOfFourWeeksAgo.setHours(0, 0, 0, 0);
      const endOfFourWeeksAgo = new Date(startOfFourWeeksAgo);
      endOfFourWeeksAgo.setDate(startOfFourWeeksAgo.getDate() + 6);
      endOfFourWeeksAgo.setHours(23, 59, 59, 999);
      startFiltertime = startOfFourWeeksAgo.getTime() / 1000;
      endFiltertime = endOfFourWeeksAgo.getTime() / 1000;
      break;
    }
    case "null":
    default:
      startFiltertime = 0;
      endFiltertime = now.getTime() / 1000;
      break;
  }
  return { startFiltertime, endFiltertime };
};

const parseSettingString = (settingString) => {
  if (!settingString) return {};
  const result = {};
  const lines = settingString
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line);
  for (const line of lines) {
    if (line.startsWith("Invest:")) {
      const investMatch = line.match(
        /Invest:\s*([\d.]+)\s*\/\s*([\d.]+)\s*\/\s*([\d.]+)/,
      );
      if (investMatch) {
        result.invest = parseFloat(investMatch[1]);
        result.Tip = parseFloat(investMatch[2]);
        result.Fee = parseFloat(investMatch[3]);
      }
    } else if (line.startsWith("Min MC:")) {
      const match = line.match(/Min MC:\s*(.+)/i);
      if (match) result.min_mc = match[1].trim();
    } else if (line.startsWith("Max MC:")) {
      const match = line.match(/Max MC:\s*(.+)/i);
      if (match) result.max_mc = match[1].trim().replace(/K$/, "k");
    } else if (line.startsWith("Min Trigger:")) {
      const match = line.match(/Min Trigger:\s*([\d.]+)/i);
      if (match) result.min_trigger = parseFloat(match[1]);
    } else if (line.startsWith("Max Trigger:")) {
      const match = line.match(/Max Trigger:\s*([\d.]+)/i);
      if (match) result.max_trigger = parseFloat(match[1]);
    } else if (
      line.startsWith("Min Age:") ||
      line.startsWith("Min Token Age:")
    ) {
      const match = line.match(/Min (?:Token )?Age:\s*(.+)/i);
      if (match) result.min_age = match[1].trim();
    } else if (
      line.startsWith("Max Age:") ||
      line.startsWith("Max Token Age:")
    ) {
      const match = line.match(/Max (?:Token )?Age:\s*(.+)/i);
      if (match) result.max_age = match[1].trim();
    }
  }
  return result;
};
