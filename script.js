const API_BASE = "https://openapi.programming-hero.com/api";
const FEATURED_QUERIES = ["iphone", "samsung", "oppo", "huawei", "mate", "reno"];
const FEATURED_LIMIT = 8;
const ITEMS_PER_PAGE = 6;

const state = {
  catalog: [],
  featured: [],
  results: [],
  activeQuery: "",
  activeMode: "featured",
  selectedSlug: "",
  selectedPhone: null,
  selectedDetails: null,
  allResultsVisible: false,
  detailsCache: new Map(),
  selectionToken: 0,
  currentPage: 1,
  viewConfig: null,
};

const elements = {
  controlsCard: document.querySelector(".controls-card"),
  heroPrimaryImage: document.getElementById("heroPrimaryImage"),
  heroSecondaryImage: document.getElementById("heroSecondaryImage"),
  searchForm: document.getElementById("searchForm"),
  searchInput: document.getElementById("searchInput"),
  loadFeaturedBtn: document.getElementById("loadFeaturedBtn"),
  showAllCatalogBtn: document.getElementById("showAllCatalogBtn"),
  pagination: document.getElementById("pagination"),
  phoneGrid: document.getElementById("phoneGrid"),
  detailsContent: document.getElementById("detailsContent"),
  resultsEyebrow: document.getElementById("resultsEyebrow"),
  resultsTitle: document.getElementById("resultsTitle"),
  resultsText: document.getElementById("resultsText"),
  modeLabel: document.getElementById("modeLabel"),
  resultsCount: document.getElementById("resultsCount"),
  selectedPhoneName: document.getElementById("selectedPhoneName"),
  chips: Array.from(document.querySelectorAll(".chip")),
};

function syncCondensedControls() {
  if (!elements.controlsCard) {
    return;
  }

  if (window.innerWidth <= 720) {
    elements.controlsCard.classList.remove("is-condensed");
    return;
  }

  const cardTop = elements.controlsCard.getBoundingClientRect().top;
  const shouldCondense = window.scrollY > 0 && cardTop <= 12;

  elements.controlsCard.classList.toggle("is-condensed", shouldCondense);
}

function normalizePhone(phone) {
  return {
    brand: (phone.brand || "Unknown").trim(),
    phone_name: phone.phone_name || phone.name || "Unnamed phone",
    slug: phone.slug,
    image: phone.image,
  };
}

function dedupePhones(phones) {
  const seen = new Map();

  phones.forEach((phone) => {
    if (!phone?.slug || seen.has(phone.slug)) {
      return;
    }

    seen.set(phone.slug, normalizePhone(phone));
  });

  return Array.from(seen.values());
}

function buildFeaturedPhones(phoneGroups) {
  const featured = [];
  const featuredSlugs = new Set();
  let index = 0;

  while (featured.length < FEATURED_LIMIT) {
    let addedThisRound = false;

    phoneGroups.forEach((group) => {
      const phone = group[index];

      if (!phone || featuredSlugs.has(phone.slug) || featured.length >= FEATURED_LIMIT) {
        return;
      }

      featured.push(phone);
      featuredSlugs.add(phone.slug);
      addedThisRound = true;
    });

    if (!addedThisRound) {
      break;
    }

    index += 1;
  }

  return featured;
}

function updateHeroShowcase(phoneGroups) {
  const samsungPhone = phoneGroups[1]?.[0] || null;
  const iphonePhone = phoneGroups[0]?.[0] || null;

  if (elements.heroPrimaryImage && samsungPhone?.image) {
    elements.heroPrimaryImage.src = samsungPhone.image;
    elements.heroPrimaryImage.alt = samsungPhone.phone_name;
  }

  if (elements.heroSecondaryImage && iphonePhone?.image) {
    elements.heroSecondaryImage.src = iphonePhone.image;
    elements.heroSecondaryImage.alt = iphonePhone.phone_name;
  }
}

function formatCount(value, noun) {
  return `${value} ${noun}${value === 1 ? "" : "s"}`;
}

function getPaginatedItems(items) {
  const totalPages = Math.max(1, Math.ceil(items.length / ITEMS_PER_PAGE));

  if (state.currentPage > totalPages) {
    state.currentPage = totalPages;
  }

  const startIndex = (state.currentPage - 1) * ITEMS_PER_PAGE;
  return {
    totalPages,
    pageItems: items.slice(startIndex, startIndex + ITEMS_PER_PAGE),
  };
}

function buildPaginationButton({ label, page, disabled = false, active = false }) {
  const button = document.createElement("button");

  button.type = "button";
  button.className = `pagination__button${active ? " is-active" : ""}`;
  button.textContent = label;
  button.disabled = disabled;

  if (!disabled) {
    button.dataset.page = String(page);
  }

  return button;
}

