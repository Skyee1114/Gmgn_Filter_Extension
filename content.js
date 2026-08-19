const makerAddress = window.location.href
  .split("/")
  .pop()
  .split("_")
  .pop()
  .split("?")[0];
const getChainFromUrl = () => {
  const match = window.location.pathname.match(/^\/(sol|bsc|robinhood)(\/|$)/);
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

const CHAIN_CONFIG = {
  sol: {
    isEvm: false,
    nativeLabel: "SOL",
    buyThresholds: [0.5, 5],
    buyAmountDecimals: 2,
    priceSymbol: null,
    defaultNativePrice: 0,
    nativeQuoteSymbols: ["SOL", "WSOL"],
  },
  bsc: {
    isEvm: true,
    nativeLabel: "BNB",
    buyThresholds: [0.05, 0.5],
    buyAmountDecimals: 2,
    priceSymbol: "BNBUSDT",
    defaultNativePrice: 1100,
    nativeQuoteSymbols: ["BNB", "WBNB"],
  },
  robinhood: {
    isEvm: true,
    nativeLabel: "ETH",
    buyThresholds: [0.01, 0.1],
    buyAmountDecimals: 3,
    priceSymbol: "ETHUSDT",
    defaultNativePrice: 3500,
    nativeQuoteSymbols: ["ETH", "WETH"],
  },
};
const chainConfig = CHAIN_CONFIG[CHAIN] || CHAIN_CONFIG.sol;
const IS_EVM = chainConfig.isEvm;
let USERNAME =
  localStorage.getItem("copyTargetInfoMyName") ||
  (localStorage.getItem("copyTargetInfoUsername") || "").toLowerCase() ||
  "";

const FILTERED_OUT_OPACITY = "0.5";

let walletActivities = [];
const launchpadInfos = [];
let tradedTokens = [];
let tokenListCount = 0;
let isTypeACalled = false;
let devTokens = null;
let checkedCount = 0;
let lastClipboardContent = "";
/** Lowercased fake token addresses for the current chain. */
let fakeTokens = [];
let NATIVE_PRICE = chainConfig.defaultNativePrice;
let targetDescription = "";
let settingJson = {};
let filterModal = null;

const getNativeTokenPrice = async () => {
  if (!chainConfig.priceSymbol) return null;
  const response = await fetch(
    `https://api.binance.com/api/v3/ticker/price?symbol=${chainConfig.priceSymbol}`,
  );
  const data = await response.json();
  return data.price;
};

/** First-buy size in native units (SOL / BNB / ETH). */
const getFirstBuyAmountNative = (firstBuyPoint, token) => {
  if (!firstBuyPoint) return 0;

  if (!IS_EVM) {
    const gasUsd = parseFloat(firstBuyPoint.gas_usd);
    const gasNative = parseFloat(firstBuyPoint.gas_native);
    if (!gasUsd || !gasNative) return 0;
    return firstBuyPoint.cost_usd / (gasUsd / gasNative);
  }

  const quoteSymbol = (token?.pool?.quote_symbol || "").toUpperCase();
  const nativeQuotes = chainConfig.nativeQuoteSymbols || [];
  // ETH/BNB pools: quote_amount is already native
  if (nativeQuotes.includes(quoteSymbol)) {
    return parseFloat(firstBuyPoint.quote_amount) || 0;
  }

  // USD-denominated quotes (USD1, VIRTUAL, USDC, …): convert USD → native
  const usd =
    parseFloat(firstBuyPoint.cost_usd) ||
    parseFloat(firstBuyPoint.amount_usd) ||
    parseFloat(firstBuyPoint.quote_amount) ||
    0;
  return NATIVE_PRICE ? usd / NATIVE_PRICE : 0;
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


/** Optional logo lookup only — not a filter catalog. */
const PLATFORM_ICONS = {
  "Pump.fun": "https://mevx.io/images/exchanges/pumpfun.png",
  pump_mayhem: "https://mevx.io/images/exchanges/mayhem.svg",
  letsbonk: "https://bonk.fun/logos/bonk_fun.png",
  boop: "https://gmgn.ai/static/img/launchpad/dark/boop.png",
  meteora_virtual_curve: "https://www.meteora.ag/icons/v2.svg",
  believe:
    "https://gmgn.ai/_next/image?url=%2Fstatic%2Fimg%2Flaunchpad%2Fdark%2Fbelieve.png&w=16&q=75",
  bags: "https://bags.fm/assets/images/bags-icon.png",
  heaven: "https://heaven.xyz/_next/image?url=%2Flogo.gif&w=64&q=75",
  Moonshot: "https://moon.it/logo-icon.svg",
  sugar: "https://sugar.money/images/doughnut-2.png",
  jup_studio:
    "https://jup.ag/_next/image?url=%2Fsvg%2Fjupiter-logo.png&w=96&q=75",
  pump_amm: "https://mevx.io/images/exchanges/pumpswap.webp",
  pump: "https://mevx.io/images/exchanges/pumpswap.webp",
  ray_v4: "https://img-v1.raydium.io/share/launch_icon.png",
  meteora_amm: "https://www.meteora.ag/icons/v2.svg",
  meteora_damm_v2: "https://www.meteora.ag/icons/v2.svg",
  flap: "https://cdn.mevx.io/assets/icon/flap.svg",
  fourmeme: "https://mevx.io/images/exchanges/fourmeme.svg",
  bn_fourmeme:
    "https://gmgn.ai/_next/image?url=%2Fstatic%2Fimg%2Fbinance_16px_dark_s.png&w=64&q=75",
  noxa: "https://gmgn.ai/static/icons/icon_noxafun_16px_s.4ce1eb6e.webp",
  uniswap:
    "https://gmgn.ai/_next/image?url=%2Fstatic%2Fimg%2Fexchange%2Funiswap.png&w=16&q=75",
  virtuals:
    "https://gmgn.ai/_next/image?url=%2Fstatic%2Fimg%2Flaunchpad%2Fdark%2Fvirtuals.png&w=16&q=75",
  Virtuals:
    "https://gmgn.ai/_next/image?url=%2Fstatic%2Fimg%2Flaunchpad%2Fdark%2Fvirtuals.png&w=16&q=75",
};

const getPlatformIcon = (value) => {
  if (!value) return null;
  if (PLATFORM_ICONS[value]) return PLATFORM_ICONS[value];
  const lower = value.toLowerCase();
  const hit = Object.entries(PLATFORM_ICONS).find(
    ([k]) => k.toLowerCase() === lower,
  );
  if (hit) return hit[1];
  // Best-effort GMGN static launchpad icon
  const slug = lower.replace(/[^a-z0-9]+/g, "");
  return `https://gmgn.ai/static/img/launchpad/dark/${slug}.png`;
};

const buildGmgnQueryParams = (extra = "") => {
  const base = `device_id=${gmgnCrendentials.deviceId}&fp_did=${gmgnCrendentials.fpDid}&client_id=${gmgnCrendentials.clientId}&from_app=gmgn&app_ver=${gmgnCrendentials.appVer}&tz_name=${encodeURIComponent(gmgnCrendentials.tzName)}&tz_offset=${gmgnCrendentials.tzOffset}&app_lang=${gmgnCrendentials.appLang}&os=web`;
  return extra ? `${base}&${extra}` : base;
};

/** BSC migrated_pool_exchange / tpool.exchange are contract addresses — not platform names. */
const isContractAddress = (value) =>
  /^0x[a-fA-F0-9]{40}$/.test(String(value || "").trim());

const getBscPlatformName = (token) => {
  const platform = token?.launchpad_platform || token?.launchpad || null;
  return platform && !isContractAddress(platform) ? platform : null;
};

/** Map BSC multi_token_full_info response to the shape used elsewhere. */
const normalizeBscTokenInfo = (raw) => {
  if (!raw) return raw;
  const launchpadPlatform = getBscPlatformName(raw);
  return {
    ...raw,
    address: raw.address?.toLowerCase?.() || raw.address,
    circulating_supply: raw.circulating_supply ?? raw.total_supply,
    launchpad_platform: launchpadPlatform,
    pool: {
      ...(raw.tpool || {}),
      exchange: launchpadPlatform,
    },
  };
};

const getLaunchpadPlatform = (token, launchpadInfo) => {
  if (CHAIN === "bsc") {
    return (
      getBscPlatformName(token) ||
      launchpadInfo?.launchpad?.launchpad ||
      null
    );
  }
  return launchpadInfo?.launchpad?.launchpad || null;
};

const getEffectiveTokenPlatform = (token, launchpadInfo, isBoughtBeforeMigration) => {
  const launchpadPlatform = getLaunchpadPlatform(token, launchpadInfo);
  if (CHAIN === "bsc") {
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

/** Platforms seen on this address's traded tokens (merged with localStorage). */
const getPlatformsStorageKey = () =>
  `gmgnTradedPlatforms_${CHAIN}_${(makerAddress || "").toLowerCase()}`;

const loadSavedPlatforms = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(getPlatformsStorageKey()) || "{}");
    const launchpads = Array.isArray(raw.launchpads) ? raw.launchpads : [];
    const dexs = Array.isArray(raw.dexs) ? raw.dexs : [];
    if (CHAIN === "bsc") {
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

  if (CHAIN === "bsc") {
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

  if (CHAIN !== "bsc") {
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
    if (CHAIN === "bsc") {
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
    CHAIN === "bsc"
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
  platformAllLaunchpads:
    document.getElementById("platform-all-launchpads")?.checked || false,
  platformAllDex: document.getElementById("platform-all-dex")?.checked || false,
  platformAllPlatforms:
    document.getElementById("platform-all-platforms")?.checked || false,
  selectedLaunchpads: Array.from(
    document.querySelectorAll(
      '#platforms-container .platform-image-wrapper[data-platform-kind="launchpad"].platform-selected',
    ),
  ).map((w) => w.dataset.platformValue),
  selectedDexs: Array.from(
    document.querySelectorAll(
      '#platforms-container .platform-image-wrapper[data-platform-kind="dex"].platform-selected',
    ),
  ).map((w) => w.dataset.platformValue),
  selectedPlatforms: Array.from(
    document.querySelectorAll(
      '#platforms-container .platform-image-wrapper[data-platform-kind="platform"].platform-selected',
    ),
  ).map((w) => w.dataset.platformValue),
});

const formatPlatformLabel = (value) => {
  if (!value) return "";
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const capturePlatformCollapseState = () => {
  const state = {};
  document
    .querySelectorAll("#platforms-container .platform-section")
    .forEach((section) => {
      const id = section.dataset.collapseId;
      if (id) state[id] = !section.classList.contains("is-collapsed");
    });
  return state;
};

const PLATFORM_COLLAPSE_KEY = "gmgnPlatformCollapse";

const loadSavedPlatformCollapse = () => {
  try {
    return JSON.parse(localStorage.getItem(PLATFORM_COLLAPSE_KEY)) || {};
  } catch (_) {
    return {};
  }
};

const persistPlatformCollapseState = () => {
  const live = capturePlatformCollapseState();
  if (Object.keys(live).length === 0) return;
  const merged = { ...loadSavedPlatformCollapse(), ...live };
  localStorage.setItem(PLATFORM_COLLAPSE_KEY, JSON.stringify(merged));
};

const restorePlatformSelection = (saved) => {
  if (!saved) return;

  const setChecked = (id, value) => {
    const el = document.getElementById(id);
    if (el && value !== undefined) el.checked = !!value;
  };
  setChecked("platform-all-launchpads", saved.platformAllLaunchpads);
  setChecked("platform-all-dex", saved.platformAllDex);
  setChecked("platform-all-platforms", saved.platformAllPlatforms);

  const selectByKind = (values, kind) => {
    (values || []).forEach((platform) => {
      const wrapper = document.querySelector(
        `.platform-image-wrapper[data-platform-id="platform-${kind}-${platform}"]`,
      );
      if (wrapper) wrapper.classList.add("platform-selected");
    });
  };

  if (CHAIN === "sol") {
    selectByKind(saved.selectedLaunchpads, "launchpad");
    selectByKind(saved.selectedDexs, "dex");
  } else {
    selectByKind(saved.selectedPlatforms, "platform");
    selectByKind(saved.selectedLaunchpads, "platform");
    selectByKind(saved.selectedDexs, "platform");
  }
};

const createPlatformChip = (id, value, kind, tokenCount = 0) => {
  const wrapper = document.createElement("button");
  wrapper.type = "button";
  wrapper.className = "platform-image-wrapper platform-chip";
  wrapper.dataset.platformId = id;
  wrapper.dataset.platformValue = value;
  wrapper.dataset.platformKind = kind;
  wrapper.title = `${value} · ${tokenCount} token${tokenCount === 1 ? "" : "s"}`;

  const iconUrl = getPlatformIcon(value);
  if (iconUrl) {
    const img = document.createElement("img");
    img.src = iconUrl;
    img.alt = "";
    img.className = "platform-chip-icon";
    img.onerror = () => {
      img.remove();
      if (!wrapper.querySelector(".platform-chip-fallback")) {
        const fb = document.createElement("span");
        fb.className = "platform-chip-fallback";
        fb.textContent = (value || "?").slice(0, 1).toUpperCase();
        wrapper.insertBefore(fb, wrapper.firstChild);
      }
    };
    wrapper.appendChild(img);
  } else {
    const fb = document.createElement("span");
    fb.className = "platform-chip-fallback";
    fb.textContent = (value || "?").slice(0, 1).toUpperCase();
    wrapper.appendChild(fb);
  }

  const label = document.createElement("span");
  label.className = "platform-chip-label";
  label.textContent = formatPlatformLabel(value);
  wrapper.appendChild(label);

  const badge = document.createElement("span");
  badge.className = "platform-chip-badge";
  badge.textContent = String(tokenCount);
  wrapper.appendChild(badge);

  return wrapper;
};

const updatePlatformSectionMeta = (section) => {
  if (!section) return;
  const chips = section.querySelectorAll(".platform-image-wrapper");
  const selected = section.querySelectorAll(
    ".platform-image-wrapper.platform-selected",
  );
  const countEl = section.querySelector(".platform-section-count");
  const allCb = section.querySelector('input[type="checkbox"]');
  if (countEl) {
    countEl.textContent =
      selected.length > 0 ? `${selected.length} selected` : `${chips.length}`;
    countEl.classList.toggle("has-selection", selected.length > 0);
  }
  if (allCb && chips.length > 0) {
    allCb.checked = Array.from(chips).every((c) =>
      c.classList.contains("platform-selected"),
    );
    allCb.indeterminate =
      selected.length > 0 && selected.length < chips.length;
  }
};

/**
 * Render platform filters from traded tokens.
 * SOL: bonding curve (launchpad) + DEX groups.
 * BSC / Robinhood: single platform list (no kind split).
 */
const renderPlatformCheckboxes = () => {
  const container = document.getElementById("platforms-container");
  if (!container) return;

  const previous = capturePlatformSelection();
  const liveCollapse = capturePlatformCollapseState();
  // Live UI wins over saved; saved restores after page reload
  const collapseState = { ...loadSavedPlatformCollapse(), ...liveCollapse };

  container.innerHTML = "";
  container.className = "platforms-panel";

  const { launchpads, dexs, all } = getTradedPlatforms();
  const { launchpadCounts, dexCounts, allCounts } = getPlatformTokenCounts();
  const splitByKind = CHAIN === "sol";

  const countFor = (kind, value) => {
    if (kind === "launchpad") return launchpadCounts[value] || 0;
    if (kind === "dex") return dexCounts[value] || 0;
    return allCounts[value] || 0;
  };

  // Hide platforms with no tokens on the current page (count 0)
  const visibleLaunchpads = launchpads.filter((v) => countFor("launchpad", v) > 0);
  const visibleDexs = dexs.filter((v) => countFor("dex", v) > 0);
  const visibleAll = all.filter((v) => countFor("platform", v) > 0);

  const createSection = ({
    title,
    checkboxId,
    collapseId,
    gridId,
    values,
    kind,
    emptyText,
  }) => {
    const section = document.createElement("div");
    section.className = "platform-section";
    section.dataset.collapseId = collapseId;

    const header = document.createElement("div");
    header.className = "platform-section-header";

    const left = document.createElement("div");
    left.className = "platform-section-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = checkboxId;
    checkbox.className = "platform-section-all";
    checkbox.title = `Select all ${title}`;

    const titleWrap = document.createElement("div");
    titleWrap.className = "platform-section-title-wrap";

    const titleEl = document.createElement("span");
    titleEl.className = "platform-section-title";
    titleEl.textContent = title;

    const countEl = document.createElement("span");
    countEl.className = "platform-section-count";
    countEl.textContent = String(values.length);

    titleWrap.appendChild(titleEl);
    titleWrap.appendChild(countEl);

    left.appendChild(checkbox);
    left.appendChild(titleWrap);

    const right = document.createElement("div");
    right.className = "platform-section-right";

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "platform-section-clear";
    clearBtn.textContent = "Clear";
    clearBtn.title = "Clear saved platforms list";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "platform-section-toggle";
    toggleBtn.id = collapseId;
    toggleBtn.innerHTML = "▾";
    toggleBtn.title = "Collapse / expand";

    right.appendChild(clearBtn);
    right.appendChild(toggleBtn);

    header.appendChild(left);
    header.appendChild(right);

    const grid = document.createElement("div");
    grid.id = gridId;
    grid.className = "platform-chip-grid";

    if (values.length === 0) {
      const empty = document.createElement("div");
      empty.className = "platform-empty";
      empty.textContent = emptyText;
      grid.appendChild(empty);
    } else {
      values.forEach((value) => {
        grid.appendChild(
          createPlatformChip(
            `platform-${kind}-${value}`,
            value,
            kind,
            countFor(kind, value),
          ),
        );
      });
    }

    section.appendChild(header);
    section.appendChild(grid);
    container.appendChild(section);

    const setExpanded = (expanded, persist = true) => {
      section.classList.toggle("is-collapsed", !expanded);
      toggleBtn.innerHTML = expanded ? "▾" : "▸";
      toggleBtn.dataset.collapsed = expanded ? "false" : "true";
      if (persist) persistPlatformCollapseState();
    };
    const initialExpanded =
      collapseState[collapseId] !== undefined
        ? !!collapseState[collapseId]
        : true;
    setExpanded(initialExpanded, false);

    toggleBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      setExpanded(section.classList.contains("is-collapsed"));
    });

    titleWrap.addEventListener("click", () => {
      setExpanded(section.classList.contains("is-collapsed"));
    });

    checkbox.addEventListener("change", (e) => {
      const checked = e.target.checked;
      grid.querySelectorAll(".platform-image-wrapper").forEach((chip) => {
        chip.classList.toggle("platform-selected", checked);
      });
      updatePlatformSectionMeta(section);
    });

    clearBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      // Clear saved platforms catalog (not filter field values)
      clearSavedPlatforms();
    });

    updatePlatformSectionMeta(section);
    return { section, grid, checkbox };
  };

  if (splitByKind) {
    createSection({
      title: "Launchpads",
      checkboxId: "platform-all-launchpads",
      collapseId: "lp-collapse-icon",
      gridId: "launchpads-grid",
      values: visibleLaunchpads,
      kind: "launchpad",
      emptyText: "No launchpads on this wallet yet",
    });
    createSection({
      title: "DEXs",
      checkboxId: "platform-all-dex",
      collapseId: "dx-collapse-icon",
      gridId: "dex-grid",
      values: visibleDexs,
      kind: "dex",
      emptyText: "No DEXs on this wallet yet",
    });
  } else {
    createSection({
      title: "Platforms",
      checkboxId: "platform-all-platforms",
      collapseId: "pf-collapse-icon",
      gridId: "platforms-grid",
      values: visibleAll,
      kind: "platform",
      emptyText: "No platforms yet — load trades first",
    });
  }

  container.onclick = (e) => {
    const chip = e.target.closest(".platform-image-wrapper");
    if (!chip || !container.contains(chip)) return;
    e.preventDefault();
    chip.classList.toggle("platform-selected");
    updatePlatformSectionMeta(chip.closest(".platform-section"));
  };

  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem("gmgnFilterValues")) || null;
  } catch (_) {}
  restorePlatformSelection({
    ...(saved || {}),
    ...previous,
    selectedLaunchpads:
      previous.selectedLaunchpads?.length || previous.platformAllLaunchpads
        ? previous.selectedLaunchpads
        : saved?.selectedLaunchpads,
    selectedDexs:
      previous.selectedDexs?.length || previous.platformAllDex
        ? previous.selectedDexs
        : saved?.selectedDexs,
    selectedPlatforms:
      previous.selectedPlatforms?.length || previous.platformAllPlatforms
        ? previous.selectedPlatforms
        : saved?.selectedPlatforms,
    platformAllLaunchpads:
      previous.platformAllLaunchpads || saved?.platformAllLaunchpads,
    platformAllDex: previous.platformAllDex || saved?.platformAllDex,
    platformAllPlatforms:
      previous.platformAllPlatforms || saved?.platformAllPlatforms,
  });

  container
    .querySelectorAll(".platform-section")
    .forEach((section) => updatePlatformSectionMeta(section));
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
    if (!document.getElementById("platforms-container")) return;
    const sig = getPlatformSignature();
    if (sig === lastPlatformSignature) {
      // Same platforms — only bump counts, keep icons mounted
      updatePlatformChipCounts();
      return;
    }
    lastPlatformSignature = sig;
    persistTradedPlatforms();
    renderPlatformCheckboxes();
  }, 400);
};

