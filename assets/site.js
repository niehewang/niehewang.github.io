(function () {
  "use strict";

  const STORAGE_LANG = "hewang-homepage-lang-v3";
  const STORAGE_THEME = "hewang-homepage-theme-v3";
  const STORAGE_PUB_FILTER = "hewang-homepage-pub-filter-v1";
  const STORAGE_PUB_YEAR = "hewang-homepage-pub-year-v1";
  const STORAGE_PUB_TOPIC = "hewang-homepage-pub-topic-v1";
  const STORAGE_SCHOLAR = "hewang-homepage-scholar-v1";
  const publicationSections = [["publications-zh", "zh"], ["publications-en", "en"]];
  const publicationFilters = { query: "", year: "all", level: "all", topic: "all" };
  const publicationParams = { query: "pub-q", year: "pub-year", level: "pub-level", topic: "pub-topic" };
  const publicationIndex = new Map();
  let scholarSyncing = false;
  const publicationLevels = {
    "ccf-a": ["CCF A", ".badge-ccf-a"],
    "ccf-b": ["CCF B", ".badge-ccf-b"],
    "ccf-c": ["CCF C", ".badge-ccf-c"],
    "sci-q1": ["SCI Q1", ".badge-sci-1"],
    "sci-q2": ["SCI Q2", ".badge-sci-2"],
    "sci-q3": ["SCI Q3", ".badge-sci-3"],
    "sci-q4": ["SCI Q4", ".badge-sci-4"],
    top: ["TOP", ".badge-top"],
    "tier-t1": ["T1", ".badge-tier-t1"],
    "tier-t2": ["T2", ".badge-tier-t2"]
  };
  const publicationTopics = {
    copyright: { zh: "模型与数据版权", en: "Model and data copyright", titles: /watermark|copyright|ownership verification|intellectual property|水印|版权|确权/ },
    federated: { zh: "联邦学习", en: "Federated learning", titles: /federated|联邦/ },
    privacy: { zh: "隐私与密码", en: "Privacy and cryptography", titles: /key generation|zero.trust|zero.knowledge|anonymous authentication|encryption|privacy.preserving|密钥生成|零信任|零知识|匿名身份认证|加密|隐私保护/ },
    media: { zh: "图像与多媒体安全", en: "Image and multimedia security", titles: /reversible data hiding|image watermark|audio dnn|可逆信息隐藏|图像水印|音频深度/ }
  };
  const pairs = [
    ["hero-zh", "hero-en"],
    ["content-zh", "content-en"],
    ["contact-zh", "contact-en"],
    ["tags-zh", "tags-en"],
    ["nav-zh", "nav-en"]
  ];
  const copy = {
    zh: {
      title: "个人主页 | 聂何望 (Hewang Nie)",
      htmlLang: "zh-CN",
      contact: "联系方式",
      tag: "研究方向",
      nav: "页面导航",
      dark: "深色",
      light: "浅色",
      pubPlaceholder: "检索题名、作者、期刊会议或 DOI",
      pubCount: "显示 {shown} / {total} 条",
      published: "已发表", accepted: "已录用", indexed: "外部索引补充",
      allYears: "全部年份",
      allLevels: "全部级别",
      allTopics: "全部主题",
      pubEmpty: "没有符合条件的论文。试试其他关键词，或重置筛选。",
      copySearchLink: "复制筛选链接",
      searchLinkCopied: "已复制筛选链接",
      copyBib: "复制引用",
      manualCitation: "BibTeX 引用，可手动复制",
      backToTop: "返回顶部",
      copied: "已复制",
      copyFailed: "复制失败，请手动复制",
      resetFilters: "重置",
      scholarSync: "同步论文与引用",
      scholarSyncing: "正在同步…",
      scholarUpdated: "论文与引用已更新",
      scholarUnavailable: "暂时无法同步，请稍后重试。",
      citedBy: "引用"
    },
    en: {
      title: "Homepage | Hewang Nie",
      htmlLang: "en",
      contact: "Contact",
      tag: "Research",
      nav: "Navigation",
      dark: "Dark",
      light: "Light",
      pubPlaceholder: "Search by title, author, venue, or DOI",
      pubCount: "Showing {shown} / {total}",
      published: "published", accepted: "accepted", indexed: "from external indexes",
      allYears: "All years",
      allLevels: "All levels",
      allTopics: "All topics",
      pubEmpty: "No publications match. Try a different search or reset the filters.",
      copySearchLink: "Copy search link",
      searchLinkCopied: "Search link copied",
      copyBib: "Copy citation",
      manualCitation: "BibTeX citation for manual copying",
      backToTop: "Back to top",
      copied: "Copied",
      copyFailed: "Copy failed; copy manually",
      resetFilters: "Reset",
      scholarSync: "Sync publications & citations",
      scholarSyncing: "Syncing…",
      scholarUpdated: "Publications & citations updated",
      scholarUnavailable: "Sync is unavailable. Please try again later.",
      citedBy: "Citations"
    }
  };

  const $ = (id) => document.getElementById(id);

  function safeGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (err) {
      return null;
    }
  }

  function safeSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (err) {
      // Storage can be disabled in private browsing; the page still works without persistence.
    }
  }

  function currentLang() {
    return document.documentElement.lang === copy.en.htmlLang ? "en" : "zh";
  }

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function setTheme(theme) {
    const next = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    safeSet(STORAGE_THEME, next);
    updateThemeButton();
  }

  function updateThemeButton() {
    const btn = $("theme-toggle");
    if (!btn) return;
    const lang = currentLang();
    const isDark = currentTheme() === "dark";
    btn.textContent = isDark ? copy[lang].light : copy[lang].dark;
    btn.setAttribute("aria-label", btn.textContent);
    btn.setAttribute("aria-pressed", String(isDark));
    btn.dataset.active = String(isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", isDark ? "#111c19" : "#f5f3ed");
  }

  function setLang(lang, opts) {
    const next = lang === "en" ? "en" : "zh";
    pairs.forEach(([zh, en]) => {
      const z = $(zh);
      const e = $(en);
      if (z) {
        z.hidden = next !== "zh";
        z.style.display = next === "zh" ? "" : "none";
      }
      if (e) {
        e.hidden = next !== "en";
        e.style.display = next === "en" ? "" : "none";
      }
    });

    const btnZh = $("btn-zh");
    const btnEn = $("btn-en");
    if (btnZh) {
      btnZh.classList.toggle("active", next === "zh");
      btnZh.setAttribute("aria-pressed", String(next === "zh"));
    }
    if (btnEn) {
      btnEn.classList.toggle("active", next === "en");
      btnEn.setAttribute("aria-pressed", String(next === "en"));
    }

    document.documentElement.lang = copy[next].htmlLang;
    document.title = copy[next].title;
    const sideContact = $("side-contact-title");
    const sideTag = $("side-tag-title");
    const sideNav = $("side-nav-title");
    if (sideContact) sideContact.textContent = copy[next].contact;
    if (sideTag) sideTag.textContent = copy[next].tag;
    if (sideNav) sideNav.textContent = copy[next].nav;
    $("back-to-top")?.setAttribute("aria-label", copy[next].backToTop);
    const skip = document.querySelector(".skip-link");
    if (skip) {
      skip.href = next === "en" ? "#content-en" : "#content-zh";
      skip.textContent = next === "en" ? "Skip to content" : "跳到正文";
    }
    document.querySelectorAll("[data-zh][data-en]").forEach((el) => {
      el.textContent = el.getAttribute("data-" + next);
    });
    if (opts?.remember !== false) safeSet(STORAGE_LANG, next);
    updateThemeButton();
    bindActiveNav();
    if (opts?.scroll !== false) window.scrollTo({ top: 0 });
  }

  function getLanguageAnchor() {
    try {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const target = $(id);
      const lang = target?.id.match(/-(zh|en)$/)?.[1];
      return lang ? { target, lang } : null;
    } catch {
      return null;
    }
  }

  function applyAnchorLanguage(align = false) {
    const anchor = getLanguageAnchor();
    if (!anchor) return false;
    if (anchor.lang !== currentLang()) {
      setLang(anchor.lang, { remember: false, scroll: false });
      align = true;
    }
    if (align) anchor.target.scrollIntoView({ behavior: "instant" });
    return true;
  }

  function selectLanguage(lang) {
    if (lang === currentLang()) return;
    const anchor = getLanguageAnchor();
    const sections = $("content-" + currentLang()).querySelectorAll("section[id]");
    const margin = parseFloat(getComputedStyle(sections[0]).scrollMarginTop) || 0;
    const reading = Array.from(sections).find((section) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= margin + 1 && rect.bottom > margin + 1;
    });
    const position = reading?.getBoundingClientRect();
    const progress = position ? Math.max(0, (margin - position.top) / position.height) : 0;
    const translated = reading && $(reading.id.replace(/-(zh|en)$/, `-${lang}`));
    if (anchor) {
      const url = new URL(window.location.href);
      const counterpart = $(anchor.target.id.replace(/-(zh|en)$/, `-${lang}`));
      url.hash = translated?.id || counterpart?.id || "";
      window.history.replaceState(window.history.state, "", url);
    }
    setLang(lang, { scroll: false });
    if (translated) {
      const rect = translated.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + rect.top + rect.height * progress - margin, behavior: "instant" });
    }
  }

  function initSectionMenu() {
    const menu = $("section-menu");
    if (!menu) return;
    const compact = window.matchMedia("(max-width: 820px)");
    const summary = menu.querySelector("summary");
    const syncLayout = () => {
      menu.open = !compact.matches || menu.contains(getLanguageAnchor()?.target ?? null);
    };
    syncLayout();
    menu.closest(".sidebar").classList.add("enhanced");
    compact.addEventListener("change", syncLayout);
    menu.addEventListener("click", (event) => {
      if (compact.matches && event.target.closest(".nav-link") && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        menu.open = false;
      }
    });
    menu.addEventListener("keydown", (event) => {
      if (compact.matches && menu.open && event.key === "Escape") {
        menu.open = false;
        summary.focus({ preventScroll: true });
      }
    });
    menu.addEventListener("focusout", (event) => {
      if (compact.matches && event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
  }

  function bindActiveNav() {
    const lang = currentLang();
    const nav = $(lang === "zh" ? "nav-zh" : "nav-en");
    if (!nav) return;
    const links = Array.from(nav.querySelectorAll(".nav-link"));
    const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
    if (window.__hewangNavObserver) window.__hewangNavObserver.disconnect();
    if (!("IntersectionObserver" in window) || !sections.length) return;

    window.__hewangNavObserver = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      links.forEach((a) => {
        const active = a.getAttribute("href") === "#" + visible.target.id;
        a.classList.toggle("active", active);
        if (active) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    }, { rootMargin: "-18% 0px -68% 0px", threshold: [.01, .08, .16, .32] });
    sections.forEach((section) => window.__hewangNavObserver.observe(section));
  }

  function showToast(message) {
    let toast = $("site-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "site-toast";
      toast.className = "site-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(window.__hewangToastTimer);
    window.__hewangToastTimer = window.setTimeout(() => toast.classList.remove("visible"), 1600);
  }

  async function copyText(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) {
      // Fallback below.
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    textarea.remove();
    return ok;
  }

  function initScrollTools() {
    if (!document.querySelector(".scroll-progress")) {
      const progress = document.createElement("div");
      progress.className = "scroll-progress";
      progress.setAttribute("aria-hidden", "true");
      document.body.prepend(progress);
    }

    if (!$("back-to-top")) {
      const btn = document.createElement("button");
      btn.id = "back-to-top";
      btn.className = "back-to-top";
      btn.type = "button";
      btn.textContent = "↑";
      btn.setAttribute("aria-label", copy[currentLang()].backToTop);
      document.body.appendChild(btn);
      btn.addEventListener("click", () => {
        document.querySelector(".site-identity")?.focus({ preventScroll: true });
        window.scrollTo({ top: 0 });
      });
    }

    const progress = document.querySelector(".scroll-progress");
    const topBtn = $("back-to-top");
    const update = () => {
      const st = window.scrollY || document.documentElement.scrollTop;
      const h = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progress) progress.style.width = Math.min(100, Math.max(0, st / h * 100)) + "%";
      if (topBtn) topBtn.classList.toggle("visible", st > 520);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }

  function normalizeText(value) {
    return String(value || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function normalizePublicationQuery(value) {
    return normalizeText(String(value || "").normalize("NFKC"));
  }

  function readPublicationFilters() {
    const params = new URL(window.location.href).searchParams;
    const shared = Object.values(publicationParams).some((param) => params.has(param));
    const year = shared ? params.get(publicationParams.year) : safeGet(STORAGE_PUB_YEAR);
    const level = shared ? params.get(publicationParams.level) : safeGet(STORAGE_PUB_FILTER);
    const topic = shared ? params.get(publicationParams.topic) : safeGet(STORAGE_PUB_TOPIC);
    publicationFilters.query = params.get(publicationParams.query) || "";
    publicationFilters.year = /^20\d{2}$/.test(year || "") ? year : "all";
    publicationFilters.level = Object.hasOwn(publicationLevels, level) ? level : "all";
    publicationFilters.topic = Object.hasOwn(publicationTopics, topic) ? topic : "all";
  }

  async function copyPublicationLink(lang) {
    const url = new URL(window.location.href);
    url.hash = "publications-" + lang;
    for (const [key, param] of Object.entries(publicationParams)) {
      const value = publicationFilters[key];
      if (key === "query" || value !== "all") url.searchParams.set(param, value);
      else url.searchParams.delete(param);
    }
    if (await copyText(url.href)) showToast(copy[lang].searchLinkCopied);
    else window.prompt(copy[lang].copySearchLink, url.href);
  }

  function updatePublicationCount(section, counts, total) {
    const count = section.querySelector(".pub-count");
    if (!count) return;
    const lang = section.id.endsWith("-en") ? "en" : "zh";
    const shown = counts.published + counts.accepted + counts.indexed;
    const summary = copy[lang].pubCount
      .replace("{shown}", String(shown))
      .replace("{total}", String(total));
    const breakdown = Object.entries(counts).filter(([, n]) => n > 0)
      .map(([key, n]) => lang === "zh" ? copy.zh[key] + " " + n : n + " " + copy.en[key]);
    count.textContent = [summary, ...breakdown].join(" · ");
  }

  function getPublicationYear(item) {
    let node = item.closest(".pub-list")?.previousElementSibling;
    while (node) {
      if (node.tagName === "H4") {
        const match = node.textContent.match(/\b(20\d{2})\b/);
        return match ? match[1] : "";
      }
      node = node.previousElementSibling;
    }
    return "";
  }

  function indexPublication(item) {
    const title = item.querySelector(".pub-title");
    const titleText = normalizePublicationQuery(title?.textContent);
    const source = title?.querySelector("a")?.getAttribute("href");
    const doi = scholarDoi(source) || getPublicationCitation(item).match(/^\s*doi\s*=\s*\{([^}]+)\}/im)?.[1] || "";
    const key = source || titleText;
    const metadata = item.querySelector(".pub-meta")?.textContent || "";
    const indexedText = normalizePublicationQuery([titleText, metadata, source, doi && "https://doi.org/" + doi].join(" "));
    const searchableText = publicationIndex.get(key);
    if (!searchableText?.includes(indexedText)) {
      publicationIndex.set(key, searchableText ? searchableText + " " + indexedText : indexedText);
    }
    item.dataset.publicationKey = key;
    item.dataset.doi = doi.toLowerCase();
    item.dataset.level = Object.entries(publicationLevels)
      .filter(([, [, selector]]) => item.querySelector(selector))
      .map(([level]) => level)
      .join(" ");
    item.dataset.topic = Object.entries(publicationTopics)
      .filter(([, { titles }]) => titles.test(titleText))
      .map(([topic]) => topic)
      .join(" ");
  }

  const publicationBibtex = {
    "fdtad: a lightweight federated distillation framework with dual-channel transformer for time-series anomaly detection": `@article{Xiao2026FDTad,
  author = {Xiao, Jue and Yi, Zepu and Yang, Ke and Lu, Zhi and Shen, Renfei and Tang, Xueming and Lu, Songfeng and Nie, Hewang},
  title = {{FDTad}: A Lightweight Federated Distillation Framework with Dual-channel Transformer for Time-Series Anomaly Detection},
  journal = {IEEE Internet of Things Journal},
  year = {2026},
  doi = {10.1109/JIOT.2026.3759790},
  url = {https://doi.org/10.1109/JIOT.2026.3759790}
}`,
    "fedvkg: federated and verifiable patient-specific knowledge graph learning for clinical prediction": `@inproceedings{Shen2026FedVKG,
  author = {Shen, Renfei and Lu, Zhi and Li, Junming and Nie, Hewang and Liu, Fang and Lu, Songfeng},
  title = {{FedVKG}: Federated and Verifiable Patient-Specific Knowledge Graph Learning for Clinical Prediction},
  booktitle = {IEEE International Conference on Bioinformatics and Biomedicine (BIBM)},
  year = {2026},
  note = {Accepted},
  url = {https://www3.cs.stonybrook.edu/~bibm2026/BIBM2026_Accepted_Papers.html}
}`,
    "fakemark: gradient-guided false watermark claims via robust feature fusion": `@article{Wu2026FakeMark,
  author = {Wu, Yutong and Li, Wenyue and Nie, Hewang and Zhou, Ziqi and Li, Jin and Gong, Yixiao and Lu, Songfeng},
  title = {FakeMark: Gradient-Guided False Watermark Claims via Robust Feature Fusion},
  journal = {Cybersecurity},
  year = {2026},
  volume = {9},
  pages = {217},
  doi = {10.1186/s42400-026-00654-8},
  url = {https://doi.org/10.1186/s42400-026-00654-8}
}`,
    "asynchronous random committee election for preprocessing in asynchronous distributed key generation": `@article{Shen2026AsynchronousCommittee,
  author = {Shen, Renfei and Lu, Zhi and Li, Hanqing and Li, Junming and Nie, Hewang and Lu, Songfeng},
  journal = {IEEE Transactions on Network Science and Engineering},
  title = {Asynchronous Random Committee Election for Preprocessing in Asynchronous Distributed Key Generation},
  year = {2026},
  pages = {1--24},
  doi = {10.1109/TNSE.2026.3718314},
  url = {https://doi.org/10.1109/TNSE.2026.3718314}
}`,
    "异步分布式密钥生成技术综述": `@article{Shen2026AsynchronousDKGReview,
  author = {Shen, Renfei and Li, Shuchang and Lu, Zhi and Li, Junming and Nie, Hewang and Lu, Songfeng},
  title = {异步分布式密钥生成技术综述},
  journal = {计算机科学与探索},
  year = {2026},
  volume = {20},
  number = {8},
  pages = {2145--2161},
  doi = {10.3778/j.issn.1673-9418.2511021},
  url = {https://opaj.napstic.cn/periodicalArticle/0120260902360348}
}`,
    "survey of asynchronous distributed key generation techniques": `@article{Shen2026AsynchronousDKGReview,
  author = {Shen, Renfei and Li, Shuchang and Lu, Zhi and Li, Junming and Nie, Hewang and Lu, Songfeng},
  title = {Survey of Asynchronous Distributed Key Generation Techniques},
  journal = {Journal of Frontiers of Computer Science and Technology},
  year = {2026},
  volume = {20},
  number = {8},
  pages = {2145--2161},
  doi = {10.3778/j.issn.1673-9418.2511021},
  url = {https://opaj.napstic.cn/periodicalArticle/0120260902360348}
}`,
    "watermarking for model ownership verification: invisible at deployment, activated by updates": `@article{Nie2026WatermarkingOwnershipVerification,
  author = {Nie, Hewang and Xiao, Jue and Lu, Zhi and Shen, Renfei and Yu, Chunqiang and Tang, Zhenjun},
  title = {Watermarking for Model Ownership Verification: Invisible at Deployment, Activated by Updates},
  journal = {ACM Transactions on Privacy and Security},
  year = {2026},
  volume = {29},
  number = {3},
  pages = {1--28},
  publisher = {Association for Computing Machinery},
  doi = {10.1145/3817059},
  url = {https://doi.org/10.1145/3817059}
}`,
    "exclusive and updateable watermarking for neural network model trading": `@article{Nie2026UpdateableWatermarkingTrading,
  author = {Nie, Hewang and Yuan, Xuemei and Xiao, Jue},
  title = {Exclusive and Updateable Watermarking for Neural Network Model Trading},
  journal = {IEEE Transactions on Circuits and Systems for Video Technology},
  year = {2026},
  volume = {36},
  number = {5},
  pages = {6428--6442},
  publisher = {Institute of Electrical and Electronics Engineers},
  doi = {10.1109/TCSVT.2026.3651461},
  url = {https://doi.org/10.1109/TCSVT.2026.3651461}
}`,
    "delete but not gone: reactivation of neural network watermarks": `@article{Nie2026ReactivationWatermarks,
  author = {Nie, Hewang and Xiao, Jue and Lu, Zhi and Shen, Renfei and Lu, Songfeng},
  title = {Delete but Not Gone: Reactivation of Neural Network Watermarks},
  journal = {ACM Transactions on Intelligent Systems and Technology},
  year = {2026},
  volume = {17},
  number = {3},
  pages = {1--28},
  publisher = {Association for Computing Machinery},
  doi = {10.1145/3793678},
  url = {https://doi.org/10.1145/3793678}
}`,
    "零信任与零知识融合的匿名身份认证": `@article{Lu2026AnonymousIdentityAuthentication,
  author = {Lu, Zhi and Shen, Renfei and Nie, Hewang and Luo, Ting and Lu, Songfeng},
  title = {零信任与零知识融合的匿名身份认证},
  journal = {计算机学报},
  year = {2026},
  volume = {49},
  number = {3},
  pages = {661--678},
  url = {https://libresource.nuc.yitlink.com/next/resource/publications/48937937}
}`,
    "anonymous authentication through the fusion of zero trust and zero knowledge": `@article{Lu2026AnonymousIdentityAuthentication,
  author = {Lu, Zhi and Shen, Renfei and Nie, Hewang and Luo, Ting and Lu, Songfeng},
  title = {Anonymous Authentication Through the Fusion of Zero Trust and Zero Knowledge},
  journal = {Chinese Journal of Computers},
  year = {2026},
  volume = {49},
  number = {3},
  pages = {661--678},
  url = {https://libresource.nuc.yitlink.com/next/resource/publications/48937937}
}`,
    "compression is no barrier: dataset copyright protection with compression-resistant backdoor watermarks": `@article{Nie2025CompressionResistantBackdoor,
  author = {Nie, Hewang and Yuan, Xuemei},
  title = {Compression Is No Barrier: Dataset Copyright Protection with Compression-Resistant Backdoor Watermarks},
  journal = {Information Processing \\& Management},
  year = {2025},
  volume = {62},
  number = {6},
  pages = {104260},
  publisher = {Elsevier},
  doi = {10.1016/j.ipm.2025.104260},
  url = {https://doi.org/10.1016/j.ipm.2025.104260}
}`,
    "beyond protection: unveiling neural network copyright trading": `@article{Yuan2025CopyrightTrading,
  author = {Yuan, Xuemei and Nie, Hewang},
  title = {Beyond Protection: Unveiling Neural Network Copyright Trading},
  journal = {Knowledge-Based Systems},
  year = {2025},
  volume = {320},
  pages = {113617},
  publisher = {Elsevier},
  doi = {10.1016/j.knosys.2025.113617},
  url = {https://doi.org/10.1016/j.knosys.2025.113617}
}`,
    "secure industrial federated learning: label encryption for model protection": `@article{Yuan2025SecureIndustrialFederatedLearning,
  author = {Yuan, Xuemei and Nie, Hewang},
  title = {Secure Industrial Federated Learning: Label Encryption for Model Protection},
  journal = {Engineering Applications of Artificial Intelligence},
  year = {2025},
  volume = {160},
  pages = {111806},
  publisher = {Elsevier},
  doi = {10.1016/j.engappai.2025.111806},
  url = {https://doi.org/10.1016/j.engappai.2025.111806}
}`,
    "federated learning with bilateral defense via blockchain": `@article{Xiao2025BilateralDefenseBlockchain,
  author = {Xiao, Jue and Nie, Hewang and Yi, Zepu and Tang, Xueming and Lu, Songfeng},
  title = {Federated Learning with Bilateral Defense via Blockchain},
  journal = {Neural Networks},
  year = {2025},
  volume = {185},
  pages = {107199},
  publisher = {Elsevier},
  doi = {10.1016/j.neunet.2025.107199},
  url = {https://doi.org/10.1016/j.neunet.2025.107199}
}`,
    "deep model intellectual property protection with compression-resistant model watermarking": `@article{Nie2024DeepModelIPProtection,
  author = {Nie, Hewang and Lu, Songfeng and Wu, Junjun and Zhu, Jianxin},
  title = {Deep Model Intellectual Property Protection With Compression-Resistant Model Watermarking},
  journal = {IEEE Transactions on Artificial Intelligence},
  year = {2024},
  volume = {5},
  number = {7},
  pages = {3362--3373},
  publisher = {Institute of Electrical and Electronics Engineers},
  doi = {10.1109/TAI.2024.3351116},
  url = {https://doi.org/10.1109/TAI.2024.3351116}
}`,
    "persistverify: federated model ownership verification with spatial attention and boundary sampling": `@article{Nie2024PersistVerify,
  author = {Nie, Hewang and Lu, Songfeng},
  title = {PersistVerify: Federated Model Ownership Verification with Spatial Attention and Boundary Sampling},
  journal = {Knowledge-Based Systems},
  year = {2024},
  volume = {293},
  pages = {111675},
  publisher = {Elsevier},
  doi = {10.1016/j.knosys.2024.111675},
  url = {https://doi.org/10.1016/j.knosys.2024.111675}
}`,
    "fedcrmw: federated model ownership verification with compression-resistant model watermarking": `@article{Nie2024FedCRMW,
  author = {Nie, Hewang and Lu, Songfeng},
  title = {FedCRMW: Federated Model Ownership Verification with Compression-Resistant Model Watermarking},
  journal = {Expert Systems with Applications},
  year = {2024},
  volume = {249},
  pages = {123776},
  publisher = {Elsevier},
  doi = {10.1016/j.eswa.2024.123776},
  url = {https://doi.org/10.1016/j.eswa.2024.123776}
}`,
    "securing ip in edge ai: neural network watermarking for multimodal models": `@article{Nie2024EdgeAIMultimodalWatermarking,
  author = {Nie, Hewang and Lu, Songfeng},
  title = {Securing IP in Edge AI: Neural Network Watermarking for Multimodal Models},
  journal = {Applied Intelligence},
  year = {2024},
  volume = {54},
  number = {21},
  pages = {10455--10472},
  publisher = {Springer},
  doi = {10.1007/s10489-024-05746-x},
  url = {https://doi.org/10.1007/s10489-024-05746-x}
}`,
    "color image reversible data hiding with double-layer embedding": `@article{Tang2020ColorImageReversibleDataHiding,
  author = {Tang, Zhenjun and Nie, Hewang and Pun, Chi-Man and Yao, Heng and Yu, Chunqiang and Zhang, Xianquan},
  title = {Color Image Reversible Data Hiding With Double-Layer Embedding},
  journal = {IEEE Access},
  year = {2020},
  volume = {8},
  pages = {6915--6926},
  publisher = {Institute of Electrical and Electronics Engineers},
  doi = {10.1109/ACCESS.2020.2964264},
  url = {https://doi.org/10.1109/ACCESS.2020.2964264}
}`,
    "optimized dynamic watermarking for audio dnns with adaptive embedding and boundary sampling": `@inproceedings{Fei2025OptimizedAudioWatermarking,
  author = {Fei, Hao and Nie, Hewang and Sun, Siqi and Lu, Songfeng and Luo, Ting and Qian, Ling and Cai, Dunbo and Huang, Zhiguo and Zhang, Runqing},
  title = {Optimized Dynamic Watermarking for Audio DNNs with Adaptive Embedding and Boundary Sampling},
  booktitle = {ICASSP 2025 - 2025 IEEE International Conference on Acoustics, Speech and Signal Processing (ICASSP)},
  year = {2025},
  pages = {1--5},
  publisher = {IEEE},
  doi = {10.1109/ICASSP49660.2025.10890586},
  url = {https://doi.org/10.1109/ICASSP49660.2025.10890586}
}`,
    "feddit: federated learning by distillation token enhanced vision transformer": `@inproceedings{Xiao2025FedDiT,
  author = {Xiao, Jue and Yi, Zepu and Nie, Hewang and Lu, Zhi and Tang, Xueming and Lu, Songfeng and Huang, Zhiguo and Zhang, Runqing},
  title = {FedDiT: Federated Learning by Distillation Token Enhanced Vision Transformer},
  booktitle = {ICASSP 2025 - 2025 IEEE International Conference on Acoustics, Speech and Signal Processing (ICASSP)},
  year = {2025},
  pages = {1--5},
  publisher = {IEEE},
  doi = {10.1109/ICASSP49660.2025.10890584},
  url = {https://doi.org/10.1109/ICASSP49660.2025.10890584}
}`,
    "vsda: privacy-preserving verifiable secure distributed aggregation for multi-center clinical and genomic data": `@inproceedings{Dong2025VSDA,
  author = {Dong, Zhe and Lu, Zhi and Shen, Renfei and Nie, Hewang and Xiao, Jue and Li, Junming and Lu, Songfeng},
  title = {VSDA: Privacy-Preserving Verifiable Secure Distributed Aggregation for Multi-Center Clinical and Genomic Data},
  booktitle = {2025 IEEE International Conference on Bioinformatics and Biomedicine (BIBM)},
  year = {2025},
  pages = {1629--1634},
  publisher = {IEEE},
  doi = {10.1109/BIBM66473.2025.11356860},
  url = {https://doi.org/10.1109/BIBM66473.2025.11356860}
}`,
    "verichroma: ownership verification for federated models via rgb filters": `@inbook{Nie2024VeriChroma,
  author = {Nie, Hewang and Lu, Songfeng and Wang, Mu and Xiao, Jue and Lu, Zhi and Yi, Zepu},
  title = {VeriChroma: Ownership Verification for Federated Models via RGB Filters},
  booktitle = {Euro-Par 2024: Parallel Processing},
  year = {2024},
  pages = {332--345},
  publisher = {Springer Nature Switzerland},
  isbn = {9783031697661},
  doi = {10.1007/978-3-031-69766-1_23},
  url = {https://doi.org/10.1007/978-3-031-69766-1_23}
}`,
    "lightweight byzantine-robust and privacy-preserving federated learning": `@inbook{Lu2024LightweightByzantineRobustFL,
  author = {Lu, Zhi and Lu, Songfeng and Cui, Yongquan and Wu, Junjun and Nie, Hewang and Xiao, Jue and Yi, Zepu},
  title = {Lightweight Byzantine-Robust and Privacy-Preserving Federated Learning},
  booktitle = {Euro-Par 2024: Parallel Processing},
  year = {2024},
  pages = {274--287},
  publisher = {Springer Nature Switzerland},
  isbn = {9783031697661},
  doi = {10.1007/978-3-031-69766-1_19},
  url = {https://doi.org/10.1007/978-3-031-69766-1_19}
}`
  };

  function getPublicationCitation(item) {
    const title = normalizeText(item.querySelector(".pub-title")?.textContent || "");
    return Object.hasOwn(publicationBibtex, title) ? publicationBibtex[title] : "";
  }

  function addPublicationCopy(item, lang, citation = getPublicationCitation(item)) {
    const meta = item.querySelector(".pub-meta");
    if (!citation || !meta || meta.querySelector(".pub-copy")) return;
    const button = document.createElement("button");
    button.className = "pub-copy";
    button.type = "button";
    button.textContent = copy[lang].copyBib;
    button.dataset.citation = citation;
    meta.appendChild(button);
  }

  function filterPublications(section) {
    const { query, year, level, topic } = publicationFilters;
    const terms = normalizePublicationQuery(scholarDoi(query) || query).split(" ").filter(Boolean);
    const items = section.querySelectorAll(".pub-item");
    const counts = { published: 0, accepted: 0, indexed: 0 };

    items.forEach((item) => {
      const text = publicationIndex.get(item.dataset.publicationKey) || "";
      const matchesQuery = terms.every((term) => text.includes(term));
      const matchesYear = year === "all" || item.dataset.year === year;
      const matchesLevel = level === "all" || item.dataset.level.split(" ").includes(level);
      const matchesTopic = topic === "all" || item.dataset.topic.split(" ").includes(topic);
      item.hidden = !(matchesQuery && matchesYear && matchesLevel && matchesTopic);
      if (!item.hidden) {
        if (item.classList.contains("pub-item-scholar")) counts.indexed++;
        else if (item.querySelector(".badge-accepted")) counts.accepted++;
        else counts.published++;
      }
    });

    section.querySelectorAll(".pub-list").forEach((list) => {
      list.hidden = !list.querySelector(".pub-item:not([hidden])");
      const heading = list.previousElementSibling;
      if (heading?.tagName === "H4") heading.hidden = list.hidden;
    });
    let category;
    let visibleGroup = false;
    for (const child of section.children) {
      if (child.tagName === "H3") {
        if (category) category.hidden = !visibleGroup;
        category = child;
        visibleGroup = false;
      } else if (child.classList.contains("pub-list") && !child.hidden) {
        visibleGroup = true;
      }
    }
    if (category) category.hidden = !visibleGroup;

    const scholar = section.querySelector(".scholar-sync-block");
    if (scholar) scholar.hidden = !scholar.querySelector(".pub-item:not([hidden])");
    section.querySelector(".pub-empty").hidden = Object.values(counts).some(n => n > 0);
    updatePublicationCount(section, counts, items.length);
  }

  function buildYearOptions(section, lang) {
    const years = new Set(Array.from(section.querySelectorAll(".pub-item"), (item) => item.dataset.year));
    years.add(publicationFilters.year);
    return ['<option value="all">' + copy[lang].allYears + '</option>']
      .concat(Array.from(years)
        .filter((year) => /^20\d{2}$/.test(year))
        .sort((a, b) => Number(b) - Number(a))
        .map((year) => '<option value="' + year + '">' + year + '</option>'))
      .join("");
  }

  function updatePublicationSearch(refreshYears = false) {
    for (const [id, lang] of publicationSections) {
      const section = $(id);
      const tools = section?.querySelector(".pub-tools");
      if (!tools) continue;
      const input = tools.querySelector(".pub-search");
      const year = tools.querySelector(".pub-year");
      if (input.value !== publicationFilters.query) input.value = publicationFilters.query;
      if (refreshYears) year.innerHTML = buildYearOptions(section, lang);
      year.value = publicationFilters.year;
      tools.querySelector(".pub-level").value = publicationFilters.level;
      tools.querySelector(".pub-topic").value = publicationFilters.topic;
      filterPublications(section);
    }
  }

  function enhancePublicationSearch(section, lang) {
    if (!section || section.dataset.enhanced === "true") return;
    const note = section.querySelector(".pub-note") || section.querySelector("h3");
    if (!note) return;
    section.dataset.enhanced = "true";
    section.querySelectorAll(".pub-item").forEach((item) => {
      item.dataset.year = getPublicationYear(item);
      indexPublication(item);
    });

    const tools = document.createElement("div");
    tools.className = "pub-tools";
    const strings = copy[lang];
    const levelOptions = Object.entries(publicationLevels)
      .map(([value, [label]]) => `<option value="${value}">${label}</option>`).join("");
    const topicOptions = Object.entries(publicationTopics)
      .map(([value, topic]) => `<option value="${value}">${topic[lang]}</option>`).join("");
    tools.innerHTML = [
      `<input class="pub-search" type="search" autocomplete="off" aria-label="${strings.pubPlaceholder}" placeholder="${strings.pubPlaceholder}">`,
      `<select class="pub-filter pub-topic" aria-label="${strings.allTopics}"><option value="all">${strings.allTopics}</option>${topicOptions}</select>`,
      `<select class="pub-filter pub-year" aria-label="${strings.allYears}">${buildYearOptions(section, lang)}</select>`,
      `<select class="pub-filter pub-level" aria-label="${strings.allLevels}"><option value="all">${strings.allLevels}</option>${levelOptions}</select>`,
      `<button class="pub-reset" type="button">${strings.resetFilters}</button>`,
      `<button class="pub-share" type="button">${strings.copySearchLink}</button>`,
      `<button class="pub-scholar-sync" type="button">${strings.scholarSync}</button>`,
      '<span class="pub-count" role="status"></span>'
    ].join("");
    note.insertAdjacentElement("afterend", tools);

    const empty = document.createElement("p");
    empty.className = "pub-empty";
    empty.hidden = true;
    empty.textContent = strings.pubEmpty;
    tools.insertAdjacentElement("afterend", empty);

    const input = tools.querySelector(".pub-search");
    input.addEventListener("input", () => {
      publicationFilters.query = input.value;
      updatePublicationSearch();
    });
    const savedFilters = { year: STORAGE_PUB_YEAR, level: STORAGE_PUB_FILTER, topic: STORAGE_PUB_TOPIC };
    for (const [key, storage] of Object.entries(savedFilters)) {
      const select = tools.querySelector(".pub-" + key);
      select.addEventListener("change", () => {
        publicationFilters[key] = select.value;
        safeSet(storage, select.value);
        updatePublicationSearch();
      });
    }
    tools.querySelector(".pub-reset").addEventListener("click", () => {
      publicationFilters.query = "";
      for (const [key, storage] of Object.entries(savedFilters)) {
        publicationFilters[key] = "all";
        safeSet(storage, "all");
      }
      updatePublicationSearch();
      input.focus();
    });
    tools.querySelector(".pub-share").addEventListener("click", () => copyPublicationLink(lang));
    tools.querySelector(".pub-scholar-sync").addEventListener("click", () => syncScholarData(true));

    section.querySelectorAll(".pub-item").forEach((item) => addPublicationCopy(item, lang));
  }

  function scholarWorkerUrl() {
    const cfg = window.NHW_RESEARCH_CONFIG || {};
    return String(cfg.scholarWorkerUrl || cfg.workerUrl || "").replace(/\/$/, "");
  }

  async function fetchOpenAlexPublications(signal) {
    const cfg = window.NHW_RESEARCH_CONFIG || {};
    const orcid = String(cfg.openAlexOrcid || "0000-0001-6652-4489").trim();
    const url = new URL("https://api.openalex.org/works");
    url.searchParams.set("filter", `authorships.author.orcid:${orcid}`);
    url.searchParams.set("sort", "publication_date:desc");
    url.searchParams.set("per-page", "100");
    url.searchParams.set("select", "id,doi,display_name,authorships,primary_location,publication_year,cited_by_count");
    if (cfg.openAlexMailto) url.searchParams.set("mailto", cfg.openAlexMailto);
    const r = await fetch(url, { signal });
    if (!r.ok) throw new Error(`OpenAlex HTTP ${r.status}`);
    const d = await r.json();
    const articles = d.results.map((w) => ({
      title: w.display_name || "",
      authors: (w.authorships || []).map((a) => a.author?.display_name).filter(Boolean),
      publication: w.primary_location?.source?.display_name || "",
      year: w.publication_year,
      citedBy: w.cited_by_count ?? null,
      citedByLink: w.id || "",
      link: w.doi || w.primary_location?.landing_page_url || w.id || "",
      source: "OpenAlex"
    })).filter((a) => a.title);
    return { articles, updatedAt: new Date().toISOString(), source: "OpenAlex" };
  }

  function normalizeScholarTitle(value) {
    return normalizePublicationQuery(value).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  function safeScholarUrl(value) {
    try {
      const url = new URL(value || "");
      return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password ? url.href : "";
    } catch {
      return "";
    }
  }

  function scholarDoi(value) {
    let text = String(value || "").trim();
    const address = safeScholarUrl(text);
    if (address) {
      const url = new URL(address);
      if (url.hostname !== "doi.org" && url.hostname !== "dx.doi.org") return "";
      try {
        text = decodeURIComponent(url.pathname.slice(1));
      } catch {
        return "";
      }
    }
    const doi = text.replace(/^doi:\s*/i, "");
    return /^10\.\d{4,9}\/\S+$/i.test(doi) ? doi : "";
  }

  function normalizeScholarArticle(article, defaultSource) {
    const title = typeof article?.title === "string" ? article.title.trim() : "";
    if (!title) return null;
    const source = String(article.source || defaultSource || "").trim() || "OpenAlex";
    const authors = Array.isArray(article.authors)
      ? article.authors
      : String(article.authors || "").replace(/\bNie,\s*(He\s*wang)\b/gi, "Nie $1").split(/[,;]/);
    const doi = scholarDoi(article.doi) || scholarDoi(article.link);
    const doiLink = doi ? "https://doi.org/" + doi.split("/").map(encodeURIComponent).join("/") : "";
    const venue = String(article.publication || "").trim();
    return {
      title,
      authors: authors.filter((name) => typeof name === "string").map((name) => name.trim()).filter(Boolean),
      venue: venue === source ? "" : venue,
      year: /^20\d{2}$/.test(String(article.year || "")) ? String(article.year) : "",
      source,
      doi,
      link: doiLink || safeScholarUrl(article.link),
      citedBy: article.citedBy,
      citedByLink: safeScholarUrl(article.citedByLink)
    };
  }

  function setScholarLink(link, href) {
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }

  function addCitationBadge(item, article, lang) {
    const meta = item.querySelector(".pub-meta");
    const count = Number(article.citedBy);
    if (!meta || article.citedBy == null || article.citedBy === "" || !Number.isFinite(count) || count < 0) return;
    let badges = meta.querySelector(".badges");
    if (!badges) {
      badges = document.createElement("div");
      badges.className = "badges";
      meta.appendChild(badges);
    }
    const tag = article.citedByLink ? "a" : "span";
    let badge = badges.querySelector(".badge-scholar-cites");
    if (badge?.tagName !== tag.toUpperCase()) {
      const replacement = document.createElement(tag);
      replacement.className = "badge badge-scholar-cites";
      if (badge) badge.replaceWith(replacement);
      else badges.appendChild(replacement);
      badge = replacement;
    }
    if (article.citedByLink) setScholarLink(badge, article.citedByLink);
    badge.textContent = `${copy[lang].citedBy}: ${count}`;
    badge.title = article.source;
  }

  function buildScholarCitation(article) {
    const escape = (value) => value.replace(/[\\{}%&#_$^~]/g, (character) => ({
      "\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", "%": "\\%",
      "&": "\\&", "#": "\\#", "_": "\\_", "$": "\\$", "^": "\\textasciicircum{}", "~": "\\textasciitilde{}"
    })[character]);
    const identifier = (article.doi || normalizeScholarTitle(article.title)).replace(/[^\p{L}\p{N}]+/gu, "").slice(-40);
    if (!identifier) return "";
    const fields = {
      title: escape(article.title),
      author: article.authors.map(escape).join(" and "),
      howpublished: escape(article.venue),
      year: article.year,
      doi: escape(article.doi),
      url: article.link.replace(/[{}]/g, encodeURIComponent)
    };
    const lines = Object.entries(fields).filter(([, value]) => value).map(([name, value]) => `  ${name} = {${value}}`);
    return `@misc{Synced${article.year}${identifier},\n${lines.join(",\n")}\n}`;
  }

  function renderScholarCard(article, index, lang) {
    const item = document.createElement("li");
    item.className = "pub-item pub-item-scholar";
    item.dataset.year = article.year;

    const number = document.createElement("span");
    number.className = "pub-index";
    number.textContent = String(index);

    const content = document.createElement("div");
    const title = document.createElement("span");
    title.className = "pub-title";
    if (article.link) {
      const link = document.createElement("a");
      setScholarLink(link, article.link);
      link.textContent = article.title;
      title.appendChild(link);
    } else {
      title.textContent = article.title;
    }

    const meta = document.createElement("div");
    meta.className = "pub-meta";
    article.authors.forEach((name, i) => {
      if (i) meta.append(", ");
      if (/^(?:he\s*wang\s+nie|nie(?:,\s*|\s+)he\s*wang|聂何望)$/i.test(name)) {
        const self = document.createElement("span");
        self.className = "author-me";
        self.textContent = name;
        meta.appendChild(self);
      } else {
        meta.append(name);
      }
    });
    if (article.authors.length) {
      meta.append(".");
      if (article.venue || article.year) meta.append(document.createElement("br"), " ");
    }
    if (article.venue) {
      const venue = document.createElement("em");
      venue.textContent = article.venue;
      meta.appendChild(venue);
    }
    if (article.year) meta.append(article.venue ? ", " : "", article.year, ".");

    const badges = document.createElement("div");
    badges.className = "badges";
    const source = document.createElement("span");
    source.className = "badge";
    source.textContent = article.source;
    badges.appendChild(source);
    meta.appendChild(badges);
    content.append(title, meta);
    item.append(number, content);
    indexPublication(item);
    addCitationBadge(item, article, lang);
    addPublicationCopy(item, lang, buildScholarCitation(article));
    return item;
  }

  function injectScholarOnly(section, lang, articles) {
    section.querySelector(".scholar-sync-block")?.remove();
    if (!articles.length) return;
    let index = Math.max(0, ...Array.from(section.querySelectorAll(".pub-index"), (mark) => Number(mark.textContent.trim())).filter(Number.isFinite));
    const block = document.createElement("div");
    block.className = "scholar-sync-block";
    const heading = document.createElement("h3");
    const sources = new Set(articles.map((article) => article.source));
    const source = sources.size === 1 ? sources.values().next().value : "";
    heading.textContent = lang === "zh"
      ? (source ? source + " 同步发现的新条目" : "同步发现的新条目")
      : (source ? "New entries found by " + source : "New entries found by sync");
    block.appendChild(heading);

    let lastYear;
    let list;
    articles.slice(0, 30).sort((a, b) => Number(b.year) - Number(a.year)).forEach((article) => {
      if (lastYear !== article.year) {
        lastYear = article.year;
        const year = document.createElement("h4");
        year.textContent = article.year || (lang === "zh" ? "年份未收录" : "Year unavailable");
        list = document.createElement("ul");
        list.className = "pub-list";
        block.append(year, list);
      }
      index += 1;
      list.appendChild(renderScholarCard(article, index, lang));
    });
    section.appendChild(block);
  }

  function applyScholarData(data) {
    if (!Array.isArray(data?.articles)) return;
    const views = publicationSections.map(([id, lang]) => [$(id), lang]).filter(([section]) => section);
    const knownTitles = new Map();
    const knownDois = new Map();
    const curated = views.flatMap(([section, lang]) =>
      Array.from(section.querySelectorAll(".pub-item:not(.pub-item-scholar)"), (item) => [item, lang]));
    for (const [item] of curated) {
      const title = item.querySelector(".pub-title");
      const key = item.dataset.publicationKey;
      const doi = item.dataset.doi;
      knownTitles.set(normalizeScholarTitle(title?.textContent), { key, doi });
      if (doi) knownDois.set(doi, key);
    }

    const matched = new Map();
    const fresh = [];
    const seenTitles = new Set();
    const seenDois = new Set();
    for (const entry of data.articles) {
      const article = normalizeScholarArticle(entry, data.source);
      if (!article) continue;
      const title = normalizeScholarTitle(article.title);
      const doi = article.doi.toLowerCase();
      const sameTitle = knownTitles.get(title);
      const key = knownDois.get(doi) || (sameTitle && (!doi || !sameTitle.doi) ? sameTitle.key : "");
      if (key) {
        matched.set(key, article);
      } else if (!seenTitles.has(title) && !(doi && seenDois.has(doi))) {
        fresh.push(article);
        seenTitles.add(title);
        if (doi) seenDois.add(doi);
      }
    }
    for (const [item, lang] of curated) {
      const article = matched.get(item.dataset.publicationKey);
      item.querySelector(".badge-scholar-cites")?.remove();
      if (article) addCitationBadge(item, article, lang);
    }
    for (const [section, lang] of views) injectScholarOnly(section, lang, fresh);
    updatePublicationSearch(true);
  }

  async function syncScholarData(notify = false) {
    if (scholarSyncing) return;
    scholarSyncing = true;
    const base = scholarWorkerUrl();
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    const buttons = publicationSections.map(([id, locale]) => [$(id)?.querySelector(".pub-scholar-sync"), locale])
      .filter(([button]) => button);
    buttons.forEach(([button, locale]) => { button.disabled = true; button.textContent = copy[locale].scholarSyncing; });
    try {
      let data;
      if (base) {
        const r = await fetch(base + "/scholar", { signal: controller.signal });
        if (!r.ok) throw new Error("Scholar HTTP " + r.status);
        data = await r.json();
        if (!Array.isArray(data.articles)) throw new Error("Invalid Scholar response");
        data.articles.forEach((a) => { if (a && !a.source) a.source = "Google Scholar"; });
      } else {
        data = await fetchOpenAlexPublications(controller.signal);
      }
      data.updatedAt ||= new Date().toISOString();
      applyScholarData(data);
      safeSet(STORAGE_SCHOLAR, JSON.stringify(data));
      if (notify) showToast(`${copy[currentLang()].scholarUpdated} · ${data.source || "Google Scholar"}`);
    } catch {
      if (notify) showToast(copy[currentLang()].scholarUnavailable);
    } finally {
      window.clearTimeout(timer);
      scholarSyncing = false;
      buttons.forEach(([button, locale]) => { button.disabled = false; button.textContent = copy[locale].scholarSync; });
    }
  }

  function initScholarCache() {
    let cached = null;
    try {
      cached = JSON.parse(safeGet(STORAGE_SCHOLAR) || "null");
      applyScholarData(cached);
    } catch (err) {}
    const age = Date.now() - Date.parse(cached?.updatedAt);
    if (Array.isArray(cached?.articles) && age >= 0 && age <= 12 * 3600 * 1000) return;
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        syncScholarData();
      }
    }, { rootMargin: "300px 0px" });
    for (const [id] of publicationSections) {
      const section = $(id);
      if (section) observer.observe(section);
    }
  }

  function initPublicationSearch() {
    readPublicationFilters();
    for (const [id, lang] of publicationSections) enhancePublicationSearch($(id), lang);
    updatePublicationSearch();
  }

  function initExternalLinks() {
    document.querySelectorAll('a[target="_blank"]').forEach((link) => {
      const rel = new Set(String(link.getAttribute("rel") || "").split(/\s+/).filter(Boolean));
      rel.add("noopener");
      rel.add("noreferrer");
      link.setAttribute("rel", Array.from(rel).join(" "));
    });
  }

  function initCopyActions() {
    document.addEventListener("click", async (event) => {
      const pubCopy = event.target.closest(".pub-copy");
      if (pubCopy) {
        const lang = currentLang();
        const citation = pubCopy.dataset.citation;
        if (await copyText(citation)) {
          showToast(copy[lang].copied);
        } else {
          const meta = pubCopy.closest(".pub-meta");
          let field = meta.querySelector(".manual-citation");
          if (!field) {
            field = document.createElement("textarea");
            field.className = "manual-citation";
            field.readOnly = true;
            field.setAttribute("aria-label", copy[lang].manualCitation);
            field.value = citation;
            meta.appendChild(field);
          }
          field.focus();
          field.select();
          showToast(copy[lang].copyFailed);
        }
        return;
      }

      const email = event.target.closest(".js-email");
      if (email && (event.altKey || event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        const lang = currentLang();
        const ok = await copyText(email.textContent.trim());
        showToast(ok ? copy[lang].copied : copy[lang].copyFailed);
      }
    });
  }

  function initShortcuts() {
    document.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      if (event.target && /input|textarea|select/i.test(event.target.tagName)) return;
      if (event.key === "/") {
        const section = currentLang() === "en" ? $("publications-en") : $("publications-zh");
        const input = section?.querySelector(".pub-search");
        if (input) {
          event.preventDefault();
          input.focus();
        }
      }
      if (event.key.toLowerCase() === "t") {
        const themeBtn = $("theme-toggle");
        if (themeBtn) {
          event.preventDefault();
          themeBtn.click();
        }
      }
    });
  }

  function initPhotoFallback() {
    const img = $("profile-photo");
    if (!img) return;
    function showPlaceholder() {
      img.removeAttribute("srcset");
      img.closest("picture")?.querySelectorAll("source").forEach((source) => source.removeAttribute("srcset"));
      img.src = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent([
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 560">',
        '<rect width="420" height="560" rx="8" fill="#f5f7f9"/>',
        '<circle cx="210" cy="168" r="76" fill="#d9dee7"/>',
        '<path d="M84 505c18-132 96-195 126-195s108 63 126 195" fill="#172033"/>',
        '<text x="210" y="512" text-anchor="middle" font-size="26" font-family="Arial" font-weight="700" fill="#172033">Hewang Nie</text>',
        '</svg>'
      ].join(""));
    }
    img.addEventListener("error", showPlaceholder, { once: true });
    if (img.complete && img.naturalWidth === 0) showPlaceholder();
  }

  function init() {
    const savedTheme = safeGet(STORAGE_THEME);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(savedTheme || (prefersDark ? "dark" : "light"));

    const themeBtn = $("theme-toggle");
    if (themeBtn) themeBtn.addEventListener("click", () => setTheme(currentTheme() === "dark" ? "light" : "dark"));
    const zh = $("btn-zh");
    const en = $("btn-en");
    if (zh) zh.addEventListener("click", () => selectLanguage("zh"));
    if (en) en.addEventListener("click", () => selectLanguage("en"));
    const printButton = $("print-profile");
    printButton.hidden = false;
    printButton.addEventListener("click", () => window.print());

    window.setLang = setLang;
    window.toggleTheme = () => setTheme(currentTheme() === "dark" ? "light" : "dark");
    initSectionMenu();
    initPhotoFallback();
    initPublicationSearch();
    initScholarCache();
    const anchor = getLanguageAnchor();
    setLang(anchor?.lang || safeGet(STORAGE_LANG) || "zh", { scroll: false, remember: !anchor });
    anchor?.target.scrollIntoView({ behavior: "instant" });
    window.addEventListener("hashchange", () => applyAnchorLanguage());
    initScrollTools();
    initCopyActions();
    initShortcuts();
    initExternalLinks();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