function renderPagination(totalItems) {
  if (!elements.pagination) {
    return;
  }

  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);

  if (totalPages <= 1) {
    elements.pagination.hidden = true;
    elements.pagination.replaceChildren();
    return;
  }

  const fragment = document.createDocumentFragment();

  fragment.appendChild(
    buildPaginationButton({
      label: "Prev",
      page: state.currentPage - 1,
      disabled: state.currentPage === 1,
    })
  );

  for (let page = 1; page <= totalPages; page += 1) {
    fragment.appendChild(
      buildPaginationButton({
        label: String(page),
        page,
        active: page === state.currentPage,
      })
    );
  }

  fragment.appendChild(
    buildPaginationButton({
      label: "Next",
      page: state.currentPage + 1,
      disabled: state.currentPage === totalPages,
    })
  );

  elements.pagination.hidden = false;
  elements.pagination.replaceChildren(fragment);
}

function setActiveChip(query) {
  elements.chips.forEach((chip) => {
    chip.classList.toggle("is-active", chip.dataset.query === query);
  });
}

async function fetchPhones(query) {
  const response = await fetch(`${API_BASE}/phones?search=${encodeURIComponent(query)}`);

  if (!response.ok) {
    throw new Error("Unable to fetch phones.");
  }

  const payload = await response.json();
  return Array.isArray(payload.data) ? payload.data.map(normalizePhone) : [];
}

async function fetchPhoneDetails(slug) {
  if (state.detailsCache.has(slug)) {
    return state.detailsCache.get(slug);
  }

  const response = await fetch(`${API_BASE}/phone/${encodeURIComponent(slug)}`);

  if (!response.ok) {
    throw new Error("Unable to fetch phone details.");
  }

  const payload = await response.json();
  const details = payload.data || null;

  if (details) {
    state.detailsCache.set(slug, details);
  }

  return details;
}

function renderLoadingDetails(phoneName) {
  elements.detailsContent.innerHTML = `
    <div class="loading-state">
      <div>
        <h3>Loading ${phoneName}</h3>
        <p>Pulling the latest device information from the API.</p>
      </div>
    </div>
  `;
}

function renderEmptyDetails(message) {
  elements.detailsContent.innerHTML = `
    <div class="empty-state">
      <div>
        <h3>Details unavailable</h3>
        <p>${message}</p>
      </div>
    </div>
  `;
}

function updateSelectedCard() {
  const cards = elements.phoneGrid.querySelectorAll(".phone-card");

  cards.forEach((card) => {
    card.classList.toggle("is-selected", card.dataset.slug === state.selectedSlug);
  });
}

function buildPhoneCard(phone) {
  const button = document.createElement("button");
  const isSelected = phone.slug === state.selectedSlug;

  button.className = `phone-card${isSelected ? " is-selected" : ""}`;
  button.type = "button";
  button.dataset.slug = phone.slug;
  button.innerHTML = `
    <div class="phone-card__media">
      <img src="${phone.image}" alt="${phone.phone_name}" loading="lazy" />
    </div>
    <p class="phone-card__brand">${phone.brand}</p>
    <h3>${phone.phone_name}</h3>
    <p class="phone-card__meta">Tap to open the detailed specs card.</p>
    <span class="phone-card__cta">View details →</span>
  `;

  button.addEventListener("click", () => {
    selectPhone(phone);
  });

  return button;
}

function renderResults({ phones, eyebrow, title, text, mode, totalForMode = phones.length }) {
  const { pageItems } = getPaginatedItems(phones);

  elements.resultsEyebrow.textContent = eyebrow;
  elements.resultsTitle.textContent = title;
  elements.resultsText.textContent = text;
  elements.modeLabel.textContent = mode;
  elements.resultsCount.textContent =
    totalForMode > pageItems.length
      ? `${pageItems.length} of ${totalForMode} phones`
      : formatCount(pageItems.length, "phone");
  elements.phoneGrid.innerHTML = "";

  if (!pageItems.length) {
    elements.phoneGrid.innerHTML = `
      <div class="empty-state">
        <div>
          <h3>No matching phones found</h3>
          <p>Try another model name or switch to a different quick brand filter.</p>
        </div>
      </div>
    `;
  } else {
    const fragment = document.createDocumentFragment();
    pageItems.forEach((phone) => fragment.appendChild(buildPhoneCard(phone)));
    elements.phoneGrid.appendChild(fragment);
  }

  renderPagination(totalForMode);
}

