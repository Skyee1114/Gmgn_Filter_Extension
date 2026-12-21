const makerAddress = window.location.href
  .split("/")
  .pop()
  .split("_")
  .pop()
  .split("?")[0];
const getChainFromUrl = () => {
  const match = window.location.pathname.match(
    /^\/(sol|bsc|robinhood|hyperevm|arc|elysium)(\/|$)/,
  );
  return match ? match[1] : "sol";
};
const CHAIN = getChainFromUrl();

const SAVED_TARGET_ADDRESS_KEY = "gmgnSavedTargetAddress";
const saveTargetAddress = (address) => {
  const value = String(address || "").trim();
  if (!value) return;
  localStorage.setItem(SAVED_TARGET_ADDRESS_KEY, value);
};
const loadSavedTargetAddress = () =>
  (localStorage.getItem(SAVED_TARGET_ADDRESS_KEY) || "").trim();
const getMakerFromUrl = () => {
  try {
    return (new URLSearchParams(window.location.search).get("maker") || "").trim();
  } catch (_) {
    return "";
  }
};

/** Filter handed over by Copytrading AI on the wallet link (`ai=mc:3~20,age:10~30,tr:0.8~1.6`). */
const AI_FILTER = (() => {
  try {
    const raw = new URLSearchParams(window.location.search).get("ai");
    if (!raw) return null;
    const out = {
      minPrice: "",
      maxPrice: "",
      minTriggerBuy: "",
      maxTriggerBuy: "",
      minTokenAge: "",
      maxTokenAge: "",
      platforms: null,
    };
    const side = (s) => (s && s !== "0" ? s : "");
    let any = false;
    for (const part of raw.split(",")) {
      const idx = part.indexOf(":");
      if (idx < 0) continue;
      const key = part.slice(0, idx);
      const val = part.slice(idx + 1);
      if (key === "lp") {
        out.platforms = val.split("|").map((s) => s.trim()).filter(Boolean);
        any = out.platforms.length > 0;
        continue;
      }
      const [a, b] = val.split("~");
      if (key === "mc") {
        out.minPrice = side(a);
        out.maxPrice = side(b);
        any = true;
      } else if (key === "age") {
        out.minTokenAge = side(a) ? `${side(a)}s` : "";
        out.maxTokenAge = side(b) ? `${side(b)}s` : "";
        any = true;
      } else if (key === "tr") {
        out.minTriggerBuy = side(a);
        out.maxTriggerBuy = side(b);
        any = true;
      }
    }
    return any ? out : null;
  } catch (_) {
    return null;
  }
})();

const CHAIN_CONFIG = {
  sol: {
    isEvm: false,
    nativeLabel: "SOL",
    buyThresholds: [0.5, 5],
    buyAmountDecimals: 2,
    priceSymbol: null,
    defaultNativePrice: 0,
    nativeQuoteSymbols: ["SOL", "WSOL"],
    defaultInvest: "1.5",
  },
  bsc: {
    isEvm: true,
    nativeLabel: "BNB",
    buyThresholds: [0.05, 0.5],
    buyAmountDecimals: 2,
    priceSymbol: "BNBUSDT",
    defaultNativePrice: 1100,
    nativeQuoteSymbols: ["BNB", "WBNB"],
    defaultInvest: "0.25",
  },
  robinhood: {
    isEvm: true,
    nativeLabel: "ETH",
    buyThresholds: [0.01, 0.1],
    buyAmountDecimals: 3,
    priceSymbol: "ETHUSDT",
    defaultNativePrice: 3500,
    nativeQuoteSymbols: ["ETH", "WETH"],
    defaultInvest: "0.06",
  },
  hyperevm: {
    isEvm: true,
    nativeLabel: "HYPE",
    buyThresholds: [0.1, 1],
    buyAmountDecimals: 2,
    priceSymbol: "HYPEUSDT",
    defaultNativePrice: 50,
    nativeQuoteSymbols: ["HYPE", "WHYPE"],
    defaultInvest: "1.5",
  },
  arc: {
    isEvm: true,
    nativeLabel: "USDC",
    buyThresholds: [10, 100],
    buyAmountDecimals: 2,
    priceSymbol: null,
    defaultNativePrice: 1,
    nativeQuoteSymbols: ["USDC", "WUSDC"],
    defaultInvest: "100",
  },
  elysium: {
    isEvm: true,
    nativeLabel: "HYPE",
    buyThresholds: [0.1, 1],
    buyAmountDecimals: 2,
    priceSymbol: "HYPEUSDT",
    defaultNativePrice: 50,
    // HYPE/WHYPE only. USDC, KNTQ, and other RWA quotes convert via USD.
    nativeQuoteSymbols: ["HYPE", "WHYPE"],
    defaultInvest: "1.5",
  },
};
const chainConfig = CHAIN_CONFIG[CHAIN] || CHAIN_CONFIG.sol;
const IS_EVM = chainConfig.isEvm;
/** BSC / HyperEVM / Arc / Elysium: launchpad lives on the token/activity payload; pool.exchange is often a 0x address. */
const USE_TOKEN_LAUNCHPAD =
  CHAIN === "bsc" ||
  CHAIN === "robinhood" ||
  CHAIN === "hyperevm" ||
  CHAIN === "arc" ||
  CHAIN === "elysium";
const NATIVE_QUOTE_SET = new Set(
  (chainConfig.nativeQuoteSymbols || []).map((s) => s.toUpperCase()),
);

const isContractAddress = (value) =>
  /^0x[a-fA-F0-9]{40}$/.test(String(value || "").trim());

const addrKey = (addr) => {
  const value = String(addr || "");
  return IS_EVM ? value.toLowerCase() : value;
};

const sameTokenAddress = (a, b) => {
  if (!a || !b) return false;
  return addrKey(a) === addrKey(b);
};

const getTokenAddressFromHref = (href) => {
  if (!href) return "";
  try {
    return new URL(href).pathname.split("/").pop() || "";
  } catch (_) {
    return String(href).split("?")[0].split("/").pop() || "";
  }
};

/** Fixed checkbox platforms per chain (not detected from the wallet). */
const FILTER_PLATFORM_CATALOG = {
  robinhood: [
    { id: "pons", label: "Pons", aliases: ["pons"] },
    { id: "pons_v2", label: "Pons V2", aliases: ["pons_v2", "ponsv2", "pons v2"] },
    {
      id: "pons_v3",
      label: "Pons V3",
      aliases: ["pons_v3", "ponsv3", "pons v3", "pons.v3"],
    },
    { id: "flap", label: "Flap", aliases: ["flap", "flap_stocks", "flap_pve", "flap_pool_launch"] },
    {
      id: "pools_instant",
      label: "Pools instant",
      aliases: [
        "pools instant",
        "poolsinstant",
        "pools_instant",
        "pool instant",
        "poolinstant",
        "pool_instant",
        "pools.instant",
        "pools",
        "instant",
        "instant launch",
        "instantlaunch",
        "instant_launch",
        "pools.trade",
        "pools_trade",
        "poolstrade",
        "pools trade instant",
        "liquidity_launcher",
        "liquiditylauncher",
        "tradepools",
      ],
    },
    { id: "bags", label: "Bags", aliases: ["bags"] },
    { id: "bankr", label: "Bankr", aliases: ["bankr", "bankrbot", "bankrclub"] },
    { id: "trench", label: "Trench", aliases: ["trench", "trenchbot", "trench_tax"] },
    { id: "virtuals", label: "Virtuals", aliases: ["virtuals", "virtuals_v2"] },
    { id: "noxa_fun", label: "Noxa.fun", aliases: ["noxa.fun", "noxafun", "noxa_fun", "noxa"] },
    { id: "noxa_fi", label: "Noxa.fi", aliases: ["noxa.fi", "noxafi", "noxa_fi"] },
    { id: "long_xyz", label: "Long.xyz", aliases: ["long.xyz", "longxyz", "long_xyz"] },
    { id: "ape_store", label: "Ape.store", aliases: ["ape.store", "apestore", "ape_store"] },
    { id: "bow_fun", label: "Bow.fun", aliases: ["bow.fun", "bowfun", "bow_fun"] },
    { id: "pew_fun", label: "Pew.fun", aliases: ["pew.fun", "pewfun", "pew_fun"] },
    { id: "letscash", label: "LetsCash", aliases: ["letscash", "lets_cash", "lets cash"] },
    { id: "pools_fun", label: "Pools.fun", aliases: ["pools.fun", "poolsfun", "pools_fun"] },
    { id: "uniswap_v2", label: "Uniswap V2", aliases: ["uniswap_v2", "uniswapv2", "uni_v2", "uniswap v2"] },
    { id: "uniswap_v3", label: "Uniswap V3", aliases: ["uniswap_v3", "uniswapv3", "uni_v3", "uniswap v3"] },
    { id: "uniswap_v4", label: "Uniswap V4", aliases: ["uniswap_v4", "uniswapv4", "uni_v4", "uniswap v4"] },
    {
      id: "pancake",
      label: "Pancake",
      aliases: [
        "pancake",
        "pancakeswap",
        "pool_pancake",
        "pancake_v2",
        "pancake_v3",
        "pancakeswap_v2",
        "pancakeswap_v3",
        "pancakev2",
        "pancakev3",
        "pcs_v2",
        "pcs_v3",
        "pancake v2",
        "pancake v3",
      ],
    },
    {
      id: "sushi",
      label: "Sushi",
      aliases: [
        "sushi",
        "sushiswap",
        "pool_sushi",
        "sushi_v2",
        "sushi_v3",
        "sushiswap_v2",
        "sushiswap_v3",
        "sushiv2",
        "sushiv3",
        "sushi v2",
        "sushi v3",
      ],
    },
    { id: "others", label: "Others", aliases: [] },
  ],
  bsc: [
    { id: "flap", label: "Flap", aliases: ["flap", "flap_stocks", "flap_pve", "flap_pool_launch"] },
    { id: "fourmeme", label: "Fourmeme", aliases: ["fourmeme", "bn_fourmeme", "four.meme", "fourmeme.com"] },
    {
      id: "pancake",
      label: "Pancake",
      aliases: [
        "pancake",
        "pancakeswap",
        "pool_pancake",
        "pancake_v2",
        "pancake_v3",
        "pancakeswap_v2",
        "pancakeswap_v3",
        "pancakev2",
        "pancakev3",
        "pcs_v2",
        "pcs_v3",
      ],
    },
    {
      id: "uniswap",
      label: "Uniswap",
      aliases: [
        "uniswap",
        "pool_uniswap",
        "uniswap_v2",
        "uniswap_v3",
        "uniswapv2",
        "uniswapv3",
        "uni_v2",
        "uni_v3",
      ],
    },
    { id: "others", label: "Others", aliases: [] },
  ],
  sol: [
    {
      id: "pumpfun",
      label: "Pumpfun",
      aliases: ["pump.fun", "pumpfun", "pump_fun", "pump", "pump_agent"],
    },
    {
      id: "pump_amm",
      label: "Pumpfun AMM",
      aliases: [
        "pump_amm",
        "pumpswap",
        "pump-swap",
        "pumpamm",
        "pump.fun amm",
        "p_amm",
        "pool_pump_amm",
      ],
    },
    {
      id: "pumpfun_mayhem",
      label: "Pumpfun Mayhem",
      aliases: [
        "pump_mayhem",
        "pumpfun_mayhem",
        "pumpfun mayhem",
        "pump.fun mayhem",
        "pumpfunmayhem",
        "mayhem",
        "pump_mayhem_agent",
        "pumpfun_mayhem_agent",
      ],
    },
    { id: "meteora_bc", label: "Meteora Bonding Curve", aliases: ["meteora_virtual_curve", "meteora bonding curve", "meteoravirtualcurve", "pool_meteora", "meteora_dlmm", "meteora_damm", "meteora_damm_v2", "meteora", "dynamic_bc", "dynamicbc", "meteora_dynamic_bc"] },
    { id: "launchlab_bonk", label: "LaunchLab/Bonk", aliases: ["letsbonk", "ray_launchpad", "launchlab", "bonk", "launchlab/bonk"] },
    {
      id: "stonkfun",
      label: "Stonkfun",
      aliases: ["stonkfun", "stonk.fun", "stonk_fun", "stonk fun", "stonk"],
    },
    { id: "bags", label: "Bags", aliases: ["bags", "bags.fm", "bagsfm", "bags_fm"] },
    { id: "others", label: "Others", aliases: [] },
  ],
  hyperevm: [
    {
      id: "alt_fun",
      label: "alt.fun",
      aliases: ["alt.fun", "altfun", "alt_fun", "altfun.com"],
    },
    {
      id: "motion_meme",
      label: "motion.meme",
      aliases: [
        "motion.meme",
        "motionmeme",
        "motion_meme",
        "motion meme",
      ],
    },
    { id: "others", label: "Others", aliases: [] },
  ],
  arc: [
    {
      id: "argus",
      label: "Argus",
      aliases: ["argus", "arguspad", "argus.world", "argus.fun", "argus_pad"],
    },
    {
      id: "lift",
      label: "Lift",
      aliases: ["lift", "lift.fun", "liftfun", "lift_fun", "liftdotfun"],
    },
    {
      id: "dyorv3",
      label: "DYOR V3",
      aliases: [
        "dyorv3",
        "dyor_v3",
        "dyorfun_v3",
        "dyor.fun",
        "dyorfun",
        "dyor_fun",
        "dyorswap",
        "dyor swap",
      ],
    },
    {
      id: "tollylabs",
      label: "TollyLabs",
      aliases: [
        "tollylabs",
        "tolly_labs",
        "tolly labs",
        "tolly",
        "tolly.fun",
        "tolly_fun",
        "tollypad",
      ],
    },
    {
      id: "peach",
      label: "Peach",
      aliases: [
        "peach",
        "peach.fun",
        "peachfun",
        "peach_fun",
        "peachlfg",
        "peachpad",
      ],
    },
    { id: "trench", label: "Trench", aliases: ["trench", "trenchbot", "trench_tax"] },
    {
      id: "01_exchange",
      label: "01 Exchange",
      aliases: [
        "01",
        "o1",
        "01.exchange",
        "o1.exchange",
        "01exchange",
        "o1exchange",
        "01_exchange",
        "o1_exchange",
        "01 exchange",
        "o1 exchange",
      ],
    },
    { id: "others", label: "Others", aliases: [] },
  ],
  elysium: [
    { id: "montra", label: "Montra", aliases: ["montra", "montra_v4", "montra.fun"] },
    { id: "volta", label: "Volta", aliases: ["volta", "volta_v4", "volta.fun"] },
    { id: "ascend", label: "Ascend", aliases: ["ascend", "ascend_v4"] },
    {
      id: "elyspump",
      label: "ElysPump",
      aliases: [
        "elyspump",
        "elyspump_v4",
        "elysiumpump",
        "elysium_pump",
        "elys pump",
      ],
    },
    { id: "boxa", label: "Boxa", aliases: ["boxa", "boxa_v4", "boxa.fun"] },
    { id: "obol", label: "Obol", aliases: ["obol", "obol_v4"] },
    { id: "eleos", label: "Eleos", aliases: ["eleos", "eleos_v4"] },
    { id: "uniswap_v2", label: "Uniswap V2", aliases: ["uniswap_v2", "uniswapv2", "uni_v2", "uniswap v2", "univ2", "pool_uniswap_v2"] },
    { id: "uniswap_v3", label: "Uniswap V3", aliases: ["uniswap_v3", "uniswapv3", "uni_v3", "uniswap v3", "univ3", "pool_uniswap_v3"] },
    { id: "uniswap_v4", label: "Uniswap V4", aliases: ["uniswap_v4", "uniswapv4", "uni_v4", "uniswap v4", "univ4", "pool_uniswap_v4"] },
    { id: "others", label: "Others", aliases: [] },
  ],
};

const FILTER_PLATFORMS =
  FILTER_PLATFORM_CATALOG[CHAIN] || FILTER_PLATFORM_CATALOG.sol;
const FILTER_PLATFORM_IDS = FILTER_PLATFORMS.map((p) => p.id);
const FILTER_PLATFORM_ID_SET = new Set(FILTER_PLATFORM_IDS);

const getFilterPlatformCatalog = () => FILTER_PLATFORMS;

const normalizePlatformKey = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s.\-_]/g, "");

const PLATFORM_EXACT = new Map();
const PLATFORM_CONTAINS = [];
for (const platform of FILTER_PLATFORMS) {
  if (platform.id === "others") continue;
  const keys = [
    ...new Set(platform.aliases.map(normalizePlatformKey).filter(Boolean)),
  ].sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (!PLATFORM_EXACT.has(key)) PLATFORM_EXACT.set(key, platform.id);
    if (key.length >= 8) PLATFORM_CONTAINS.push({ key, id: platform.id });
  }
}

const matchFilterPlatformId = (rawValue) => {
  const needle = normalizePlatformKey(rawValue);
  if (!needle) return "others";
  const exact = PLATFORM_EXACT.get(needle);
  if (exact) return exact;
  for (const { key, id } of PLATFORM_CONTAINS) {
    if (needle.includes(key)) return id;
  }
  if (
    FILTER_PLATFORM_ID_SET.has("pools_instant") &&
    ((needle.includes("instant") && needle.includes("pool")) ||
      needle.includes("poolstrade") ||
      needle.includes("liquiditylauncher"))
  ) {
    return "pools_instant";
  }
  if (CHAIN === "sol" && needle.includes("mayhem")) return "pumpfun_mayhem";
  if (CHAIN === "sol" && needle.includes("stonk")) return "stonkfun";
  if (CHAIN === "sol" && (needle.includes("meteora") || needle.includes("dynamicbc"))) return "meteora_bc";
  if (CHAIN === "hyperevm") {
    if (needle.includes("altfun")) return "alt_fun";
    if (needle.includes("motionmeme") || needle.includes("motion")) {
      return "motion_meme";
    }
  }
  if (CHAIN === "arc") {
    if (needle.includes("argus")) return "argus";
    if (needle.includes("lift")) return "lift";
    if (needle.includes("dyor")) return "dyorv3";
    if (needle.includes("tolly")) return "tollylabs";
    if (needle.includes("peach")) return "peach";
    if (needle.includes("trench")) return "trench";
    if (
      needle === "01" ||
      needle === "o1" ||
      needle.includes("01exchange") ||
      needle.includes("o1exchange")
    ) {
      return "01_exchange";
    }
  }
  if (CHAIN === "elysium") {
    if (needle.includes("elyspump") || needle.includes("elysiumpump")) {
      return "elyspump";
    }
    if (needle.includes("montra")) return "montra";
    if (needle.includes("volta")) return "volta";
    if (needle.includes("ascend")) return "ascend";
    if (needle.includes("boxa")) return "boxa";
    if (needle.includes("obol")) return "obol";
    if (needle.includes("eleos")) return "eleos";
    if (needle.includes("uniswapv4") || needle.includes("univ4")) return "uniswap_v4";
    if (needle.includes("uniswapv3") || needle.includes("univ3")) return "uniswap_v3";
    if (needle.includes("uniswapv2") || needle.includes("univ2")) return "uniswap_v2";
  }
  return "others";
};

