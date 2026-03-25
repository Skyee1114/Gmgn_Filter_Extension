const makerAddress = window.location.href
  .split("/")
  .pop()
  .split("_")
  .pop()
  .split("?")[0];
const CHAIN = window.location.href.includes("/bsc/") ? "bsc" : "sol";
let USERNAME =
  localStorage.getItem("copyTargetInfoMyName") ||
  (localStorage.getItem("copyTargetInfoUsername") || "").toLowerCase() ||
  "";
let myWallet = null;

const FILTERED_OUT_OPACITY = "0.5";

let walletActivities = [];
const launchpadInfos = [];
let tradedTokens = [];
let tokenListCount = 0;
let isTypeACalled = false;
let devTokens = null;
let checkedCount = 0;
let lastClipboardContent = "";
let blacklistTokens = [];
let BNB_PRICE = 1100;
let targetDescription = "";
let settingJson = {};
let filterModal = null;

const bagsImg = "https://bags.fm/assets/images/bags-icon.png";
const pumpfunImg = "https://mevx.io/images/exchanges/pumpfun.png";
const pumpswapImg = "https://mevx.io/images/exchanges/pumpswap.webp";
const boopImg = `data: image / png; base64, iVBORw0KGgoAAAANSUhEUgAAADwAAAA8CAMAAAANIilAAAADAFBMVEUAAAABj8cBkMgAj8cBkMgCj8cAj88BkMkCkMkCj8cBkMgBkMgAj8cAj8cBkMkHlcwBkckEk8sCkckOmc4BkMgDj8kAj8kIj8ctMTcoLDIkKS4mKzAsv + 8CkcpESk8uwfIiJisjJywww / M6P0Ult + pDSE0twPEzxvU0OT9GTFEis + Y3PEEGlc0ElMssMDUDk8tARUsxxPQrve42O0AxNjsqLzQwNDoer + JBR0w9QkgzOD0vMzkhJSonuusKmdAHl847QUYpLjQImM8Ml84FlcwBkMhHTVM2yPcqu + 0ou + 0XqNwNntQVpdqa5 + QereA5PkNP0PmbpvQgseQaqt4lqdkRodY / REk4O0RHw + 2ayewys + IarN8PoNUMm9JVSmhb0vmbm / c9yPaal / MvuuoltuhJRFhCSE0zMz83xvVOyvQSo9kbo9c3X29JzPdWz / ZLxvA + wu49vusjtecsr + AsrdoXn9IPnNIKmtFiVH9fVHsuRE9V0fmbkPlDyvZDyPOasfGax + w4ves1u + mWkemZ3OcqtOQ2tuMkseMmrt6TwdoTnNCLedCJs8QRkMB + h7QviqpvYphrdpJpWI9lVoddVXhXSm4uT102TVcxRlFFRVFAOk48N0o8PkhTy / Q6xvQzwvI / xfE4we + avO8vve1CwOya0emVnOc9uuYutuWXyeQuseAYodUpptESms4Hl80KkcUrnMSBebuBnbcPhbNzcqFvXqAgfJ4xfZcYc5dsbJIhbIkeaIU0ZncpXHEpV2pQSWVJSVdISFVDO1I + PEo0QEg3NUSZjfSXn + 2VpOWRiN6Uytsdp9qQx86NvsyFfsSIjsKFsLwjkrl7e655fqp4kakif6EWeaFxd6Fzfp8adZowd5Fpa41laYgrbYY0boMsZntaS3U0XGtMSFs4Rk6au++Sgt + QmNiMfdWNkdGLrsmJmMeKescXlsWEo74ckr6ChLp / b7qEr7mCqLkvlbiAbrQSf6kmgqRzZqIsf50bbo8bbo4lb4wkb4whY31ORWBHPVfetDdIAAAAGHRSTlMAQN8gv2AQ75CAn3CAMM / fX + 9 / 789QUCBHUwG3AAAFqElEQVRIx + 2Wd1xSURTHE1Axsz1wYIMsCwQSBZQgCypUwlAEEhVJzFFuLbW9yz3SHO29995777333nuv83ivQE2sP / t8 + nLn755zz + W9d999df6D0aKqYPHHrtaWQlxjY8GGQKPVxf + Rb93FUzVT5QRDsIZNVBrNOJzNH / gS5XHaKG10MuGn0EwYPywqaqiqQe2xrTOjpzs4tGs3TE5EBXwD1UwHUGaMw9X2z / HCxNlisdjbe / YcoZlewQWNRASxawJMZ5r6i8LbooSPw5lbWVkT + ye2xRgJ05nCvP + ojii68Pj5QUCyamQ4Jo0NIph0xo0bz + FwxiZEazSDe2MM1mimJoRzgAVLzU0FTp2gliZGD + 49VNvTgFY7NHZwXPz4AGkKzlTglIDEuFhtVPtq9NTGxqmkE0yENs8Mio6d1r4T8qtE + /aQo4bGzZcTarxNuPnR09qYICo2PrNhDb4N5gyb3tIk04fFCxv+Pq5qRst27RzQhFZQYAJWtZym+u3Nxi2a4fCLBUvy1l/bMgBhy6W8FSmGkZmqRtWf8cbyBAdXlJT1A257KLhOjo6OHSBzuQqvyddeu2LMTCZUf6bnuIq9AfGKmxSFk2OHHsZ0cOR6TF6fAqNib9eEVOuqm3jRbL43n8 + X36QwHTtUB5agmJzH54ORONHSokrgkfy2bfn8vNuKfo41wfXaIueD0aj + VpUDJ + s30yU / ppOTU79 + SKFPaONnBWtfgpgFNa3kbDlKp0vSffAr28nl7gxNL77lxORymUwoIDO5O0LTQ3c4cXfs9CiZkKTTjco0vl1mqci2W7KH + T6rsChr35Ahd9PKFAoFEyP9PkhZRWlZL8ooV5OSknRy43UTJ3T09 + 94nVJ2MCysb1jf0aPD + hYyPTAU6dA9CHLfsNERHtSTyM42vluEZH9//xUsL4/tb/bLjt24FbpSNi/UCyNinuxYaARIssehHl6UbWC6wMXC6C+Pha1+3Y9CoaQNP/DNi0KJeDB8DVR6ioYfiKCAdG94PtJlHeZwxgttDOeBcLyUIy2lUv2oG2cdn+JH9fNbMyt3CtKnUilr7jxHmlNOzTpFQZR3Uo5/qrnhegk4UmmqM5XFYm0c8Wg31JTTI3KVUFNZVOX5Ecd3s0DKHXFayQLtqlotXWxtcB4oVatPejoD2xcunKR0Zm2fOPcKyxmleC4iKYsnzp2k729Vq9X9rYycAwICzrp5AsozYw5dSL88cczDcmdPmA6K3atAmrRx4pin5Z4IpWBc2dnH56ybnl2reiEcTVtbqFQWrt3lXLS2GJMiUIsMHx8fY2cB9Ne58XhsSOWXXx7JLtj1fb8sP18mW5k/T3ajouDEkRNXytkwDgYlYLzY4Iyn+Ugkz9xIKOzIvXvZpMjzfTByK0i8yL2RPGyYt1UikQw0eos2OgzCHhIdG4cGnV5RkJ1dkPYq+0wFCXowhGY6b50kRmL8LiIExsTEfCa5d3XvCgmyOzRJkZHIMkjQRXV3JNE9n8TESCyNz1VhYGDg0j3utrXD+wKmA+saf3JYBgYHB69j29rXgq17KRgG0iq9Qa26Bfv6+m5i29qZxJ5emuMb7CuofGRZ4EJ8Me/WNWNPL8kBqxBylZevGXlQSMigQTkZJPvWrTp37twKLSChLcDOlr0pJATMRPXqVKEeWSAQDBIILmaQIDp4IA4GV1gxe2uOAEEEV6u6dzdBN4SL29xI7vZ2MANKazs7WxI7Y/Pybnpc6v7+203UBWX5ua8lbmweiQ6QeGy3jG0fV3dZho6R69V0xDJEtF+sfrthw+bNnzacW72cRhPRlsFPRGPgzGo+3XFkhotI5MJwQWGIoBCJ9CXStaxnYfJzqD6ZTGaQGZAQkA4DE8ioq0nwxPrdu5Or0h1HxBZcq39zIgFm+AmOQDTH1/k78DZmgA2+zn/+fX4ALL8nVSLtBloAAAAASUVORK5CYII=`;
const launchlabImg = "https://img-v1.raydium.io/share/launch_icon.png";
const believeImg =
  "	https://gmgn.ai/_next/image?url=%2Fstatic%2Fimg%2Flaunchpad%2Fdark%2Fbelieve.png&w=16&q=75";
const letsbonkImg = "https://bonk.fun/logos/bonk_fun.png";
const solanaImg = "https://gmgn.ai/static/img/solana.webp";
const meteoraImg = "https://www.meteora.ag/icons/v2.svg";
const heavenImg = "https://heaven.xyz/_next/image?url=%2Flogo.gif&w=64&q=75";
const moonshotImg = "https://moon.it/logo-icon.svg";
const sugarImg = "https://sugar.money/images/doughnut-2.png";
const jupStudioImg =
  "https://jup.ag/_next/image?url=%2Fsvg%2Fjupiter-logo.png&w=96&q=75";
const FOURMEME_IMG = "https://mevx.io/images/exchanges/fourmeme.svg";
const BNB_IMG = "https://gmgn.ai/static/img/bsc.svg";
const FLAP_IMG = "https://cdn.mevx.io/assets/icon/flap.svg";
const BINANCE_EXECLUSIVE_IMG =
  "https://gmgn.ai/_next/image?url=%2Fstatic%2Fimg%2Fbinance_16px_dark_s.png&w=64&q=75";

const getBNBPrice = async () => {
  const response = await fetch(
    `https://api.binance.com/api/v3/ticker/price?symbol=BNBUSDT`,
  );
  const data = await response.json();
  return data.price;
};

const locale_data = JSON.parse(localStorage.getItem("locale_data"));
const gmgnCrendentials = {
  appVer: "20260114-9891-0d42d00",
  deviceId: localStorage.getItem("key_device_id"),
  clientId: `gmgn_web_20260114-9891-0d42d00`,
  fpDid: localStorage.getItem("key_fp_did"),
  os: "web",
  tzName: new Date().toLocaleString("en-US", { timeZone: "Europe/Berlin" }),
  tzOffset: new Date().getTimezoneOffset(),
  appLang: "en-US",
};