function renderCurrentResults() {
  if (!state.viewConfig) {
    return;
  }

  renderResults({
    phones: state.results,
    eyebrow: state.viewConfig.eyebrow,
    title: state.viewConfig.title,
    text: state.viewConfig.text,
    mode: state.viewConfig.mode,
    totalForMode: state.results.length,
  });
}

function renderDetails(phone, details) {
  const mainFeatures = details.mainFeatures || {};
  const others = details.others || {};
  const sensors = Array.isArray(mainFeatures.sensors) ? mainFeatures.sensors.join(", ") : "Not listed";
  const releaseDate = details.releaseDate || "Release date not available";

  elements.selectedPhoneName.textContent = phone.phone_name;
  elements.detailsContent.innerHTML = `
    <article class="device-overview">
      <section class="device-hero">
        <div class="device-hero__image">
          <img src="${phone.image}" alt="${phone.phone_name}" />
        </div>
        <div>
          <p class="device-hero__brand">${phone.brand}</p>
          <h3>${phone.phone_name}</h3>
          <p class="device-hero__release">${releaseDate}</p>
        </div>
      </section>

      <section class="feature-grid">
        <article class="feature-card">
          <span>Storage</span>
          <strong>${mainFeatures.storage || "Not listed"}</strong>
        </article>
        <article class="feature-card">
          <span>Display</span>
          <strong>${mainFeatures.displaySize || "Not listed"}</strong>
        </article>
        <article class="feature-card">
          <span>Chipset</span>
          <strong>${mainFeatures.chipSet || "Not listed"}</strong>
        </article>
        <article class="feature-card">
          <span>Memory</span>
          <strong>${mainFeatures.memory || "Not listed"}</strong>
        </article>
      </section>

      <section class="details-list">
        <article>
          <h4>Sensors</h4>
          <p>${sensors}</p>
        </article>
        <article>
          <h4>Connectivity</h4>
          <ul class="spec-list">
            <li>WLAN: ${others.WLAN || "Not listed"}</li>
            <li>Bluetooth: ${others.Bluetooth || "Not listed"}</li>
            <li>GPS: ${others.GPS || "Not listed"}</li>
            <li>NFC: ${others.NFC || "Not listed"}</li>
            <li>Radio: ${others.Radio || "Not listed"}</li>
            <li>USB: ${others.USB || "Not listed"}</li>
          </ul>
        </article>
      </section>
    </article>
  `;
}

async function selectPhone(phone) {
  const selectionToken = ++state.selectionToken;
  state.selectedSlug = phone.slug;
  state.selectedPhone = phone;
  elements.selectedPhoneName.textContent = phone.phone_name;
  updateSelectedCard();
  renderLoadingDetails(phone.phone_name);

  try {
    const details = await fetchPhoneDetails(phone.slug);

    if (!details) {
      if (selectionToken !== state.selectionToken) {
        return;
      }

      renderEmptyDetails("The API returned this phone without detailed specifications.");
      return;
    }

    if (selectionToken !== state.selectionToken) {
      return;
    }

    state.selectedDetails = details;
    renderDetails(phone, details);
    updateSelectedCard();
  } catch (error) {
    if (selectionToken !== state.selectionToken) {
      return;
    }

    renderEmptyDetails("The phone list loaded, but the detailed endpoint could not be reached.");
  }
}

async function loadCatalog() {
  const catalogGroups = await Promise.all(FEATURED_QUERIES.map((query) => fetchPhones(query)));
  const mergedCatalog = dedupePhones(catalogGroups.flat());
  const featuredPhones = buildFeaturedPhones(catalogGroups);
  updateHeroShowcase(catalogGroups);

  state.catalog = mergedCatalog;
  state.featured = featuredPhones.length ? featuredPhones : mergedCatalog.slice(0, FEATURED_LIMIT);
  state.results = state.featured;
  state.activeMode = "featured";
  state.currentPage = 1;
  state.viewConfig = {
    eyebrow: "Featured collection",
    title: "Popular phones to explore first",
    text: "Click any default card to load the device details. The first featured phone is selected automatically.",
    mode: "Featured",
  };
  setActiveChip(null);
  renderCurrentResults();

  if (state.featured[0]) {
    await selectPhone(state.featured[0]);
  } else {
    renderEmptyDetails("No featured phones were returned by the API.");
  }
}