const collectLaunchpadOriginValues = (token, launchpadInfo) => {
  const nested =
    token?.launchpad && typeof token.launchpad === "object"
      ? token.launchpad.launchpad || token.launchpad.launchpad_platform
      : token?.launchpad;
  const values = [
    launchpadInfo?.launchpad?.launchpad,
    launchpadInfo?.launchpad?.launchpad_platform,
    nested,
    getBscPlatformName(token),
    token?.launchpad_platform,
  ];
  return [
    ...new Set(
      values
        .map((v) => (typeof v === "string" ? v.trim() : ""))
        .filter((v) => v && !isContractAddress(v)),
    ),
  ];
};

const collectTokenPlatformValues = (token, launchpadInfo) => {
  const values = [
    ...collectLaunchpadOriginValues(token, launchpadInfo),
    token?.pool?.exchange,
  ];
  return [
    ...new Set(
      values
        .map((v) => (typeof v === "string" ? v.trim() : ""))
        .filter((v) => v && !isContractAddress(v)),
    ),
  ];
};

const matchFilterPlatformIdFromValues = (values) => {
  for (const value of values) {
    const id = matchFilterPlatformId(value);
    if (id !== "others") return id;
  }
  return matchFilterPlatformId(values.join(" "));
};

/** Sol: Pumpfun = first buy on bonding curve; Pumpfun AMM = first buy after migration (gmgn-filter-sol). */
const getFilterPlatformIdForToken = (token, launchpadInfo, firstBuyTs) => {
  if (CHAIN === "sol") {
    const originValues = collectLaunchpadOriginValues(token, launchpadInfo);
    if (
      originValues.some(
        (value) => matchFilterPlatformId(value) === "pumpfun_mayhem",
      )
    ) {
      return "pumpfun_mayhem";
    }
    if (
      originValues.some((value) => matchFilterPlatformId(value) === "stonkfun")
    ) {
      return "stonkfun";
    }
    const originId = matchFilterPlatformIdFromValues(originValues);
    const migratedAt = toUnixSeconds(
      token?.migrated_timestamp || launchpadInfo?.launchpad?.migrated_timestamp,
    );
    const buySec = toUnixSeconds(firstBuyTs);
    const boughtAfterMigration = migratedAt > 0 && buySec > migratedAt;
    if (originId === "pumpfun") {
      return boughtAfterMigration ? "pump_amm" : "pumpfun";
    }
  }
  return matchFilterPlatformIdFromValues(
    collectTokenPlatformValues(token, launchpadInfo),
  );
};

const LEGACY_FILTER_PLATFORM_IDS = {
  pancake_v2: "pancake",
  pancake_v3: "pancake",
  sushi_v2: "sushi",
  sushi_v3: "sushi",
  tolly: "tollylabs",
  dyorfun_v3: "dyorv3",
  dyorswap: "dyorv3",
};

const normalizeSavedPlatformIds = (ids) => {
  const mapped = [];
  for (const id of ids || []) {
    const next = LEGACY_FILTER_PLATFORM_IDS[id] || id;
    if (FILTER_PLATFORM_ID_SET.has(next) && !mapped.includes(next)) {
      mapped.push(next);
    }
  }
  return mapped;
};

const filterRoot = () => filterModal || document;

const getSelectedPlatformIds = () =>
  Array.from(
    filterRoot().querySelectorAll(
      "#platforms-container input.platform-check[data-platform-id]:checked",
    ),
  ).map((el) => el.dataset.platformId);

const setPlatformCheckboxes = (ids, { allIfEmpty = false } = {}) => {
  const boxes = document.querySelectorAll(
    "#platforms-container input.platform-check[data-platform-id]",
  );
  if (!boxes.length) return;
  const catalogIds = FILTER_PLATFORM_IDS;
  const selected =
    !ids || ids.length === 0
      ? allIfEmpty
        ? catalogIds
        : []
      : ids;
  boxes.forEach((box) => {
    box.checked = selected.includes(box.dataset.platformId);
  });
  syncPlatformAllCheckbox();
};

const syncPlatformAllCheckbox = () => {
  const allCb = document.getElementById("platform-all-check");
  const boxes = Array.from(
    document.querySelectorAll(
      "#platforms-container input.platform-check[data-platform-id]",
    ),
  );
  if (!allCb || !boxes.length) return;
  const checkedCount = boxes.filter((b) => b.checked).length;
  allCb.checked = checkedCount === boxes.length;
  allCb.indeterminate = checkedCount > 0 && checkedCount < boxes.length;
};
let USERNAME =
  localStorage.getItem("copyTargetInfoMyName") ||
  (localStorage.getItem("copyTargetInfoUsername") || "").toLowerCase() ||
  "";

let walletActivities = [];
const launchpadInfos = [];
let tradedTokens = [];
const tradedTokenByAddr = new Map();
const launchpadByAddr = new Map();
const activitiesByAddr = new Map();
let devTokens = [];
let devTokenSet = new Set();
let fakeTokenSet = new Set();
let NATIVE_PRICE = chainConfig.defaultNativePrice;
let targetDescription = "";
let settingJson = {};
let filterModal = null;

const rememberTokenData = (tokenAddress, tokenInfo, activities, launchpadInfo) => {
  const key = addrKey(tokenInfo?.address || tokenAddress);
  if (tokenInfo && key) {
    if (!tradedTokenByAddr.has(key)) tradedTokens.push(tokenInfo);
    tradedTokenByAddr.set(key, tokenInfo);
  }
  if (activities?.length) {
    const actKey = addrKey(activities[0]?.token?.address || tokenAddress);
    if (!activitiesByAddr.has(actKey)) {
      walletActivities.push(...activities);
      activitiesByAddr.set(actKey, activities.slice());
    }
  }
  if (launchpadInfo) {
    const lpKey = addrKey(launchpadInfo.address || tokenAddress);
    if (!launchpadByAddr.has(lpKey)) launchpadInfos.push(launchpadInfo);
    launchpadByAddr.set(lpKey, launchpadInfo);
  }
};

const isBuyEvent = (act) =>
  String(act?.event_type || "").toLowerCase() === "buy";
const isSellEvent = (act) =>
  String(act?.event_type || "").toLowerCase() === "sell";

const toUnixSeconds = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n > 1e12 ? n / 1000 : n;
};

/** Seconds between token creation and the first buy. Null when either clock is missing. */
const tokenAgeSeconds = (token, firstBuyPoint) => {
  const buySec = toUnixSeconds(firstBuyPoint?.timestamp);
  const created = toUnixSeconds(token?.creation_timestamp);
  if (!buySec || !created) return null;
  return buySec - created;
};

const getSortedActivities = (activities) =>
  [...(activities || [])].sort(
    (a, b) =>
      (toUnixSeconds(a?.timestamp) || 0) - (toUnixSeconds(b?.timestamp) || 0),
  );

const isPositionOpenClose = (act) =>
  Number(act?.is_open_or_close) === 1 ||
  String(act?.is_open_or_close).toLowerCase() === "true";

/** Same-second buys: opening fill first, then lower price (earlier on the curve). */
const isEarlierBuy = (a, b) => {
  const aOpen = isBuyEvent(a) && isPositionOpenClose(a);
  const bOpen = isBuyEvent(b) && isPositionOpenClose(b);
  if (aOpen !== bOpen) return aOpen;
  const aPx = parseFloat(a?.price_usd);
  const bPx = parseFloat(b?.price_usd);
  if (aPx && bPx && aPx !== bPx) return aPx < bPx;
  return false;
};

const getFirstBuyFromActivities = (activities) => {
  let first = null;
  for (const act of activities || []) {
    if (!isBuyEvent(act)) continue;
    const ts = toUnixSeconds(act.timestamp);
    const firstTs = first ? toUnixSeconds(first.timestamp) : null;
    if (!first || (ts && firstTs && ts < firstTs)) first = act;
    else if (ts && firstTs && ts === firstTs && isEarlierBuy(act, first))
      first = act;
  }
  return first;
};

const getTokenSupply = (firstBuyPoint, token) => {
  const nested = parseFloat(firstBuyPoint?.token?.total_supply);
  const total = parseFloat(token?.total_supply);
  const circulating = parseFloat(token?.circulating_supply);
  if (IS_EVM) {
    if (circulating) return circulating;
    if (total) return total;
    if (nested) return nested;
    return 0;
  }
  if (nested) return nested;
  if (total) return total;
  if (circulating) return circulating;
  return 0;
};

/** First-buy MC in thousands of USD (same unit as legacy first_buy_mc). */
const getFirstBuyMcK = (firstBuyPoint, token) => {
  if (!firstBuyPoint) return null;
  const price = parseFloat(firstBuyPoint.price_usd);
  const supply = getTokenSupply(firstBuyPoint, token);
  if (!price || !supply) return null;
  return (price * supply) / 1000;
};

/** Timestamp when remaining balance is dust (sold-all), oldest-first. */
const getSellAllTimestamp = (activities) => {
  const ordered = getSortedActivities(activities);
  let held = 0;
  let bought = 0;
  for (const act of ordered) {
    const amt = Math.abs(parseFloat(act.token_amount) || 0);
    if (isBuyEvent(act)) {
      held += amt;
      bought += amt;
    } else if (isSellEvent(act)) {
      held -= amt;
      const dust = Math.max(1, bought * 0.001);
      if (held <= dust) return toUnixSeconds(act.timestamp);
    }
  }
  return null;
};

const getLastSellTimestamp = (activities) => {
  let last = null;
  for (const act of activities || []) {
    if (!isSellEvent(act)) continue;
    const ts = toUnixSeconds(act.timestamp);
    if (ts && (!last || ts > last)) last = ts;
  }
  return last;
};

/** End of the hold ATH window: full exit, otherwise the last sell, otherwise now. */
const getHoldEndSec = (activities) =>
  getSellAllTimestamp(activities) ||
  getLastSellTimestamp(activities) ||
  Date.now() / 1000;

const getNativeTokenPrice = async () => {
  if (!chainConfig.priceSymbol) return null;
  const response = await fetch(
    `https://api.binance.com/api/v3/ticker/price?symbol=${chainConfig.priceSymbol}`,
  );
  const data = await response.json();
  return data.price;
};

const SOL_QUOTE_MINTS = new Set([
  "so11111111111111111111111111111111111111111",
  "so11111111111111111111111111111111111111112",
]);

const isSolQuote = (firstBuyPoint, token) => {
  const symbol = (
    firstBuyPoint?.quote_token?.symbol ||
    token?.pool?.quote_symbol ||
    ""
  ).toUpperCase();
  if (NATIVE_QUOTE_SET.has(symbol)) return true;
  const mint = String(
    firstBuyPoint?.quote_address ||
      firstBuyPoint?.quote_token?.token_address ||
      token?.pool?.quote_address ||
      "",
  ).toLowerCase();
  return SOL_QUOTE_MINTS.has(mint);
};

const solAmountFromUsdViaGas = (costUsd, gasUsd, gasNative) => {
  if (!costUsd || !gasUsd || !gasNative) return 0;
  return costUsd / (gasUsd / gasNative);
};

/** First-buy size in native units (SOL / BNB / ETH / HYPE / USDC). */
const getFirstBuyAmountNative = (firstBuyPoint, token) => {
  if (!firstBuyPoint) return 0;

  const quoteAmount = parseFloat(firstBuyPoint.quote_amount);
  const costUsd =
    parseFloat(firstBuyPoint.cost_usd) || parseFloat(firstBuyPoint.amount_usd);
  const gasUsd = parseFloat(firstBuyPoint.gas_usd);
  const gasNative = parseFloat(firstBuyPoint.gas_native);

  if (!IS_EVM) {
    if (isSolQuote(firstBuyPoint, token) && quoteAmount) return quoteAmount;
    return solAmountFromUsdViaGas(costUsd, gasUsd, gasNative);
  }

  const quoteSymbol = (
    token?.pool?.quote_symbol ||
    firstBuyPoint?.quote_token?.symbol ||
    firstBuyPoint?.quote_token?.name ||
    ""
  ).toUpperCase();
  if (NATIVE_QUOTE_SET.has(quoteSymbol) && quoteAmount) return quoteAmount;
  if (quoteAmount && !costUsd) return quoteAmount;

  const usd = costUsd || quoteAmount || 0;
  return NATIVE_PRICE ? usd / NATIVE_PRICE : 0;
};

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

const GMGN_JSON_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "https://gmgn.ai",
};

const fetchGmgnJson = async (url, options = {}) => {
  const response = await fetch(url, {
    credentials: "include",
    headers: GMGN_JSON_HEADERS,
    ...options,
  });
  return response.json();
};


const buildGmgnQueryParams = (extra = "") => {
  const base = `device_id=${gmgnCrendentials.deviceId}&fp_did=${gmgnCrendentials.fpDid}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${encodeURIComponent(gmgnCrendentials.tzName)}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&os=web`;
  return extra ? `${base}&${extra}` : base;
};

/** BSC / HyperEVM migrated_pool_exchange / tpool.exchange are contract addresses — not platform names. */
const getBscPlatformName = (token) => {
  const nested =
    token?.launchpad && typeof token.launchpad === "object"
      ? token.launchpad.launchpad || token.launchpad.launchpad_platform
      : token?.launchpad;
  const platform = token?.launchpad_platform || nested || null;
  return platform && !isContractAddress(platform) ? platform : null;
};

/** Map multi_token_full_info response to the shape used elsewhere. */
const normalizeBscTokenInfo = (raw) => {
  if (!raw) return raw;
  const launchpadPlatform = getBscPlatformName(raw);
  return {
    ...raw,
    address: raw.address?.toLowerCase?.() || raw.address,
    circulating_supply: raw.circulating_supply ?? raw.total_supply,
    launchpad_platform: launchpadPlatform,
    pool: {
      ...(raw.tpool || raw.pool || {}),
      exchange: launchpadPlatform || raw.tpool?.exchange || raw.pool?.exchange,
    },
  };
};

const getLaunchpadPlatform = (token, launchpadInfo) => {
  if (USE_TOKEN_LAUNCHPAD) {
    return (
      getBscPlatformName(token) ||
      launchpadInfo?.launchpad?.launchpad ||
      launchpadInfo?.launchpad?.launchpad_platform ||
      null
    );
  }
  return launchpadInfo?.launchpad?.launchpad || null;
};

const getEffectiveTokenPlatform = (token, launchpadInfo, isBoughtBeforeMigration) => {
  const launchpadPlatform = getLaunchpadPlatform(token, launchpadInfo);
  if (USE_TOKEN_LAUNCHPAD) {
    return launchpadPlatform;
  }
  if (isBoughtBeforeMigration) {
    return launchpadPlatform || token?.pool?.exchange || null;
  }
  return token?.pool?.exchange || launchpadPlatform || null;
};

const launchpadInfoFromBscToken = (token) => {
  const platform = getLaunchpadPlatform(token, null);
  if (!platform) return { address: token?.address };
  return {
    address: token?.address,
    launchpad: { launchpad: platform },
  };
};

/** Arc wallet activity puts launchpad on the trade, not the nested token. */
const getActivityLaunchpad = (activities) => {
  for (const act of activities || []) {
    const nested =
      act?.token?.launchpad && typeof act.token.launchpad === "object"
        ? act.token.launchpad.launchpad ||
          act.token.launchpad.launchpad_platform
        : act?.token?.launchpad;
    const platform =
      act?.launchpad_platform ||
      act?.launchpad ||
      act?.token?.launchpad_platform ||
      nested ||
      null;
    if (platform && !isContractAddress(platform)) return platform;
  }
  return null;
};

const applyActivityLaunchpadToToken = (token, activities, tokenAddress) => {
  const platform = getActivityLaunchpad(activities);
  if (!platform) return token;
  if (token && getBscPlatformName(token)) return token;
  return {
    ...(token || {}),
    address: token?.address || addrKey(tokenAddress),
    launchpad: token?.launchpad || platform,
    launchpad_platform: token?.launchpad_platform || platform,
  };
};

/** Platforms seen on this address's traded tokens (merged with localStorage). */
const getPlatformsStorageKey = () =>
  `gmgnTradedPlatforms_${CHAIN}_${(makerAddress || "").toLowerCase()}`;

const loadSavedPlatforms = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(getPlatformsStorageKey()) || "{}");
    const launchpads = Array.isArray(raw.launchpads) ? raw.launchpads : [];
    const dexs = Array.isArray(raw.dexs) ? raw.dexs : [];
    if (USE_TOKEN_LAUNCHPAD) {
      return {
        launchpads: launchpads.filter((v) => v && !isContractAddress(v)),
        dexs: dexs.filter((v) => v && !isContractAddress(v)),
      };
    }
    return { launchpads, dexs };
  } catch (_) {
    return { launchpads: [], dexs: [] };
  }
};

const collectLivePlatforms = () => {
  const launchpads = new Set();
  const dexs = new Set();

  if (USE_TOKEN_LAUNCHPAD) {
    tradedTokens.forEach((token) => {
      const platform = getBscPlatformName(token);
      if (platform) launchpads.add(platform);
    });
  } else {
    launchpadInfos.forEach((info) => {
      const lp = info?.launchpad?.launchpad;
      if (lp) launchpads.add(lp);
    });

    tradedTokens.forEach((token) => {
      const exchange = token?.pool?.exchange;
      if (exchange) dexs.add(exchange);
    });
  }

  return {
    launchpads: [...launchpads],
    dexs: [...dexs],
  };
};

/** Count unique traded tokens per platform value. */
const getPlatformTokenCounts = () => {
  const launchpadCounts = {};
  const dexCounts = {};
  const allSets = {};

  const bumpAll = (key, addr) => {
    if (!key || !addr) return;
    if (!allSets[key]) allSets[key] = new Set();
    allSets[key].add(addr);
  };

  if (!USE_TOKEN_LAUNCHPAD) {
    launchpadInfos.forEach((info) => {
      const lp = info?.launchpad?.launchpad;
      const addr = info?.address;
      if (lp) {
        launchpadCounts[lp] = (launchpadCounts[lp] || 0) + 1;
        bumpAll(lp, addr);
      }
    });
  }

  tradedTokens.forEach((token) => {
    const addr = token?.address;
    if (USE_TOKEN_LAUNCHPAD) {
      const platform = getBscPlatformName(token);
      if (platform) {
        launchpadCounts[platform] = (launchpadCounts[platform] || 0) + 1;
        bumpAll(platform, addr);
      }
      return;
    }

    const exchange = token?.pool?.exchange;
    if (exchange) {
      dexCounts[exchange] = (dexCounts[exchange] || 0) + 1;
      bumpAll(exchange, addr);
    }
  });

  const allCounts = {};
  Object.entries(allSets).forEach(([key, set]) => {
    allCounts[key] = set.size;
  });

  return { launchpadCounts, dexCounts, allCounts };
};

const getTradedPlatforms = () => {
  const saved = loadSavedPlatforms();
  const live = collectLivePlatforms();
  const stripContractAddresses = (values) =>
    USE_TOKEN_LAUNCHPAD
      ? values.filter((v) => v && !isContractAddress(v))
      : values;
  const launchpads = [
    ...new Set(stripContractAddresses([...saved.launchpads, ...live.launchpads])),
  ].sort((a, b) => a.localeCompare(b));
  const dexs = [
    ...new Set(stripContractAddresses([...saved.dexs, ...live.dexs])),
  ].sort((a, b) => a.localeCompare(b));

  return {
    launchpads,
    dexs,
    all: [...new Set([...launchpads, ...dexs])].sort((a, b) =>
      a.localeCompare(b),
    ),
  };
};

const persistTradedPlatforms = () => {
  const { launchpads, dexs } = getTradedPlatforms();
  localStorage.setItem(
    getPlatformsStorageKey(),
    JSON.stringify({
      launchpads,
      dexs,
      updatedAt: Date.now(),
    }),
  );
};