const platformsSOL = [
  // Launchpads (match launchpad_platform)
  { label: "Pump.fun", value: "Pump.fun", kind: "launchpad", icon: pumpfunImg },
  {
    label: "letsbonk",
    value: "letsbonk",
    kind: "launchpad",
    icon: letsbonkImg,
  },
  { label: "Boop", value: "boop", kind: "launchpad", icon: boopImg },
  {
    label: "Meteora Virtual Curve",
    value: "meteora_virtual_curve",
    kind: "launchpad",
    icon: meteoraImg,
  },
  { label: "Believe", value: "believe", kind: "launchpad", icon: believeImg },
  { label: "Bags", value: "bags", kind: "launchpad", icon: bagsImg },
  { label: "Heaven", value: "heaven", kind: "launchpad", icon: heavenImg },
  {
    label: "Moonshot",
    value: "Moonshot",
    kind: "launchpad",
    icon: moonshotImg,
  },
  { label: "Sugar", value: "sugar", kind: "launchpad", icon: sugarImg },
  {
    label: "Jup Studio",
    value: "jup_studio",
    kind: "launchpad",
    icon: jupStudioImg,
  },

  // DEX (match token.pool.exchange)
  { label: "Pump.fun AMM", value: "pump_amm", kind: "dex", icon: pumpswapImg },
  { label: "PumpSwap", value: "pump", kind: "dex", icon: pumpswapImg },
  { label: "Raydium V4", value: "ray_v4", kind: "dex", icon: launchlabImg },
  { label: "Meteora AMM", value: "meteora_amm", kind: "dex", icon: meteoraImg },
  {
    label: "Meteora DAMM V2",
    value: "meteora_damm_v2",
    kind: "dex",
    icon: meteoraImg,
  },
  { label: "Heaven", value: "heaven", kind: "dex", icon: heavenImg },
];

const platformsBSC = [
  { label: "Flap", value: "flap", kind: "launchpad", icon: FLAP_IMG },
  {
    label: "Fourmeme",
    value: "fourmeme",
    kind: "launchpad",
    icon: FOURMEME_IMG,
  },
  {
    label: "Binance Execlusive",
    value: "bn_fourmeme",
    kind: "launchpad",
    icon: BINANCE_EXECLUSIVE_IMG,
  },
  { label: "Fourmeme AMM", value: "pump_amm", kind: "dex", icon: FOURMEME_IMG },
  { label: "Other", value: "other", kind: "dex", icon: null },
];

const platforms = CHAIN === "bsc" ? platformsBSC : platformsSOL;

const excludeTokens = ["EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"];

const getBlacklistTokens = async () => {
  // Send message to background script to fetch blacklist tokens
  await chrome.runtime.sendMessage(
    {
      action: "getBlacklistTokens",
    },
    (response) => {
      if (chrome.runtime.lastError) {
        console.error(
          "Error communicating with background script:",
          chrome.runtime.lastError,
        );
        return;
      }

      if (response && response.success) {
        blacklistTokens = response.data;
      } else {
        console.error(
          "Failed to fetch blacklist tokens:",
          response?.error || "Unknown error",
        );
      }
    },
  );
};

const getMCapCandles = async (tokenAddress) => {
  const token = tradedTokens.find((t) => t.address == tokenAddress);
  if (!token) return null;

  const activities = walletActivities.filter((act) => {
    if (act.token.address == tokenAddress) return act;
  });

  let holdTokenAmount = 0;
  // Get first buy activity timestamp
  // const firstBuyPoint = activities.find((act) => act.event_type == "buy"); // Sort by date
  const firstBuyPoint = activities
    .sort((a, b) => a.timestamp - b.timestamp)
    .find((act) => act.event_type == "buy");
  if (!firstBuyPoint) {
    console.error("No buy activity found for token: ", tokenAddress);
    return null;
  }

  const startTime = firstBuyPoint.timestamp;
  let endTime = null;

  activities.forEach((activity) => {
    if (activity.event_type == "buy") {
      holdTokenAmount += parseFloat(activity.token_amount);
    } else if (activity.event_type == "sell") {
      holdTokenAmount -= parseFloat(activity.token_amount);

      if (holdTokenAmount <= 1) {
        endTime = activity.timestamp;
        return;
      }
    }
  });

  // Show timestap to date format on my local time
  // console.log(
  //   "Hold Token Amount: ",
  //   tokenAddress,
  //   new Date(startTime * 1000).toLocaleString(),
  //   endTime ? new Date(endTime * 1000).toLocaleString() : "Now"
  // );

  if (!endTime) {
    endTime = new Date().getTime() / 1000;
  }

  const holdingDuration = endTime - startTime;

  let timeCandleSpace = "1s"; // 1s, 5s 10s, 30s, 1m, 5m, 10m, 30m, 1h, 3h, 6h, 12h, 1d, 1w, 1M, 1Y

  // Calculate the timeCandleSpace based on the holding duration
  if (holdingDuration < 60) {
    timeCandleSpace = "1s";
  } else if (holdingDuration < 300) {
    timeCandleSpace = "5s";
  } else if (holdingDuration < 600) {
    timeCandleSpace = "15s";
  } else if (holdingDuration < 1800) {
    timeCandleSpace = "30s";
  } else if (holdingDuration < 3600) {
    timeCandleSpace = "1m";
  } else if (holdingDuration < 86400) {
    timeCandleSpace = "1h";
  } else if (holdingDuration < 604800) {
    timeCandleSpace = "1d";
  } else {
    timeCandleSpace = "1w";
  }

  // Fetch API
  const apiUrl = `https://gmgn.ai/api/v1/token_mcap_candles/${CHAIN}/${tokenAddress}?device_id=${gmgnCrendentials.deviceId}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&fp_did=${gmgnCrendentials.fpDid}&os=web&resolution=${timeCandleSpace}&from=${startTime * 1000}&to=${endTime * 1000}&limit=83`;

  const response = await fetch(apiUrl, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "https://gmgn.ai",
    },
    credentials: "include",
  });
  const data = await response.json();

  return data?.data?.list;
};

const getCurrentMC = async (tokenAddress) => {
  const now = new Date();
  const threeSecondsAgo = new Date(now.getTime() - 10000); // 3 seconds ago

  const startTime = Math.floor(threeSecondsAgo.getTime() / 1000); // Convert to Unix timestamp
  const endTime = Math.floor(now.getTime() / 1000); // Convert to Unix timestamp

  const timeCandleSpace = "1s";

  const limit = 30;

  const apiUrl = `https://gmgn.ai/api/v1/token_mcap_candles/${CHAIN}/${tokenAddress}?device_id=${gmgnCrendentials.deviceId}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&fp_did=${gmgnCrendentials.fpDid}&os=web&resolution=${timeCandleSpace}&from=${startTime * 1000}&to=${endTime * 1000}&limit=${limit}`;

  const response = await fetch(apiUrl, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "https://gmgn.ai",
    },
    credentials: "include",
  });
  const data = await response.json();

  if (data.data.list.length == 0) {
    return 0;
  } else {
    return data.data.list[data.data.list.length - 1].close / 1000;
  }
};

const getOneHourMCapCandles = async (tokenAddress) => {
  const token = tradedTokens.find((t) => t.address == tokenAddress);
  if (!token) return null;

  const activities = walletActivities.filter((act) => {
    if (act.token.address == tokenAddress) return act;
  });

  // Get first buy activity timestamp
  const firstBuyPoint = activities
    .sort((a, b) => a.timestamp - b.timestamp)
    .find((act) => act.event_type == "buy");
  if (!firstBuyPoint) {
    console.error("No buy activity found for token: ", tokenAddress);
    return null;
  }
  const startTime = firstBuyPoint.timestamp;
  // Calculate endTimestamp 1 hour later from startTimestamp
  const endTime = startTime + 3600; // 1 hour later
  const timeCandleSpace = "1s";

  const limit = 300;

  // Fetch API
  const apiUrl = `https://gmgn.ai/api/v1/token_mcap_candles/${CHAIN}/${tokenAddress}?device_id=${gmgnCrendentials.deviceId}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&fp_did=${gmgnCrendentials.fpDid}&os=web&resolution=${timeCandleSpace}&from=${
    startTime * 1000
  }&to=${endTime * 1000}&limit=${limit}`;

  const response = await fetch(apiUrl, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "https://gmgn.ai",
    },
    credentials: "include",
  });
  const data = await response.json();

  // If data.data.list length is more than 100, resend with teimCandleSpace 1m
  if (data?.data?.list?.length >= limit) {
    const timeCandleSpace = "1m";
    const apiUrl = `https://gmgn.ai/api/v1/token_mcap_candles/${CHAIN}/${tokenAddress}?device_id=${gmgnCrendentials.deviceId}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&fp_did=${gmgnCrendentials.fpDid}&os=web&resolution=${timeCandleSpace}&from=${
      startTime * 1000
    }&to=${endTime * 1000}&limit=${limit}`;
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "https://gmgn.ai",
      },
      credentials: "include",
    });
    const data = await response.json();
    return data?.data?.list;
  }

  return data?.data?.list;
};

const getMutilWindowTokenInfo = async (tokenAddress) => {
  // URL : https://gmgn.ai/api/v1/mutil_window_token_info
  // Method : Post
  // Body : {
  //   "addresses": [tokenAddress, tokenAddress]
  // }

  const apiUrl = `https://gmgn.ai/api/v1/mutil_window_token_info?device_id=${gmgnCrendentials.deviceId}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&fp_did=${gmgnCrendentials.fpDid}&os=web`;
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "https://gmgn.ai",
    },
    body: JSON.stringify({
      addresses: [tokenAddress],
      chain: CHAIN,
    }),
  });
  const data = await response.json();
  return data?.data[0];
};

const getMutilWindowTokenSecurityLaunchpad = async (tokenAddress) => {
  const apiUrl = `https://gmgn.ai/api/v1/mutil_window_token_security_launchpad/${CHAIN}/${tokenAddress}?device_id=${gmgnCrendentials.deviceId}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&fp_did=${gmgnCrendentials.fpDid}&os=web`;
  const response = await fetch(apiUrl);
  const data = await response.json();
  return data?.data;
};

const getWalletActivities = async (walletAddress) => {
  // https://gmgn.ai/vas/api/v1/wallet_activity/${CHAIN}?type=buy&type=sell&device_id=2c01f27f-71e5-4bdf-bbc1-38dc59e2c00c&client_id=gmgn_web_20250719-1294-7684664&from_app=gmgn&app_ver=20250719-1294-7684664&tz_name=Asia%2FTokyo&tz_offset=32400&app_lang=en-US&fp_did=2f576bfa9bd6ec2115d53d6fce16b813&os=web&wallet=2hWCkNpPPDN5kyTfLo4KKDZTg7cjAQNpf5phDu9spFon&limit=50
  let cursor = null,
    result = [];

  do {
    const apiUrl = `https://gmgn.ai/vas/api/v1/wallet_activity/${CHAIN}?type=buy&type=sell&device_id=${gmgnCrendentials.deviceId}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&fp_did=${gmgnCrendentials.fpDid}&os=web&wallet=${walletAddress}&limit=50&cursor=${cursor}`;
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "https://gmgn.ai",
      },
      credentials: "include",
    });
    const data = await response.json();
    result = [...result, ...data.data.activities];
    cursor = data.data.next;
  } while (cursor);

  return result;
};

