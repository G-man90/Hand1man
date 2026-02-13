const ADDRESS_SELECTOR = "[data-address-input]";
const GEO_CHECKBOX_SELECTOR = "[data-address-target]";
const DEFAULT_CENTER = { lat: 39.5, lng: -98.35 };

const pageState = {
  map: null,
  marker: null,
  activeInput: null,
  userLocation: null,
  searchTimers: new Map()
};

document.addEventListener("DOMContentLoaded", () => {
  initMap();
  bindAddressInputs();
  bindGeoCheckboxes();
  bindServiceActions();
  requestUserLocation();
});

function initMap() {
  const mapElement = document.getElementById("serviceMap");
  if (!mapElement || !window.L) return;

  pageState.map = L.map("serviceMap", { zoomControl: false });
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(pageState.map);

  L.control.zoom({ position: "bottomright" }).addTo(pageState.map);
  pageState.map.setView([DEFAULT_CENTER.lat, DEFAULT_CENTER.lng], 4);

  pageState.map.on("click", (event) => {
    const input = pageState.activeInput || document.querySelector(ADDRESS_SELECTOR);
    if (!input) return;
    const label = `${event.latlng.lat.toFixed(5)}, ${event.latlng.lng.toFixed(5)}`;
    setLocation(event.latlng, input, label);
  });
}

function bindAddressInputs() {
  const inputs = document.querySelectorAll(ADDRESS_SELECTOR);
  inputs.forEach((input) => {
    input.addEventListener("input", () => handleSearch(input));
    input.addEventListener("focus", () => {
      pageState.activeInput = input;
      const suggestions = findSuggestions(input);
      if (input.value.trim().length > 1 && suggestions) {
        suggestions.classList.add("active");
      }
    });
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".location-search")) {
      hideAllSuggestions();
    }
  });

  if (inputs.length > 0) {
    pageState.activeInput = inputs[0];
  }
}

function bindGeoCheckboxes() {
  document.querySelectorAll(GEO_CHECKBOX_SELECTOR).forEach((checkbox) => {
    checkbox.addEventListener("change", async (event) => {
      const targetName = event.target.dataset.addressTarget;
      const targetInput = document.querySelector(
        `[data-address-input="${targetName}"]`
      );
      if (!targetInput) return;

      if (event.target.checked) {
        try {
          const location = await getBrowserLocation();
          const label = await reverseGeocode(location);
          setLocation(location, targetInput, label);
        } catch (error) {
          event.target.checked = false;
          alert("Unable to access your location. Check browser permissions.");
        }
      } else {
        targetInput.value = "";
        delete targetInput.dataset.lat;
        delete targetInput.dataset.lng;
      }
    });
  });
}

function bindServiceActions() {
  const form = document.querySelector("[data-service-form]");
  if (!form) return;

  const primaryButton = form.querySelector(".primary-btn");
  const secondaryButton = form.querySelector(".ghost-btn");

  if (primaryButton) {
    primaryButton.addEventListener("click", async () => {
      await submitServiceRequest(false);
    });
  }

  if (secondaryButton) {
    secondaryButton.addEventListener("click", () => {
      saveDraft(form);
    });
  }
}

async function submitServiceRequest(saveAsDraftOnly) {
  if (!window.HandimanApp) {
    alert("Application data layer failed to load.");
    return;
  }

  const currentUser = window.HandimanApp.getCurrentUser();
  if (!currentUser) {
    const shouldRedirect = window.confirm(
      "You need to login before requesting a service. Go to login now?"
    );
    if (shouldRedirect) {
      const redirect = encodeURIComponent(window.location.href);
      window.location.href = `../Auth/auth.html?redirect=${redirect}`;
    }
    return;
  }

  if (saveAsDraftOnly) return;

  const form = document.querySelector("[data-service-form]");
  if (!form) return;

  const service = document.body.dataset.service || "home";
  const addressInput = getPrimaryAddressInput(service);

  if (!addressInput || !addressInput.value.trim()) {
    alert("Please provide a service location before continuing.");
    return;
  }

  const location = await resolveInputLocation(addressInput);
  if (!location) {
    alert("We could not resolve your location. Try selecting from suggestions.");
    return;
  }

  const formData = collectFormData(form);
  const details = getTextAreaValue(formData);
  const schedule = getScheduleValues(formData);

  try {
    const response = window.HandimanApp.createRequest({
      service,
      address: addressInput.value.trim(),
      location,
      scheduledDate: schedule.date,
      scheduledTime: schedule.time,
      details,
      formData
    });

    showMatchModal(response.request, response.matches);
  } catch (error) {
    alert(error.message || "Unable to submit request.");
  }
}