/** Clear saved platform catalog for this chain + wallet, then refresh UI from live data. */
const clearSavedPlatforms = () => {
  localStorage.removeItem(getPlatformsStorageKey());
  lastPlatformSignature = "";
  if (document.getElementById("platforms-container")) {
    renderPlatformCheckboxes();
    lastPlatformSignature = getPlatformSignature();
    // Re-save only platforms still present on the current page
    const live = collectLivePlatforms();
    if (live.launchpads.length > 0 || live.dexs.length > 0) {
      persistTradedPlatforms();
    }
  }
};

const capturePlatformSelection = () => ({
  selectedPlatforms: getSelectedPlatformIds(),
});

const restorePlatformSelection = (saved) => {
  const catalogIds = FILTER_PLATFORM_IDS;
  const savedIds = Array.isArray(saved?.selectedPlatforms)
    ? normalizeSavedPlatformIds(saved.selectedPlatforms)
    : null;
  if (savedIds && savedIds.length > 0) {
    setPlatformCheckboxes(savedIds);
  } else {
    setPlatformCheckboxes(catalogIds);
  }
};

const renderPlatformCheckboxes = () => {
  const container = document.getElementById("platforms-container");
  if (!container) return;

  const catalog = getFilterPlatformCatalog();
  const catalogSig = catalog.map((p) => p.id).join(",");
  const previousCatalogIds = String(container.dataset.catalogSig || "")
    .split(",")
    .filter(Boolean);
  if (container.dataset.ready === "1" && container.dataset.catalogSig === catalogSig) {
    syncPlatformAllCheckbox();
    return;
  }

  const previousIds = normalizeSavedPlatformIds(getSelectedPlatformIds());
  container.innerHTML = "";
  container.className = `platforms-panel platforms-panel--${CHAIN}`;
  container.dataset.chain = CHAIN;

  const header = document.createElement("div");
  header.className = "platform-check-header";

  const titleEl = document.createElement("span");
  titleEl.className = "platform-check-title";
  titleEl.textContent = "Platforms";

  const allLabel = document.createElement("label");
  allLabel.className = "platform-check-all";
  const allCb = document.createElement("input");
  allCb.type = "checkbox";
  allCb.id = "platform-all-check";
  allCb.checked = true;
  const allText = document.createElement("span");
  allText.textContent = "All";
  allLabel.appendChild(allCb);
  allLabel.appendChild(allText);

  header.appendChild(titleEl);
  header.appendChild(allLabel);

  const grid = document.createElement("div");
  grid.className = "platform-check-grid";
  grid.id = "platforms-grid";

  catalog.forEach((platform) => {
    const label = document.createElement("label");
    label.className = "platform-check-item";
    label.title = platform.label;

    const input = document.createElement("input");
    input.type = "checkbox";
    input.className = "platform-check";
    input.dataset.platformId = platform.id;
    input.checked = true;

    const text = document.createElement("span");
    text.textContent = platform.label;

    label.appendChild(input);
    label.appendChild(text);
    grid.appendChild(label);
  });

  container.appendChild(header);
  container.appendChild(grid);
  container.dataset.ready = "1";
  container.dataset.catalogSig = catalogSig;

  allCb.addEventListener("change", () => {
    const boxes = container.querySelectorAll(
      "input.platform-check[data-platform-id]",
    );
    boxes.forEach((box) => {
      box.checked = allCb.checked;
    });
    allCb.indeterminate = false;
    scheduleAutoFilter(true);
  });

  grid.addEventListener("change", (e) => {
    if (!e.target.classList.contains("platform-check")) return;
    syncPlatformAllCheckbox();
    scheduleAutoFilter(true);
  });

  const hadAllPrevious =
    previousIds.length === 0 ||
    (previousCatalogIds.length > 0 &&
      previousCatalogIds.every((id) => previousIds.includes(id)));
  restorePlatformSelection({
    selectedPlatforms: hadAllPrevious
      ? catalog.map((p) => p.id)
      : previousIds,
  });
};

let platformsRefreshTimer = null;
let lastPlatformSignature = "";
/** Visible platforms only (count > 0) — excludes count values so badge bumps don't remount icons. */
const getPlatformSignature = () => {
  const { launchpads, dexs, all } = getTradedPlatforms();
  const { launchpadCounts, dexCounts, allCounts } = getPlatformTokenCounts();
  const visible = (values, counts) =>
    values.filter((v) => (counts[v] || 0) > 0).join(",");
  return CHAIN === "sol"
    ? `lp:${visible(launchpads, launchpadCounts)}|dx:${visible(dexs, dexCounts)}`
    : `all:${visible(all, allCounts)}`;
};

/** Update chip count badges in place (no DOM remount → no icon flicker). */
const updatePlatformChipCounts = () => {
  const container = document.getElementById("platforms-container");
  if (!container) return;
  const { launchpadCounts, dexCounts, allCounts } = getPlatformTokenCounts();
  container.querySelectorAll(".platform-image-wrapper").forEach((chip) => {
    const value = chip.dataset.platformValue;
    const kind = chip.dataset.platformKind;
    let count = 0;
    if (kind === "launchpad") count = launchpadCounts[value] || 0;
    else if (kind === "dex") count = dexCounts[value] || 0;
    else count = allCounts[value] || 0;
    const badge = chip.querySelector(".platform-chip-badge");
    if (badge) badge.textContent = String(count);
    chip.title = `${value} · ${count} token${count === 1 ? "" : "s"}`;
  });
};

const schedulePlatformsRefresh = () => {
  clearTimeout(platformsRefreshTimer);
  platformsRefreshTimer = setTimeout(() => {
    persistTradedPlatforms();
  }, 400);
};

const excludeTokens = ["EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"];

const FAKE_TOKEN_CHAIN_MAP = {
  sol: "sol",
  bsc: "bsc",
  robinhood: "rbh",
  hyperevm: "hyperevm",
  arc: "arc",
  elysium: "elysium",
};

const getFakeTokens = () =>
  new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: "getFakeTokens" }, (response) => {
      if (chrome.runtime.lastError) {
        console.error(
          "Error communicating with background script:",
          chrome.runtime.lastError,
        );
        fakeTokenSet = new Set();
        resolve([]);
        return;
      }

      if (response && response.success) {
        const apiChain = FAKE_TOKEN_CHAIN_MAP[CHAIN] || CHAIN;
        fakeTokenSet = new Set(
          (response.tokens || [])
            .filter((t) => !t.chain || t.chain === apiChain || t.chain === CHAIN)
            .map((t) => String(t.tokenAddress || "").toLowerCase())
            .filter(Boolean),
        );
      } else {
        console.error(
          "Failed to fetch fake tokens:",
          response?.error || "Unknown error",
        );
        fakeTokenSet = new Set();
      }
      resolve([...fakeTokenSet]);
    });
  });

const toCandleTimeMs = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n < 1e12 ? n * 1000 : n;
};

const getCandleHigh = (candle) => {
  const high = parseFloat(candle?.high ?? candle?.h ?? candle?.usd_high);
  return Number.isFinite(high) ? high : 0;
};

const fetchMcapCandles = async (tokenAddress, resolution, from, to, limit) => {
  const start = Number(from);
  const end = Number(to);
  if (!tokenAddress || !Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return [];
  }
  try {
    const url = `https://gmgn.ai/api/v1/token_mcap_candles/${CHAIN}/${tokenAddress}?device_id=${gmgnCrendentials.deviceId}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&fp_did=${gmgnCrendentials.fpDid}&os=web&resolution=${resolution}&from=${start}&to=${end}&limit=${limit}`;
    const data = await fetchGmgnJson(url, { method: "GET" });
    const list =
      data?.data?.list ??
      data?.data?.candles ??
      (Array.isArray(data?.data) ? data.data : null) ??
      data?.list;
    return Array.isArray(list) ? list : [];
  } catch (_) {
    return [];
  }
};

/** 4h of 1m MC candles from first buy (used for 4h ATH). */
const getMCapCandles = async (tokenAddress, activities) => {
  const acts =
    activities || activitiesByAddr.get(addrKey(tokenAddress)) || [];
  const firstBuyPoint = getFirstBuyFromActivities(acts);
  if (!firstBuyPoint) return [];

  const startTime = toUnixSeconds(firstBuyPoint.timestamp);
  if (!startTime) return [];
  const aligned = startTime - (startTime % 60);
  return fetchMcapCandles(
    tokenAddress,
    "1m",
    aligned * 1000,
    startTime * 1000 + 4 * 3600000,
    240,
  );
};

/** 1s candles for short holds. Same-block sells skip this and use trade prices. */
const getOneHourMCapCandles = async (tokenAddress, activities) => {
  const acts =
    activities || activitiesByAddr.get(addrKey(tokenAddress)) || [];
  const firstBuyPoint = getFirstBuyFromActivities(acts);
  if (!firstBuyPoint) return [];

  const startTime = toUnixSeconds(firstBuyPoint.timestamp);
  if (!startTime) return [];
  // Same end as the hold ATH window. Using "now" whenever the bag isn't fully
  // closed skips 1s candles on a short partial sell, and the hold high then
  // falls back to fill prices (missing the wick the 4h line still sees).
  const endTime = getHoldEndSec(acts);
  const holdingDuration = Math.max(0, endTime - startTime);
  if (holdingDuration < 1 || holdingDuration >= 120) return [];

  return fetchMcapCandles(
    tokenAddress,
    "1s",
    startTime * 1000,
    endTime * 1000,
    240,
  );
};

const getMutilWindowTokenInfo = async (tokenAddress) => {
  const address = IS_EVM ? tokenAddress.toLowerCase() : tokenAddress;

  const fetchFullInfo = async () => {
    const apiUrl = `https://gmgn.ai/mrwapi/v1/multi_token_full_info?${buildGmgnQueryParams("worker=0")}`;
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "https://gmgn.ai",
      },
      credentials: "include",
      body: JSON.stringify({
        chain: CHAIN,
        addresses: [address],
      }),
    });
    const data = await response.json();
    return normalizeBscTokenInfo(data?.data?.[0]);
  };

  if (CHAIN === "bsc" || CHAIN === "robinhood") {
    return fetchFullInfo();
  }

  const apiUrl = `https://gmgn.ai/api/v1/mutil_window_token_info?${buildGmgnQueryParams()}`;
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "https://gmgn.ai",
    },
    credentials: "include",
    body: JSON.stringify({
      addresses: [address],
      chain: CHAIN,
    }),
  });
  const data = await response.json();
  const windowInfo = data?.data?.[0] || data?.data || null;
  if (CHAIN === "hyperevm" || CHAIN === "arc" || CHAIN === "elysium") {
    if (windowInfo) return normalizeBscTokenInfo(windowInfo);
    return fetchFullInfo();
  }
  return windowInfo;
};

const getMutilWindowTokenSecurityLaunchpad = async (tokenAddress) => {
  const address = IS_EVM ? String(tokenAddress || "").toLowerCase() : tokenAddress;
  const apiUrl = `https://gmgn.ai/api/v1/mutil_window_token_security_launchpad/${CHAIN}/${address}?device_id=${gmgnCrendentials.deviceId}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&fp_did=${gmgnCrendentials.fpDid}&os=web`;
  const response = await fetch(apiUrl);
  const data = await response.json();
  return data?.data;
};

const getTokenLinkRugVote = async (tokenAddress) => {
  const address = IS_EVM ? String(tokenAddress || "").toLowerCase() : tokenAddress;
  try {
    const apiUrl = `https://gmgn.ai/api/v1/mutil_window_token_link_rug_vote/${CHAIN}/${address}?${buildGmgnQueryParams()}`;
    const response = await fetch(apiUrl, { credentials: "include" });
    const data = await response.json();
    return data?.data?.link || {};
  } catch (_) {
    return {};
  }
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
    result = [...result, ...(data?.data?.activities || [])];
    cursor = data?.data?.next || null;
  } while (cursor);

  return result;
};

const getWalletActivitiesByToken = async (walletAddress, tokenAddress) => {
  let cursor = null,
    result = [];

  walletAddress = IS_EVM ? walletAddress.toLowerCase() : walletAddress;
  tokenAddress = IS_EVM ? String(tokenAddress || "").toLowerCase() : tokenAddress;

  do {
    const apiUrl = `https://gmgn.ai/vas/api/v1/wallet_activity/${CHAIN}?type=buy&type=sell&device_id=${gmgnCrendentials.deviceId}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&fp_did=${gmgnCrendentials.fpDid}&os=web&wallet=${walletAddress}&token=${tokenAddress}&limit=100&cursor=${cursor || ""}`;
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "https://gmgn.ai",
      },
      credentials: "include",
    });
    const data = await response.json().catch(() => ({}));
    result = [...result, ...(data?.data?.activities || [])];
    cursor = data?.data?.next || null;
  } while (cursor);
  return result;
};

/** Same filtered-token bar colors as gmgn-filter-eth. */
const getFilteredTokenBarColor = (pnl) => {
  const pnlForBg = parseFloat(pnl) || 0;
  if (pnlForBg < 30) return "rgb(68, 42, 42)";
  if (pnlForBg <= 100) return "rgb(72, 62, 28)";
  return "rgb(22, 58, 38)";
};

const getPnlTextColor = (pnl) => (parseFloat(pnl) > 0 ? "#8f8" : "#f88");

const SNIPER_SVG = `<svg width="12px" height="12px" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" fill="currentColor"><path d="M7.29.667C7.29.299 7.589 0 7.957 0h.09c.368 0 .666.299.666.667v1.097c0 .368-.298.667-.666.667h-.09c-.368 0-.667-.299-.667-.667V.667zM7.29 14.066c0-.368.299-.667.667-.667h.089c.368 0 .667.299.667.667V15.333c0 .368-.299.667-.667.667h-.09c-.368 0-.666-.299-.666-.667v-1.267zM.667 8.707C.298 8.707 0 8.409 0 8.04v-.08c0-.368.298-.667.667-.667h1.262c.369 0 .667.299.667.667v.08c0 .368-.298.667-.667.667H.667zM14.062 8.707c-.369 0-.667-.298-.667-.667v-.08c0-.368.298-.667.667-.667h1.271c.369 0 .667.299.667.667v.08c0 .368-.298.667-.667.667h-1.271z"/><path d="M8 1.475a6.525 6.525 0 1 1 0 13.05 6.525 6.525 0 0 1 0-13.05zm-.002 1.404a5.121 5.121 0 1 0 0 10.242 5.121 5.121 0 0 0 0-10.242z"/><path d="M9.743 8.006a1.694 1.694 0 1 1-3.388 0 1.694 1.694 0 0 1 3.388 0z"/></svg>`;

const DEV_MARK_HTML = `<img width="14" height="14" src="https://statics.solscan.io/solscan-img/token_creator_icon.svg" title="Dev Token" alt="Dev" style="width:14px;height:14px;display:block;flex:none;"/>`;

const paintTokenAge = (ageDiv, ageInSeconds, tokenKey) => {
  const isDevToken = devTokenSet.has(tokenKey);
  const isSnipe = ageInSeconds != null && ageInSeconds >= 0 && ageInSeconds <= 3 && !isDevToken;
  let textColor = "#9E9E9E";
  if (ageInSeconds != null && ageInSeconds < 10) textColor = "#4CAF50";
  else if (ageInSeconds != null && ageInSeconds < 60) textColor = "#FF9800";
  else if (ageInSeconds != null && ageInSeconds < 300) textColor = "#F44336";
  ageDiv.className = "token-age-display";
  ageDiv.style.cssText = `display:inline-flex;align-items:center;gap:3px;font-size:11px;padding:1px 3px;border-radius:2px;color:${textColor};background:rgba(0,0,0,0.7);`;
  const ageText = ageInSeconds != null ? formatTokenAge(ageInSeconds) : "";
  if (isDevToken) {
    ageDiv.innerHTML = `${DEV_MARK_HTML}${ageText ? `<span>${ageText}</span>` : ""}`;
  } else if (isSnipe) {
    ageDiv.innerHTML = `<div style="display:flex;align-items:center;gap:3px;">${SNIPER_SVG}<span>${ageText}</span></div>`;
  } else {
    ageDiv.textContent = ageText;
  }
};

const SOCIAL_SVGS = {
  website:
    '<svg width="14" height="14" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" fill="currentColor"><path d="M1.724 7.331h2.96C4.8 5.06 5.495 3.206 6.356 1.906 3.876 2.573 2 4.714 1.724 7.331zm6.303-5.407C7.119 2.925 6.167 4.787 6.023 7.331h4.073C9.958 4.644 8.998 2.874 8.027 1.924zm2.068 6.745H6.028c.08 1.148.359 2.27.751 3.244.357.887.794 1.618 1.23 2.129 1.011-1.082 1.943-2.868 2.086-5.373zm-3.695 5.436c-.323-.505-.615-1.079-.862-1.693C5.088 11.295 4.77 10.002 4.687 8.669H1.724c.277 2.633 2.174 4.783 4.676 5.437zm3.293-.026C12.147 13.397 14 11.268 14.273 8.669h-2.84c-.116 2.285-.823 4.097-1.741 5.411zm4.581-6.749C14.003 4.764 12.193 2.655 9.783 1.946c.878 1.265 1.544 3.065 1.652 5.385h2.838zM.351 8C.351 3.777 3.775.353 8 .353s7.647 3.424 7.647 7.647S12.222 15.647 8 15.647.351 12.224.351 8z"/></svg>',
  youtube:
    '<svg width="14" height="14" viewBox="0 0 17 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><rect x="5.564" y="5.197" width="6.01" height="6.01" fill="white"/><path d="M6.667 10.307V5.64l4 2.342-4 2.325zm9.173-5.555s-.157-1.11-.636-1.6c-.609-.642-1.291-.645-1.603-.682C11.362 2.307 8.003 2.307 8.003 2.307h-.006S4.638 2.307 2.4 2.47c-.313.038-.995.04-1.604.682C.316 3.642.16 4.752.16 4.752S0 6.055 0 7.358v1.224c0 1.304.16 2.608.16 2.608s.156 1.11.635 1.599c.61.642 1.409.621 1.765.689C3.84 13.602 8 13.64 8 13.64s3.362-.005 5.601-.168c.313-.038.994-.04 1.603-.682.48-.49.636-1.6.636-1.6S16 9.886 16 8.582V7.36c0-1.304-.16-2.608-.16-2.608z" fill="#FF0000"/></svg>',
  x: '<svg width="14" height="14" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg" fill="currentColor"><path d="M9.29.83h1.754L7.211 5.21 11.72 11.17H8.19L5.425 7.555 2.261 11.17H.506l4.1-4.685L.28.83h3.62l2.499 3.304L9.29.83zm-.616 9.29h.972L3.372 1.825H2.329L8.674 10.12z"/></svg>',
  tiktok:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M11.451 5.775a5.96 5.96 0 0 0 3.651 1.174V4.319a5.3 5.3 0 0 1-.767-.081v2.07a5.96 5.96 0 0 1-3.651-1.174V10.5c0 2.684-2.168 4.859-4.842 4.859a4.84 4.84 0 0 1-2.695-1.822 4.87 4.87 0 0 0 3.462 1.463C9.283 16 11.451 13.825 11.451 11.14V5.776z" fill="#FF004F"/></svg>',
};