const getWalletActivitiesByToken = async (walletAddress, tokenAddress) => {
  let cursor = null,
    result = [];

  walletAddress = CHAIN === "bsc" ? walletAddress.toLowerCase() : walletAddress;

  do {
    const apiUrl = `https://gmgn.ai/vas/api/v1/wallet_activity/${CHAIN}?type=buy&type=sell&device_id=${gmgnCrendentials.deviceId}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_Lang=${gmgnCrendentials.appLang}&fp_did=${gmgnCrendentials.fpDid}&os=web&wallet=${walletAddress}&token=${tokenAddress}&limit=100&cursor=${cursor || ""}`;
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "https://gmgn.ai",
      },
      credentials: "include",
    });
    const data = await response.json();
    result = [...result, ...data.data.activities];
    cursor = data.data.next;
  } while (cursor);

  console.log("result", walletAddress, tokenAddress, result);
  return result;
};

const updateUIForTokens = async (
  tokenAddress,
  token,
  activities,
  MCCandles,
  hMCCandles,
  launchpadInfo,
) => {
  const targetTrs = document.querySelectorAll("tr.g-table-row");
  const targetTr = Array.from(targetTrs).find((tr) =>
    tr.querySelector(`a[href*="${tokenAddress}"]`),
  );
  if (!targetTr) return;

  const link = targetTr.querySelector("a");

  const buyPoints = activities.filter((act) => {
    if (act.event_type == "buy") return act;
  });
  const sellPoints = activities.filter((act) => {
    if (act.event_type == "sell") return act;
  });

  const firstBuyPoint = buyPoints.sort((a, b) => a.timestamp - b.timestamp)[0];
  const lastSellPoint = sellPoints.sort((a, b) => b.timestamp - a.timestamp)[0];

  const isMigrated = token?.migrated_timestamp !== 0 ? true : false;
  const tokenCreatedAt = new Date(token.creation_timestamp * 1000);
  const tokenMigratedAt = isMigrated
    ? new Date(token?.migrated_timestamp * 1000)
    : null;
  const firstBuyAt = new Date(firstBuyPoint?.timestamp * 1000);
  if (firstBuyPoint) {
    targetTr.dataset.firstBuyDate = `${firstBuyAt.getMonth() + 1}/${firstBuyAt.getDate()}`;
  }
  const launchpadPlatform = launchpadInfo?.launchpad?.launchpad_platform;
  const migratedPlatform = isMigrated ? token.pool.exchange : null; // pump, ray_v4, meteora_amm, meteora_damm_v2

  const firstBuyMC =
    CHAIN === "sol"
      ? firstBuyPoint
        ? (firstBuyPoint?.token?.total_supply * firstBuyPoint?.price_usd) / 1000
        : null
      : firstBuyPoint
        ? (firstBuyPoint?.price_usd * token?.circulating_supply) / 1000
        : null;
  const firstBuyAmount =
    CHAIN === "sol"
      ? firstBuyPoint
        ? firstBuyPoint?.cost_usd /
          (firstBuyPoint?.gas_usd / firstBuyPoint?.gas_native)
        : 0
      : firstBuyPoint
        ? token?.pool?.quote_symbol === "USD1"
          ? firstBuyPoint?.quote_amount / BNB_PRICE
          : firstBuyPoint?.quote_amount
        : 0;

  const boughtTd = targetTr.querySelector("td:nth-child(8)");
  if (boughtTd) {
    // Change background color based on firstbuy amount
    if (firstBuyMC < 5) {
      boughtTd.style.setProperty("background-color", "#2D4E3BFF", "important");
    } else if (firstBuyMC < 10) {
      boughtTd.style.setProperty("background-color", "#323D37FF", "important");
    } else if (firstBuyMC < 30) {
      boughtTd.style.setProperty("background-color", "#313131", "important");
    }

    // Change color of buy amount based on first buy amount
    const buyAmountP = boughtTd.querySelector("div > p:nth-child(1)");
    const [lowThreshold, highThreshold] =
      CHAIN === "bsc" ? [0.05, 0.5] : [0.5, 5];

    if (buyAmountP) {
      if (firstBuyAmount < lowThreshold) {
        buyAmountP.style.setProperty("color", "#FF9EA8");
      } else if (firstBuyAmount > highThreshold) {
        buyAmountP.style.setProperty("color", "#A0EBAA");
      } else {
        buyAmountP.style.setProperty("color", "#d3d3d3ff");
      }
    }

    // Start Show First Buy Date
    if (firstBuyPoint) {
      const targetDiv = targetTr.querySelector("td:nth-child(8)>div");
      let customDiv = targetTr.querySelector(
        "td:nth-child(8)>div>div.custom-div",
      );
      if (!customDiv) {
        // Create the new div if it doesn't exist
        const newCustomDiv = document.createElement("div");
        newCustomDiv.className = "custom-div"; // Add a unique class to identify the div
        targetDiv.appendChild(newCustomDiv);

        const deltaTime =
          firstBuyAt.getTime() / 1000 - tokenCreatedAt.getTime() / 1000;
        const deltaTimeString = deltaTime
          ? `(${convertTimestampToTimeValue(deltaTime)})`
          : "";
        const textContent = `${convertDateToShow(
          new Date(firstBuyPoint.timestamp * 1000).toLocaleString(),
        )} ${deltaTimeString}`;

        let color = "#A0A0A0";
        if (isMigrated) {
          if (
            firstBuyPoint.timestamp <
            new Date(tokenMigratedAt).getTime() / 1000
          ) {
            color = "#A0EBAA";
          } else if (
            firstBuyPoint.timestamp >
            new Date(tokenMigratedAt).getTime() / 1000
          ) {
            color = "#FF9EA8";
          }
        }
        const newP = createNewPElement(textContent, "13px", color);
        newCustomDiv.appendChild(newP);

        // Show First Buy MC
        const nativeLabel = CHAIN === "bsc" ? "BNB" : "SOL";
        const newMCP = createNewPElement(
          `${convertMCtoString(firstBuyMC)} - ${parseFloat(firstBuyAmount).toFixed(2)} ${nativeLabel}`,
          "13px",
          "#D4D4D4FF",
        );
        newCustomDiv.appendChild(newMCP);
      }
    }
    // End Show First Buy Date
  }

  const sellTd = targetTr.querySelector("td:nth-child(9)");
  if (sellTd) {
    if (MCCandles && MCCandles.length > 0) {
      let ath_date = null;
      // Calculate ATH from Maccandles
      const ATH = (
        MCCandles?.reduce((max, candle) => {
          const high = parseFloat(candle.high);
          if (high > max) {
            ath_date = candle.time;
          }
          return high > max ? high : max;
        }, 0) / 1000
      ).toFixed(0);

      const duration = ath_date - firstBuyAt.getTime();
      const durationString = convertTimestampToTimeValue(duration / 1000);

      // Get FirstBuyMC from MCCandles. Sort by timestamp and select first item's open
      const pnl = ((ATH - firstBuyMC) / firstBuyMC) * 100;

      // Show Estimated PNL
      let color = "#A0A0A0";
      let backgroundColor = "#A0A0A055";
      // If PNL is over 100, green, over 50 yellow, under 50 red
      if (pnl > 100) {
        color = "#A0EBAA";
        backgroundColor = "#2D4E3BFF";
      } else if (pnl > 50) {
        color = "#F5FF9EFF";
        backgroundColor = "#F5FF9E55";
      } else {
        color = "#FF9EA8";
        backgroundColor = "#632727";
      }

      const newP = createNewPElement(
        `A PNL: ${pnl.toFixed(0)}% (${convertMCtoString(ATH)}) - ${durationString}`,
        "13px",
        color,
      );
      sellTd.appendChild(newP);

      // Change first td's background color as color
      const firstTd = targetTr.querySelector("td:nth-child(1)");
      if (firstTd) {
        firstTd.style.setProperty(
          "background-color",
          backgroundColor,
          "important",
        );
      }
    }

    if (hMCCandles && hMCCandles.length > 0) {
      let hATH_date = null;
      // Calculate ATH from Maccandles
      const ATH = (
        hMCCandles?.reduce((max, candle) => {
          const high = parseFloat(candle.high);
          if (high > max) {
            hATH_date = candle.time;
          }
          return high > max ? high : max;
        }, 0) / 1000
      ).toFixed(0);

      const duration = hATH_date - firstBuyAt.getTime();
      const durationString = convertTimestampToTimeValue(duration / 1000);

      // Get FirstBuyMC from MCCandles. Sort by timestamp and select first item's open
      const pnl = ((ATH - firstBuyMC) / firstBuyMC) * 100;

      // Show Estimated PNL
      let color = "#A0A0A0";
      let backgroundColor = "#A0A0A055";
      // If PNL is over 100, green, over 50 yellow, under 50 red
      if (pnl > 100) {
        color = "#A0EBAA";
        backgroundColor = "#2D4E3BFF";
      } else if (pnl > 50) {
        color = "#F5FF9EFF";
        backgroundColor = "#F5FF9E55";
      } else {
        color = "#FF9EA8";
        backgroundColor = "#632727";
      }
      const newP = createNewPElement(
        `H PNL: ${pnl.toFixed(0)}% (${convertMCtoString(ATH)}) - ${durationString}`,
        "13px",
        color,
      );
      sellTd.appendChild(newP);

      // Change first td's background color as color
      const firstTd = targetTr.querySelector("td:nth-child(1)");
      if (firstTd) {
        firstTd.style.setProperty(
          "background-color",
          backgroundColor,
          "important",
        );
      }
    }
  }

  const targetDiv = targetTr.querySelector(
    "td:nth-child(1)>a>div:nth-child(2)>div:nth-child(2)>div>div:nth-child(1)",
  );

  const newCustomDiv = document.createElement("div");
  newCustomDiv.className = "custom-div"; // Add a unique class to identify the div
  targetDiv.appendChild(newCustomDiv);
  newCustomDiv.style.display = "flex";
  newCustomDiv.style.gap = "4px";
  newCustomDiv.style.alignItems = "center";

  // Show Platform icon
  if (launchpadPlatform) {
    let imgSrc = platforms.find((p) => p.value === launchpadPlatform)?.icon;
    if (imgSrc) {
      const newImg = createNewImgElement(imgSrc, "14px", "");
      if (isMigrated) {
        // Add border into launchpad icon
        const newDiv = document.createElement("div");
        newDiv.style.padding = "1px";
        newDiv.style.border = "2px solid transparent";
        newDiv.style.borderRadius = "3px";
        newDiv.style.border = "2px solid #A0EBAA";
        newDiv.appendChild(newImg);
        newCustomDiv.appendChild(newDiv);
      } else {
        newCustomDiv.appendChild(newImg);
      }
    }
  }
  // End Show Platform icon

  // Check if target is token sniper
  if (firstBuyPoint && tokenCreatedAt) {
    const deltaTime = firstBuyPoint.timestamp - tokenCreatedAt.getTime() / 1000;

    if (deltaTime < 3) {
      // Add Sniper Icon
      const imgSrc = "https://mevx.io/images/wallet-type/sniper-icon.svg";
      const newImg = createNewImgElement(imgSrc, "13px", "Sniper");
      newCustomDiv.appendChild(newImg);
    }
  }
  // Check if target is token deployer of token

  // Check if token is token deployer
  const isDevToken = devTokens?.some(
    (devToken) => devToken.token_address === tokenAddress,
  );
  if (isDevToken) {
    // Add Deployer Icon
    const imgSrc =
      "https://statics.solscan.io/solscan-img/token_creator_icon.svg";
    const newImg = createNewImgElement(imgSrc, "13px", "Dev Token");
    newCustomDiv.appendChild(newImg);
  }

  // if token address is in black token, set tokenname text as red
  if (blacklistTokens.includes(tokenAddress)) {
    // Add my extension folder /images/block.png
    const blockIcon = document.createElement("img");
    blockIcon.src = chrome.runtime.getURL("images/block.png");
    blockIcon.style.width = "13px";
    blockIcon.style.height = "13px";
    blockIcon.style.objectFit = "contain";
    newCustomDiv.appendChild(blockIcon);
  }

  // Show Created At Time
  const targetDiv1 = targetTr.querySelector(
    "td:nth-child(1)>a>div:nth-child(2)>div:nth-child(2)>div",
  );

  // Create the new div if it doesn't exist
  const newCustomDiv1 = document.createElement("div");
  newCustomDiv1.className = "custom-div"; // Add a unique class to identify the div
  targetDiv1.appendChild(newCustomDiv1);

  if (tokenCreatedAt) {
    const text = `C: ${convertDateToShow(tokenCreatedAt)}`;
    const newP = createNewPElement(text, "11px", "#D6D6D6FF");
    newCustomDiv1.appendChild(newP);
  }
  // ---------  End Show Created At Time ---------

  // ---------  Show Migrated At Time ---------
  if (isMigrated && tokenMigratedAt) {
    const deltaTime = convertTimestampToTimeValue(
      (new Date(tokenMigratedAt).getTime() -
        new Date(tokenCreatedAt).getTime()) /
        1000,
    );
    const text = `M: ${convertDateToShow(tokenMigratedAt)} ${deltaTime ? `(${deltaTime})` : ""}`;
    const newP = createNewPElement(text, "11px", "#D6D6D6FF");
    newCustomDiv1.appendChild(newP);
  }

  // ***************  Show Target Address  ***************
  if (makerAddress === myWallet) {
    const targetInfo = await getTargetInfoForOneTrade(tokenAddress);
    if (targetInfo) {
      // Add a new hyperlink with targetaddress of targetifno
      const newLink = document.createElement("a");
      newLink.href = `https://gmgn.ai/${CHAIN}/address/${targetInfo.targetAddress}`;
      newLink.target = "_blank";
      // Show only 4 letter of first and last of targetaddress
      newLink.textContent =
        CHAIN === "bsc"
          ? `${targetInfo.targetAddress.slice(2, 6)}`
          : `${targetInfo.targetAddress.slice(0, 4)}`;
      newCustomDiv1.appendChild(newLink);
    }
  }
  // ***************  End Show Target Address  ***************

  if (firstBuyPoint && lastSellPoint) {
    const holdingDurationTd = targetTr.querySelector("td:nth-child(7)");
    const holdingDuration = calculateAvarageDuration(buyPoints, sellPoints);

    if (holdingDuration < 10) {
      holdingDurationTd.style.setProperty(
        "background-color",
        "#632727FF",
        "important",
      );
    } else if (holdingDuration < 30) {
      holdingDurationTd.style.setProperty(
        "background-color",
        "#504E28FF",
        "important",
      );
    }
  } else {
    console.log("Insufficient data to calculate holding duration.");
  }

  // Update Hyper Link with maker address
  if (!link.href.includes("maker=")) {
    if (link.href.includes("?")) {
      link.href += `&maker=${makerAddress} `;
    } else {
      link.href += `?maker=${makerAddress} `;
    }
  }
};