const excludeTokens = ["EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"];

const FAKE_TOKEN_CHAIN_MAP = {
  sol: "sol",
  bsc: "bsc",
  robinhood: "rbh",
};

const getFakeTokens = () =>
  new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: "getFakeTokens" }, (response) => {
      if (chrome.runtime.lastError) {
        console.error(
          "Error communicating with background script:",
          chrome.runtime.lastError,
        );
        fakeTokens = [];
        resolve([]);
        return;
      }

      if (response && response.success) {
        const apiChain = FAKE_TOKEN_CHAIN_MAP[CHAIN] || CHAIN;
        fakeTokens = (response.tokens || [])
          .filter((t) => !t.chain || t.chain === apiChain || t.chain === CHAIN)
          .map((t) => String(t.tokenAddress || "").toLowerCase())
          .filter(Boolean);
      } else {
        console.error(
          "Failed to fetch fake tokens:",
          response?.error || "Unknown error",
        );
        fakeTokens = [];
      }
      resolve(fakeTokens);
    });
  });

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
  const address = IS_EVM ? tokenAddress.toLowerCase() : tokenAddress;

  if (CHAIN === "bsc") {
    const apiUrl = `https://gmgn.ai/mrwapi/v1/multi_token_full_info?${buildGmgnQueryParams("worker=0")}`;
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "https://gmgn.ai",
      },
      credentials: "include",
      body: JSON.stringify({
        chain: "bsc",
        addresses: [address],
      }),
    });
    const data = await response.json();
    return normalizeBscTokenInfo(data?.data?.[0]);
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

  walletAddress = IS_EVM ? walletAddress.toLowerCase() : walletAddress;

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
  const launchpadPlatform = getLaunchpadPlatform(token, launchpadInfo);
  const migratedPlatform = isMigrated ? token.pool?.exchange : null;

  const firstBuyMC = !IS_EVM
    ? firstBuyPoint
      ? (firstBuyPoint?.token?.total_supply * firstBuyPoint?.price_usd) / 1000
      : null
    : firstBuyPoint
      ? (firstBuyPoint?.price_usd * token?.circulating_supply) / 1000
      : null;
  const firstBuyAmount = getFirstBuyAmountNative(firstBuyPoint, token);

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

    // Remove original buy MC (e.g. $4.78K) — custom div replaces it
    const originalBuyMcP = boughtTd.querySelector(":scope > div > p:nth-child(2)");
    if (originalBuyMcP) {
      originalBuyMcP.remove();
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

        // Show First Buy MC — color only the buy amount (e.g. 0.39 SOL)
        const nativeLabel = chainConfig.nativeLabel;
        const buyAmountDecimals = chainConfig.buyAmountDecimals ?? 2;
        const [lowThreshold, highThreshold] = chainConfig.buyThresholds;
        let firstBuyAmountColor = "#D4D4D4FF";
        if (firstBuyAmount < lowThreshold) {
          firstBuyAmountColor = "#FF9EA8";
        } else if (firstBuyAmount > highThreshold) {
          firstBuyAmountColor = "#A0EBAA";
        }
        const newMCP = document.createElement("p");
        newMCP.style.fontSize = "13px";
        newMCP.style.color = "#D4D4D4FF";
        newMCP.appendChild(
          document.createTextNode(`${convertMCtoString(firstBuyMC, 2)} - `),
        );
        const amountSpan = document.createElement("span");
        amountSpan.style.color = firstBuyAmountColor;
        amountSpan.textContent = `${parseFloat(firstBuyAmount).toFixed(buyAmountDecimals)} ${nativeLabel}`;
        newMCP.appendChild(amountSpan);
        newCustomDiv.appendChild(newMCP);
      }
    }
    // End Show First Buy Date
  }

  const sellTd = targetTr.querySelector("td:nth-child(9)");
  if (sellTd) {
    // Original sell amount left, A/H PNL right
    let sellLayout = sellTd.querySelector(":scope > .sell-pnl-layout");
    if (!sellLayout) {
      sellLayout = document.createElement("div");
      sellLayout.className = "sell-pnl-layout";

      const leftCol = document.createElement("div");
      leftCol.className = "sell-original";

      const rightCol = document.createElement("div");
      rightCol.className = "sell-pnl";

      Array.from(sellTd.childNodes).forEach((child) => {
        const isPnl =
          child.nodeType === 1 &&
          child.tagName === "P" &&
          (child.textContent.includes("A PNL") ||
            child.textContent.includes("H PNL"));
        if (isPnl) {
          rightCol.appendChild(child);
        } else {
          leftCol.appendChild(child);
        }
      });

      sellLayout.appendChild(leftCol);
      sellLayout.appendChild(rightCol);
      sellTd.appendChild(sellLayout);
    }

    const pnlCol = sellLayout.querySelector(".sell-pnl");

    if (MCCandles && MCCandles.length > 0 && !pnlCol.querySelector("[data-pnl='A']")) {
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
      newP.dataset.pnl = "A";
      pnlCol.appendChild(newP);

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

    if (hMCCandles && hMCCandles.length > 0 && !pnlCol.querySelector("[data-pnl='H']")) {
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
      newP.dataset.pnl = "H";
      pnlCol.appendChild(newP);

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

  // Hide Share column cell
  const shareTd = targetTr.querySelector(
    'td:has([data-icon*="IconSharetoken"])',
  );
  if (shareTd) {
    shareTd.style.display = "none";
  }

  const targetDiv = targetTr.querySelector(
    "td:nth-child(1)>a>div:nth-child(2)>div:nth-child(2)>div>div:nth-child(1)",
  );

  // Enlarge GMGN platform badge on token avatar (10px → 18px)
  const platformBadge = targetTr.querySelector(
    'td:nth-child(1) a.absolute.rounded-full[target="_blank"]',
  );
  if (platformBadge) {
    platformBadge.style.width = "18px";
    platformBadge.style.height = "18px";
    platformBadge.style.minWidth = "18px";
    platformBadge.style.right = "-4px";
    platformBadge.style.bottom = "-4px";
    const badgeIcon = platformBadge.querySelector("svg, img");
    if (badgeIcon) {
      badgeIcon.setAttribute("width", "11");
      badgeIcon.setAttribute("height", "11");
      badgeIcon.style.width = "11px";
      badgeIcon.style.height = "11px";
    }
  }

  const newCustomDiv = document.createElement("div");
  newCustomDiv.className = "custom-div"; // Add a unique class to identify the div
  targetDiv.appendChild(newCustomDiv);
  newCustomDiv.style.display = "flex";
  newCustomDiv.style.gap = "4px";
  newCustomDiv.style.alignItems = "center";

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

  // Fake token icon — immediately to the right of the creator icon
  if (fakeTokens.includes(String(tokenAddress || "").toLowerCase())) {
    const fakeIcon = createNewImgElement(
      chrome.runtime.getURL("images/fake.svg"),
      "13px",
      "Fake Token",
    );
    newCustomDiv.appendChild(fakeIcon);
  }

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
      link.href += `&maker=${makerAddress}`;
    } else {
      link.href += `?maker=${makerAddress}`;
    }
  }
  if (!link.dataset.gmgnTargetSaver) {
    link.dataset.gmgnTargetSaver = "1";
    link.addEventListener("click", () => {
      saveTargetAddress(makerAddress);
    });
  }
};