const buildSocialLinksHtml = (link) => {
  if (!link) return "";
  const twitter = link.twitter_username || "";
  const website = link.website || "";
  const tiktok = link.tiktok || "";
  const youtube = link.youtube || "";
  const asLink = (svg, href) =>
    href
      ? `<a href="${href}" target="_blank" rel="noopener noreferrer" class="gmgn-social-link">${svg}</a>`
      : svg;
  const toUrl = (value) => {
    if (!value) return "";
    if (/^https?:\/\//i.test(value)) return value;
    return `https://${String(value).replace(/^\/+/, "")}`;
  };
  const parts = [];
  if (twitter) {
    const href = /^https?:\/\//i.test(twitter)
      ? twitter
      : `https://x.com/${twitter.replace(/^@/, "")}`;
    parts.push(asLink(SOCIAL_SVGS.x, href));
  }
  if (tiktok || website.includes("tiktok.com")) {
    parts.push(asLink(SOCIAL_SVGS.tiktok, toUrl(tiktok || website)));
  } else if (youtube || website.includes("youtu")) {
    parts.push(asLink(SOCIAL_SVGS.youtube, toUrl(youtube || website)));
  } else if (website) {
    parts.push(asLink(SOCIAL_SVGS.website, toUrl(website)));
  }
  return parts.join("");
};

const ensureAthOverlay = (td, kind) => {
  if (!td) return null;
  td.style.position = "relative";
  td.setAttribute("ath_info_added", "true");
  let overlay = td.querySelector(":scope > .ath-info-container");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = `ath-info-container ath-info-container--${kind}`;
    td.appendChild(overlay);
  }
  return overlay;
};

const upsertOverlayBox = (parent, key, text, color) => {
  if (!parent) return null;
  let box = parent.querySelector(`[data-box="${key}"]`);
  if (!box) {
    box = document.createElement("div");
    box.dataset.box = key;
    box.className = "ath-info-box";
    parent.appendChild(box);
  }
  if (box.textContent !== text) box.textContent = text;
  if (color) box.style.color = color;
  return box;
};

const orderOverlayBoxes = (parent, keys) => {
  if (!parent) return;
  keys.forEach((key) => {
    const box = parent.querySelector(`[data-box="${key}"]`);
    if (box) parent.appendChild(box);
  });
};

const getAthFromCandles = (candles, firstBuyAt, firstBuyMC, barMs = 60000) => {
  if (!candles?.length || !firstBuyMC) return null;
  let athTimeMs = null;
  let athRaw = 0;
  for (const candle of candles) {
    const high = getCandleHigh(candle);
    if (high > athRaw) {
      athRaw = high;
      athTimeMs = toCandleTimeMs(candle.time);
    }
  }
  if (!athRaw) return null;
  const buyMs = firstBuyAt instanceof Date ? firstBuyAt.getTime() : 0;
  let durationSec = 0;
  if (athTimeMs && buyMs) {
    durationSec = (athTimeMs - buyMs) / 1000;
    // 1m bar often opens before the buy; don't report 0s — use the rest of that bar until 1s refine.
    if (durationSec < 0) {
      durationSec = Math.max(1, (athTimeMs + barMs - buyMs) / 1000);
    }
  }
  const athK = athRaw / 1000;
  const pnl = ((athK - firstBuyMC) / firstBuyMC) * 100;
  return { athRaw, athK, durationSec, pnl, athTimeMs };
};

const filterCandlesFullyInside = (candles, startMs, endMs) => {
  if (!endMs) return candles || [];
  return (candles || []).filter((c) => {
    const t = toCandleTimeMs(c.time);
    return t && t >= (startMs || 0) && t + 60000 <= endMs;
  });
};

/** Only 1s-zoom when the 1m bar opened at/before the buy (otherwise time would be 0s). */
const athNeedsSecondCandles = (ath, firstBuyAt) => {
  if (!ath || !(firstBuyAt instanceof Date)) return false;
  const buySec = firstBuyAt.getTime() / 1000;
  const peakSec = ath.athTimeMs
    ? ath.athTimeMs / 1000
    : buySec + (ath.durationSec || 0);
  return peakSec <= buySec + 0.5 || (ath.durationSec || 0) < 1;
};

/** Zoom 1s candles around a 1m ATH so the spike time/MC is exact, not the minute bar. */
const refineAthWithSecondCandles = async (
  tokenAddress,
  ath,
  firstBuyAt,
  firstBuyMC,
  endSec,
) => {
  if (!ath || !(firstBuyAt instanceof Date) || !firstBuyMC) return ath;
  const buySec = firstBuyAt.getTime() / 1000;
  const peakSec = ath.athTimeMs
    ? ath.athTimeMs / 1000
    : buySec + ath.durationSec;
  const peakAtOrBeforeBuy = peakSec <= buySec + 0.5 || ath.durationSec < 1;
  const fromSec = buySec;
  let toSec = peakAtOrBeforeBuy ? buySec + 180 : Math.max(peakSec + 120, buySec + 1);
  if (Number.isFinite(endSec)) toSec = Math.min(toSec, endSec);
  if (toSec <= fromSec + 0.5) return ath;
  const seconds = await fetchMcapCandles(
    tokenAddress,
    "1s",
    fromSec * 1000,
    toSec * 1000,
    240,
  );
  const refined = getAthFromCandles(seconds, firstBuyAt, firstBuyMC, 1000);
  if (!refined) return ath;
  if (peakAtOrBeforeBuy) return refined;
  if (refined.athRaw >= ath.athRaw * 0.98) return refined;
  return ath;
};

/**
 * Hold can miss a wick the 4h line still has: the peak minute isn't fully
 * inside the hold (the sell lands in that bar), or 1s candles were skipped.
 * Re-check that minute with 1s candles cut off at the sell, so a wick after
 * the exit is not counted.
 */
const holdPeakConfirmedFromFourh = async (
  tokenAddress,
  fourhAth,
  holdAth,
  firstBuyAt,
  firstBuyMC,
  buySec,
  holdEndSec,
) => {
  if (!fourhAth || !firstBuyMC || !buySec || !holdEndSec) return holdAth;
  if (holdAth && fourhAth.athRaw <= holdAth.athRaw * 1.01) return holdAth;
  const openSec = fourhAth.athTimeMs
    ? fourhAth.athTimeMs / 1000
    : buySec + (fourhAth.durationSec || 0);
  const fromSec = Math.max(buySec, openSec - 1);
  const toSec = Math.min(holdEndSec, openSec + 60);
  if (toSec <= fromSec + 0.5) return holdAth;
  const seconds = await fetchMcapCandles(
    tokenAddress,
    "1s",
    fromSec * 1000,
    toSec * 1000,
    240,
  );
  const refined = getAthFromCandles(seconds, firstBuyAt, firstBuyMC, 1000);
  if (!refined || refined.athRaw < fourhAth.athRaw * 0.98) return holdAth;
  const peakSec = refined.athTimeMs ? refined.athTimeMs / 1000 : fromSec;
  if (peakSec > holdEndSec + 1) return holdAth;
  return refined;
};

const getAthFromActivities = (activities, firstBuyAt, firstBuyMC, token, endTs) => {
  if (!firstBuyMC || !activities?.length) return null;
  const supply = getTokenSupply(getFirstBuyFromActivities(activities), token);
  if (!supply) return null;
  const startSec = firstBuyAt instanceof Date ? firstBuyAt.getTime() / 1000 : 0;
  const endSec = endTs || Infinity;
  let athRaw = 0;
  let athTimeMs = null;
  for (const act of activities) {
    const ts = toUnixSeconds(act?.timestamp);
    if (!ts || ts < startSec - 0.5 || ts > endSec + 0.5) continue;
    const price = parseFloat(act.price_usd);
    if (!price) continue;
    const mc = price * supply;
    if (mc > athRaw) {
      athRaw = mc;
      athTimeMs = ts * 1000;
    }
  }
  if (!athRaw) return null;
  const buyMs = firstBuyAt instanceof Date ? firstBuyAt.getTime() : 0;
  const durationSec =
    athTimeMs && buyMs ? Math.max(0, (athTimeMs - buyMs) / 1000) : 0;
  const athK = athRaw / 1000;
  const pnl = ((athK - firstBuyMC) / firstBuyMC) * 100;
  return { athRaw, athK, durationSec, pnl };
};

const unwrapLegacySellLayout = (sellTd) => {
  const layout = sellTd?.querySelector(":scope > .sell-pnl-layout");
  if (!layout) return;
  const left = layout.querySelector(".sell-original");
  if (left) {
    while (left.firstChild) sellTd.insertBefore(left.firstChild, layout);
  }
  layout.remove();
};

const barKind = (color) => {
  if (color === "rgb(68, 42, 42)") return "loss";
  if (color === "rgb(72, 62, 28)") return "mid";
  return "win";
};

const paintTokenBar = (tr, color) => {
  if (!tr) return;
  if (tr.dataset.filtered !== "true") {
    clearTokenBar(tr);
    return;
  }
  const stored = color || tr.dataset.tokenBarColor || "rgb(22, 58, 38)";
  const kind = barKind(stored);
  if (tr.dataset.bar === kind && tr.dataset.gmgnBarOn === "1") return;
  tr.dataset.tokenBarColor = stored;
  tr.dataset.bar = kind;
  tr.dataset.gmgnBarOn = "1";
  tr.style.setProperty("--gmgn-bar", stored);
  tr.style.setProperty("background-color", stored, "important");
  rowCells(tr).forEach((td) => {
    td.style.setProperty("background-color", stored, "important");
  });
};

const clearTokenBar = (tr) => {
  if (!tr) return;
  if (tr.dataset.gmgnBarOn !== "1" && !tr.dataset.bar && !tr.style.backgroundColor) return;
  delete tr.dataset.bar;
  delete tr.dataset.gmgnBarOn;
  tr.style.removeProperty("--gmgn-bar");
  tr.style.removeProperty("background-color");
  rowCells(tr).forEach((td) => {
    td.style.removeProperty("background-color");
    td.querySelectorAll(":scope > div").forEach((el) => {
      if (el.classList.contains("ath-info-container") || el.classList.contains("social-info-container")) return;
      el.style.removeProperty("background-color");
    });
  });
};

function inSidePanel(el) {
  return !!el?.closest?.(
    "aside, [role='dialog'], [class*='drawer'], [class*='Drawer'], [class*='sidebar'], [class*='SideBar'], [class*='side-panel'], [class*='token-sidebar']",
  );
}

function isWalletListRow(row) {
  if (!row || inSidePanel(row) || row.dataset?.gmgnClone) return false;
  if (row.closest?.("#gmgn-sheet, #gmgn-passed-host")) return false;
  if (row.hasAttribute?.("data-recent-pnl-row")) return !!row.closest("[data-recent-pnl-rows]");
  return !!row.matches?.("tr.g-table-row");
}

const updateUIForTokens = async (
  tokenAddress,
  token,
  activities,
  MCCandles,
  hMCCandles,
  launchpadInfo,
  tokenLinks,
) => {
  const key = addrKey(tokenAddress);
  const candidates = [
    ...document.querySelectorAll(
      "[data-recent-pnl-rows] [data-recent-pnl-row], .g-table-content > table tr.g-table-row",
    ),
  ].filter(isWalletListRow);
  let targetTr = candidates.find((row) => hrefTokenKey(row) === key);
  if (!targetTr) return;

  const link = targetTr.querySelector("a");

  const buyPoints = (activities || []).filter(isBuyEvent);
  const sellPoints = (activities || []).filter(isSellEvent);

  const firstBuyPoint = getFirstBuyFromActivities(activities);
  const lastSellPoint = sellPoints.sort(
    (a, b) => (toUnixSeconds(b.timestamp) || 0) - (toUnixSeconds(a.timestamp) || 0),
  )[0];

  const createdSec = toUnixSeconds(token?.creation_timestamp) || 0;
  const migratedSec = toUnixSeconds(token?.migrated_timestamp);
  const tokenCreatedAt = new Date(createdSec * 1000);
  const tokenMigratedAt = migratedSec ? new Date(migratedSec * 1000) : null;
  const firstBuyAt = firstBuyPoint
    ? new Date((toUnixSeconds(firstBuyPoint.timestamp) || 0) * 1000)
    : null;
  if (firstBuyPoint && firstBuyAt) {
    targetTr.dataset.firstBuyDate = `${firstBuyAt.getMonth() + 1}/${firstBuyAt.getDate()}`;
    targetTr.dataset.firstBuyTs = String(firstBuyPoint.timestamp);
  }

  const firstBuyMC = getFirstBuyMcK(firstBuyPoint, token);
  const firstBuyAmount = getFirstBuyAmountNative(firstBuyPoint, token);

  const boughtTd = cellAt(targetTr, 7);
  if (boughtTd && firstBuyPoint) {
    boughtTd.querySelectorAll(":scope .custom-div").forEach((el) => el.remove());
    boughtTd.setAttribute("first_buy_mc_added", "true");
    const buyOverlay = ensureAthOverlay(boughtTd, "buy");
    const buyDecimals = chainConfig.buyAmountDecimals ?? 2;
    upsertOverlayBox(
      buyOverlay,
      "mc",
      formatATH((firstBuyMC || 0) * 1000),
      "#8f8",
    );
    upsertOverlayBox(
      buyOverlay,
      "amount",
      Number(firstBuyAmount || 0).toFixed(buyDecimals),
      "#888",
    );
    orderOverlayBoxes(buyOverlay, ["mc", "amount"]);
  }

  const sellTd = cellAt(targetTr, 8);
  unwrapLegacySellLayout(sellTd);
  const rowCellsInRow = rowCells(targetTr);
  const isShareCell = (cell) => cell?.querySelector('[data-icon*="IconSharetoken"]');
  const txsTd =
    (rowCellsInRow[9] && !isShareCell(rowCellsInRow[9]) && rowCellsInRow[9]) ||
    rowCellsInRow.slice(9).find((cell) => !isShareCell(cell));

  const buySec = firstBuyAt ? firstBuyAt.getTime() / 1000 : 0;
  const holdEndSec = getHoldEndSec(activities);
  const holdEndMs = holdEndSec * 1000;
  const holdSec = Math.max(0, holdEndSec - buySec);

  let fourhAth = getAthFromCandles(MCCandles, firstBuyAt, firstBuyMC);
  let holdAth = null;
  if (holdSec < 60) {
    holdAth =
      getAthFromCandles(hMCCandles, firstBuyAt, firstBuyMC, 1000) ||
      getAthFromActivities(
        activities,
        firstBuyAt,
        firstBuyMC,
        token,
        holdEndSec,
      );
  } else {
    const holdMinuteCandles = filterCandlesFullyInside(
      MCCandles,
      buySec * 1000,
      holdEndMs,
    );
    holdAth = getAthFromCandles(
      holdMinuteCandles.length ? holdMinuteCandles : null,
      firstBuyAt,
      firstBuyMC,
    );
    const shortHoldAth = getAthFromCandles(
      hMCCandles,
      firstBuyAt,
      firstBuyMC,
      1000,
    );
    if (shortHoldAth && (!holdAth || shortHoldAth.athRaw >= holdAth.athRaw)) {
      holdAth = shortHoldAth;
    }
  }
  if (!fourhAth && holdAth) fourhAth = holdAth;
  if (!holdAth || !fourhAth) {
    const fromActs = getAthFromActivities(
      activities,
      firstBuyAt,
      firstBuyMC,
      token,
      holdEndSec,
    );
    const fromActs4h = getAthFromActivities(
      activities,
      firstBuyAt,
      firstBuyMC,
      token,
    );
    if (!holdAth) holdAth = fromActs || fromActs4h;
    if (!fourhAth) fourhAth = fromActs4h || fromActs;
  }

  const fourhEndSec = buySec ? buySec + 4 * 3600 : holdEndSec;
  const fourhRefine =
    fourhAth && athNeedsSecondCandles(fourhAth, firstBuyAt)
      ? refineAthWithSecondCandles(
          tokenAddress,
          fourhAth,
          firstBuyAt,
          firstBuyMC,
          fourhEndSec,
        )
      : Promise.resolve(fourhAth);
  const holdRefine =
    holdAth && holdSec >= 60 && athNeedsSecondCandles(holdAth, firstBuyAt)
      ? refineAthWithSecondCandles(
          tokenAddress,
          holdAth,
          firstBuyAt,
          firstBuyMC,
          holdEndSec,
        )
      : Promise.resolve(holdAth);
  [fourhAth, holdAth] = await Promise.all([fourhRefine, holdRefine]);
  holdAth = await holdPeakConfirmedFromFourh(
    tokenAddress,
    fourhAth,
    holdAth,
    firstBuyAt,
    firstBuyMC,
    buySec,
    holdEndSec,
  );

  targetTr = liveRecentRow(targetTr, key);
  if (!targetTr) return;
  const sellTdLive = cellAt(targetTr, 8);
  const txsTdLive = cellAt(targetTr, 9);
  const shareTdLive = cellAt(targetTr, 10);
  const firstTdLive = cellAt(targetTr, 0);
  const holdingDurationTdLive = cellAt(targetTr, 6);

  if (sellTdLive && (fourhAth || holdAth)) {
    const soldOverlay = ensureAthOverlay(sellTdLive, "sold");
    if (holdAth) {
      upsertOverlayBox(
        soldOverlay,
        "hold",
        `${formatATH(holdAth.athRaw)} (${formatTokenAge(holdAth.durationSec)})`,
        "#f88",
      );
      targetTr.dataset.hAth = formatATH(holdAth.athRaw);
      targetTr.dataset.hDuration = formatTokenAge(holdAth.durationSec);
      targetTr.dataset.hPnl = String(Math.round(holdAth.pnl));
    }
    if (fourhAth) {
      upsertOverlayBox(
        soldOverlay,
        "fourh",
        `${formatATH(fourhAth.athRaw)} (${formatTokenAge(fourhAth.durationSec)})`,
      );
      targetTr.dataset.aAth = formatATH(fourhAth.athRaw);
      targetTr.dataset.aDuration = formatTokenAge(fourhAth.durationSec);
      targetTr.dataset.aPnl = String(Math.round(fourhAth.pnl));
    }
    orderOverlayBoxes(soldOverlay, ["hold", "fourh"]);
  }

  if (txsTdLive && (fourhAth || holdAth)) {
    const pnlOverlay = ensureAthOverlay(txsTdLive, "pnl");
    if (holdAth) {
      const holdPnl = Number(holdAth.pnl.toFixed(0));
      upsertOverlayBox(
        pnlOverlay,
        "hold",
        `${formatPNL(holdPnl)}%`,
        getPnlTextColor(holdPnl),
      );
    }
    if (fourhAth) {
      const fourhPnl = Number(fourhAth.pnl.toFixed(0));
      upsertOverlayBox(
        pnlOverlay,
        "fourh",
        `${formatPNL(fourhPnl)}%`,
        getPnlTextColor(fourhPnl),
      );
    }
    orderOverlayBoxes(pnlOverlay, ["hold", "fourh"]);
  }

  const shareTd =
    targetTr.querySelector(':scope > td:has([data-icon*="IconSharetoken"])') ||
    rowCellsInRow.find((cell) => isShareCell(cell)) ||
    rowCellsInRow[10];
  if (shareTd && !shareTd.querySelector(":scope > .social-info-container")) {
    const socialHtml = buildSocialLinksHtml(tokenLinks);
    if (socialHtml) {
      shareTd.style.position = "relative";
      const socialInfoContainer = document.createElement("div");
      socialInfoContainer.className = "social-info-container";
      socialInfoContainer.innerHTML = socialHtml;
      shareTd.insertBefore(socialInfoContainer, shareTd.firstChild);
    }
  }

  const pnlHold = parseFloat(targetTr.dataset.hPnl);
  const pnl4h = parseFloat(targetTr.dataset.aPnl);
  const haveHold = !Number.isNaN(pnlHold);
  const have4h = !Number.isNaN(pnl4h);
  if (haveHold || have4h) {
    targetTr.dataset.gmgnPainted = key;
    const entry = sheetBook.get(key);
    if (entry) {
      entry.aPnl = targetTr.dataset.aPnl || "";
      entry.hPnl = targetTr.dataset.hPnl || "";
      entry.aAth = targetTr.dataset.aAth || "";
      entry.hAth = targetTr.dataset.hAth || "";
      entry.aDuration = targetTr.dataset.aDuration || "";
      entry.hDuration = targetTr.dataset.hDuration || "";
      entry.firstBuyDate = targetTr.dataset.firstBuyDate || "";
      entry.firstBuyTs = targetTr.dataset.firstBuyTs || "";
    }
  }

  const firstTd = cellAt(targetTr, 0);
  if (firstTd) {
    firstTd.style.position = "relative";

    const nameRow =
      firstTd.querySelector(".text-sm.text-text-200") ||
      firstTd.querySelector('[class*="text-sm"][class*="text-text-200"]') ||
      firstTd.querySelector(
        "a>div:nth-child(2)>div:nth-child(2)>div>div:nth-child(1)",
      );

    if (firstBuyPoint && !firstTd.querySelector(".first-tx-time")) {
      const firstTxTimeDiv = document.createElement("div");
      firstTxTimeDiv.className = "first-tx-time";
      firstTxTimeDiv.textContent = formatUTCTime(firstBuyPoint.timestamp);
      firstTxTimeDiv.style.cssText =
        "padding:1px 3px;border-radius:2px;background:rgba(0,0,0,0.7);color:#888;text-align:center;font-size:11px;white-space:nowrap;display:inline-block;margin-left:10px;margin-top:3px;";
      if (nameRow && nameRow.children && nameRow.children.length >= 2) {
        const secondChild = nameRow.children[1];
        if (secondChild.nextSibling) {
          secondChild.parentNode.insertBefore(
            firstTxTimeDiv,
            secondChild.nextSibling,
          );
        } else {
          secondChild.parentNode.appendChild(firstTxTimeDiv);
        }
      } else if (nameRow) {
        nameRow.appendChild(firstTxTimeDiv);
      } else {
        firstTd.appendChild(firstTxTimeDiv);
      }
    }

    if (!firstTd.querySelector(".token-info-container")) {
      const tokenInfoContainer = document.createElement("div");
      tokenInfoContainer.className = "token-info-container";

      const platformMigrationContainer = document.createElement("div");
      platformMigrationContainer.style.cssText =
        "display:flex;align-items:center;gap:4px;";

      if (createdSec && migratedSec && tokenMigratedAt) {
        const migrationTimeDiv = document.createElement("div");
        const migrationAge =
          tokenMigratedAt.getTime() / 1000 - tokenCreatedAt.getTime() / 1000;
        migrationTimeDiv.textContent = formatTokenAge(migrationAge);
        migrationTimeDiv.style.cssText =
          "font-size:11px;color:#8f8;background-color:#111;text-align:center;padding:1px 3px;";
        platformMigrationContainer.appendChild(migrationTimeDiv);
      }
      tokenInfoContainer.appendChild(platformMigrationContainer);

      const timeAgeContainer = document.createElement("div");
      timeAgeContainer.style.cssText =
        "display:flex;flex-direction:row;align-items:center;gap:4px;";

      const tokenAgeDiv = document.createElement("div");
      const ageInSeconds = tokenAgeSeconds(token, firstBuyPoint);
      paintTokenAge(tokenAgeDiv, ageInSeconds, addrKey(tokenAddress));
      timeAgeContainer.appendChild(tokenAgeDiv);

      if (fakeTokenSet.has(addrKey(tokenAddress))) {
        timeAgeContainer.appendChild(
          createNewImgElement(
            chrome.runtime.getURL("images/fake.svg"),
            "12px",
            "Fake Token",
          ),
        );
      }

      tokenInfoContainer.appendChild(timeAgeContainer);
      const anchor = firstTd.querySelector(":scope > a") || firstTd.querySelector("a");
      if (anchor) anchor.appendChild(tokenInfoContainer);
      else firstTd.appendChild(tokenInfoContainer);
    } else {
      const tokenInfoContainer = firstTd.querySelector(".token-info-container");
      const ageDiv = tokenInfoContainer?.querySelector(".token-age-display");
      if (ageDiv) paintTokenAge(ageDiv, tokenAgeSeconds(token, firstBuyPoint), addrKey(tokenAddress));
      const anchor = firstTd.querySelector(":scope > a") || firstTd.querySelector("a");
      if (anchor && tokenInfoContainer && tokenInfoContainer.parentElement !== anchor) {
        anchor.appendChild(tokenInfoContainer);
      }
    }
  }

  const platformBadge = targetTr.querySelector("a.absolute.rounded-full");
  if (platformBadge) {
    platformBadge.style.width = "14px";
    platformBadge.style.height = "14px";
    platformBadge.style.minWidth = "14px";
    platformBadge.style.minHeight = "14px";
    platformBadge.style.right = "-3px";
    platformBadge.style.bottom = "-3px";
    const badgeIcon = platformBadge.querySelector("svg, img");
    if (badgeIcon) {
      badgeIcon.setAttribute("width", "10");
      badgeIcon.setAttribute("height", "10");
      badgeIcon.style.width = "10px";
      badgeIcon.style.height = "10px";
    }
  }

  const holdingDurationTd = cellAt(targetTr, 6);
  if (holdingDurationTd) {
    holdingDurationTd.style.removeProperty("background-color");
    const durationInSeconds =
      parseDurationToSeconds(holdingDurationTd.innerText) ||
      (firstBuyPoint && lastSellPoint
        ? calculateAvarageDuration(buyPoints, sellPoints)
        : 0);
    if (durationInSeconds > 0 && durationInSeconds < 5) {
      holdingDurationTd.setAttribute("holding_duration_color", "red");
    } else if (durationInSeconds > 0 && durationInSeconds < 10) {
      holdingDurationTd.setAttribute("holding_duration_color", "yellow");
    } else {
      holdingDurationTd.removeAttribute("holding_duration_color");
    }
  }

  const liveLink = tokenLinkInRow(targetTr);
  if (liveLink && !liveLink.href.includes("maker=")) {
    liveLink.href += liveLink.href.includes("?") ? `&maker=${makerAddress}` : `?maker=${makerAddress}`;
  }
  if (liveLink && !liveLink.dataset.gmgnTargetSaver) {
    liveLink.dataset.gmgnTargetSaver = "1";
    liveLink.addEventListener("click", () => {
      saveTargetAddress(makerAddress);
    });
  }

  const boughtLive = cellAt(targetTr, 7);
  if (boughtLive && firstBuyPoint) {
    const buyOverlay = ensureAthOverlay(boughtLive, "buy");
    const buyDecimals = chainConfig.buyAmountDecimals ?? 2;
    upsertOverlayBox(buyOverlay, "mc", formatATH((firstBuyMC || 0) * 1000), "#8f8");
    upsertOverlayBox(buyOverlay, "amount", Number(firstBuyAmount || 0).toFixed(buyDecimals), "#888");
    orderOverlayBoxes(buyOverlay, ["mc", "amount"]);
  }

  targetTr.dataset.gmgnSettled = "1";
  if (!targetTr.dataset.hPnl && !targetTr.dataset.aPnl) targetTr.dataset.gmgnNoAth = "1";
  applyFilterToRow(targetTr);
};