const checkTableTokens = async (row) => {
  try {
    const firstCell = row.querySelector("td");
    if (firstCell) {
      const aTag = firstCell.querySelector("a");
      if (aTag) {
        const curHref = aTag.href;
        aTag.href = curHref + "?maker=" + makerAddress;

        const tokenAddress = curHref.split("/").pop().split("?")[0];

        const tokenInfo = await getMutilWindowTokenInfo(tokenAddress);
        tradedTokens.push(tokenInfo);

        const activities = await getWalletActivitiesByToken(
          makerAddress,
          tokenAddress,
        );
        walletActivities.push(...activities);

        const launchpadInfo =
          await getMutilWindowTokenSecurityLaunchpad(tokenAddress);
        launchpadInfos.push(launchpadInfo);

        const MCCandles = await getMCapCandles(tokenAddress);
        const hMCCandles = await getOneHourMCapCandles(tokenAddress);

        await updateUIForTokens(
          tokenAddress,
          tokenInfo,
          activities,
          MCCandles,
          hMCCandles,
          launchpadInfo,
        );
      }
    }
  } catch (error) {
    console.error("Error:", error);
  }
};

// Function to observe table changes
function observeTable(table) {
  if (!table) return;

  setInterval(() => {
    const existingRows = Array.from(table.querySelectorAll("tbody tr")).slice(
      checkedCount,
    );
    existingRows.forEach((row, index) => {
      setTimeout(() => {
        checkTableTokens(row);
      }, index * 700); // 100ms delay between each iteration
    });
    checkedCount += existingRows.length;
  }, 500);
}

const showFilterModal = () => {
  if (window.location.href.startsWith(`https://gmgn.ai/${CHAIN}/address`)) {
    filterModal.style.display = "block";
    // Load saved filter values when modal is opened
    loadFilterValues();
  }
};

/**
 * Creates and draws the settings/filter modal, including platform checkboxes and close handler.
 * Appends the modal to document.body and returns the modal element.
 */