async function runSearch(query) {
  const trimmedQuery = query.trim();

  if (!trimmedQuery) {
    state.activeQuery = "";
    setActiveChip(null);
    showFeatured();
    return;
  }

  elements.phoneGrid.innerHTML = `
    <div class="loading-state">
      <div>
        <h3>Searching for "${trimmedQuery}"</h3>
        <p>Finding matching phones now.</p>
      </div>
    </div>
  `;
  elements.resultsEyebrow.textContent = "Live API search";
  elements.resultsTitle.textContent = `Searching for "${trimmedQuery}"`;
  elements.resultsText.textContent = "Matching devices will appear below and the first match will open automatically.";
  elements.modeLabel.textContent = "Searching";
  elements.resultsCount.textContent = "Loading...";

  if (elements.pagination) {
    elements.pagination.hidden = true;
    elements.pagination.replaceChildren();
  }

  try {
    const matches = await fetchPhones(trimmedQuery);

    state.activeQuery = trimmedQuery;
    state.activeMode = "search";
    state.results = matches;
    state.currentPage = 1;
    state.allResultsVisible = false;
    state.viewConfig = {
      eyebrow: "Search results",
      title: `Results for "${trimmedQuery}"`,
      text: matches.length
        ? "Search automatically selects the first matching phone so the details card stays useful."
        : "No exact matches came back from the API for this search term.",
      mode: "Search",
    };
    setActiveChip(trimmedQuery);
    renderCurrentResults();

    if (matches[0]) {
      await selectPhone(matches[0]);
    } else {
      state.selectedSlug = "";
      elements.selectedPhoneName.textContent = "No selection";
      renderEmptyDetails("Search for a different phone brand or model to see live device details.");
    }
  } catch (error) {
    state.currentPage = 1;
    state.results = [];
    state.viewConfig = {
      eyebrow: "Search unavailable",
      title: "We could not complete the search",
      text: "Please check your connection and try again.",
      mode: "Offline",
    };
    renderCurrentResults();
    elements.selectedPhoneName.textContent = "Connection issue";
    renderEmptyDetails("The search endpoint could not be reached right now.");
  }
}

function showFeatured() {
  state.activeMode = "featured";
  state.results = state.featured;
  state.currentPage = 1;
  state.allResultsVisible = false;
  state.viewConfig = {
    eyebrow: "Featured collection",
    title: "Popular phones to explore first",
    text: "These default cards make it easy to inspect one phone at a time before searching for something specific.",
    mode: "Featured",
  };
  setActiveChip(null);
  renderCurrentResults();

  if (state.selectedPhone && state.featured.some((phone) => phone.slug === state.selectedPhone.slug)) {
    updateSelectedCard();
    return;
  }

  if (state.featured[0]) {
    selectPhone(state.featured[0]);
  }
}

async function showAllCatalog() {
  state.activeMode = "all";
  state.results = state.catalog;
  state.currentPage = 1;
  state.allResultsVisible = true;
  state.activeQuery = "";
  state.viewConfig = {
    eyebrow: "Complete catalog view",
    title: "All phones loaded for this project",
    text: "This full list is assembled from multiple popular-brand searches so the Show All flow has plenty of phones to browse.",
    mode: "All Phones",
  };
  setActiveChip("");
  renderCurrentResults();

  if (!state.selectedPhone && state.catalog[0]) {
    await selectPhone(state.catalog[0]);
    return;
  }

  updateSelectedCard();
}

function attachEvents() {
  elements.searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    runSearch(elements.searchInput.value);
  });

  elements.loadFeaturedBtn.addEventListener("click", () => {
    elements.searchInput.value = "";
    showFeatured();
  });

  elements.showAllCatalogBtn.addEventListener("click", () => {
    elements.searchInput.value = "";
    showAllCatalog();
  });

  elements.chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      if (chip.dataset.mode === "all") {
        elements.searchInput.value = "";
        showAllCatalog();
        return;
      }

      const query = chip.dataset.query || "";
      elements.searchInput.value = query;
      setActiveChip(query);
      runSearch(query);
    });
  });

  elements.pagination?.addEventListener("click", (event) => {
    const target = event.target.closest("[data-page]");

    if (!target) {
      return;
    }

    const nextPage = Number(target.dataset.page);

    if (!nextPage || nextPage === state.currentPage) {
      return;
    }

    state.currentPage = nextPage;
    renderCurrentResults();
    updateSelectedCard();
  });
}

async function initializeApp() {
  attachEvents();
  window.addEventListener("scroll", syncCondensedControls, { passive: true });
  window.addEventListener("resize", syncCondensedControls);
  syncCondensedControls();
  renderLoadingDetails("featured phones");

  try {
    await loadCatalog();
  } catch (error) {
    state.currentPage = 1;
    state.results = [];
    state.viewConfig = {
      eyebrow: "Startup problem",
      title: "The phone catalog could not load",
      text: "The app needs the Phone Hunting API to return the starter catalog.",
      mode: "Offline",
    };
    renderCurrentResults();
    elements.selectedPhoneName.textContent = "Connection issue";
    renderEmptyDetails("Refresh the page and try again once your connection is available.");
  }
}

initializeApp();