const tokenFilterCache = new Map();
const tokenOverlayCache = new Map();

const mergeLaunchpadInfo = (tokenAddress, tokenInfo, resolvedLaunchpad) => {
  let launchpadInfo = resolvedLaunchpad;
  if (CHAIN === "hyperevm" || CHAIN === "arc" || CHAIN === "elysium" || CHAIN === "robinhood") {
    const fromToken = launchpadInfoFromBscToken(tokenInfo);
    const lp =
      launchpadInfo?.launchpad?.launchpad ||
      launchpadInfo?.launchpad?.launchpad_platform ||
      fromToken?.launchpad?.launchpad ||
      null;
    launchpadInfo = {
      ...(launchpadInfo || {}),
      address: tokenInfo?.address || addrKey(tokenAddress),
      launchpad: {
        ...(launchpadInfo?.launchpad || {}),
        launchpad: lp,
      },
    };
  }
  return launchpadInfo;
};

const loadTokenFilterData = (tokenAddress) => {
  const key = addrKey(tokenAddress);
  if (tokenFilterCache.has(key)) return tokenFilterCache.get(key);

  const pending = (async () => {
    const tokenInfoP = getMutilWindowTokenInfo(tokenAddress).catch(() => null);
    const activitiesP = getWalletActivitiesByToken(
      makerAddress,
      tokenAddress,
    ).catch(() => []);
    const launchpadP =
      CHAIN === "bsc" || CHAIN === "arc" || CHAIN === "robinhood"
        ? tokenInfoP.then((info) => launchpadInfoFromBscToken(info))
        : getMutilWindowTokenSecurityLaunchpad(tokenAddress).catch(() => null);
    const linksP = getTokenLinkRugVote(tokenAddress).catch(() => ({}));

    activitiesP.then((activities) => {
      loadTokenOverlays(tokenAddress, { activities, linksP });
    });

    const [rawTokenInfo, activities, resolvedLaunchpad] = await Promise.all([
      tokenInfoP,
      activitiesP,
      launchpadP,
    ]);

    const tokenInfo = applyActivityLaunchpadToToken(
      rawTokenInfo,
      activities,
      tokenAddress,
    );

    const result = {
      tokenInfo,
      activities,
      launchpadInfo: mergeLaunchpadInfo(
        tokenAddress,
        tokenInfo,
        resolvedLaunchpad,
      ),
      linksP,
    };
    loadTokenOverlays(tokenAddress, result);
    return result;
  })();

  tokenFilterCache.set(key, pending);
  pending.catch(() => tokenFilterCache.delete(key));
  return pending;
};

const loadTokenOverlays = (tokenAddress, filterData) => {
  const key = addrKey(tokenAddress);
  if (tokenOverlayCache.has(key)) return tokenOverlayCache.get(key);

  const pending = Promise.all([
    getMCapCandles(tokenAddress, filterData.activities).catch(() => []),
    getOneHourMCapCandles(tokenAddress, filterData.activities).catch(() => []),
    filterData.linksP,
  ]).then(([MCCandles, hMCCandles, tokenLinks]) => ({
    MCCandles,
    hMCCandles,
    tokenLinks,
  }));

  tokenOverlayCache.set(key, pending);
  pending.catch(() => tokenOverlayCache.delete(key));
  return pending;
};

const TRADE_ROW_SELECTOR = "tr.g-table-row, [data-recent-pnl-row]";

const clearRowDecorations = (row) => {
  if (!row) return;
  row.dataset.filtered = "false";
  clearTokenBar(row);
  row.querySelectorAll(
    ".token-info-container, .first-tx-time, .ath-info-container, .social-info-container, .custom-div",
  ).forEach((el) => el.remove());
  [
    "gmgnPainted",
    "gmgnQueued",
    "gmgnSig",
    "tokenBarColor",
    "aPnl",
    "hPnl",
    "aAth",
    "hAth",
    "aDuration",
    "hDuration",
    "firstBuyDate",
    "firstBuyTs",
    "tokenAddr",
    "gmgnReady",
    "gmgnSettled",
    "gmgnNoAth",
  ].forEach((name) => delete row.dataset[name]);
  cellAt(row, 6)?.removeAttribute("holding_duration_color");
};

const cachedBarColor = (key, row) => {
  const entry = sheetBook.get(key);
  const hold = parseFloat(entry?.hPnl ?? row?.dataset?.hPnl);
  const four = parseFloat(entry?.aPnl ?? row?.dataset?.aPnl);
  const haveHold = !Number.isNaN(hold);
  const have4h = !Number.isNaN(four);
  if (!haveHold && !have4h) return "";
  const pnl = haveHold && have4h ? Math.max(hold, four) : haveHold ? hold : four;
  return getFilteredTokenBarColor(pnl);
};

const rowCells = (row) => {
  if (!row) return [];
  if (row.matches?.("tr")) return [...row.querySelectorAll(":scope > td")];
  return [...row.children].filter((el) => el instanceof HTMLElement);
};

const cellAt = (row, index) => rowCells(row)[index] || null;

const tokenLinkInRow = (row) =>
  row?.querySelector('a[href*="/token/"]') ||
  row?.querySelector("td:nth-child(1) > a") ||
  row?.querySelector("a");

const checkTableTokens = async (row) => {
  if (!isWalletListRow(row)) return;
  try {
    const aTag = tokenLinkInRow(row);
    if (!aTag) return;

    const curHref = aTag.href;
    if (!curHref.includes("maker=")) {
      aTag.href = curHref.includes("?")
        ? `${curHref}&maker=${makerAddress}`
        : `${curHref}?maker=${makerAddress}`;
    }
    if (!aTag.dataset.gmgnTargetSaver) {
      aTag.dataset.gmgnTargetSaver = "1";
      aTag.addEventListener("click", () => saveTargetAddress(makerAddress));
    }

    const tokenAddress = getTokenAddressFromHref(curHref);
    const key = addrKey(tokenAddress);
    row.dataset.tokenAddr = key;

    const paint = () => {
      const live = liveRecentRow(row, key);
      if (live) applyFilterToRow(live);
    };

    const filterData = await loadTokenFilterData(tokenAddress);
    rememberTokenData(
      tokenAddress,
      filterData.tokenInfo,
      filterData.activities,
      filterData.launchpadInfo,
    );
    paint();

    const overlays = await loadTokenOverlays(tokenAddress, filterData);
    await updateUIForTokens(
      tokenAddress,
      filterData.tokenInfo,
      filterData.activities,
      overlays.MCCandles,
      overlays.hMCCandles,
      filterData.launchpadInfo,
      overlays.tokenLinks,
    );
    paint();
  } catch (error) {
    if (row?.isConnected && !row.dataset.filtered) row.dataset.gmgnFailed = "1";
    console.error("Error:", error);
  }
};

const hrefTokenKey = (row) => {
  const link = tokenLinkInRow(row);
  return link ? addrKey(getTokenAddressFromHref(link.href)) : "";
};

const liveRecentRow = (row, key) => {
  if (!key) return null;
  if (row?.isConnected && hrefTokenKey(row) === key) return row;
  return (
    [...document.querySelectorAll("[data-recent-pnl-rows] [data-recent-pnl-row], tr.g-table-row")].find(
      (candidate) => hrefTokenKey(candidate) === key,
    ) || null
  );
};

// Function to observe table changes
function observeTable(table) {
  if (!table || table.dataset.gmgnFilterWatch || inSidePanel(table)) return;
  table.dataset.gmgnFilterWatch = "1";

  const hideUntilFiltered = (row) => {
    if (!(row instanceof HTMLElement)) return;
    if (row.tagName !== "TR" && !row.hasAttribute("data-recent-pnl-row")) return;
    if (row.dataset.filtered === "true") return;
    if (isFilterToggleActive("toggle-show-only-filtered", true)) {
      row.style.setProperty("display", "none");
      row.dataset.filtered = "false";
    }
  };

  const pending = [];
  const queued = new WeakSet();
  let active = 0;
  const MAX_CONCURRENT = 6;

  const pump = () => {
    while (active < MAX_CONCURRENT && pending.length) {
      const row = pending.shift();
      active += 1;
      checkTableTokens(row).finally(() => {
        active -= 1;
        pump();
      });
    }
  };

  const enqueue = (row) => {
    if (!(row instanceof HTMLElement) || row.tagName !== "TR") return;
    if (queued.has(row)) return;
    queued.add(row);
    hideUntilFiltered(row);
    pending.push(row);
    pump();
  };

  const tbody = table.querySelector("tbody") || table;
  tbody.querySelectorAll("tr").forEach(enqueue);
  const rowObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach(enqueue);
    }
  });
  rowObserver.observe(tbody, { childList: true });
}

function paintKnownToken(row, key) {
  const entry = sheetBook.get(key);
  const token = tradedTokenByAddr.get(key);
  const acts = activitiesByAddr.get(key);
  if (!entry || !acts?.length) return false;
  if (!entry.aAth && !entry.hAth && !entry.aPnl && !entry.hPnl) return false;
  const first = getFirstBuyFromActivities(acts);
  if (!first?.timestamp) return false;
  const firstTd = cellAt(row, 0);
  const age = tokenAgeSeconds(token, first);
  if (firstTd && (age != null || devTokenSet.has(key))) {
    let box = firstTd.querySelector(".token-info-container");
    if (!box) {
      box = document.createElement("div");
      box.className = "token-info-container";
      const ageDiv = document.createElement("div");
      ageDiv.className = "token-age-display";
      box.appendChild(ageDiv);
      const anchor = firstTd.querySelector(":scope > a") || firstTd.querySelector("a");
      if (anchor) anchor.appendChild(box);
      else firstTd.appendChild(box);
    }
    const ageDiv = box.querySelector(".token-age-display") || box.appendChild(document.createElement("div"));
    paintTokenAge(ageDiv, age, key);
    box.dataset.gmgnFor = key;
  }
  const boughtTd = cellAt(row, 7);
  const mc = getFirstBuyMcK(first, token);
  const amount = getFirstBuyAmountNative(first, token);
  if (boughtTd && mc) {
    const buyOverlay = ensureAthOverlay(boughtTd, "buy");
    buyOverlay.dataset.gmgnFor = key;
    upsertOverlayBox(buyOverlay, "mc", formatATH(mc * 1000), "#8f8");
    upsertOverlayBox(
      buyOverlay,
      "amount",
      Number(amount || 0).toFixed(chainConfig.buyAmountDecimals ?? 2),
      "#888",
    );
    orderOverlayBoxes(buyOverlay, ["mc", "amount"]);
  }
  const sellTd = cellAt(row, 8);
  if (sellTd && (entry.hAth || entry.aAth)) {
    const soldOverlay = ensureAthOverlay(sellTd, "sold");
    soldOverlay.dataset.gmgnFor = key;
    if (entry.hAth) {
      upsertOverlayBox(soldOverlay, "hold", `${entry.hAth} (${entry.hDuration || ""})`, "#f88");
    }
    if (entry.aAth) upsertOverlayBox(soldOverlay, "fourh", `${entry.aAth} (${entry.aDuration || ""})`);
    orderOverlayBoxes(soldOverlay, ["hold", "fourh"]);
  }
  const txsTd = cellAt(row, 9);
  if (txsTd && (entry.hPnl || entry.aPnl)) {
    const pnlOverlay = ensureAthOverlay(txsTd, "pnl");
    pnlOverlay.dataset.gmgnFor = key;
    if (entry.hPnl) {
      const holdPnl = Number(entry.hPnl);
      upsertOverlayBox(pnlOverlay, "hold", `${formatPNL(holdPnl)}%`, getPnlTextColor(holdPnl));
    }
    if (entry.aPnl) {
      const fourPnl = Number(entry.aPnl);
      upsertOverlayBox(pnlOverlay, "fourh", `${formatPNL(fourPnl)}%`, getPnlTextColor(fourPnl));
    }
    orderOverlayBoxes(pnlOverlay, ["hold", "fourh"]);
  }
  row.dataset.gmgnFor = key;
  if (entry.aPnl) row.dataset.aPnl = entry.aPnl;
  if (entry.hPnl) row.dataset.hPnl = entry.hPnl;
  if (entry.aAth) row.dataset.aAth = entry.aAth;
  if (entry.hAth) row.dataset.hAth = entry.hAth;
  if (entry.aDuration) row.dataset.aDuration = entry.aDuration;
  if (entry.hDuration) row.dataset.hDuration = entry.hDuration;
  if (entry.firstBuyDate) row.dataset.firstBuyDate = entry.firstBuyDate;
  if (entry.firstBuyTs) row.dataset.firstBuyTs = entry.firstBuyTs;
  row.dataset.gmgnSettled = "1";
  if (!entry.hPnl && !entry.aPnl) row.dataset.gmgnNoAth = "1";
  applyFilterToRow(row);
  return true;
}