function showMatchModal(request, matches) {
  const modal = ensureMatchModal();
  const content = modal.querySelector(".service-match-results");
  const title = modal.querySelector(".service-match-title");
  title.textContent = `${request.serviceLabel} request submitted`;

  if (!matches.length) {
    content.innerHTML = `
      <div class="result-empty">
        <p>No nearby providers were found yet.</p>
        <p>Your request is still live and admin can assign someone shortly.</p>
      </div>
    `;
  } else {
    content.innerHTML = matches
      .map((provider) => {
        const distance = provider.distanceKm == null ? "Distance unavailable" : `${provider.distanceKm.toFixed(1)} km away`;
        return `
          <article class="result-card">
            <h4>${provider.name}</h4>
            <p>Rating: ${provider.rating}</p>
            <p>${distance}</p>
            <p>${provider.phone || "No phone listed"}</p>
            <button type="button" data-provider-id="${provider.id}" class="pick-provider-btn">
              Select Provider
            </button>
          </article>
        `;
      })
      .join("");
  }

  const cards = content.querySelectorAll(".pick-provider-btn");
  cards.forEach((button) => {
    button.addEventListener("click", () => {
      const providerId = button.dataset.providerId;
      const currentUser = window.HandimanApp.getCurrentUser();
      try {
        window.HandimanApp.assignProvider({
          requestId: request.id,
          providerId,
          actor: currentUser ? currentUser.name : "Customer",
          status: "matched"
        });
        button.textContent = "Selected";
        button.disabled = true;
      } catch (error) {
        alert(error.message || "Could not assign provider.");
      }
    });
  });

  modal.classList.add("active");
}