function drawFilterModal() {
  // Render Platforms image-only UI (used by drawModal)
  function renderPlatformCheckboxes() {
    const container = document.getElementById("platforms-container");
    if (!container) return;

    container.innerHTML = "";
    container.style.textAlign = "left";

    const launchpads = platforms.filter((p) => p.kind === "launchpad");
    const dexs = platforms.filter((p) => p.kind === "dex");

    // Create image-only selectable item
    const createSelectableImage = (id, value, kind, iconSrc, title) => {
      const imgWrapper = document.createElement("div");
      imgWrapper.className = "platform-image-wrapper";
      imgWrapper.dataset.platformId = id;
      imgWrapper.dataset.platformValue = value;
      imgWrapper.dataset.platformKind = kind;
      imgWrapper.style.display = "inline-block";
      imgWrapper.style.cursor = "pointer";
      imgWrapper.style.padding = "4px";
      imgWrapper.style.borderRadius = "4px";
      imgWrapper.style.transition = "all 0.2s";

      const img = document.createElement("img");
      img.src = iconSrc;
      img.style.width = "14px";
      img.style.height = "14px";
      img.style.objectFit = "contain";
      img.style.display = "block";
      img.title = title || value;

      imgWrapper.appendChild(img);
      return imgWrapper;
    };

    // Create group header with checkbox and collapse icon
    const createGroupHeader = (label, checkboxId, collapseId) => {
      const header = document.createElement("div");
      header.style.marginTop = "6px";
      header.style.marginBottom = "6px";
      header.style.display = "flex";
      header.style.alignItems = "center";
      header.style.justifyContent = "space-between";
      header.style.width = "100%";

      // Left side: checkbox and label
      const leftGroup = document.createElement("div");
      leftGroup.style.display = "flex";
      leftGroup.style.alignItems = "center";
      leftGroup.style.gap = "8px";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.id = checkboxId;
      checkbox.style.width = "16px";
      checkbox.style.height = "16px";
      checkbox.style.cursor = "pointer";

      const labelSpan = document.createElement("span");
      labelSpan.textContent = label;
      labelSpan.style.fontSize = "12px";

      leftGroup.appendChild(checkbox);
      leftGroup.appendChild(labelSpan);

      // Right side: collapse icon
      const collapseIcon = document.createElement("span");
      collapseIcon.id = collapseId;
      collapseIcon.style.cursor = "pointer";
      collapseIcon.style.fontSize = "12px";
      collapseIcon.style.userSelect = "none";
      collapseIcon.innerHTML = "►";
      collapseIcon.dataset.collapsed = "true";

      header.appendChild(leftGroup);
      header.appendChild(collapseIcon);
      return header;
    };

    // Launchpads group header
    const lpHeader = createGroupHeader(
      "All LaunchPads",
      "platform-all-launchpads",
      "lp-collapse-icon",
    );
    container.appendChild(lpHeader);

    // Launchpads children grid
    const lpGrid = document.createElement("div");
    lpGrid.id = "launchpads-grid";
    lpGrid.style.display = "flex";
    lpGrid.style.flexWrap = "wrap";
    lpGrid.style.gap = "8px";
    lpGrid.style.marginLeft = "14px";
    lpGrid.style.marginTop = "4px";
    launchpads.forEach((lp) => {
      const imgWrapper = createSelectableImage(
        `platform-launchpad-${lp.value}`,
        lp.value,
        "launchpad",
        lp.icon,
        lp.label,
      );
      lpGrid.appendChild(imgWrapper);
    });
    container.appendChild(lpGrid);

    // Add collapse/expand functionality for launchpads
    const lpCollapseIcon = document.getElementById("lp-collapse-icon");
    if (lpCollapseIcon) {
      // Start with collapsed (hide grid)
      lpCollapseIcon.dataset.collapsed = "true";
      lpCollapseIcon.innerHTML = "►";
      lpGrid.style.display = "none";

      lpCollapseIcon.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isCollapsed = lpCollapseIcon.dataset.collapsed === "true";
        lpCollapseIcon.dataset.collapsed = !isCollapsed;
        lpCollapseIcon.innerHTML = isCollapsed ? "▼" : "►";
        lpGrid.style.display = isCollapsed ? "flex" : "none";
      });
    }

    // DEX group header
    const dxHeader = createGroupHeader(
      "All Dexs",
      "platform-all-dex",
      "dx-collapse-icon",
    );
    container.appendChild(dxHeader);

    // DEX children grid
    const dxGrid = document.createElement("div");
    dxGrid.id = "dex-grid";
    dxGrid.style.display = "flex";
    dxGrid.style.flexWrap = "wrap";
    dxGrid.style.gap = "8px";
    dxGrid.style.marginLeft = "14px";
    dxGrid.style.marginTop = "4px";
    dexs.forEach((dx) => {
      const imgWrapper = createSelectableImage(
        `platform-dex-${dx.value}`,
        dx.value,
        "dex",
        dx.icon,
        dx.label,
      );
      dxGrid.appendChild(imgWrapper);
    });
    container.appendChild(dxGrid);

    // Add collapse/expand functionality for DEX
    const dxCollapseIcon = document.getElementById("dx-collapse-icon");
    if (dxCollapseIcon) {
      // Start with collapsed (hide grid)
      dxCollapseIcon.dataset.collapsed = "true";
      dxCollapseIcon.innerHTML = "►";
      dxGrid.style.display = "none";

      dxCollapseIcon.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isCollapsed = dxCollapseIcon.dataset.collapsed === "true";
        dxCollapseIcon.dataset.collapsed = !isCollapsed;
        dxCollapseIcon.innerHTML = isCollapsed ? "▼" : "►";
        dxGrid.style.display = isCollapsed ? "flex" : "none";
      });
    }

    // Event handler for "All LaunchPads" checkbox
    const allLaunchpadsCheckbox = document.getElementById(
      "platform-all-launchpads",
    );
    if (allLaunchpadsCheckbox) {
      allLaunchpadsCheckbox.addEventListener("change", (e) => {
        const checked = e.target.checked;
        const launchpadWrappers = lpGrid.querySelectorAll(
          ".platform-image-wrapper",
        );
        launchpadWrappers.forEach((wrapper) => {
          if (checked) {
            wrapper.classList.add("platform-selected");
          } else {
            wrapper.classList.remove("platform-selected");
          }
          // Sync with corresponding DEX if it exists
          const platformValue = wrapper.dataset.platformValue;
          const correspondingDexWrapper = dxGrid.querySelector(
            `.platform-image-wrapper[data-platform-value="${platformValue}"]`,
          );
          if (correspondingDexWrapper) {
            if (checked) {
              correspondingDexWrapper.classList.add("platform-selected");
            } else {
              correspondingDexWrapper.classList.remove("platform-selected");
            }
          }
        });
      });
    }

    // Event handler for "All Dexs" checkbox
    const allDexCheckbox = document.getElementById("platform-all-dex");
    if (allDexCheckbox) {
      allDexCheckbox.addEventListener("change", (e) => {
        const checked = e.target.checked;
        const dexWrappers = dxGrid.querySelectorAll(".platform-image-wrapper");
        dexWrappers.forEach((wrapper) => {
          if (checked) {
            wrapper.classList.add("platform-selected");
          } else {
            wrapper.classList.remove("platform-selected");
          }
          // Sync with corresponding Launchpad if it exists
          const platformValue = wrapper.dataset.platformValue;
          const correspondingLpWrapper = lpGrid.querySelector(
            `.platform-image-wrapper[data-platform-value="${platformValue}"]`,
          );
          if (correspondingLpWrapper) {
            if (checked) {
              correspondingLpWrapper.classList.add("platform-selected");
            } else {
              correspondingLpWrapper.classList.remove("platform-selected");
            }
          }
        });
      });
    }

    // Event delegation for click to toggle selection
    container.addEventListener("click", (e) => {
      const imgWrapper = e.target.closest(".platform-image-wrapper");
      if (!imgWrapper) return;

      const isSelected = imgWrapper.classList.contains("platform-selected");
      const platformValue = imgWrapper.dataset.platformValue;
      const platformKind = imgWrapper.dataset.platformKind;

      // Toggle selection
      if (isSelected) {
        imgWrapper.classList.remove("platform-selected");
      } else {
        imgWrapper.classList.add("platform-selected");
      }

      // Sync with corresponding platform if it exists
      const allWrappers = container.querySelectorAll(".platform-image-wrapper");
      allWrappers.forEach((wrapper) => {
        if (
          wrapper.dataset.platformValue === platformValue &&
          wrapper !== imgWrapper
        ) {
          if (isSelected) {
            wrapper.classList.remove("platform-selected");
          } else {
            wrapper.classList.add("platform-selected");
          }
        }
      });

      // Update "All" checkbox states
      if (platformKind === "launchpad") {
        const launchpadWrappers = lpGrid.querySelectorAll(
          ".platform-image-wrapper",
        );
        const allSelected = Array.from(launchpadWrappers).every((wrapper) =>
          wrapper.classList.contains("platform-selected"),
        );
        if (allLaunchpadsCheckbox) {
          allLaunchpadsCheckbox.checked = allSelected;
        }
      } else if (platformKind === "dex") {
        const dexWrappers = dxGrid.querySelectorAll(".platform-image-wrapper");
        const allSelected = Array.from(dexWrappers).every((wrapper) =>
          wrapper.classList.contains("platform-selected"),
        );
        if (allDexCheckbox) {
          allDexCheckbox.checked = allSelected;
        }
      }
    });
  }

  function addDoublePressHandler() {
    let lastKeyPressTime = 0; // To store the time of the last key press
    let lastCtrlCPressTime = 0; // For Ctrl+Double-C (copy ATH)
    const doublePressDelay = 300; // Time in milliseconds to consider it a double press

    document.addEventListener("keydown", function (event) {
      // Ctrl+Double-C: copy ATH to clipboard
      if ((event.key === "c" || event.key === "C") && event.ctrlKey) {
        const currentTime = new Date().getTime();
        if (currentTime - lastCtrlCPressTime <= doublePressDelay) {
          if (
            window.location.href.startsWith(`https://gmgn.ai/${CHAIN}/address`)
          ) {
            event.preventDefault();
            copyFilteredTokensWithHATH();
          }
        }
        lastCtrlCPressTime = currentTime;
      }

      // Check if the pressed key is 'B'
      if (event.key === "b" || event.key === "B") {
        const currentTime = new Date().getTime(); // Get the current time

        // Check if the difference between the current press and the last press is within the double press delay
        if (currentTime - lastKeyPressTime <= doublePressDelay) {
          // Add your logic here for the double press
          if (
            window.location.href.startsWith(`https://gmgn.ai/${CHAIN}/address`)
          ) {
            if (filterModal.style.display == "block") {
              filterModal.style.display = "none";
            } else {
              showFilterModal();
            }
          }
        }

        // Update the last key press time
        lastKeyPressTime = currentTime;
      }
    });
  }

  function renderLogoIcon() {
    const logoIcon = document.createElement("img");
    logoIcon.src = chrome.runtime.getURL("images/icon.png"); // Path to your logo
    logoIcon.alt = "Logo";
    logoIcon.style.display = "block";
    logoIcon.style.position = "fixed";
    logoIcon.style.bottom = "40px";
    logoIcon.style.right = "40px";
    logoIcon.style.width = "50px";
    logoIcon.style.height = "50px";
    logoIcon.style.cursor = "pointer";
    logoIcon.style.zIndex = "1000";

    // Append the logo icon to the body
    document.body.appendChild(logoIcon);
    logoIcon.addEventListener("click", showFilterModal);
  }

  function renderFilterModal() {
    const modalEl = document.createElement("div");
    modalEl.id = "settings-modal";
    modalEl.innerHTML = `
        <div class="modal-content">
          <button class="close-modal-btn" title="Close Modal">
              &times;
              </button>
            <h2>Filter</h2>
            <div class="input-group" style="margin-top: 5px;">
                <div style="width: 75px;" >
                    <label class="input-group-label">MC:</label>
                </div>
                <div style="display: flex; justify-content: start; align-items: center; gap: 5px; width: 100%;">
                  <input type="number" id="min-price" placeholder="Min MC">
                  <input type="number" id="max-price" placeholder="Max MC">
                </div>
            </div>
            <div class="input-group">
                <div style="width: 75px;" >
                  <label class="input-group-label">Trigger Buy:</label>
                </div>
                <div style="display: flex; justify-content: start; align-items: center; gap: 5px; width: 100%;">
                  <input type="number" id="min-trigger-buy" placeholder="Min Trigger Buy">
                  <input type="number" id="max-trigger-buy" placeholder="Max Trigger Buy">
                </div>
            </div>
            <div class="input-group">
                <div style="width: 75px;" >
                  <label class="input-group-label">Token Age:</label>
                </div>
                <div style="display: flex; justify-content: start; align-items: center; gap: 5px; width: 100%;">
                  <input type="text" id="min-token-age" placeholder="Min Token Age">
                  <input type="text" id="max-token-age" placeholder="Max Token Age">
                </div>
            </div>
            <div class="input-group" style="justify-content: start;" >
                <div style="width: 75px;" >
                    <label class="input-group-label">Platforms:</label>
                </div>
                <div id="platforms-container" style="width: 100%;"></div>
            </div>
            <div class="input-group" style="justify-content: start;">
                <div style="width: 75px;" >
                    <label class="input-group-label">Dev Tokens:</label>
                </div>
                <div style="display: flex; justify-content: start; align-items: center; width: 100%;">
                  <input type="checkbox" id="show-dev-tokens" style="width: 16px; height: 16px; margin-top: 2px; cursor: pointer;">
                </div>
            </div>
            <div class="input-group" style="justify-content: start; margin-top: 5px;">
                <div style="width: 75px;" >
                    <label class="input-group-label">Display:</label>
                </div>
                <div style="display: flex; justify-content: start; align-items: center; width: 100%;">
                  <input type="checkbox" id="show-only-filtered-trade" style="width: 16px; height: 16px; margin-top: 2px; cursor: pointer;" checked title="When unchecked, filtered-out rows stay visible with lower opacity">
                  <label for="show-only-filtered-trade" style="margin-left: 6px; cursor: pointer; white-space: nowrap;">Show only filtered trade</label>
                </div>
            </div>
            <div class="filter-btn-section">
              <div style="display: flex; gap: 4px;" class="action-btn-section" >
                <button class="action-btn" id="copy-ath-btn" title="Copy ATH">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M3 12l2 2 4-4 6 6 4-4 2 2M3 6h18M3 18h18" />
                  </svg>
                </button>
                <button class="action-btn" id="copy-setting-btn" title="Copy Settings">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1 1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                  </svg>
                </button>
                <button class="action-btn" id="open-config-btn" title="Open Config">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <line x1="10" y1="14" x2="21" y2="3"></line>
                  </svg>
                </button>
                <button class="action-btn" id="delete-target-btn" title="Delete Target" style="color: #dc3545;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    <line x1="10" y1="11" x2="10" y2="17"></line>
                    <line x1="14" y1="11" x2="14" y2="17"></line>
                  </svg>
                </button>
              </div>
              <div style="display: flex; gap: 10px;">
                <button class="action-btn" id="clear-btn" title="Clear Setting">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="23 4 23 10 17 10"></polyline>
                    <polyline points="1 20 1 14 7 14"></polyline>
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                  </svg>
                </button>
                <button id="filter-button" class="action-btn">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
                  </svg>
                  Filter
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

    return modalEl;
  }

  filterModal = renderFilterModal();
  document.body.appendChild(filterModal);
  makeDraggable(filterModal);
  renderPlatformCheckboxes();

  addDoublePressHandler();
  renderLogoIcon();

  // ------------ Event Listeners for Filter Modal ------------
  // Add event listener to the filter button
  filterModal.querySelector("#filter-button").addEventListener("click", () => {
    if (filterTrades()) {
      filterModal.style.display = "none";
    }
  });

  // Add event listener to the clear button
  filterModal.querySelector("#clear-btn").addEventListener("click", () => {
    clearFilterValues();
  });

  const closeBtn = filterModal.querySelector(".close-modal-btn");
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      filterModal.style.display = "none";
    });
  }

  // Add event listener to the copy-ath-btn button
  const copyAthBtn = filterModal.querySelector("#copy-ath-btn");
  if (copyAthBtn) {
    copyAthBtn.addEventListener("click", () => {
      copyFilteredTokensWithHATH();
    });
  }

  // Add event listener to the copy-setting-btn button
  const copySettingBtn = filterModal.querySelector("#copy-setting-btn");
  if (copySettingBtn) {
    copySettingBtn.addEventListener("click", () => {
      copySettings();
    });
  }

  // Add event listener to the open-config-btn button
  const openConfigBtn = filterModal.querySelector("#open-config-btn");
  if (openConfigBtn) {
    openConfigBtn.addEventListener("click", () => {
      openConfig();
    });
  }

  // Add event listener to the delete-target-btn button
  const deleteTargetBtn = filterModal.querySelector("#delete-target-btn");
  if (deleteTargetBtn) {
    deleteTargetBtn.addEventListener("click", () => {
      deleteTarget();
    });
  }

  // Add event listener for the Enter key within the modal
  filterModal
    .querySelector("div.modal-content")
    .addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault(); // Prevent default form submission behavior
        filterTrades();
      }
    });
}

// Make the modal draggable
function makeDraggable(element) {
  let isDragging = false;
  let offsetX, offsetY;

  element.addEventListener("mousedown", (e) => {
    isDragging = true;
    offsetX = e.clientX - element.offsetLeft;
    offsetY = e.clientY - element.offsetTop;
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  });

  function onMouseMove(e) {
    if (isDragging) {
      element.style.left = `${e.clientX - offsetX}px`;
      element.style.top = `${e.clientY - offsetY}px`;
    }
  }

  function onMouseUp() {
    isDragging = false;
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
  }
}

const filterTrades = () => {
  console.log("filterTrades");
  const showDevToken = document.getElementById("show-dev-tokens").checked;
  const showOnlyFilteredTrade =
    document.getElementById("show-only-filtered-trade")?.checked ?? true;
  const minPrice = document.getElementById("min-price").value;
  const maxPrice = document.getElementById("max-price").value;
  const minTriggerBuy = document.getElementById("min-trigger-buy").value;
  const maxTriggerBuy = document.getElementById("max-trigger-buy").value;
  // Platforms selection - get from image wrappers and "All" checkboxes
  const platformAllLaunchpadsChecked =
    document.getElementById("platform-all-launchpads")?.checked || false;
  const platformAllDexChecked =
    document.getElementById("platform-all-dex")?.checked || false;
  const selectedLaunchpads = Array.from(
    document.querySelectorAll(
      '#platforms-container .platform-image-wrapper[data-platform-kind="launchpad"].platform-selected',
    ),
  ).map((wrapper) => wrapper.dataset.platformValue);
  const selectedDexs = Array.from(
    document.querySelectorAll(
      '#platforms-container .platform-image-wrapper[data-platform-kind="dex"].platform-selected',
    ),
  ).map((wrapper) => wrapper.dataset.platformValue);
  const minTokenAge = document.getElementById("min-token-age").value;
  const maxTokenAge = document.getElementById("max-token-age").value;

  // Save filter values to localStorage
  saveFilterValues();

  const tokenList = document.querySelectorAll("tr.g-table-row");
  console.log("tokenList", tokenList);

  const setFilteredOut = (el) => {
    if (showOnlyFilteredTrade) {
      el.style.setProperty("display", "none");
    } else {
      el.style.removeProperty("display");
      el.style.setProperty("opacity", FILTERED_OUT_OPACITY);
    }
  };

  tokenList.forEach(async (list) => {
    list.style.removeProperty("display");
    list.style.removeProperty("opacity");
    list.dataset.filtered = "false";

    const link = list.querySelector("td:nth-child(1)>a");
    if (link) {
      // Parse the URL to get the token address
      const url = new URL(link.href);
      const pathSegments = url.pathname.split("/");
      const tokenAddress = pathSegments[pathSegments.length - 1];
      const token = tradedTokens.find((t) => t.address == tokenAddress);
      const launchpadInfo = launchpadInfos.find(
        (info) => info.address == tokenAddress,
      );
      const launchpadPlatform = launchpadInfo?.launchpad?.launchpad_platform;

      const isMigrated = token?.migrated_timestamp != 0 ? true : false;
      const tokenCreatedAt = new Date(token?.creation_timestamp * 1000);
      const tokenMigratedAt = isMigrated
        ? new Date(token?.migrated_timestamp * 1000)
        : null;

      // Check if token is dev token
      if (
        !showDevToken &&
        devTokens.find((t) => t.token_address == tokenAddress)
      ) {
        setFilteredOut(list);
        return false;
      }

      // Check buy points
      const buyPoints = walletActivities.filter((act) => {
        if (act.event_type == "buy" && tokenAddress == act.token.address)
          return act;
      });
      const sellPoints = walletActivities.filter((act) => {
        if (act.event_type == "sell" && tokenAddress == act.token.address)
          return act;
      });

      const firstBuyPoint = buyPoints.sort(
        (a, b) => a.timestamp - b.timestamp,
      )[0];
      const lastSellPoint = sellPoints.sort(
        (a, b) => b.timestamp - a.timestamp,
      )[0];

      const getTxQuoteToken = (tx) =>
        CHAIN === "sol" ? tx?.quote_token?.token_address : tx?.token_address;
      const totalBuyAmount = parseFloat(
        buyPoints.reduce((sum, transaction) => {
          if (!excludeTokens.includes(getTxQuoteToken(transaction)))
            return parseFloat(sum) + parseFloat(transaction.quote_amount);
        }, 0),
      );
      const totalSellAmount = parseFloat(
        sellPoints.reduce((sum, transaction) => {
          if (!excludeTokens.includes(getTxQuoteToken(transaction)))
            return parseFloat(sum) + parseFloat(transaction.quote_amount);
        }, 0),
      );

      const firstBuyAmountFilter =
        CHAIN === "sol"
          ? firstBuyPoint
            ? firstBuyPoint?.cost_usd /
              (firstBuyPoint?.gas_usd / firstBuyPoint?.gas_native)
            : 0
          : firstBuyPoint
            ? token?.pool?.quote_symbol === "USD1"
              ? firstBuyPoint?.quote_amount / BNB_PRICE
              : firstBuyPoint?.quote_amount
            : 0;

      const tradedTimestamp = firstBuyPoint?.timestamp;
      if (!tradedTimestamp) {
        setFilteredOut(list);
        return false;
      }

      if (firstBuyPoint) {
        const firstBuyMCFilter =
          CHAIN === "sol"
            ? (firstBuyPoint?.token?.total_supply * firstBuyPoint?.price_usd) /
              1000
            : (firstBuyPoint?.price_usd * token?.circulating_supply) / 1000;

        // Check MC Filter
        if (minPrice && firstBuyMCFilter < minPrice) {
          setFilteredOut(list);
          return false;
        }
        if (maxPrice && firstBuyMCFilter > maxPrice) {
          setFilteredOut(list);
          return false;
        }

        // Check Trigger Buy
        if (minTriggerBuy && parseFloat(firstBuyAmountFilter) < minTriggerBuy) {
          setFilteredOut(list);
          return false;
        }

        if (maxTriggerBuy && parseFloat(firstBuyAmountFilter) > maxTriggerBuy) {
          setFilteredOut(list);
          return false;
        }

        const firstBuyAt = new Date(firstBuyPoint.timestamp * 1000);
        const deltaTimestamp =
          (firstBuyAt.getTime() - tokenCreatedAt.getTime()) / 1000;

        if (tokenCreatedAt && firstBuyAt) {
          const minTokenAgeTimestamp = convertTimeValueToTimestamp(minTokenAge);
          const maxTokenAgeTimestamp = convertTimeValueToTimestamp(maxTokenAge);

          if (minTokenAge && deltaTimestamp < minTokenAgeTimestamp) {
            setFilteredOut(list);
            return false;
          } else if (maxTokenAge && deltaTimestamp > maxTokenAgeTimestamp) {
            setFilteredOut(list);
            return false;
          }
        }
        // End Check Token Age Filter
      } else {
        setFilteredOut(list);
        return false;
      }

      // Filter Platform via checkboxes
      {
        // If first buy date is before than migrated at, set as migrated
        const isBoughtBeforeMigration = tokenMigratedAt
          ? new Date(firstBuyPoint.timestamp * 1000) < tokenMigratedAt
          : true;

        const anySpecificSelected =
          platformAllLaunchpadsChecked ||
          platformAllDexChecked ||
          selectedLaunchpads.length > 0 ||
          selectedDexs.length > 0;

        if (anySpecificSelected) {
          // Check if token passes either launchpad OR DEX criteria (OR condition)
          let passesLaunchpad = false;
          let passesDex = false;

          // Launchpads filter
          if (platformAllLaunchpadsChecked || selectedLaunchpads.length > 0) {
            // Only consider launchpad side (pre-migration)
            if (isBoughtBeforeMigration) {
              if (platformAllLaunchpadsChecked) {
                // Must have some launchpad
                passesLaunchpad = !!launchpadPlatform;
              } else if (selectedLaunchpads.length > 0) {
                passesLaunchpad =
                  !!launchpadPlatform &&
                  selectedLaunchpads.includes(launchpadPlatform);
              }
            }
          }

          // DEX filter
          if (platformAllDexChecked || selectedDexs.length > 0) {
            // Only consider post-migration side
            if (!isBoughtBeforeMigration) {
              if (platformAllDexChecked) {
                // Any dex is fine if migrated
                passesDex = true;
              } else if (selectedDexs.length > 0) {
                const migratedPlatform = token.pool.exchange;
                passesDex =
                  !!migratedPlatform && selectedDexs.includes(migratedPlatform);
              }
            }
          }

          // Token must pass either launchpad OR DEX criteria
          if (!passesLaunchpad && !passesDex) {
            setFilteredOut(list);
            return false;
          }
        }
      }
    }
    list.dataset.filtered = "true";
  });
};

// Rows that passed the filter (for copy/open). When "Show only filtered" is off, uses data-filtered.
const getFilteredInRows = () => {
  const byData = document.querySelectorAll(
    'tr.g-table-row[data-filtered="true"]',
  );
  if (byData.length > 0) return byData;
  return document.querySelectorAll(
    'tr.g-table-row:not([style*="display: none"])',
  );
};

const copyFilteredTokensWithHATH = async () => {
  const tokenList = getFilteredInRows();
  const filteredTokens = [];

  await Promise.all(
    Array.from(tokenList)
      .slice(0, 5) // Limit to maximum 10 tokens
      .map(async (list) => {
        // Check if token has H-ATH data by looking for "H PNL" text in the sell   column (9th column)
        const sellTd = list.querySelector("td:nth-child(9)");
        const link = list.querySelector("td:nth-child(1)>a");
        if (!sellTd || !link) return;
        const tokenAddress = link.href.split("?")[0].split("/").pop();

        let aPNL = null;
        let hPNL = null;
        let aATH = "";
        let hATH = "";
        let aDuration = "";
        let hDuration = "";

        // Extract token name from link or tradedTokens
        const tokenName = link.querySelector(
          "div:nth-child(2) > div:nth-child(2) > div > div:nth-child(1) > div",
        ).textContent;

        // Use data already in Sell TD (A PNL / H PNL lines) — no Mcandles API call
        if (
          sellTd &&
          (sellTd.textContent.includes("H PNL") ||
            sellTd.textContent.includes("A PNL"))
        ) {
          const paragraphs = sellTd.querySelectorAll("p");
          for (const p of paragraphs) {
            if (p.textContent.includes("H PNL")) {
              const pnlMatch = p.textContent.match(/H PNL:\s*([\d.]+)%/);
              if (pnlMatch && pnlMatch[1]) {
                hPNL = parseFloat(pnlMatch[1]);
              }
              const athMatch = p.textContent.match(/H PNL:.*?\(([^)]+)\)/);
              if (athMatch && athMatch[1]) {
                hATH = athMatch[1].trim();
              }
              // Extract duration, e.g. "H PNL: 643% (187K) - 45m 11s" -> "45m 11s"
              const durationMatch = p.textContent.match(/ -\s*([\d\w\s]+)$/);
              if (durationMatch && durationMatch[1]) {
                hDuration = durationMatch[1].trim();
              }
            } else if (p.textContent.includes("A PNL")) {
              const pnlMatch = p.textContent.match(/A PNL:\s*([\d.]+)%/);
              if (pnlMatch && pnlMatch[1]) {
                aPNL = parseFloat(pnlMatch[1]);
              }
              const athMatch = p.textContent.match(/A PNL:.*?\(([^)]+)\)/);
              if (athMatch && athMatch[1]) {
                aATH = athMatch[1].trim();
              }
              const durationMatch = p.textContent.match(/ -\s*([\d\w\s]+)$/);
              if (durationMatch && durationMatch[1]) {
                aDuration = durationMatch[1].trim();
              }
            }
          }
        }

        // Determine max PNL and corresponding ATH + duration (use Max ATH data)
        let maxPNL = null;
        let maxATH = "";
        let maxDuration = "";

        if (aPNL !== null && hPNL !== null) {
          if (aPNL > hPNL) {
            maxPNL = aPNL;
            maxATH = aATH;
            maxDuration = aDuration;
          } else {
            maxPNL = hPNL;
            maxATH = hATH;
            maxDuration = hDuration;
          }
        } else if (aPNL !== null) {
          maxPNL = aPNL;
          maxATH = aATH;
          maxDuration = aDuration;
        } else if (hPNL !== null) {
          maxPNL = hPNL;
          maxATH = hATH;
          maxDuration = hDuration;
        }

        // Only add if we have valid data
        if (maxPNL !== null && maxATH) {
          // Convert PNL percentage to multiplier (100% = 2x, 200% = 3x, etc.)
          const multiplier = maxPNL / 100 + 1;
          // Format multiplier: remove .0 if it's a whole number, otherwise show 1 decimal
          const multiplierStr =
            (multiplier % 1 === 0
              ? multiplier.toString()
              : multiplier.toFixed(0)) + "x";

          const firstBuyDate = list.dataset.firstBuyDate || "";

          filteredTokens.push({
            ath: maxATH,
            pnl: multiplierStr,
            duration: maxDuration,
            tokenName: tokenName,
            firstBuyDate,
          });
        }
      }),
  );

  console.log("filteredTokens", filteredTokens);
  // Format output
  if (filteredTokens.length > 0) {
    let output = "ATH:\n";

    for (const token of filteredTokens) {
      const dateSuffix = token.firstBuyDate ? ` ${token.firstBuyDate}` : "";
      output += `-${dateSuffix}: ${token.ath} (${token.tokenName}) - ${token.pnl} (${token.duration})\n`;
    }

    navigator.clipboard
      .writeText(output)
      .then(() => {
        console.log(`Copied ${filteredTokens.length} tokens to clipboard`);
        // Show check icon
        const btn = document.getElementById("copy-ath-btn");
        const originalHTML = btn.innerHTML;
        btn.innerHTML = `<img src="${chrome.runtime.getURL("images/check.png")}" style="width: 16px; height: 16px;">`;
        setTimeout(() => {
          btn.innerHTML = originalHTML;
        }, 2000);
      })
      .catch((err) => {
        console.error("Failed to copy to clipboard:", err);
      });
  } else {
    console.log("No filtered tokens with PNL data found");
  }
};

const copySettings = () => {
  // Get filter values
  const minPrice = document.getElementById("min-price").value;
  const maxPrice = document.getElementById("max-price").value;
  const minTriggerBuy = document.getElementById("min-trigger-buy").value;
  const maxTriggerBuy = document.getElementById("max-trigger-buy").value;
  const minTokenAge = document.getElementById("min-token-age").value;
  const maxTokenAge = document.getElementById("max-token-age").value;

  // Check platform selections - check "All" checkboxes
  const platformAllLaunchpads =
    document.getElementById("platform-all-launchpads")?.checked || false;
  const platformAllDex =
    document.getElementById("platform-all-dex")?.checked || false;

  // Get invest values from settingJson
  const invest = settingJson?.invest || "1.5";
  const tip = settingJson?.Tip || "0.003";
  const fee = settingJson?.Fee || "0.057";

  // Build the output string
  let output = `Invest: ${invest} / ${tip} / ${fee}\n`;

  // Add platform info
  if (platformAllLaunchpads) {
    output += "All LaunchPads\n";
  } else if (platformAllDex) {
    output += "All DEX\n";
  }

  // Add "Follow Sell"
  output += "Follow Sell\n\n";

  // Add filter values
  if (minPrice) output += `Min MC: ${minPrice}k\n`;
  if (maxPrice) output += `Max MC: ${maxPrice}K\n`;
  if (minTriggerBuy) output += `Min Trigger: ${minTriggerBuy}\n`;
  if (maxTriggerBuy) output += `Max Trigger: ${maxTriggerBuy}\n`;
  if (minTokenAge) output += `Min Age: ${minTokenAge}\n`;
  if (maxTokenAge) output += `Max Age: ${maxTokenAge}\n`;

  // Add default limit
  output += "\nDefault Limit\n";
  output += "****************\n";

  // Add current date (M/D format)
  const now = new Date();
  const month = now.getMonth() + 1; // getMonth() returns 0-11
  const day = now.getDate();
  output += `${month}/${day}`;

  // Copy to clipboard
  navigator.clipboard
    .writeText(output)
    .then(() => {
      console.log("Settings copied to clipboard");
      // Show check icon
      const btn = document.getElementById("copy-setting-btn");
      const originalHTML = btn.innerHTML;
      btn.innerHTML = `<img src="${chrome.runtime.getURL("images/check.png")}" style="width: 16px; height: 16px;">`;
      setTimeout(() => {
        btn.innerHTML = originalHTML;
      }, 2000);
    })
    .catch((err) => {
      console.error("Failed to copy settings to clipboard:", err);
    });
};

const openConfig = () => {
  // Send message to background script to open config
  chrome.runtime.sendMessage(
    {
      action: "openConfig",
      target: makerAddress,
      user: USERNAME,
      chain: CHAIN,
    },
    (response) => {
      if (chrome.runtime.lastError) {
        console.error(
          "Error communicating with background script:",
          chrome.runtime.lastError,
        );
        return;
      }

      if (response && response.success) {
        console.log("Config opened successfully:", response);
        // Show check icon
        const btn = document.getElementById("open-config-btn");
        const originalHTML = btn.innerHTML;
        btn.innerHTML = `<img src="${chrome.runtime.getURL("images/check.png")}" style="width: 16px; height: 16px;">`;
        setTimeout(() => {
          btn.innerHTML = originalHTML;
        }, 2000);
      } else {
        console.error(
          "Failed to open config:",
          response?.error || "Unknown error",
        );
        alert("Failed to open config: " + (response?.error || "Unknown error"));
      }
    },
  );
};

const deleteTarget = () => {
  // Confirm before deleting
  if (!confirm(`Are you sure you want to delete target: ${makerAddress}?`)) {
    return;
  }

  // Send message to background script to delete target
  chrome.runtime.sendMessage(
    {
      action: "deleteTarget",
      target: makerAddress,
      user: USERNAME,
      chain: CHAIN,
    },
    (response) => {
      if (chrome.runtime.lastError) {
        console.error(
          "Error communicating with background script:",
          chrome.runtime.lastError,
        );
        return;
      }

      if (response && response.success) {
        console.log("Target deleted successfully:", response);
        // Show check icon
        const btn = document.getElementById("delete-target-btn");
        const originalHTML = btn.innerHTML;
        btn.innerHTML = `<img src="${chrome.runtime.getURL("images/check.png")}" style="width: 16px; height: 16px;">`;
        setTimeout(() => {
          btn.innerHTML = originalHTML;
        }, 2000);
        alert("Target deleted successfully!");
      } else {
        console.error(
          "Failed to delete target:",
          response?.error || "Unknown error",
        );
        alert(
          "Failed to delete target: " + (response?.error || "Unknown error"),
        );
      }
    },
  );
};

const openGraphs = () => {
  const tokenList = getFilteredInRows();
  const tokenAddresses = Array.from(tokenList)
    .map((list) => {
      const link = list.querySelector("a.css-1ahnstt");
      if (link) {
        // Parse the URL to get the token address
        const url = new URL(link.href);
        const pathSegments = url.pathname.split("/");
        return pathSegments[pathSegments.length - 1];
      }
    })
    .filter(Boolean);

  // Open graph pages in new tabs. https://gmgn.ai/sol/token/DL416eahg8bYPEGh1TiLrs31rcCFQdFYMkX37t2YkfFW
  tokenAddresses.forEach((address, index) => {
    if (index > 5) return; // Limit to 5 tabs
    setTimeout(() => {
      const graphUrl = `https://gmgn.ai/${CHAIN}/token/${address}?maker=${makerAddress}`;
      const newTab = window.open(graphUrl, "_blank");
      if (newTab) {
        newTab.blur(); // Ensure the new tab does not take focus
        window.focus(); // Keep the current tab active
      }
    }, 200 * index); // Delay of 1 second between each tab opening
  });
};