function observeRecentPnl(container) {
  if (!container || container.dataset.gmgnFilterWatch) return;
  container.dataset.gmgnFilterWatch = "1";

  const pending = [];
  let active = 0;
  const MAX_CONCURRENT = 6;

  const pump = () => {
    while (active < MAX_CONCURRENT && pending.length) {
      const row = pending.shift();
      active += 1;
      checkTableTokens(row).finally(() => {
        active -= 1;
        pump();
      });
    }
  };

  const enqueue = (row) => {
    if (!(row instanceof HTMLElement) || !row.hasAttribute("data-recent-pnl-row")) return;
    const link = tokenLinkInRow(row);
    const token = link ? addrKey(getTokenAddressFromHref(link.href)) : "";
    if (!token) return;
    applyFilterToRow(row);
    const sig = sheetSettingsSig();
    const sameToken = row.dataset.gmgnPainted === token;
    const overlaysOk =
      !!row.querySelector(".token-age-display") && !!row.querySelector(".ath-info-container");
    if (sameToken && row.dataset.gmgnSig === sig && overlaysOk) {
      applyFilterToRow(row);
      return;
    }
    if (row.dataset.gmgnPainted && row.dataset.gmgnPainted !== token) clearRowDecorations(row);
    if (row.dataset.filtered === "true" && tokenPassesFilter(token, getFilterSettings()) !== true) {
      row.dataset.filtered = "false";
      clearTokenBar(row);
      markRecentSlot(row, isFilterToggleActive("toggle-show-only-filtered", true));
    }
    if (paintKnownToken(row, token)) {
      row.dataset.gmgnQueued = token;
      row.dataset.gmgnPainted = token;
      return;
    }
    if (sameToken) {
      applyFilterToRow(row);
      if (overlaysOk || row.dataset.gmgnQueued === token) return;
    }
    if (row.dataset.gmgnQueued === token) return;
    row.dataset.gmgnQueued = token;
    delete row.dataset.gmgnShown;
    delete row.dataset.gmgnFailed;
    row.classList.remove("gmgn-row-appear");
    pending.push(row);
    pump();
  };

  const scan = () => {
    container.querySelectorAll("[data-recent-pnl-row]").forEach(enqueue);
    packFilteredRows();
    scheduleSheet();
  };
  container.__gmgnRescan = scan;
  scan();
  const rowObserver = new MutationObserver(scan);
  rowObserver.observe(container, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-recycler-key"],
  });
}

document.addEventListener("gmgn-pnl-rescan", () => {
  document.querySelectorAll("[data-recent-pnl-rows]").forEach((container) => {
    observeRecentPnl(container);
    container.__gmgnRescan?.();
  });
});

const showFilterModal = () => {
  if (window.location.href.startsWith(`https://gmgn.ai/${CHAIN}/address`)) {
    renderPlatformCheckboxes();
    filterModal.style.display = "block";
  }
};

const toggleFilterModal = () => {
  if (!filterModal) return;
  if (filterModal.style.display === "block") {
    filterModal.style.display = "none";
  } else {
    showFilterModal();
  }
};

/**
 * Creates and draws the settings/filter modal, including platform checkboxes and close handler.
 * Appends the modal to document.body and returns the modal element.
 */