function ensureMatchModal() {
  let modal = document.querySelector("[data-service-modal]");
  if (modal) return modal;

  modal = document.createElement("div");
  modal.className = "service-match-modal";
  modal.setAttribute("data-service-modal", "true");
  modal.innerHTML = `
    <div class="service-match-shell">
      <button class="close-service-modal" type="button" aria-label="Close">&times;</button>
      <h3 class="service-match-title">Providers found</h3>
      <div class="service-match-results"></div>
      <div class="service-modal-actions">
        <a href="../App/ongoing.html" class="modal-link-btn">View Ongoing Services</a>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.querySelector(".close-service-modal").addEventListener("click", () => {
    modal.classList.remove("active");
  });
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      modal.classList.remove("active");
    }
  });

  return modal;
}

function saveDraft(form) {
  const service = document.body.dataset.service || "home";
  const payload = collectFormData(form);
  localStorage.setItem(`handiman_draft_${service}`, JSON.stringify(payload));
  alert("Draft saved on this device.");
}

function collectFormData(form) {
  const entries = {};
  form.querySelectorAll("input, select, textarea").forEach((field) => {
    const key = field.name || field.id || field.dataset.addressInput;
    if (!key) return;
    if (field.type === "checkbox") {
      entries[key] = field.checked;
    } else {
      entries[key] = field.value;
    }
  });
  return entries;
}

function getScheduleValues(formData) {
  const dateKey = Object.keys(formData).find((key) => key.toLowerCase().includes("date"));
  const timeKey = Object.keys(formData).find((key) => key.toLowerCase().includes("time"));
  return {
    date: dateKey ? formData[dateKey] : "",
    time: timeKey ? formData[timeKey] : ""
  };
}

function getTextAreaValue(formData) {
  const notesKey = Object.keys(formData).find(
    (key) =>
      key.toLowerCase().includes("note") ||
      key.toLowerCase().includes("detail") ||
      key.toLowerCase().includes("description")
  );
  return notesKey ? formData[notesKey] : "";
}

function getPrimaryAddressInput(service) {
  if (service === "delivery") {
    return document.querySelector('[data-address-input="pickup"]');
  }
  return document.querySelector(ADDRESS_SELECTOR);
}

async function resolveInputLocation(input) {
  const lat = Number.parseFloat(input.dataset.lat);
  const lng = Number.parseFloat(input.dataset.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    return { lat, lng };
  }

  const query = input.value.trim();
  if (!query) return null;

  try {
    const result = await geocodeAddress(query);
    if (!result) return null;
    setLocation({ lat: result.lat, lng: result.lng }, input, result.displayName);
    return { lat: result.lat, lng: result.lng };
  } catch (error) {
    return null;
  }
}

function requestUserLocation() {
  getBrowserLocation()
    .then((location) => {
      pageState.userLocation = location;
      if (pageState.map) {
        pageState.map.setView([location.lat, location.lng], 12);
        setMarker(location);
      }
    })
    .catch(() => {});
}

function handleSearch(input) {
  const query = input.value.trim();
  const suggestions = findSuggestions(input);
  if (!suggestions) return;

  if (pageState.searchTimers.has(input)) {
    clearTimeout(pageState.searchTimers.get(input));
  }

  if (query.length < 2) {
    suggestions.innerHTML = "";
    suggestions.classList.remove("active");
    return;
  }

  const timer = setTimeout(async () => {
    const results = await searchLocations(query);
    renderSuggestions(input, results);
  }, 300);

  pageState.searchTimers.set(input, timer);
}

async function searchLocations(query) {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "json");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "6");
    url.searchParams.set("q", query);

    if (pageState.userLocation) {
      const bound = 0.5;
      const { lat, lng } = pageState.userLocation;
      url.searchParams.set(
        "viewbox",
        `${lng - bound},${lat + bound},${lng + bound},${lat - bound}`
      );
      url.searchParams.set("bounded", "1");
    }

    const response = await fetch(url.toString());
    return await response.json();
  } catch (error) {
    return [];
  }
}

function renderSuggestions(input, results) {
  const suggestions = findSuggestions(input);
  if (!suggestions) return;
  suggestions.innerHTML = "";

  if (!results.length) {
    suggestions.innerHTML = '<div class="suggestion-item">No locations found</div>';
    suggestions.classList.add("active");
    return;
  }

  results.forEach((result) => {
    const item = document.createElement("div");
    item.className = "suggestion-item";
    item.textContent = result.display_name;
    item.addEventListener("click", () => {
      const lat = parseFloat(result.lat);
      const lng = parseFloat(result.lon);
      setLocation({ lat, lng }, input, result.display_name);
      hideAllSuggestions();
    });
    suggestions.appendChild(item);
  });

  suggestions.classList.add("active");
}

function hideAllSuggestions() {
  document
    .querySelectorAll(".location-suggestions.active")
    .forEach((panel) => panel.classList.remove("active"));
}

function findSuggestions(input) {
  const wrapper = input.closest(".address-input-wrapper");
  return wrapper ? wrapper.querySelector(".location-suggestions") : null;
}

function setLocation(latlng, input, label) {
  if (label) input.value = label;
  input.dataset.lat = latlng.lat;
  input.dataset.lng = latlng.lng;
  pageState.activeInput = input;
  setMarker(latlng);
  if (pageState.map) {
    pageState.map.setView([latlng.lat, latlng.lng], 14);
  }
}

function setMarker(latlng) {
  if (!pageState.map) return;
  if (!pageState.marker) {
    pageState.marker = L.marker([latlng.lat, latlng.lng]).addTo(pageState.map);
  } else {
    pageState.marker.setLatLng([latlng.lat, latlng.lng]);
  }
}

function getBrowserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation not supported"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        }),
      (error) => reject(error),
      { timeout: 8000 }
    );
  });
}

async function reverseGeocode(latlng) {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("format", "json");
  url.searchParams.set("lat", latlng.lat);
  url.searchParams.set("lon", latlng.lng);
  const response = await fetch(url.toString());
  const result = await response.json();
  return result.display_name || `${latlng.lat}, ${latlng.lng}`;
}

async function geocodeAddress(address) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("q", address);
  const response = await fetch(url.toString());
  const result = await response.json();
  if (!result || !result.length) return null;
  return {
    lat: Number.parseFloat(result[0].lat),
    lng: Number.parseFloat(result[0].lon),
    displayName: result[0].display_name
  };
}