const getDevTokens = async (devAddress) => {
  const baseParams = `device_id=${gmgnCrendentials.deviceId}&fp_did=${gmgnCrendentials.fpDid}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&os=web`;
  const extraParams =
    CHAIN === "bsc" ? `&chain=${CHAIN}&address=${devAddress}` : "&worker=0";
  const apiUrl = `https://gmgn.ai/api/v1/dev_created_tokens/${CHAIN}/${devAddress}?${baseParams}${extraParams}`;
  const response = await fetch(apiUrl, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "https://gmgn.ai",
    },
    credentials: "include",
  });
  const responseData = await response.json();
  const tokens = responseData.data.tokens;
  return tokens;
};

const addOpenButton = () => {
  // div#leftTabs>div[role="tablist"]
  const targetDiv = document.querySelector('div#leftTabs>div[role="tablist"]');
  if (targetDiv) {
    const openButton = document.createElement("button");
    openButton.id = "open-button";
    openButton.textContent = "Open Graphs";
    openButton.style.color = "white"; // White text
    openButton.style.border = "none"; // No border
    openButton.style.padding = "0px 20px"; // Padding
    openButton.style.textAlign = "center"; // Centered text
    openButton.style.textDecoration = "none"; // No underline
    openButton.style.display = "inline-block"; // Inline-block display
    openButton.style.fontSize = "12px"; // Font size
    openButton.style.cursor = "pointer"; // Pointer cursor

    // Click openGraphs function
    openButton.addEventListener("click", () => {
      openGraphs();
    });

    targetDiv.appendChild(openButton);
  }
};