function drawFilterModal() {
  function addDoublePressHandler() {
    const lastAt = {};
    const doublePressDelay = 300;
    const click = (id) => document.getElementById(id)?.click();
    const actions = {
      i: () => click("apply-ai-filter-btn"),
      a: () => addWalletToGlobalCopy(),
      c: () => copyFilteredTokensWithHATH(),
      s: () => copySettings(),
      e: () => click("toggle-filter-edit"),
      d: () => click("toggle-show-dev-tokens"),
      o: () => click("toggle-show-only-filtered"),
      r: () => {
        clearFilterValues();
        filterTrades();
      },
    };

    document.addEventListener("keydown", (event) => {
      if (event.target?.closest?.("input, textarea, select, [contenteditable]")) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (!window.location.href.startsWith(`https://gmgn.ai/${CHAIN}/address`)) return;
      const key = String(event.key || "").toLowerCase();
      const now = Date.now();
      const repeat = now - (lastAt[key] || 0) <= doublePressDelay;
      lastAt[key] = now;
      if (key === "f") {
        if (!repeat) return;
        event.preventDefault();
        toggleFilterModal();
        return;
      }
      if (filterModal?.style.display !== "block") return;
      const run = actions[key];
      if (!run || !repeat) return;
      event.preventDefault();
      run();
    });
  }

  function renderFilterModal() {
    const modalEl = document.createElement("div");
    modalEl.id = "settings-modal";
    modalEl.innerHTML = `
        <div class="modal-content">
          <button class="close-modal-btn" title="Close (FF)">&times;</button>
          <div class="filter-modal-header">
            <h2 class="filter-modal-title">General</h2>
          </div>
          <div class="filter-fields">
            <div class="filter-field">
              <label class="filter-field-label" for="min-price">MC</label>
              <div class="filter-field-inputs">
                <input type="number" id="min-price" placeholder="Min">
                <span class="filter-field-sep">–</span>
                <input type="number" id="max-price" placeholder="Max">
              </div>
            </div>
            <div class="filter-field">
              <label class="filter-field-label" for="min-trigger-buy">Trigger Buy (${chainConfig.nativeLabel})</label>
              <div class="filter-field-inputs">
                <input type="number" id="min-trigger-buy" placeholder="Min">
                <span class="filter-field-sep">–</span>
                <input type="number" id="max-trigger-buy" placeholder="Max">
              </div>
            </div>
            <div class="filter-field">
              <label class="filter-field-label" for="min-token-age">Token Age</label>
              <div class="filter-field-inputs">
                <input type="text" id="min-token-age" placeholder="Min">
                <span class="filter-field-sep">–</span>
                <input type="text" id="max-token-age" placeholder="Max">
              </div>
            </div>
          </div>
          <div id="platforms-container" class="platforms-panel"></div>
          <div class="filter-btn-section">
            <div class="action-btn-section">
              ${
                AI_FILTER
                  ? `<button class="action-btn" id="apply-ai-filter-btn" title="Apply Copytrading AI filter (II)" aria-label="Apply Copytrading AI filter">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 3l1.6 4.8L18.5 9.5 13.6 11.1 12 16l-1.6-4.9L5.5 9.5l4.9-1.7L12 3z"></path>
                  <path d="M19 14l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z"></path>
                </svg>
              </button>`
                  : ""
              }
              <button class="action-btn" id="add-global-copy-btn" title="Add ATH and filter to Global Copy (AA)" aria-label="Add ATH and filter to Global Copy">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 5v14M5 12h14"></path>
                </svg>
              </button>
              <button class="action-btn" id="copy-ath-btn" title="Copy ATH (CC)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 12l2 2 4-4 6 6 4-4 2 2M3 6h18M3 18h18" />
                </svg>
              </button>
              <button class="action-btn" id="copy-setting-btn" title="Copy Settings (SS)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="3"></circle>
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1 1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
              </button>
            </div>
            <div class="filter-actions-right">
              <button class="action-btn" id="toggle-filter-edit" title="Edit filter (EE)" aria-label="Edit filter" aria-pressed="false">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"></path>
                </svg>
              </button>
              <button class="action-btn filter-toggle-btn" id="toggle-show-dev-tokens" title="Show Dev Tokens (DD)" data-active="false" aria-pressed="false">
                <img src="https://statics.solscan.io/solscan-img/token_creator_icon.svg" alt="Dev Tokens" style="width: 14px; height: 14px; object-fit: contain;">
              </button>
              <button class="action-btn filter-toggle-btn toggle-active" id="toggle-show-only-filtered" title="Show only filtered trades (OO)" data-active="true" aria-pressed="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              </button>
              <button class="action-btn" id="clear-btn" title="Clear filter values (RR)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                  <path d="M10 11v6"></path>
                  <path d="M14 11v6"></path>
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
                </svg>
              </button>
            </div>
          </div>
          <p id="add-global-copy-msg" class="add-result" hidden></p>
        </div>
        <aside id="filter-edit-box" hidden>
          <textarea id="filter-edit-text" spellcheck="false" aria-label="Filter text"></textarea>
        </aside>
      `;

    return modalEl;
  }

  filterModal = renderFilterModal();
  document.body.appendChild(filterModal);
  makeDraggable(filterModal);
  renderPlatformCheckboxes();

  addDoublePressHandler();

  // ------------ Event Listeners for Filter Modal ------------
  // Add event listener to the clear button
  filterModal.querySelector("#clear-btn").addEventListener("click", () => {
    clearFilterValues();
    filterTrades();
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

  const addGlobalCopyBtn = filterModal.querySelector("#add-global-copy-btn");
  if (addGlobalCopyBtn) {
    addGlobalCopyBtn.addEventListener("click", () => {
      addWalletToGlobalCopy();
    });
  }

  // Add event listener to the copy-setting-btn button
  const copySettingBtn = filterModal.querySelector("#copy-setting-btn");
  if (copySettingBtn) {
    copySettingBtn.addEventListener("click", () => {
      copySettings();
    });
  }

  const filterEditBtn = filterModal.querySelector("#toggle-filter-edit");
  const filterEditBox = filterModal.querySelector("#filter-edit-box");
  const filterEditText = filterModal.querySelector("#filter-edit-text");
  if (filterEditBtn && filterEditBox && filterEditText) {
    filterEditBtn.addEventListener("click", () => {
      const open = filterEditBox.hidden;
      if (open) filterEditText.value = settingTextForAdd();
      filterEditBox.hidden = !open;
      filterEditBtn.classList.toggle("toggle-active", open);
      filterEditBtn.setAttribute("aria-pressed", open ? "true" : "false");
      filterEditBtn.title = open ? "Close filter editor (EE)" : "Edit filter (EE)";
    });
  }

  const aiFilterBtn = filterModal.querySelector("#apply-ai-filter-btn");
  if (aiFilterBtn) {
    aiFilterBtn.addEventListener("click", () => {
      if (aiFilterBtn.classList.contains("toggle-active")) restoreFilterBeforeAi();
      else applyAiFilterFromUrl();
    });
  }

  const wireFilterToggle = (btn) => {
    if (!btn) return;
    btn.addEventListener("click", () => {
      const next = btn.dataset.active !== "true";
      setFilterToggleActive(btn, next);
      scheduleAutoFilter(true);
    });
  };
  wireFilterToggle(filterModal.querySelector("#toggle-show-dev-tokens"));
  wireFilterToggle(filterModal.querySelector("#toggle-show-only-filtered"));

  [
    "min-price",
    "max-price",
    "min-trigger-buy",
    "max-trigger-buy",
    "min-token-age",
    "max-token-age",
  ].forEach((id) => {
    const input = filterModal.querySelector(`#${id}`);
    if (!input) return;
    input.addEventListener("input", () => scheduleAutoFilter());
  });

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
    // Don't drag modal when interacting with controls / platform chips
    if (
      e.target.closest(
        "button, input, select, textarea, a, .platform-image-wrapper, label",
      )
    ) {
      return;
    }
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

const setFilterToggleActive = (btn, active) => {
  if (!btn) return;
  btn.dataset.active = active ? "true" : "false";
  btn.setAttribute("aria-pressed", active ? "true" : "false");
  btn.classList.toggle("toggle-active", !!active);
};

const isFilterToggleActive = (id, defaultValue = false) => {
  const btn = document.getElementById(id);
  if (!btn) return defaultValue;
  return btn.dataset.active === "true";
};

let autoFilterTimer = null;
const scheduleAutoFilter = (immediate = false) => {
  clearTimeout(autoFilterTimer);
  if (immediate) {
    filterTrades();
    return;
  }
  autoFilterTimer = setTimeout(() => {
    filterTrades();
  }, 500);
};

const numBound = (value) => {
  if (value == null || value === "") return null;
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : null;
};

const getFilterSettings = () => {
  const root = filterRoot();
  const minPriceEl = root.querySelector("#min-price");
  if (!minPriceEl) return null;
  const selectedPlatforms = getSelectedPlatformIds();
  return {
    showDevToken: isFilterToggleActive("toggle-show-dev-tokens"),
    showOnlyFilteredTrade: isFilterToggleActive(
      "toggle-show-only-filtered",
      true,
    ),
    minPrice: minPriceEl.value,
    maxPrice: root.querySelector("#max-price")?.value,
    minTriggerBuy: root.querySelector("#min-trigger-buy")?.value,
    maxTriggerBuy: root.querySelector("#max-trigger-buy")?.value,
    selectedPlatforms,
    selectedPlatformSet: new Set(selectedPlatforms),
    minTokenAgeTimestamp: convertTimeValueToTimestamp(
      root.querySelector("#min-token-age")?.value,
    ),
    maxTokenAgeTimestamp: convertTimeValueToTimestamp(
      root.querySelector("#max-token-age")?.value,
    ),
  };
};

const markRecentSlot = (row, hide) => {
  const slot = row?.closest?.("[data-recent-pnl-slot]");
  if (!slot) return;
  if (hide) slot.dataset.gmgnHide = "1";
  else delete slot.dataset.gmgnHide;
};

const paintFirstBuyTime = (row, key) => {
  const first = getFirstBuyFromActivities(activitiesByAddr.get(key));
  if (!first?.timestamp) return false;
  const firstTd = cellAt(row, 0);
  if (!firstTd || firstTd.querySelector(".first-tx-time")) return !!firstTd?.querySelector(".first-tx-time");
  const stamp = document.createElement("div");
  stamp.className = "first-tx-time";
  stamp.textContent = formatUTCTime(first.timestamp);
  stamp.style.cssText =
    "padding:1px 3px;border-radius:2px;background:rgba(0,0,0,0.7);color:#888;text-align:center;font-size:11px;white-space:nowrap;display:inline-block;margin-left:10px;margin-top:3px;";
  const nameRow =
    firstTd.querySelector(".text-sm.text-text-200") ||
    firstTd.querySelector('[class*="text-sm"][class*="text-text-200"]');
  if (nameRow) nameRow.appendChild(stamp);
  else firstTd.appendChild(stamp);
  return true;
};

const markRowReady = (row) => {
  const buy = row?.querySelector(".ath-info-container--buy");
  const hasBuy = !!(buy?.querySelector('[data-box="mc"]') && buy.querySelector('[data-box="amount"]'));
  const hasAth = !!row?.querySelector(".ath-info-container--sold [data-box]");
  const hasPnl = !!row?.querySelector(".ath-info-container--pnl [data-box]");
  const overlays = hasBuy && !!row?.querySelector(".first-tx-time") && (row?.dataset.gmgnNoAth === "1" || (hasAth && hasPnl));
  const colored = row?.dataset.filtered === "true" && !!row?.dataset.bar;
  if (row?.dataset.gmgnSettled === "1" && colored && overlays) row.dataset.gmgnReady = "1";
  else delete row.dataset.gmgnReady;
};

const applyFilterToRow = (list, settings = getFilterSettings()) => {
  if (!list || !settings || !isWalletListRow(list)) return false;

  const virtualRow = list.hasAttribute?.("data-recent-pnl-row");
  const setFilteredOut = () => {
    list.dataset.filtered = "false";
    delete list.dataset.tokenBarColor;
    clearTokenBar(list);
    list.dataset.gmgnSig = sheetSettingsSig();
    delete list.dataset.gmgnReady;
    if (virtualRow) {
      markRecentSlot(list, !!settings.showOnlyFilteredTrade);
      return;
    }
    if (settings.showOnlyFilteredTrade) list.style.setProperty("display", "none");
    else list.style.removeProperty("display");
  };

  const key = hrefTokenKey(list);
  if (key) list.dataset.tokenAddr = key;
  else delete list.dataset.tokenAddr;
  const loaded = key && (tradedTokenByAddr.has(key) || activitiesByAddr.has(key));
  if (!key || (virtualRow && !loaded) || tokenPassesFilter(key, settings) !== true) {
    setFilteredOut();
    return false;
  }

  list.dataset.filtered = "true";
  list.style.removeProperty("display");
  markRecentSlot(list, false);
  // Color and buy time stay off the row until ATH PnL is known, so the first
  // visible frame is the final color with buy MC, amount, ATH, and PnL.
  if (list.dataset.gmgnSettled === "1") {
    paintTokenBar(list, cachedBarColor(key, list) || "rgb(22, 58, 38)");
    paintFirstBuyTime(list, key);
    markRowReady(list);
  } else {
    clearTokenBar(list);
    delete list.dataset.gmgnReady;
  }
  list.dataset.gmgnSig = sheetSettingsSig();
  return true;
};

const recentListRoot = () => document.querySelector("[data-recent-pnl-rows]");

const setShowOnlyCompact = (on) => {
  const root = recentListRoot();
  if (!root) return;
  if (on) root.dataset.gmgnHold = "1";
  else {
    delete root.dataset.gmgnHold;
    delete root.dataset.gmgnCompact;
    root.closest(".g-table-wrapper")?.removeAttribute("data-gmgn-compact");
  }
};

const packFilteredRows = (settings = getFilterSettings()) => {
  if (!settings) return;
  const showOnly = !!settings.showOnlyFilteredTrade;
  document.querySelectorAll("[data-recent-pnl-rows] [data-recent-pnl-row], tr.g-table-row").forEach((row) => {
    applyFilterToRow(row, settings);
  });
  setShowOnlyCompact(showOnly);
};

const filterTrades = () => {
  const settings = getFilterSettings();
  if (!settings) return;
  saveFilterValues();
  rejudgeSheetFromCache();
  document.querySelectorAll(TRADE_ROW_SELECTOR).forEach((row) => {
    delete row.dataset.gmgnSig;
  });
  packFilteredRows(settings);
  scheduleSheet();
  // Rows mount after the toggle. Color and collapse them again on the next frame.
  requestAnimationFrame(() => {
    document.querySelectorAll("[data-recent-pnl-rows]").forEach((container) => {
      container.__gmgnRescan?.();
    });
  });
};

// Filtered view stays on GMGN's own Recent PnL rows.
// Matches are chosen in the background, then GMGN's list is narrowed to them.
const sheetBook = new Map();
let sheetWallet = "";
let sheetFrame = 0;
let sheetItems = [];
let sheetDone = false;
let sheetActive = 0;
const sheetPending = [];
const sheetQueued = new Set();

const scheduleSheet = () => {
  if (sheetFrame) return;
  sheetFrame = requestAnimationFrame(() => {
    sheetFrame = 0;
    publishPassBook();
  });
};

const resetSheetBook = () => {
  if (location.pathname === sheetWallet) return;
  sheetWallet = location.pathname;
  sheetBook.clear();
  sheetItems = [];
  sheetDone = false;
  sheetPending.length = 0;
  sheetQueued.clear();
  const pass = document.getElementById("gmgn-pass-book");
  if (pass) pass.textContent = JSON.stringify({ active: false, keys: [] });
  document.getElementById("gmgn-sheet")?.remove();
  const container = document.querySelector("[data-recent-pnl-rows]");
  container?.classList.remove("gmgn-sheet-on");
  container?.style.removeProperty("--gmgn-sheet-h");
  container?.removeAttribute("data-gmgn-capture");
};

const publishPassBook = () => {
  resetSheetBook();
  document.getElementById("gmgn-sheet")?.remove();
  const showOnly = isFilterToggleActive("toggle-show-only-filtered", true);
  const keys = [];
  let judged = 0;
  if (showOnly) {
    sheetItems.forEach((item) => {
      const entry = sheetBook.get(addrKey(item.address));
      if (!entry?.judged) return;
      judged += 1;
      if (entry.pass) keys.push(entry.key);
    });
  }
  // Narrow as soon as any loaded token has been judged. Waiting for the whole
  // wallet left Max MC / Max age on screen with every old token still listed.
  const active = !!(showOnly && judged > 0);
  const payload = JSON.stringify({
    active,
    showOnly,
    keys: active ? keys : [],
    sig: sheetSettingsSig(),
  });
  let node = document.getElementById("gmgn-pass-book");
  if (!node) {
    node = document.createElement("script");
    node.id = "gmgn-pass-book";
    node.type = "application/json";
    document.documentElement.appendChild(node);
  }
  if (node.textContent === payload) return;
  node.textContent = payload;
  document.dispatchEvent(new CustomEvent("gmgn-pass-book"));
};

const sheetSettingsSig = () => {
  const settings = getFilterSettings();
  if (!settings) return "";
  return JSON.stringify({
    dev: settings.showDevToken,
    min: settings.minPrice,
    max: settings.maxPrice,
    buyMin: settings.minTriggerBuy,
    buyMax: settings.maxTriggerBuy,
    ageMin: settings.minTokenAgeTimestamp,
    ageMax: settings.maxTokenAgeTimestamp,
    platforms: settings.selectedPlatforms,
  });
};

const rejudgeSheetFromCache = () => {
  const settings = getFilterSettings();
  const sig = sheetSettingsSig();
  if (!settings) return;
  let changed = false;
  sheetBook.forEach((entry, key) => {
    if (!activitiesByAddr.has(key) && !tradedTokenByAddr.has(key)) return;
    const pass = tokenPassesFilter(key, settings) === true;
    if (entry.pass === pass && entry.sig === sig) return;
    entry.sig = sig;
    entry.pass = pass;
    if (!pass && entry.el) {
      entry.el.remove();
      entry.el = null;
      entry.html = "";
    }
    changed = true;
  });
  if (changed) scheduleSheet();
};

const pumpSheet = () => {
  const settings = getFilterSettings();
  if (!settings) {
    if (sheetPending.length) setTimeout(pumpSheet, 400);
    return;
  }
  while (sheetActive < 8 && sheetPending.length) {
    const item = sheetPending.shift();
    sheetActive += 1;
    judgeHolding(item, settings)
      .catch(() => {})
      .finally(() => {
        sheetActive -= 1;
        pumpSheet();
      });
  }
};

const judgeHolding = async (item, settings) => {
  const key = addrKey(item.address);
  const sig = sheetSettingsSig();
  const prev = sheetBook.get(key);
  if (prev?.sig === sig && prev.judged) return;
  const entry = prev || {
    key,
    address: item.address,
    symbol: item.symbol,
    logo: item.logo,
    lastActive: item.lastActive,
    order: item.order,
    el: null,
  };
  entry.order = item.order;
  entry.symbol = item.symbol || entry.symbol;
  entry.logo = item.logo || entry.logo;
  entry.lastActive = item.lastActive || entry.lastActive;
  try {
    const filterData = await loadTokenFilterData(item.address);
    rememberTokenData(item.address, filterData.tokenInfo, filterData.activities, filterData.launchpadInfo);
    entry.pass = tokenPassesFilter(key, getFilterSettings()) === true;
  } catch {
    entry.pass = false;
  }
  entry.sig = sheetSettingsSig();
  entry.judged = true;
  sheetBook.set(key, entry);
  scheduleSheet();
};

const ingestHoldings = () => {
  resetSheetBook();
  const node = document.getElementById("gmgn-holdings-book");
  if (!node?.textContent) return;
  let payload = null;
  try {
    payload = JSON.parse(node.textContent);
  } catch {
    return;
  }
  sheetItems = Array.isArray(payload.items) ? payload.items : [];
  sheetDone = !!payload.done;
  const settings = getFilterSettings();
  const sig = sheetSettingsSig();
  sheetItems.forEach((item) => {
    if (!item?.address) return;
    const key = addrKey(item.address);
    const prev = sheetBook.get(key);
    if (prev) {
      prev.order = item.order;
      prev.symbol = item.symbol || prev.symbol;
      prev.logo = item.logo || prev.logo;
      prev.lastActive = item.lastActive || prev.lastActive;
    }
    if (sheetQueued.has(key) || (prev?.judged && prev.sig === sig)) return;
    sheetQueued.add(key);
    sheetPending.push(item);
  });
  if (settings) pumpSheet();
  scheduleSheet();
};

document.addEventListener("gmgn-holdings", ingestHoldings);

const tokenPassesFilter = (key, settings) => {
  if (!settings || !key) return false;
  if (!tradedTokenByAddr.has(key) && !activitiesByAddr.has(key)) return null;
  const token = tradedTokenByAddr.get(key);
  const launchpadInfo = launchpadByAddr.get(key);
  if (!settings.showDevToken && devTokenSet.has(key)) return false;
  const acts = activitiesByAddr.get(key) || [];
  const firstBuyPoint = getFirstBuyFromActivities(acts);
  if (!firstBuyPoint?.timestamp) return false;
  const firstBuyAmountFilter = Number(getFirstBuyAmountNative(firstBuyPoint, token));
  const firstBuyMCFilter = getFirstBuyMcK(firstBuyPoint, token);
  const minPrice = numBound(settings.minPrice);
  const maxPrice = numBound(settings.maxPrice);
  const minTriggerBuy = numBound(settings.minTriggerBuy);
  const maxTriggerBuy = numBound(settings.maxTriggerBuy);
  if (minPrice != null && (firstBuyMCFilter == null || firstBuyMCFilter < minPrice)) return false;
  if (maxPrice != null && (firstBuyMCFilter == null || firstBuyMCFilter > maxPrice)) return false;
  if (minTriggerBuy != null && !(firstBuyAmountFilter >= minTriggerBuy)) return false;
  if (maxTriggerBuy != null && !(firstBuyAmountFilter <= maxTriggerBuy)) return false;
  const deltaTimestamp = tokenAgeSeconds(token, firstBuyPoint);
  if (settings.minTokenAgeTimestamp != null && (deltaTimestamp == null || deltaTimestamp < settings.minTokenAgeTimestamp)) return false;
  if (settings.maxTokenAgeTimestamp != null && (deltaTimestamp == null || deltaTimestamp > settings.maxTokenAgeTimestamp)) return false;
  const catalogIds = FILTER_PLATFORM_IDS;
  const selectedIds = settings.selectedPlatforms;
  if (selectedIds.length > 0 && selectedIds.length < catalogIds.length) {
    const platformId = getFilterPlatformIdForToken(token, launchpadInfo, firstBuyPoint?.timestamp);
    if (!settings.selectedPlatformSet.has(platformId)) return false;
  } else if (selectedIds.length === 0) return false;
  return true;
};

const getFilteredInRows = () => {
  const real = [
    ...document.querySelectorAll(`tr.g-table-row[data-filtered="true"]`),
    ...document.querySelectorAll(`[data-recent-pnl-rows] [data-recent-pnl-row][data-filtered="true"]`),
  ];
  const seen = new Set(real.map((row) => row.dataset.tokenAddr).filter(Boolean));
  const sheetRows = [...sheetBook.values()]
    .filter((entry) => entry.pass && entry.el && !seen.has(entry.key))
    .sort((a, b) => a.order - b.order)
    .map((entry) => entry.el);
  if (real.length || sheetRows.length) return [...real, ...sheetRows];
  return document.querySelectorAll(TRADE_ROW_SELECTOR);
};
const getTokenNameFromRow = (list, link, tokenAddress) => {
  const nameEl =
    link?.querySelector(
      "div:nth-child(2) > div:nth-child(2) > div > div:nth-child(1) > div",
    ) ||
    link?.querySelector("[class*='token']") ||
    list?.querySelector("td:nth-child(1) a");
  const fromDom = (nameEl?.textContent || link?.textContent || "").trim().split(/\s+/)[0];
  if (fromDom) return fromDom;

  const token = tradedTokenByAddr.get(addrKey(tokenAddress));
  return token?.symbol || token?.name || tokenAddress?.slice(0, 6) || "";
};

const parseFirstBuyDateToTs = (dateStr) => {
  const [month, day] = String(dateStr || "")
    .split("/")
    .map((n) => parseInt(n, 10));
  if (!month || !day) return 0;
  const now = new Date();
  let year = now.getFullYear();
  const ts = new Date(year, month - 1, day).getTime();
  if (ts > Date.now() + 86400000) {
    return new Date(year - 1, month - 1, day).getTime() / 1000;
  }
  return ts / 1000;
};

const writeClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch (err) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    if (!ok) throw err;
  }
};

const copyFilteredTokensWithHATH = async () => {
  const output = buildAthCopyText();
  if (!output) {
    console.log("No filtered tokens with PNL data found");
    return;
  }
  try {
    await writeClipboard(output);
    flashButton("copy-ath-btn");
  } catch (err) {
    console.error("Failed to copy to clipboard:", err);
  }
};

const pnlNumber = (value) => {
  if (value == null || value === "") return null;
  const match = String(value).replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const n = parseFloat(match[0]);
  return Number.isFinite(n) ? n : null;
};

const splitAthText = (text) => {
  const match = String(text || "").trim().match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (!match) return { ath: "", duration: "" };
  return { ath: match[1].trim(), duration: match[2].trim() };
};

const rememberAth = (bucket, seen, record) => {
  const key = record.key || record.tokenName;
  if (!key || seen.has(key)) return;
  const aPNL = pnlNumber(record.aPnl);
  const hPNL = pnlNumber(record.hPnl);
  let maxPNL = null;
  let maxATH = "";
  let maxDuration = "";
  if (aPNL !== null && hPNL !== null) {
    if (aPNL > hPNL) {
      maxPNL = aPNL;
      maxATH = record.aAth || "";
      maxDuration = record.aDuration || "";
    } else {
      maxPNL = hPNL;
      maxATH = record.hAth || "";
      maxDuration = record.hDuration || "";
    }
  } else if (aPNL !== null) {
    maxPNL = aPNL;
    maxATH = record.aAth || "";
    maxDuration = record.aDuration || "";
  } else if (hPNL !== null) {
    maxPNL = hPNL;
    maxATH = record.hAth || "";
    maxDuration = record.hDuration || "";
  }
  if (maxPNL === null || !maxATH) return;
  seen.add(key);
  const multiplier = maxPNL / 100 + 1;
  const multiplierStr =
    (multiplier % 1 === 0 ? multiplier.toString() : multiplier.toFixed(0)) + "x";
  bucket.push({
    ath: maxATH,
    pnl: multiplierStr,
    duration: maxDuration,
    tokenName: record.tokenName || key,
    firstBuyDate: record.firstBuyDate || "",
    firstBuyTs: Number(record.firstBuyTs) || parseFirstBuyDateToTs(record.firstBuyDate),
  });
};

const buildAthCopyText = () => {
  const filteredTokens = [];
  const seen = new Set();

  sheetBook.forEach((entry) => {
    if (!entry?.pass) return;
    rememberAth(filteredTokens, seen, {
      key: entry.key,
      tokenName: entry.symbol || entry.key,
      aPnl: entry.aPnl,
      hPnl: entry.hPnl,
      aAth: entry.aAth,
      hAth: entry.hAth,
      aDuration: entry.aDuration,
      hDuration: entry.hDuration,
      firstBuyDate: entry.firstBuyDate,
      firstBuyTs: entry.firstBuyTs,
    });
  });

  document
    .querySelectorAll('[data-recent-pnl-row][data-filtered="true"], tr.g-table-row[data-filtered="true"]')
    .forEach((list) => {
      const link = tokenLinkInRow(list);
      const tokenAddress = link ? getTokenAddressFromHref(link.href) : list.dataset.tokenAddr;
      const key = addrKey(tokenAddress);
      const soldHold = splitAthText(list.querySelector('.ath-info-container--sold [data-box="hold"]')?.textContent);
      const soldFour = splitAthText(list.querySelector('.ath-info-container--sold [data-box="fourh"]')?.textContent);
      rememberAth(filteredTokens, seen, {
        key,
        tokenName: getTokenNameFromRow(list, link, tokenAddress),
        aPnl: list.dataset.aPnl || list.querySelector('.ath-info-container--pnl [data-box="fourh"]')?.textContent,
        hPnl: list.dataset.hPnl || list.querySelector('.ath-info-container--pnl [data-box="hold"]')?.textContent,
        aAth: list.dataset.aAth || soldFour.ath,
        hAth: list.dataset.hAth || soldHold.ath,
        aDuration: list.dataset.aDuration || soldFour.duration,
        hDuration: list.dataset.hDuration || soldHold.duration,
        firstBuyDate: list.dataset.firstBuyDate,
        firstBuyTs: list.dataset.firstBuyTs,
      });
    });

  filteredTokens.sort((a, b) => (b.firstBuyTs || 0) - (a.firstBuyTs || 0));
  const recent = filteredTokens.slice(0, 6);
  if (!recent.length) return "";

  let output = "ATH:\n";
  for (const token of recent) {
    const dateSuffix = token.firstBuyDate ? ` ${token.firstBuyDate}` : "";
    output += `-${dateSuffix}: ${token.ath} (${token.tokenName}) - ${token.pnl} (${token.duration})\n`;
  }
  return output;
};

const flashButton = (id) => {
  const btn = document.getElementById(id);
  if (!btn) return;
  const originalHTML = btn.innerHTML;
  btn.innerHTML = `<img src="${chrome.runtime.getURL("images/check.png")}" style="width: 16px; height: 16px;">`;
  setTimeout(() => {
    btn.innerHTML = originalHTML;
  }, 2000);
};

const LIMIT_LADDER = ["2x 30%", "3x 30%", "5x 50%", "10x 50%", "20x 50%", "40x 50%"];

const withDefaultLimitOrder = (text) => {
  const body = String(text || "").replace(/\s+$/, "");
  if (/^\d+(?:\.\d+)?x\s+\d+%$/im.test(body)) return `${body}\n`;
  return `${body}\n\n${LIMIT_LADDER.join("\n")}\n`;
};

const filterEditOpen = () => {
  const box = document.getElementById("filter-edit-box");
  return Boolean(box && !box.hidden);
};

const settingTextForAdd = () => `${buildFilterText().trimEnd()}\n\n${LIMIT_LADDER.join("\n")}`;

const settingTextInUse = () => {
  if (!filterEditOpen()) return "";
  const text = document.getElementById("filter-edit-text");
  return text ? text.value : "";
};

const buildFilterText = () => {
  const minPrice = document.getElementById("min-price").value;
  const maxPrice = document.getElementById("max-price").value;
  const minTriggerBuy = document.getElementById("min-trigger-buy").value;
  const maxTriggerBuy = document.getElementById("max-trigger-buy").value;
  const minTokenAge = document.getElementById("min-token-age").value;
  const maxTokenAge = document.getElementById("max-token-age").value;
  const invest = settingJson?.invest || chainConfig.defaultInvest || "1.5";

  let output = `Invest: ${invest}\n`;
  output += "Follow Sell\n\n";
  if (minPrice) output += `Min MC: ${minPrice}k\n`;
  if (maxPrice) output += `Max MC: ${maxPrice}K\n`;
  if (minTriggerBuy) output += `Min Trigger: ${minTriggerBuy}\n`;
  if (maxTriggerBuy) output += `Max Trigger: ${maxTriggerBuy}\n`;
  if (minTokenAge) output += `Min Age: ${formatAgeForCopy(minTokenAge)}\n`;
  if (maxTokenAge) output += `Max Age: ${formatAgeForCopy(maxTokenAge)}\n`;
  return output;
};

const stripNativeUnits = (text) =>
  String(text || "").replace(
    /^((?:Min|Max) Trigger:\s*\S+)\s+(?:SOL|BNB|ETH|HYPE|USDC)\b/gim,
    "$1",
  );

const copySettings = () => {
  const text = stripNativeUnits(
    withDefaultLimitOrder(filterEditOpen() ? settingTextInUse() : buildFilterText()),
  );
  navigator.clipboard
    .writeText(text)
    .then(() => flashButton("copy-setting-btn"))
    .catch((err) => {
      console.error("Failed to copy settings to clipboard:", err);
    });
};

const showAddMessage = (ok, text) => {
  const el = document.getElementById("add-global-copy-msg");
  if (!el) return;
  el.hidden = false;
  el.className = ok ? "add-result ok" : "add-result bad";
  el.textContent = text;
};

const addWalletToGlobalCopy = async () => {
  const btn = document.getElementById("add-global-copy-btn");
  const ath = buildAthCopyText();
  if (!ath) {
    showAddMessage(false, "Not added. No filtered trades have an ATH yet.");
    return;
  }
  const setting = filterEditOpen() ? settingTextInUse().trimEnd() : settingTextForAdd();
  const description = `${ath.trimEnd()}\n\nB`;
  if (btn) btn.disabled = true;
  showAddMessage(true, "Adding…");
  try {
    const res = await fetch("http://127.0.0.1:5055/api/global-copy/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chain: CHAIN,
        address: makerAddress,
        description,
        setting,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 404) {
      throw new Error("Restart npm run serve, then try again. The add route is not loaded yet.");
    }
    if (!res.ok) throw new Error(data.error || "Could not add to Global Copy");
    if (data.skipped) {
      showAddMessage(false, `Not added. ${data.message || "Rascal already has this wallet."}`);
      return;
    }
    showAddMessage(true, data.message || "Added to Global Copy for Rascal.");
    flashButton("add-global-copy-btn");
  } catch (err) {
    const reason = /failed to fetch|networkerror/i.test(String(err.message || err))
      ? "The copytrading server is not running."
      : err.message || "Could not add to Global Copy";
    showAddMessage(false, `Not added. ${reason}`);
  } finally {
    if (btn) btn.disabled = false;
  }
};

const openGraphs = () => {
  const tokenList = getFilteredInRows();
  const tokenAddresses = Array.from(tokenList)
    .map((list) => {
      const link = tokenLinkInRow(list);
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
  try {
    if (IS_EVM) devAddress = String(devAddress || "").toLowerCase();
    const baseParams = `device_id=${gmgnCrendentials.deviceId}&fp_did=${gmgnCrendentials.fpDid}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${gmgnCrendentials.tzName}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&os=web`;
    const extraParams = IS_EVM
      ? `&chain=${CHAIN}&address=${devAddress}`
      : "&worker=0";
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
    const tokens = responseData?.data?.tokens;
    return Array.isArray(tokens) ? tokens : [];
  } catch (err) {
    console.error("Failed to fetch dev tokens:", err);
    return [];
  }
};

const TAB_BAR_FILTER_ID = "gmgn-helper-filter-tab";
const TAB_BAR_OPEN_CHARTS_ID = "gmgn-helper-open-charts-tab";
const TABLE_TAB_BAR_RE = /Recent\s*PnL|Deployed\s*Tokens/i;

const findAddressPageTabBar = () => {
  const markerTab = [...document.querySelectorAll('[role="tab"]')].find((tab) =>
    TABLE_TAB_BAR_RE.test((tab.textContent || "").trim()),
  );
  if (markerTab) {
    return (
      markerTab.closest('div[data-sentry-component="BaseTabs"]') ||
      markerTab.closest('[role="tablist"]') ||
      markerTab.parentElement
    );
  }
  return null;
};

const tabBarButtonsInPlace = (tabs) => {
  const filterBtn = document.getElementById(TAB_BAR_FILTER_ID);
  return !!(tabs && filterBtn && filterBtn.parentElement === tabs);
};

const injectTabBarButtons = () => {
  const tabs = findAddressPageTabBar();
  if (!tabs) return false;
  if (tabBarButtonsInPlace(tabs)) return true;

  const existingFilter = document.getElementById(TAB_BAR_FILTER_ID);
  const existingCharts = document.getElementById(TAB_BAR_OPEN_CHARTS_ID);
  if (existingFilter) {
    tabs.appendChild(existingFilter);
    if (existingCharts) tabs.appendChild(existingCharts);
    return true;
  }

  const sampleTab =
    tabs.querySelector('[role="tab"][aria-selected="false"]') ||
    tabs.querySelector("button, [role='tab']");
  const tabClass = sampleTab?.className || "chakra-tabs__tab css-1leqcho";
  const sampleStyle = sampleTab ? window.getComputedStyle(sampleTab) : null;

  const makeTabButton = (id, label, title, onClick) => {
    const btn = document.createElement("button");
    btn.id = id;
    btn.type = "button";
    btn.className = `${tabClass} gmgn-helper-tab-btn`;
    btn.setAttribute("role", "tab");
    btn.setAttribute("type", "button");
    btn.setAttribute("aria-disabled", "false");
    btn.setAttribute("aria-selected", "false");
    btn.setAttribute("tabindex", "-1");
    btn.textContent = label;
    btn.title = title;
    if (sampleStyle) {
      btn.style.fontSize = sampleStyle.fontSize;
      btn.style.fontFamily = sampleStyle.fontFamily;
      btn.style.fontWeight = sampleStyle.fontWeight;
      btn.style.height = sampleStyle.height;
    }
    btn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      onClick();
    });
    return btn;
  };

  const filterBtn = makeTabButton(
    TAB_BAR_FILTER_ID,
    "Filter",
    "Open or close the filter (FF)",
    toggleFilterModal,
  );
  filterBtn.style.marginLeft = "8px";

  const openChartsBtn = makeTabButton(
    TAB_BAR_OPEN_CHARTS_ID,
    "Open Charts",
    "Open filtered token charts",
    openGraphs,
  );

  tabs.appendChild(filterBtn);
  tabs.appendChild(openChartsBtn);
  return true;
};

const addOpenButton = () => {
  const tryInject = () => injectTabBarButtons();
  if (!tryInject()) {
    const retry = setInterval(() => {
      if (tryInject()) clearInterval(retry);
    }, 300);
    setTimeout(() => clearInterval(retry), 20000);
  }

  let injectScheduled = false;
  const observer = new MutationObserver(() => {
    if (injectScheduled) return;
    injectScheduled = true;
    setTimeout(() => {
      injectScheduled = false;
      const tabs = findAddressPageTabBar();
      if (!tabBarButtonsInPlace(tabs)) tryInject();
    }, 250);
  });
  observer.observe(document.body, { childList: true, subtree: true });
};

// ---------------------------------------------------------
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const waitForEl = (selector, timeout = 5000, root = document) =>
  new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      const el = root.querySelector(selector);
      if (el) return resolve(el);
      if (Date.now() - start >= timeout) {
        return reject(new Error(`Timeout waiting for ${selector}`));
      }
      requestAnimationFrame(tick);
    };
    tick();
  });