const checkTableTokens = async (row) => {
  try {
    const firstCell = row.querySelector("td");
    if (firstCell) {
      const aTag = firstCell.querySelector("a");
      if (aTag) {
        const curHref = aTag.href;
        aTag.href = curHref.includes("maker=")
          ? curHref
          : curHref.includes("?")
            ? `${curHref}&maker=${makerAddress}`
            : `${curHref}?maker=${makerAddress}`;
        if (!aTag.dataset.gmgnTargetSaver) {
          aTag.dataset.gmgnTargetSaver = "1";
          aTag.addEventListener("click", () => {
            saveTargetAddress(makerAddress);
          });
        }

        const tokenAddress = curHref.split("/").pop().split("?")[0];

        const tokenInfo = await getMutilWindowTokenInfo(tokenAddress);
        tradedTokens.push(tokenInfo);

        const activities = await getWalletActivitiesByToken(
          makerAddress,
          tokenAddress,
        );
        walletActivities.push(...activities);

        const launchpadInfo =
          CHAIN === "bsc"
            ? launchpadInfoFromBscToken(tokenInfo)
            : await getMutilWindowTokenSecurityLaunchpad(tokenAddress);
        launchpadInfos.push(launchpadInfo);
        schedulePlatformsRefresh();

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

// Hide Share header/column in the trades table
function hideShareColumn(table) {
  if (!table) return;
  table.querySelectorAll("thead th, .g-table-thead th, th").forEach((th) => {
    if (/\bShare\b/i.test(th.textContent || "")) {
      th.style.display = "none";
    }
  });
  table
    .querySelectorAll('td:has([data-icon*="IconSharetoken"])')
    .forEach((td) => {
      td.style.display = "none";
    });
}

// Function to observe table changes
function observeTable(table) {
  if (!table) return;

  hideShareColumn(table);

  setInterval(() => {
    hideShareColumn(table);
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
    lastPlatformSignature = getPlatformSignature();
    renderPlatformCheckboxes();
    loadFilterValues();
    filterModal.style.display = "block";
  }
};

/**
 * Creates and draws the settings/filter modal, including platform checkboxes and close handler.
 * Appends the modal to document.body and returns the modal element.
 */
function drawFilterModal() {
  function addDoublePressHandler() {
    let lastKeyPressTime = 0; // Double-B (toggle filter modal)
    let lastFKeyPressTime = 0; // Double-F (apply loaded filters)
    let lastCKeyPressTime = 0; // Double-C (copy ATH)
    let lastRKeyPressTime = 0; // Double-R (clear + filter)
    const doublePressDelay = 300; // Time in milliseconds to consider it a double press

    document.addEventListener("keydown", function (event) {
      // Ignore shortcuts while typing in form fields
      if (event.target.closest("input, textarea, select, [contenteditable]")) {
        return;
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

      // Double-F: load saved filter values and apply filter
      if ((event.key === "f" || event.key === "F") && !event.ctrlKey && !event.metaKey) {
        const currentTime = new Date().getTime();
        if (currentTime - lastFKeyPressTime <= doublePressDelay) {
          if (
            window.location.href.startsWith(`https://gmgn.ai/${CHAIN}/address`)
          ) {
            event.preventDefault();
            loadFilterValues();
            filterTrades();
          }
        }
        lastFKeyPressTime = currentTime;
      }

      // Double-C: copy ATH to clipboard
      if ((event.key === "c" || event.key === "C") && !event.ctrlKey && !event.metaKey) {
        const currentTime = new Date().getTime();
        if (currentTime - lastCKeyPressTime <= doublePressDelay) {
          if (
            window.location.href.startsWith(`https://gmgn.ai/${CHAIN}/address`)
          ) {
            event.preventDefault();
            copyFilteredTokensWithHATH();
          }
        }
        lastCKeyPressTime = currentTime;
      }

      // Double-R: clear filters then apply (reset all trades visible)
      if ((event.key === "r" || event.key === "R") && !event.ctrlKey && !event.metaKey) {
        const currentTime = new Date().getTime();
        if (currentTime - lastRKeyPressTime <= doublePressDelay) {
          if (
            window.location.href.startsWith(`https://gmgn.ai/${CHAIN}/address`)
          ) {
            event.preventDefault();
            clearFilterValues();
            filterTrades();
          }
        }
        lastRKeyPressTime = currentTime;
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
          <button class="close-modal-btn" title="Close Modal">&times;</button>
          <div class="filter-modal-header">
            <div class="filter-modal-title-row">
              <h2 class="filter-modal-title">Filter</h2>
              <span class="filter-hotkey-help" tabindex="0" aria-label="Hotkey help">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
                <span class="filter-hotkey-tooltip" role="tooltip">
                  <span class="filter-hotkey-row"><kbd>B</kbd><kbd>B</kbd><span>Open / close filter</span></span>
                  <span class="filter-hotkey-row"><kbd>F</kbd><kbd>F</kbd><span>Apply saved filters</span></span>
                  <span class="filter-hotkey-row"><kbd>R</kbd><kbd>R</kbd><span>Clear filters &amp; apply</span></span>
                  <span class="filter-hotkey-row"><kbd>C</kbd><kbd>C</kbd><span>Copy ATH</span></span>
                  <span class="filter-hotkey-row"><kbd>G</kbd><kbd>G</kbd><span>Token page: filter by target</span></span>
                  <span class="filter-hotkey-row"><kbd>Enter</kbd><span>Apply filter (in modal)</span></span>
                </span>
              </span>
            </div>
            <p class="filter-modal-subtitle">Refine trades by MC, buy size, age, and platform</p>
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
              <label class="filter-field-label" for="min-trigger-buy">Trigger Buy</label>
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
            </div>
            <div class="filter-actions-right">
              <button class="action-btn filter-toggle-btn" id="toggle-show-dev-tokens" title="Show Dev Tokens" data-active="false" aria-pressed="false">
                <img src="https://statics.solscan.io/solscan-img/token_creator_icon.svg" alt="Dev Tokens" style="width: 16px; height: 16px; object-fit: contain;">
              </button>
              <button class="action-btn filter-toggle-btn toggle-active" id="toggle-show-only-filtered" title="Show only filtered trades" data-active="true" aria-pressed="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              </button>
              <button class="action-btn" id="clear-btn" title="Clear filter values">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="23 4 23 10 17 10"></polyline>
                  <polyline points="1 20 1 14 7 14"></polyline>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                </svg>
              </button>
              <button id="filter-button" class="action-btn filter-primary-btn">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
                </svg>
                Filter
              </button>
            </div>
          </div>
        </div>
      `;

    return modalEl;
  }

  filterModal = renderFilterModal();
  document.body.appendChild(filterModal);
  makeDraggable(filterModal);
  lastPlatformSignature = getPlatformSignature();
  renderPlatformCheckboxes();
  persistTradedPlatforms();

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

  const wireFilterToggle = (btn) => {
    if (!btn) return;
    btn.addEventListener("click", () => {
      const next = btn.dataset.active !== "true";
      setFilterToggleActive(btn, next);
    });
  };
  wireFilterToggle(filterModal.querySelector("#toggle-show-dev-tokens"));
  wireFilterToggle(filterModal.querySelector("#toggle-show-only-filtered"));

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

const filterTrades = () => {
  console.log("filterTrades");
  const showDevToken = isFilterToggleActive("toggle-show-dev-tokens");
  const showOnlyFilteredTrade = isFilterToggleActive(
    "toggle-show-only-filtered",
    true,
  );
  const minPrice = document.getElementById("min-price").value;
  const maxPrice = document.getElementById("max-price").value;
  const minTriggerBuy = document.getElementById("min-trigger-buy").value;
  const maxTriggerBuy = document.getElementById("max-trigger-buy").value;
  // Platforms selection - get from image wrappers and "All" checkboxes
  const platformAllLaunchpadsChecked =
    document.getElementById("platform-all-launchpads")?.checked || false;
  const platformAllDexChecked =
    document.getElementById("platform-all-dex")?.checked || false;
  const platformAllPlatformsChecked =
    document.getElementById("platform-all-platforms")?.checked || false;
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
  const selectedPlatforms = Array.from(
    document.querySelectorAll(
      '#platforms-container .platform-image-wrapper[data-platform-kind="platform"].platform-selected',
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
      const launchpadPlatform = getLaunchpadPlatform(token, launchpadInfo);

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

      const firstBuyAmountFilter = getFirstBuyAmountNative(firstBuyPoint, token);

      const tradedTimestamp = firstBuyPoint?.timestamp;
      if (!tradedTimestamp) {
        setFilteredOut(list);
        return false;
      }

      if (firstBuyPoint) {
        const firstBuyMCFilter = !IS_EVM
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

      // Filter by selected platforms — match the platform of the first buy
      // (launchpad if bought before migration, DEX/exchange if after)
      {
        const selectedValues = [
          ...selectedLaunchpads,
          ...selectedDexs,
          ...selectedPlatforms,
        ];
        const anyAllChecked =
          platformAllLaunchpadsChecked ||
          platformAllDexChecked ||
          platformAllPlatformsChecked;
        const anySpecificSelected =
          anyAllChecked || selectedValues.length > 0;

        if (anySpecificSelected) {
          const isBoughtBeforeMigration = tokenMigratedAt
            ? new Date(firstBuyPoint.timestamp * 1000) < tokenMigratedAt
            : true;

          // One effective platform per trade — don't OR launchpad + current pool
          const effectivePlatform = getEffectiveTokenPlatform(
            token,
            launchpadInfo,
            isBoughtBeforeMigration,
          );

          const passesSelected =
            !!effectivePlatform &&
            selectedValues.length > 0 &&
            selectedValues.includes(effectivePlatform);

          const passesAllLaunchpads =
            platformAllLaunchpadsChecked &&
            isBoughtBeforeMigration &&
            !!launchpadPlatform;
          const passesAllDex =
            platformAllDexChecked &&
            !isBoughtBeforeMigration &&
            !!token?.pool?.exchange;
          const passesAllPlatforms =
            platformAllPlatformsChecked && !!effectivePlatform;

          if (
            !passesSelected &&
            !passesAllLaunchpads &&
            !passesAllDex &&
            !passesAllPlatforms
          ) {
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

const getTokenNameFromRow = (list, link, tokenAddress) => {
  const nameEl =
    link?.querySelector(
      "div:nth-child(2) > div:nth-child(2) > div > div:nth-child(1) > div",
    ) ||
    link?.querySelector("[class*='token']") ||
    list?.querySelector("td:nth-child(1) a");
  const fromDom = (nameEl?.textContent || "").trim().split(/\s+/)[0];
  if (fromDom) return fromDom;

  const token = tradedTokens.find(
    (t) => String(t?.address || "").toLowerCase() === String(tokenAddress || "").toLowerCase(),
  );
  return token?.symbol || token?.name || tokenAddress?.slice(0, 6) || "";
};

const copyFilteredTokensWithHATH = async () => {
  const tokenList = getFilteredInRows();
  const filteredTokens = [];

  await Promise.all(
    Array.from(tokenList)
      .slice(0, 5) // Limit to maximum 10 tokens
      .map(async (list) => {
        // Check if token has H-ATH data by looking for "H PNL" text in the sell   column (9th column)
        const sellTd =
          list.querySelector("td:nth-child(9)") ||
          list.querySelector(".sell-pnl-layout")?.closest("td");
        const link = list.querySelector("td:nth-child(1)>a");
        if (!sellTd || !link) return;
        const tokenAddress = link.href.split("?")[0].split("/").pop();

        let aPNL = null;
        let hPNL = null;
        let aATH = "";
        let hATH = "";
        let aDuration = "";
        let hDuration = "";

        const tokenName = getTokenNameFromRow(list, link, tokenAddress);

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
        // Show check icon
        const btn = document.getElementById("copy-ath-btn");
        if (!btn) return;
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
  const platformAllPlatforms =
    document.getElementById("platform-all-platforms")?.checked || false;

  // Get invest values from settingJson
  const invest = settingJson?.invest || "1.5";
  const tip = settingJson?.Tip || "0.003";
  const fee = settingJson?.Fee || "0.057";

  // Build the output string
  let output = `Invest: ${invest} / ${tip} / ${fee}\n`;

  // Add platform info
  if (CHAIN === "sol") {
    if (platformAllLaunchpads) {
      output += "All LaunchPads\n";
    } else if (platformAllDex) {
      output += "All DEX\n";
    }
  } else if (platformAllPlatforms) {
    output += "Platforms\n";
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
  output += "\n2x 20%\n3x 30%\n5x 50%\n10x 50%\n";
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

const openGraphs = () => {
  const tokenList = getFilteredInRows();
  const tokenAddresses = Array.from(tokenList)
    .map((list) => {
      const link = list.querySelector("td:nth-child(1)>a");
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
    saveTargetAddress(makerAddress);

    // Get necessary data
    devTokens = await getDevTokens(makerAddress);
    await getFakeTokens();

    if (chainConfig.priceSymbol) {
      try {
        NATIVE_PRICE = parseFloat(await getNativeTokenPrice()) || NATIVE_PRICE;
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
    const makerFromUrl = getMakerFromUrl();
    if (makerFromUrl) saveTargetAddress(makerFromUrl);
    initTokenPageHotkeys();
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
    platformAllPlatforms:
      document.getElementById("platform-all-platforms")?.checked || false,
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
    selectedPlatforms: Array.from(
      document.querySelectorAll(
        '#platforms-container .platform-image-wrapper[data-platform-kind="platform"].platform-selected',
      ),
    ).map((wrapper) => wrapper.dataset.platformValue),
    showDevToken: isFilterToggleActive("toggle-show-dev-tokens"),
    showOnlyFilteredTrade: isFilterToggleActive(
      "toggle-show-only-filtered",
      true,
    ),
  };

  localStorage.setItem("gmgnFilterValues", JSON.stringify(filterValues));
};

const loadFilterValues = () => {
  try {
    // Load input values
    const savedValues =
      JSON.parse(localStorage.getItem("gmgnFilterValues")) || {};
    console.log("loadFilterValues", savedValues, settingJson);
    // Show setting values
    if (settingJson) {
      if (settingJson?.min_mc)
        document.getElementById("min-price").value = parseFloat(
          settingJson?.min_mc,
        );
      if (settingJson?.max_mc)
        document.getElementById("max-price").value = parseFloat(
          settingJson?.max_mc,
        );
      if (settingJson?.min_trigger)
        document.getElementById("min-trigger-buy").value =
          settingJson?.min_trigger;
      if (settingJson?.max_trigger)
        document.getElementById("max-trigger-buy").value =
          settingJson?.max_trigger;
      if (settingJson?.min_age)
        document.getElementById("min-token-age").value = settingJson?.min_age;
      if (settingJson?.max_age)
        document.getElementById("max-token-age").value = settingJson?.max_age;
    } else if (savedValues) {
      document.getElementById("min-price").value = parseFloat(
        savedValues.minPrice,
      );
      document.getElementById("max-price").value = parseFloat(
        savedValues.maxPrice,
      );
      document.getElementById("min-trigger-buy").value =
        savedValues?.minTriggerBuy;
      document.getElementById("max-trigger-buy").value =
        savedValues?.maxTriggerBuy;
      document.getElementById("min-token-age").value = savedValues?.minTokenAge;
      document.getElementById("max-token-age").value = savedValues?.maxTokenAge;
    }

    if (savedValues.showDevToken !== undefined) {
      setFilterToggleActive(
        document.getElementById("toggle-show-dev-tokens"),
        !!savedValues.showDevToken,
      );
    }

    if (savedValues.showOnlyFilteredTrade !== undefined) {
      setFilterToggleActive(
        document.getElementById("toggle-show-only-filtered"),
        !!savedValues.showOnlyFilteredTrade,
      );
    }

    // Restore platform selections (SOL launchpad/DEX or single list)
    restorePlatformSelection(savedValues);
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

  // Clear platform selections (UI only — keep saved platforms catalog)
  ["platform-all-launchpads", "platform-all-dex", "platform-all-platforms"].forEach(
    (id) => {
      const el = document.getElementById(id);
      if (el) {
        el.checked = false;
        el.indeterminate = false;
      }
    },
  );
  document
    .querySelectorAll("#platforms-container .platform-image-wrapper")
    .forEach((wrapper) => wrapper.classList.remove("platform-selected"));
  document
    .querySelectorAll("#platforms-container .platform-section")
    .forEach((section) => updatePlatformSectionMeta(section));

  // Clear filter localStorage only (not saved platforms list)
  localStorage.removeItem("gmgnFilterValues");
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
      } else {
        console.error(
          "Failed to fetch target description:",
          response?.error || "Unknown error",
        );
      }
    },
  );
};