const getGroupWallets = async () => {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      {
        action: "getGroupWallets",
      },
      (response) => {
        if (response && response.success) {
          resolve(response[CHAIN]?.data ?? null);
        } else {
          console.error("Error fetching group wallets:", response?.error);
          resolve(null);
        }
      },
    );
  });
};

const getMyWallet = async () => {
  const groupWallets = await getGroupWallets();
  console.log("groupWallets", groupWallets);
  if (groupWallets) {
    const myWalletObject = groupWallets.find(
      (wallet) => wallet.name.toLowerCase() === USERNAME.toLowerCase(),
    );
    if (myWalletObject) {
      myWallet = myWalletObject.address;
    }
  }
};

// ---------------------------------------------------------
const main = async () => {
  if (window.location.href.startsWith(`https://gmgn.ai/${CHAIN}/address`)) {
    drawFilterModal();
    addOpenButton();

    // Get necessary data
    devTokens = await getDevTokens(makerAddress);

    await getMyWallet();
    await getBlacklistTokens();
    if (CHAIN === "bsc") {
      try {
        BNB_PRICE = parseFloat(await getBNBPrice()) || BNB_PRICE;
      } catch (_) {}
    }
    await getTargetDescription();

    // Wait for the table to be loaded
    const checkTableContent = setInterval(() => {
      const tableContents = document.querySelectorAll(".g-table-content");
      if (tableContents.length === 1) {
        clearInterval(checkTableContent);
        const table = document.querySelector(
          ".g-table-content:first-child>table",
        );
        if (table) {
          observeTable(table);
        }
      }
    }, 300);

    loadFilterValues();
  } else if (
    window.location.href.startsWith(`https://gmgn.ai/${CHAIN}/token`)
  ) {
    console.log("--------------- Token page detected."); // Log when the token page is detected
  }

  console.log("--------------- Main function executed."); // Log when the main function is executed
};