const setNativeInputValue = (input, value) => {
  if (!input) return;
  const proto = window.HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
  if (descriptor?.set) {
    descriptor.set.call(input, value);
  } else {
    input.value = value;
  }
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
};

const findTokenTradesTab = () =>
  document.querySelector('[role="tab"][id$="-tab-activity"]') ||
  [...document.querySelectorAll('[role="tab"]')].find((tab) =>
    /\bTrades\b/i.test(tab.textContent || ""),
  );

const findOtherTokenTab = () =>
  document.querySelector('[role="tab"][id$="-tab-holding"]') ||
  document.querySelector('[role="tab"][id$="-tab-holders"]') ||
  [...document.querySelectorAll('[role="tab"]')].find((tab) => {
    const id = tab.id || "";
    return id && !/-tab-activity$/i.test(id);
  });

const clickTokenTab = (tab) => {
  if (!tab) return false;
  const target = tab.matches?.('[role="tab"]')
    ? tab
    : tab.querySelector?.('[role="tab"]') || tab;
  // Full pointer sequence — GMGN tabs often ignore bare .click() when already active
  ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach(
    (type) => {
      target.dispatchEvent(
        new MouseEvent(type, { bubbles: true, cancelable: true, view: window }),
      );
    },
  );
  return true;
};

/** Token page: Trades → All → maker filter → paste saved target → Trades again */
const filterTokenPageBySavedTarget = async () => {
  const target =
    loadSavedTargetAddress() || getMakerFromUrl() || "";
  if (!target) {
    console.warn("No saved target address for token maker filter");
    return;
  }

  clickTokenTab(findTokenTradesTab());
  await sleep(350);

  try {
    const allTag = await waitForEl('[data-testid="filter-tag-All"]', 4000);
    allTag.click();
  } catch (_) {}
  await sleep(250);

  try {
    const filterBtn = await waitForEl(
      '[data-testid="activity-header-maker-filter"]',
      4000,
    );
    const trigger =
      filterBtn.closest('button[aria-haspopup="dialog"]') || filterBtn;
    trigger.click();
  } catch (_) {
    console.warn("Maker filter button not found");
    return;
  }
  await sleep(400);

  let input = null;
  try {
    input = await waitForEl(
      'input.pi-input[data-sentry-source-file="FilterWallet.tsx"]',
      2500,
    );
  } catch (_) {
    input =
      document.querySelector('[role="dialog"] input.pi-input') ||
      document.querySelector(".pi-input-inside-wrap input.pi-input");
  }
  if (input) {
    input.focus();
    setNativeInputValue(input, target);
    await sleep(200);
    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        code: "Enter",
        keyCode: 13,
        which: 13,
        bubbles: true,
      }),
    );
    input.blur();
  } else {
    console.warn("Maker filter input not found");
  }

  // Close filter popover, then force Trades re-select (switch away → back)
  await sleep(200);
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
  await sleep(200);

  const otherTab = findOtherTokenTab();
  if (otherTab) {
    clickTokenTab(otherTab);
    await sleep(300);
  }
  clickTokenTab(findTokenTradesTab());
};

const initTokenPageHotkeys = () => {
  let lastGKeyPressTime = 0;
  const doublePressDelay = 300;

  document.addEventListener("keydown", (event) => {
    if (event.target.closest("input, textarea, select, [contenteditable]")) {
      return;
    }
    if (
      (event.key !== "g" && event.key !== "G") ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }

    const currentTime = Date.now();
    if (currentTime - lastGKeyPressTime <= doublePressDelay) {
      event.preventDefault();
      filterTokenPageBySavedTarget();
    }
    lastGKeyPressTime = currentTime;
  });
};

const main = async () => {
  if (window.location.href.startsWith(`https://gmgn.ai/${CHAIN}/address`)) {
    drawFilterModal();
    addOpenButton();
    watchTargetUserDescription();
    saveTargetAddress(makerAddress);

    // Get necessary data
    devTokens = (await getDevTokens(makerAddress)) || [];
    devTokenSet = new Set(devTokens.map((t) => addrKey(t.token_address)));
    await getFakeTokens();

    if (chainConfig.priceSymbol) {
      try {
        NATIVE_PRICE = parseFloat(await getNativeTokenPrice()) || NATIVE_PRICE;
      } catch (_) {}
    }
    await getTargetDescription();

    // Wait for the table to be loaded
    const checkTableContent = setInterval(() => {
      document.querySelectorAll("[data-recent-pnl-rows]").forEach((container) => {
        observeRecentPnl(container);
        container.__gmgnRescan?.();
      });
      document.querySelectorAll(".g-table-content > table").forEach(observeTable);
    }, 500);

    loadFilterValues();
    document.querySelectorAll("[data-recent-pnl-rows]").forEach(observeRecentPnl);
    document.documentElement.dataset.gmgnFilterReady = "1";
  } else if (
    window.location.href.startsWith(`https://gmgn.ai/${CHAIN}/token`)
  ) {
    const makerFromUrl = getMakerFromUrl();
    if (makerFromUrl) saveTargetAddress(makerFromUrl);
    initTokenPageHotkeys();
  }

  console.log("--------------- Main function executed."); // Log when the main function is executed
};

// Add localStorage functions for saving and loading filter values
const stripMcK = (value) => {
  if (value == null || value === "") return "";
  const n = parseFloat(String(value).replace(/[kK]$/, ""));
  return Number.isFinite(n) ? String(n) : "";
};

const hasDescriptionFilters = (s) =>
  !!(
    s &&
    (s.min_mc ||
      s.max_mc ||
      s.min_trigger != null ||
      s.max_trigger != null ||
      s.min_age ||
      s.max_age ||
      s.invest)
  );

const applySettingJsonToModal = () => {
  const minPriceEl = document.getElementById("min-price");
  if (!minPriceEl) return false;
  const aiBtn = document.getElementById("apply-ai-filter-btn");
  aiBtn?.classList.remove("toggle-active");
  if (aiBtn) aiBtn.title = "Apply Copytrading AI filter (II)";
  minPriceEl.value = stripMcK(settingJson?.min_mc);
  document.getElementById("max-price").value = stripMcK(settingJson?.max_mc);
  document.getElementById("min-trigger-buy").value =
    settingJson?.min_trigger ?? "";
  document.getElementById("max-trigger-buy").value =
    settingJson?.max_trigger ?? "";
  document.getElementById("min-token-age").value = settingJson?.min_age || "";
  document.getElementById("max-token-age").value = settingJson?.max_age || "";
  return true;
};

const fillFiltersFromDescriptionText = (text) => {
  const raw = String(text || "").trim();
  if (!/invest\s*:|min mc|max mc|min trigger|max trigger|min age|max age|follow sell/i.test(raw)) {
    return;
  }
  settingJson = parseSettingString(raw);
  if (applySettingJsonToModal()) scheduleAutoFilter(true);
};

const watchTargetUserDescription = () => {
  let debounceTimer = null;
  const bind = (panel) => {
    fillFiltersFromDescriptionText(panel.innerText);
    const observer = new MutationObserver(() => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        fillFiltersFromDescriptionText(panel.innerText);
      }, 150);
    });
    observer.observe(panel, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
  };

  const panel = document.getElementById("target-user-description");
  if (panel) {
    bind(panel);
    return;
  }
  const retry = setInterval(() => {
    const el = document.getElementById("target-user-description");
    if (!el) return;
    clearInterval(retry);
    bind(el);
  }, 200);
  setTimeout(() => clearInterval(retry), 30000);
};

const FILTER_STORAGE_KEY = `gmgnFilterValues:${CHAIN}`;
const LEGACY_FILTER_KEY = "gmgnFilterValues";

const readFilterBlob = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
};

/** Per-chain blob wins. The old shared blob only seeds a chain that has never been saved. */
const readSavedFilter = () => {
  const scoped = readFilterBlob(FILTER_STORAGE_KEY);
  if (scoped) return { ...scoped, scoped: true };
  const legacy = readFilterBlob(LEGACY_FILTER_KEY) || {};
  return {
    minPrice: legacy.minPrice || "",
    maxPrice: legacy.maxPrice || "",
    minTriggerBuy: legacy.minTriggerBuy || "",
    maxTriggerBuy: legacy.maxTriggerBuy || "",
    minTokenAge: legacy.minTokenAge || "",
    maxTokenAge: legacy.maxTokenAge || "",
    showDevToken: legacy.showDevToken,
    scoped: false,
  };
};

const saveFilterValues = () => {
  const root = filterRoot();
  const valueOf = (id) => root.querySelector(`#${id}`)?.value || "";
  const filterValues = {
    minPrice: valueOf("min-price"),
    maxPrice: valueOf("max-price"),
    minTriggerBuy: valueOf("min-trigger-buy"),
    maxTriggerBuy: valueOf("max-trigger-buy"),
    minTokenAge: valueOf("min-token-age"),
    maxTokenAge: valueOf("max-token-age"),
    selectedPlatforms: getSelectedPlatformIds(),
    platformCatalog: FILTER_PLATFORM_IDS.slice(),
    showDevToken: isFilterToggleActive("toggle-show-dev-tokens"),
    showOnlyFilteredTrade: isFilterToggleActive(
      "toggle-show-only-filtered",
      true,
    ),
  };
  localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(filterValues));
};

let filterBeforeAi = null;

const readModalFilter = () => ({
  minPrice: document.getElementById("min-price")?.value || "",
  maxPrice: document.getElementById("max-price")?.value || "",
  minTriggerBuy: document.getElementById("min-trigger-buy")?.value || "",
  maxTriggerBuy: document.getElementById("max-trigger-buy")?.value || "",
  minTokenAge: document.getElementById("min-token-age")?.value || "",
  maxTokenAge: document.getElementById("max-token-age")?.value || "",
  platforms: getSelectedPlatformIds(),
  showDevToken: isFilterToggleActive("toggle-show-dev-tokens"),
  showOnlyFiltered: isFilterToggleActive("toggle-show-only-filtered", true),
});

const writeModalFilter = (saved) => {
  if (!saved) return false;
  const minPriceEl = document.getElementById("min-price");
  if (!minPriceEl) return false;
  minPriceEl.value = saved.minPrice || "";
  document.getElementById("max-price").value = saved.maxPrice || "";
  document.getElementById("min-trigger-buy").value = saved.minTriggerBuy || "";
  document.getElementById("max-trigger-buy").value = saved.maxTriggerBuy || "";
  document.getElementById("min-token-age").value = saved.minTokenAge || "";
  document.getElementById("max-token-age").value = saved.maxTokenAge || "";
  setPlatformCheckboxes(
    saved.platforms?.length ? saved.platforms : FILTER_PLATFORM_IDS,
    { allIfEmpty: true },
  );
  setFilterToggleActive(
    document.getElementById("toggle-show-dev-tokens"),
    Boolean(saved.showDevToken),
  );
  setFilterToggleActive(
    document.getElementById("toggle-show-only-filtered"),
    saved.showOnlyFiltered !== false,
  );
  return true;
};

const applyAiFilterFromUrl = () => {
  if (!AI_FILTER) return false;
  const minPriceEl = document.getElementById("min-price");
  if (!minPriceEl) return false;
  const aiBtn = document.getElementById("apply-ai-filter-btn");
  if (!aiBtn?.classList.contains("toggle-active")) filterBeforeAi = readModalFilter();
  minPriceEl.value = AI_FILTER.minPrice;
  document.getElementById("max-price").value = AI_FILTER.maxPrice;
  document.getElementById("min-trigger-buy").value = AI_FILTER.minTriggerBuy;
  document.getElementById("max-trigger-buy").value = AI_FILTER.maxTriggerBuy;
  document.getElementById("min-token-age").value = AI_FILTER.minTokenAge;
  document.getElementById("max-token-age").value = AI_FILTER.maxTokenAge;
  if (AI_FILTER.platforms?.length) setPlatformCheckboxes(AI_FILTER.platforms);
  else setPlatformCheckboxes(FILTER_PLATFORM_IDS, { allIfEmpty: true });
  setFilterToggleActive(document.getElementById("toggle-show-only-filtered"), true);
  aiBtn?.classList.add("toggle-active");
  if (aiBtn) aiBtn.title = "Restore previous filter (II)";
  scheduleAutoFilter(true);
  return true;
};

const restoreFilterBeforeAi = () => {
  const aiBtn = document.getElementById("apply-ai-filter-btn");
  aiBtn?.classList.remove("toggle-active");
  if (aiBtn) aiBtn.title = "Apply Copytrading AI filter (II)";
  if (writeModalFilter(filterBeforeAi)) scheduleAutoFilter(true);
};

const loadFilterValues = () => {
  try {
    const savedValues = readSavedFilter();
    const root = filterRoot();
    if (hasDescriptionFilters(settingJson)) {
      applySettingJsonToModal();
    } else {
      const setValue = (id, value) => {
        const el = root.querySelector(`#${id}`);
        if (el) el.value = value || "";
      };
      setValue("min-price", savedValues.minPrice);
      setValue("max-price", savedValues.maxPrice);
      setValue("min-trigger-buy", savedValues.minTriggerBuy);
      setValue("max-trigger-buy", savedValues.maxTriggerBuy);
      setValue("min-token-age", savedValues.minTokenAge);
      setValue("max-token-age", savedValues.maxTokenAge);
    }

    if (savedValues.scoped && Array.isArray(savedValues.selectedPlatforms)) {
      const catalog = Array.isArray(savedValues.platformCatalog)
        ? savedValues.platformCatalog
        : [];
      const hadAll =
        catalog.length > 0 &&
        catalog.every((id) => savedValues.selectedPlatforms.includes(id));
      setPlatformCheckboxes(
        hadAll
          ? FILTER_PLATFORM_IDS
          : normalizeSavedPlatformIds(savedValues.selectedPlatforms),
      );
    }

    if (savedValues.showDevToken !== undefined) {
      setFilterToggleActive(
        document.getElementById("toggle-show-dev-tokens"),
        !!savedValues.showDevToken,
      );
    }

    setFilterToggleActive(
      document.getElementById("toggle-show-only-filtered"),
      savedValues.showOnlyFilteredTrade !== false,
    );
    scheduleAutoFilter(true);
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

  // Reset platform checkboxes to all selected and dev back to its default (hidden).
  setPlatformCheckboxes(getFilterPlatformCatalog().map((p) => p.id));
  setFilterToggleActive(document.getElementById("toggle-show-dev-tokens"), false);

  localStorage.removeItem(FILTER_STORAGE_KEY);
};

const getTargetDescription = async () => {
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
        targetDescription = response.target;
        const capitalizedUsername =
          USERNAME.charAt(0).toUpperCase() + USERNAME.slice(1).toLowerCase();
        let setting = targetDescription.settings[capitalizedUsername];

        if (!setting) {
          // Get first item of settings
          setting =
            targetDescription.settings[
              Object.keys(targetDescription.settings)[0]
            ];
        }

        settingJson = parseSettingString(setting);
        if (hasDescriptionFilters(settingJson) && applySettingJsonToModal()) {
          scheduleAutoFilter(true);
        } else {
          applyAiFilterFromUrl();
        }
      } else {
        applyAiFilterFromUrl();
        console.error(
          "Failed to fetch target description:",
          response?.error || "Unknown error",
        );
      }
    },
  );
};

main();
