// Reads Recent PnL in the background and shows the rows that pass the filter
// in GMGN's own table. Pages keep loading after the list is narrowed.
(() => {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const fiberOf = (el) => {
    if (!el) return null;
    const names = Object.getOwnPropertyNames(el);
    for (const key of names) {
      if (key.startsWith("__reactFiber$") || key.startsWith("__reactInternalInstance$")) return el[key];
    }
    return null;
  };

  const eachHook = (fiber, visit) => {
    let hook = fiber?.memoizedState;
    for (let i = 0; hook && i < 80; i += 1, hook = hook.next) visit(hook);
  };

  const walkUp = (el, visit) => {
    let fiber = fiberOf(el);
    for (let i = 0; fiber && i < 800; i += 1, fiber = fiber.return) {
      if (visit(fiber)) return true;
    }
    return false;
  };

  const tokenOf = (row) => String(row?.token_address || row?.address || row?.token?.address || "");
  const norm = (addr) => String(addr || "").trim().toLowerCase();

  const isRecentObserver = (state) => {
    if (!state || typeof state.getCurrentResult !== "function") return false;
    if (typeof state.fetchNextPage !== "function" && typeof state.getCurrentQuery !== "function") return false;
    let key = "";
    try {
      const queryKey = state.options?.queryKey ?? state.getCurrentQuery?.()?.queryKey;
      key = JSON.stringify(queryKey ?? "");
    } catch {
      key = "";
    }
    return key.includes("recent-pnl");
  };

  const consider = (exact, value) => {
    if (exact.current) return;
    if (isRecentObserver(value)) exact.current = value;
    else if (isRecentObserver(value?.current)) exact.current = value.current;
    else if (isRecentObserver(value?.memoizedState)) exact.current = value.memoizedState;
  };

  const asClient = (value) =>
    value && typeof value.getQueryCache === "function" ? value : null;

  const queryClientOf = (fiber) => {
    const direct = asClient(fiber?.memoizedProps?.value) || asClient(fiber?.pendingProps?.value);
    if (direct) return direct;
    let dep = fiber?.dependencies;
    for (let i = 0; dep && i < 20; i += 1, dep = dep.next) {
      const found = asClient(dep.memoizedValue);
      if (found) return found;
    }
    let hook = fiber?.memoizedState;
    for (let i = 0; hook && i < 40; i += 1, hook = hook.next) {
      const found = asClient(hook.memoizedState) || asClient(hook.memoizedState?.current);
      if (found) return found;
    }
    return null;
  };

  const observerFromQuery = (query) => {
    if (!query) return null;
    const live = Array.isArray(query.observers) ? query.observers[0] : null;
    if (live && isRecentObserver(live)) return live;
    if (typeof query.setData !== "function" || !query.options?.queryFn) return null;
    return {
      options: query.options,
      getCurrentQuery: () => query,
      getCurrentResult: () => {
        const data = query.state?.data;
        const fetching = query.state?.fetchStatus === "fetching";
        let hasNextPage = false;
        try {
          const pages = data?.pages || [];
          const params = data?.pageParams || [];
          const next = query.options.getNextPageParam?.(
            pages[pages.length - 1],
            pages,
            params[params.length - 1],
            params,
          );
          hasNextPage = next != null && next !== "";
        } catch {
          hasNextPage = false;
        }
        return {
          data,
          hasNextPage,
          isFetching: fetching,
          isFetchingNextPage: fetching,
          isPending: !data,
        };
      },
    };
  };

  const findRecentObserver = (container) => {
    const exact = { current: container?.__observer || null };
    let client = cachedClient;
    const absorb = (fiber) => {
      if (!client) client = queryClientOf(fiber);
      if (client) cachedClient = client;
      if (exact.current) return;
      eachHook(fiber, (hook) => {
        consider(exact, hook?.memoizedState);
        consider(exact, hook?.baseState);
      });
    };
    // Keep walking after the observer is found. The query client lives on a
    // provider above the row, and a later filter change has to reach that cache.
    walkUp(container, (fiber) => {
      absorb(fiber);
      return false;
    });
    if (exact.current && client) return exact.current;
    const scanFiber = (fiber) => {
      absorb(fiber);
      return !!exact.current && !!client;
    };
    let root = fiberOf(container);
    for (let i = 0; root?.return && i < 800; i += 1) root = root.return;
    const stack = root ? [root] : [];
    const seen = new Set();
    for (let steps = 0; stack.length && steps < 8000; steps += 1) {
      const fiber = stack.pop();
      if (!fiber || seen.has(fiber)) continue;
      seen.add(fiber);
      if (scanFiber(fiber)) return exact.current;
      if (fiber.child) stack.push(fiber.child);
      if (fiber.sibling) stack.push(fiber.sibling);
    }
    if (!client || typeof client.getQueryCache !== "function") return exact.current || null;
    let queries = [];
    try {
      const cache = client.getQueryCache();
      queries = typeof cache.getAll === "function" ? cache.getAll() : [];
    } catch {
      queries = [];
    }
    const query = queries.find((item) => {
      try {
        return JSON.stringify(item?.queryKey || "").includes("recent-pnl");
      } catch {
        return false;
      }
    });
    return observerFromQuery(query);
  };

  const rowsOf = (pages) => {
    const out = [];
    for (const page of pages || []) {
      if (!Array.isArray(page)) continue;
      for (const row of page) {
        const addr = norm(tokenOf(row));
        if (addr) out.push(addr);
      }
    }
    return out;
  };

  const sameRows = (pages, keys) => {
    const have = rowsOf(pages);
    if (have.length !== keys.length) return false;
    const want = new Set(keys);
    return have.every((addr) => want.has(addr));
  };

  const revealRows = (container) => {
    if (!container) return;
    let node = container.parentElement;
    while (node && node !== document.body) {
      const style = getComputedStyle(node);
      if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 8) {
        const top =
          container.getBoundingClientRect().top -
          node.getBoundingClientRect().top +
          node.scrollTop;
        node.scrollTop = Math.max(0, top - 4);
        return;
      }
      node = node.parentElement;
    }
    const doc = document.scrollingElement;
    if (!doc) return;
    const top = container.getBoundingClientRect().top + doc.scrollTop;
    doc.scrollTop = Math.max(0, top - 4);
  };

  const rowsFromQuery = (observer) => {
    const pages = observer?.getCurrentResult?.()?.data?.pages;
    if (!Array.isArray(pages)) return [];
    return pages.flat(1).filter((row) => row && tokenOf(row)).map((row, order) => ({
      address: tokenOf(row),
      symbol: String(row.symbol || row.token?.symbol || ""),
      logo: String(row.logo || row.token?.logo || ""),
      lastActive: Number(row.last_active_timestamp || row.end_holding_at || 0) || 0,
      order,
    }));
  };

  const publish = (items, done) => {
    let node = document.getElementById("gmgn-holdings-book");
    if (!node) {
      node = document.createElement("script");
      node.id = "gmgn-holdings-book";
      node.type = "application/json";
      document.documentElement.appendChild(node);
    }
    const payload = JSON.stringify({ items, done });
    if (node.textContent === payload) return;
    node.textContent = payload;
    document.dispatchEvent(new CustomEvent("gmgn-holdings"));
  };

  let publishedPath = "";
  let fullPages = null;
  let fullParams = null;
  let filteredOn = false;
  let appliedSig = "";
  let appliedSettings = "";
  let historyDone = false;
  let loading = false;
  let cachedObserver = null;

  const pickContainer = () => {
    const all = [...document.querySelectorAll("[data-recent-pnl-rows]")];
    if (!all.length) return null;
    return all.sort(
      (a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height,
    )[0];
  };

  const tokenCountOf = (pages) =>
    (pages || []).reduce(
      (sum, page) => sum + (Array.isArray(page) ? page.filter((row) => tokenOf(row)).length : 0),
      0,
    );

  const seenTokens = new Set();
  let sealed = false;

  const cursorOf = (page) => {
    if (!Array.isArray(page) || !page.length) return "";
    const next = page[page.length - 1]?.next;
    return next ? String(next) : "";
  };

  const rememberPage = (page) => {
    const fresh = [];
    for (const row of page || []) {
      const addr = norm(tokenOf(row));
      if (!addr || seenTokens.has(addr)) continue;
      seenTokens.add(addr);
      fresh.push({ ...row });
    }
    if (!fresh.length) return false;
    if (!fullPages) fullPages = [];
    fullPages.push(fresh);
    return true;
  };

  const absorbLive = (observer) => {
    if (sealed || filteredOn || fullPages) return !!fullPages;
    const data = observer.getCurrentResult?.()?.data;
    const pages = data?.pages;
    if (!tokenCountOf(pages)) return false;
    pages.forEach((page) => {
      if (Array.isArray(page)) rememberPage(page);
    });
    fullParams = Array.isArray(data.pageParams) ? data.pageParams.slice() : [1];
    return !!fullPages;
  };

  let writing = false;
  let cachedClient = null;

  let refetching = false;

  const hookQuery = (query) => {
    if (!query || query.__gmgnHooked || typeof query.setData !== "function") return;
    query.__gmgnHooked = true;
    const original = query.setData.bind(query);
    query.setData = (data, opts) => {
      const result = original(data, opts);
      if (!writing && !refetching) queueMicrotask(applyView);
      return result;
    };
  };

  const sourceQueryFn = (observer) => {
    const options = observer?.options;
    if (!options) return null;
    return options.__gmgnQueryFn || options.queryFn;
  };

  const bindQueryFn = (options, showOnly) => {
    if (!options || typeof options.queryFn !== "function") return;
    if (typeof options.__gmgnQueryFn !== "function") options.__gmgnQueryFn = options.queryFn;
    const original = options.__gmgnQueryFn;
    options.queryFn = async (ctx) => {
      if (!showOnly) return original(ctx);
      const pageParam = ctx?.pageParam;
      const first = pageParam == null || pageParam === 1 || (typeof pageParam === "object" && !pageParam.cursor);
      if (!first) return [];
      const book = readBook();
      if (!book.active) return original(ctx);
      return matchPages(book.keys)[0] || [];
    };
  };

  const poke = (obs) => {
    if (!obs) return;
    try { obs.updateResult?.(); } catch { /* already current */ }
    const listeners = obs.listeners;
    const result = obs.getCurrentResult?.();
    if (listeners && typeof listeners.forEach === "function") {
      listeners.forEach((fn) => {
        try { fn(result); } catch { /* a detached listener */ }
      });
    }
  };

  const recentQueries = (observer) => {
    const found = [];
    const push = (query) => {
      if (query && typeof query.setData === "function" && !found.includes(query)) found.push(query);
    };
    push(observer?.getCurrentQuery?.());
    let all = [];
    try { all = cachedClient?.getQueryCache?.().getAll?.() || []; } catch { all = []; }
    for (const query of all) {
      try {
        if (JSON.stringify(query?.queryKey || "").includes("recent-pnl")) push(query);
      } catch { /* key is not readable */ }
    }
    return found;
  };

  const writeData = (observer, pages, pageParams, showOnly) => {
    const targets = recentQueries(observer);
    if (!targets.length && !observer?.options) return false;
    bindQueryFn(observer?.options, showOnly);
    // A fresh object every write. React Query skips the redraw when the next
    // value is structurally the same as the one it already stored, which left
    // the on-screen list on the full history.
    const payload = { pages, pageParams, gmgnRev: Date.now() };
    writing = true;
    try {
      for (const query of targets) {
        hookQuery(query);
        bindQueryFn(query.options, showOnly);
        try { query.setData(payload); } catch { /* state assign below still publishes it */ }
        if (query.state) {
          query.state.data = payload;
          query.state.dataUpdatedAt = Date.now();
          query.state.status = "success";
        }
        const list = query.observers;
        if (list && typeof list.forEach === "function") list.forEach(poke);
      }
      poke(observer);
    } finally {
      writing = false;
    }
    return true;
  };

  const copyRow = (row, next) => {
    const copy = { ...row };
    if (next !== undefined) copy.next = next;
    return copy;
  };

  const matchPages = (keys) => {
    const allow = new Set(keys);
    const flat = [];
    fullPages.forEach((page) => {
      page.forEach((row) => {
        if (allow.has(norm(tokenOf(row)))) flat.push(row);
      });
    });
    if (!flat.length) return [[]];
    return [flat.map((row) => copyRow(row, ""))];
  };

  const readBook = () => {
    const node = document.getElementById("gmgn-pass-book");
    if (!node?.textContent) return { ready: false, active: false, showOnly: false, keys: [], sig: "" };
    try {
      const parsed = JSON.parse(node.textContent);
      const keys = Array.isArray(parsed.keys) ? parsed.keys.map(norm) : [];
      return {
        ready: true,
        active: !!parsed.active,
        showOnly: !!parsed.showOnly,
        keys,
        sig: String(parsed.sig || ""),
      };
    } catch {
      return { ready: false, active: false, showOnly: false, keys: [], sig: "" };
    }
  };

  const scheduleRescan = () => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.dispatchEvent(new CustomEvent("gmgn-pnl-rescan"));
      });
    });
  };

  const itemsNow = () => {
    const out = [];
    let order = 0;
    for (const page of fullPages || []) {
      for (const row of page) {
        const address = tokenOf(row);
        if (!address) continue;
        out.push({
          address,
          symbol: String(row.symbol || row.token?.symbol || ""),
          logo: String(row.logo || row.token?.logo || ""),
          lastActive: Number(row.last_active_timestamp || row.end_holding_at || 0) || 0,
          order: order++,
        });
      }
    }
    return out;
  };

  const applyView = () => {
    const container = pickContainer();
    const observer = (container && findRecentObserver(container)) || cachedObserver;
    if (!observer || !fullPages) return;
    cachedObserver = observer;
    const book = readBook();
    if (!book.ready) return;
    if (!book.showOnly) {
      if (!filteredOn) return;
      const restored = fullPages.map((page, pageIndex) =>
        page.map((row, rowIndex) =>
          copyRow(
            row,
            pageIndex === fullPages.length - 1 && rowIndex === page.length - 1 ? "" : row.next,
          ),
        ),
      );
      if (!writeData(observer, restored, fullParams || [1], false)) return;
      filteredOn = false;
      appliedSig = "";
      scheduleRescan();
      return;
    }
    if (!book.active) return;
    const sig = `${book.sig}|${book.keys.join("|")}`;
    if (filteredOn && sig === appliedSig) return;
    const next = matchPages(book.keys);
    if (book.keys.length > 0 && tokenCountOf(next) === 0) return;
    if (!writeData(observer, next, [1], true)) return;
    filteredOn = true;
    appliedSig = sig;
    scheduleRescan();
  };

  const announce = (done) => {
    publish(itemsNow(), done);
    applyView();
  };

  const run = async () => {
    if (loading || historyDone) return;
    if (document.documentElement.dataset.gmgnFilterReady !== "1") return;
    if (!location.pathname.includes("/address/")) return;
    const container = pickContainer();
    if (!container) return;
    loading = true;
    const path = location.pathname;
    publishedPath = path;
    let cursor = "";
    let misses = 0;
    const finish = () => {
      historyDone = true;
      sealed = true;
      announce(true);
    };
    try {
      while (location.pathname === path) {
        const observer = findRecentObserver(container) || cachedObserver;
        if (!observer) {
          misses += 1;
          if (misses >= 20) {
            publishedPath = "";
            return;
          }
          await sleep(300);
          continue;
        }
        cachedObserver = observer;
        misses = 0;
        const queryFn = sourceQueryFn(observer);
        const result = observer.getCurrentResult?.() || {};
        const fetching = !!(
          result.isFetching ||
          result.isFetchingNextPage ||
          result.isPending ||
          result.isLoading
        );

        if (!fullPages) {
          if (absorbLive(observer)) {
            const next = cursorOf(fullPages[fullPages.length - 1]);
            announce(false);
            if (result.hasNextPage && next && typeof queryFn === "function") {
              cursor = next;
              sealed = true;
            } else if (!fetching || !result.hasNextPage) {
              finish();
              return;
            } else {
              await sleep(200);
              continue;
            }
          } else if (typeof queryFn === "function") {
            // No rows yet. hasNextPage is false until the first page exists,
            // so that flag must not end the history here.
            let page = null;
            try {
              page = await queryFn({
                queryKey: observer.options.queryKey,
                pageParam: 1,
                meta: {},
              });
            } catch {
              misses += 1;
              if (misses >= 5) {
                finish();
                return;
              }
              await sleep(400);
              continue;
            }
            sealed = true;
            if (!Array.isArray(page) || !rememberPage(page)) {
              finish();
              return;
            }
            fullParams = [1];
            cursor = cursorOf(page);
            announce(!cursor);
            if (!cursor) {
              historyDone = true;
              sealed = true;
              return;
            }
            await sleep(40);
            continue;
          } else if (fetching) {
            await sleep(250);
            continue;
          } else {
            misses += 1;
            if (misses >= 10) {
              publishedPath = "";
              return;
            }
            await sleep(300);
            continue;
          }
        }

        if (cursor && typeof queryFn === "function") {
          let page = null;
          try {
            page = await queryFn({
              queryKey: observer.options.queryKey,
              pageParam: { cursor },
              meta: {},
            });
          } catch {
            finish();
            return;
          }
          sealed = true;
          const next = Array.isArray(page) ? cursorOf(page) : "";
          if (!Array.isArray(page) || !rememberPage(page) || !next || next === cursor) {
            finish();
            return;
          }
          cursor = next;
          announce(false);
          await sleep(40);
          continue;
        }

        finish();
        return;
      }
      finish();
    } finally {
      loading = false;
    }
  };

  document.addEventListener("gmgn-pass-book", applyView);

  const resetHistory = () => {
    publishedPath = "";
    fullPages = null;
    fullParams = null;
    filteredOn = false;
    appliedSig = "";
    appliedSettings = "";
    historyDone = false;
    loading = false;
    sealed = false;
    cachedObserver = null;
    seenTokens.clear();
  };

  setInterval(() => {
    if (publishedPath && publishedPath !== location.pathname) resetHistory();
    run();
    applyView();
  }, 800);

  run();
})();