main();

// Add localStorage functions for saving and loading filter values
const saveFilterValues = () => {
  const filterValues = {
    minPrice: document.getElementById("min-price").value,
    maxPrice: document.getElementById("max-price").value,
    minTriggerBuy: document.getElementById("min-trigger-buy").value,
    maxTriggerBuy: document.getElementById("max-trigger-buy").value,
    minTokenAge: document.getElementById("min-token-age").value,
    maxTokenAge: document.getElementById("max-token-age").value,
    platformAllLaunchpads:
      document.getElementById("platform-all-launchpads")?.checked || false,
    platformAllDex:
      document.getElementById("platform-all-dex")?.checked || false,
    selectedLaunchpads: Array.from(
      document.querySelectorAll(
        '#platforms-container .platform-image-wrapper[data-platform-kind="launchpad"].platform-selected',
      ),
    ).map((wrapper) => wrapper.dataset.platformValue),
    selectedDexs: Array.from(
      document.querySelectorAll(
        '#platforms-container .platform-image-wrapper[data-platform-kind="dex"].platform-selected',
      ),
    ).map((wrapper) => wrapper.dataset.platformValue),
    showDevToken: document.getElementById("show-dev-tokens").checked,
    showOnlyFilteredTrade:
      document.getElementById("show-only-filtered-trade")?.checked ?? true,
  };

  localStorage.setItem("gmgnFilterValues", JSON.stringify(filterValues));
};

const loadFilterValues = () => {
  console.log("Parsed settings JSON:", settingJson);
  // Show setting values
  if (settingJson?.min_mc)
    document.getElementById("min-price").value = parseFloat(
      settingJson?.min_mc,
    );
  if (settingJson?.max_mc)
    document.getElementById("max-price").value = parseFloat(
      settingJson?.max_mc,
    );
  if (settingJson?.min_trigger)
    document.getElementById("min-trigger-buy").value = settingJson?.min_trigger;
  if (settingJson?.max_trigger)
    document.getElementById("max-trigger-buy").value = settingJson?.max_trigger;
  if (settingJson?.min_age)
    document.getElementById("min-token-age").value = settingJson?.min_age;
  if (settingJson?.max_age)
    document.getElementById("max-token-age").value = settingJson?.max_age;

  const savedValues = localStorage.getItem("gmgnFilterValues");
  if (!savedValues) return;

  try {
    const filterValues = JSON.parse(savedValues);

    // Load input values
    if (filterValues.showDevToken)
      document.getElementById("show-dev-tokens").checked =
        filterValues.showDevToken;

    if (filterValues.showOnlyFilteredTrade !== undefined) {
      const showOnlyCb = document.getElementById("show-only-filtered-trade");
      if (showOnlyCb) showOnlyCb.checked = filterValues.showOnlyFilteredTrade;
    }

    // Load "All" checkbox states
    if (filterValues.platformAllLaunchpads !== undefined) {
      const allLaunchpadsCheckbox = document.getElementById(
        "platform-all-launchpads",
      );
      if (allLaunchpadsCheckbox)
        allLaunchpadsCheckbox.checked = filterValues.platformAllLaunchpads;
    }

    if (filterValues.platformAllDex !== undefined) {
      const allDexCheckbox = document.getElementById("platform-all-dex");
      if (allDexCheckbox) allDexCheckbox.checked = filterValues.platformAllDex;
    }

    // Load individual platform image selections
    if (filterValues.selectedLaunchpads) {
      filterValues.selectedLaunchpads.forEach((platform) => {
        const wrapper = document.querySelector(
          `.platform-image-wrapper[data-platform-id="platform-launchpad-${platform}"]`,
        );
        if (wrapper) {
          wrapper.classList.add("platform-selected");
        }

        // Sync corresponding DEX wrapper if it exists
        const correspondingDexWrapper = document.querySelector(
          `.platform-image-wrapper[data-platform-id="platform-dex-${platform}"]`,
        );
        if (correspondingDexWrapper) {
          correspondingDexWrapper.classList.add("platform-selected");
        }
      });
    }

    if (filterValues.selectedDexs) {
      filterValues.selectedDexs.forEach((platform) => {
        const wrapper = document.querySelector(
          `.platform-image-wrapper[data-platform-id="platform-dex-${platform}"]`,
        );
        if (wrapper) {
          wrapper.classList.add("platform-selected");
        }

        // Sync corresponding Launchpad wrapper if it exists
        const correspondingLaunchpadWrapper = document.querySelector(
          `.platform-image-wrapper[data-platform-id="platform-launchpad-${platform}"]`,
        );
        if (correspondingLaunchpadWrapper) {
          correspondingLaunchpadWrapper.classList.add("platform-selected");
        }
      });
    }
  } catch (error) {
    console.error("Error loading filter values:", error);
  }
};

const clearFilterValues = () => {
  // Clear all input fields
  document.getElementById("min-price").value = "";
  document.getElementById("max-price").value = "";
  document.getElementById("min-trigger-buy").value = "";
  document.getElementById("max-trigger-buy").value = "";
  document.getElementById("min-token-age").value = "";
  document.getElementById("max-token-age").value = "";

  // Clear all platform checkboxes
  // const allLaunchpadsCheckbox = document.getElementById("platform-all-launchpads");
  // if (allLaunchpadsCheckbox) allLaunchpadsCheckbox.checked = false;

  // const allDexCheckbox = document.getElementById("platform-all-dex");
  // if (allDexCheckbox) allDexCheckbox.checked = false;

  // Clear individual platform checkboxes
  // document.querySelectorAll('#platforms-container input[name="platform-launchpad"]').forEach(checkbox => {
  //   checkbox.checked = false;
  // });

  // document.querySelectorAll('#platforms-container input[name="platform-dex"]').forEach(checkbox => {
  //   checkbox.checked = false;
  // });

  // Clear localStorage
  localStorage.removeItem("gmgnFilterValues");
};

const getTargetDescription = async () => {
  // Send message to background script to fetch blacklist tokens
  await chrome.runtime.sendMessage(
    {
      action: "getTargetDescription",
      target: makerAddress,
      chain: CHAIN,
    },
    (response) => {
      if (chrome.runtime.lastError) {
        console.error(
          "Error communicating with background script:",
          chrome.runtime.lastError,
        );
        return;
      }

      if (response && response.success) {
        targetDescription = response.data;

        // Capitalize first letter of USERNAME (e.g., "naji" or "NAJI" -> "Naji")
        const capitalizedUsername =
          USERNAME.charAt(0).toUpperCase() + USERNAME.slice(1).toLowerCase();
        console.log("capitalizedUsername", capitalizedUsername);
        const setting = response.data?.[capitalizedUsername + "Description"];

        settingJson = parseSettingString(setting);
      } else {
        console.error(
          "Failed to fetch target description:",
          response?.error || "Unknown error",
        );
      }
    },
  );
};

const getTargetInfoForOneTrade = (tokenAddress) => {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      {
        action: "fetchTargetInfo",
        user: USERNAME,
        token: tokenAddress,
        chain: CHAIN,
      },
      (response) => {
        if (chrome.runtime.lastError) {
          console.error(
            "Error communicating with background script:",
            chrome.runtime.lastError,
          );
          resolve(undefined);
          return;
        }
        if (response && response.success) {
          resolve(response.data);
        } else {
          console.error(
            "Failed to fetch target info for one trade:",
            response?.error || "Unknown error",
          );
          resolve(undefined);
        }
      },
    );
  });
};
