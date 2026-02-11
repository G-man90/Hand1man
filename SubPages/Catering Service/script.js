// Mock caterer data
const mockCaterers = [
  {
    id: 1,
    name: "Gourmet Catering Co.",
    rating: 4.8,
    phone: "(555) 123-4567"
  },
  {
    id: 2,
    name: "Fresh Events Catering",
    rating: 4.6,
    phone: "(555) 234-5678"
  },
  {
    id: 3,
    name: "Premium Party Caterers",
    rating: 4.9,
    phone: "(555) 345-6789"
  },
  {
    id: 4,
    name: "Culinary Delights",
    rating: 4.7,
    phone: "(555) 456-7890"
  }
];

let userLocation = null;
let selectedAddress = null;
let searchTimeout = null;
let lastSearchQuery = '';

// Nigeria bounds (approximate)
const NIGERIA_BOUNDS = {
  south: 4.2,
  north: 13.8,
  west: 2.6,
  east: 14.6
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', function () {
  setupEventListeners();
  getUserLocation();
});

function setupEventListeners() {
  const addressInput = document.getElementById('addressInput');
  const homeCheckbox = document.getElementById('homeCheckbox');
  const locateCatererBtn = document.getElementById('locateCatererBtn');

  if (addressInput) {
    addressInput.addEventListener('input', handleLocationSearch);
    addressInput.addEventListener('focus', function () {
      if (this.value.length > 0) {
        showSuggestions();
      }
    });
  }

  if (homeCheckbox) {
    homeCheckbox.addEventListener('change', handleHomeCheckbox);
  }

  if (locateCatererBtn) {
    locateCatererBtn.addEventListener('click', locateCaterers);
  }

  // Close modal buttons
  document.querySelectorAll('.close-modal').forEach(btn => {
    btn.addEventListener('click', function () {
      this.closest('.modal').style.display = 'none';
    });
  });

  // Close modal when clicking outside
  window.addEventListener('click', function (event) {
    if (event.target.classList.contains('modal')) {
      event.target.style.display = 'none';
    }
  });
}

// Get user's current location
function getUserLocation() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      function (position) {
        userLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
      },
      function (error) {
        console.log('Geolocation error:', error);
      }
    );
  }
}

// Handle location search with autocomplete - with debouncing and geographic hierarchy
async function handleLocationSearch(e) {
  const query = e.target.value.trim();
  const suggestions = document.getElementById('locationSuggestions');

  if (!suggestions) return;

  // Clear previous timeout
  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }

  if (query.length < 1) {
    suggestions.innerHTML = '';
    suggestions.style.display = 'none';
    lastSearchQuery = '';
    return;
  }

  // Store the current query
  lastSearchQuery = query;

  // Show loading state after 100ms
  let loadingTimeout = setTimeout(() => {
    if (lastSearchQuery === query) {
      suggestions.innerHTML = '<div class="suggestion-item loading"><span class="loader"></span> Searching...</div>';
      suggestions.style.display = 'block';
    }
  }, 80);

  // Debounce the search - wait 300ms after user stops typing (faster than before)
  searchTimeout = setTimeout(async () => {
    // Make sure we're still searching for the same query
    if (lastSearchQuery !== query) {
      clearTimeout(loadingTimeout);
      return;
    }

    try {
      let results = [];

      // Search strategy: Local area → State → Nigeria
      // 1. First try local area search (tight radius around user location)
      if (userLocation) {
        results = await searchNigeriaArea(query, 'local');
      }

      // 2. If no results, expand to state level
      if (results.length === 0 && userLocation) {
        results = await searchNigeriaArea(query, 'state');
      }

      // 3. If still no results, search entire Nigeria
      if (results.length === 0) {
        results = await searchNigeriaArea(query, 'country');
      }

      // Only show results if we're still searching for this query
      if (lastSearchQuery !== query) {
        return;
      }

      clearTimeout(loadingTimeout);

      if (results.length === 0) {
        // Only show "no results" if query is long enough (more than 3 chars)
        if (query.length > 3) {
          suggestions.innerHTML = '<div class="suggestion-item no-results">📍 No locations found in Nigeria - try a different search</div>';
        } else {
          suggestions.innerHTML = '<div class="suggestion-item help-text">📍 Keep typing to see suggestions...</div>';
        }
        suggestions.style.display = 'block';
        return;
      }

      suggestions.innerHTML = results
        .slice(0, 10)
        .map((result, index) => `
          <div class="suggestion-item" data-index="${index}" data-address="${result.display_name}">
            <div class="suggestion-icon">📍</div>
            <div class="suggestion-content">
              <div class="suggestion-main">${result.name || result.display_name.split(',')[0]}</div>
              <div class="suggestion-sub">${result.display_name}</div>
            </div>
          </div>
        `).join('');

      suggestions.style.display = 'block';

      // Add click listeners to suggestions
      document.querySelectorAll('.suggestion-item').forEach(item => {
        if (!item.classList.contains('no-results') && !item.classList.contains('help-text') && !item.classList.contains('loading')) {
          item.addEventListener('click', function () {
            selectLocation(this.dataset.address);
          });
        }
      });

    } catch (error) {
      console.error('Search error:', error);

      if (lastSearchQuery === query) {
        clearTimeout(loadingTimeout);
        suggestions.innerHTML = '<div class="suggestion-item no-results">⚠️ Search error - check your connection</div>';
        suggestions.style.display = 'block';
      }
    }
  }, 300); // Wait 300ms after user stops typing (faster)
}

// Search Nigeria area with geographic hierarchy
async function searchNigeriaArea(query, scope) {
  try {
    let url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ' Nigeria')}&limit=15&countrycode=ng`;

    // Add geographic bounds based on scope
    if (scope === 'local' && userLocation) {
      // Local area: 0.1 degree radius (~11km)
      const bound = 0.08;
      url += `&viewbox=${userLocation.lng - bound},${userLocation.lat + bound},${userLocation.lng + bound},${userLocation.lat - bound}&bounded=1`;
    } else if (scope === 'state' && userLocation) {
      // State level: 0.5 degree radius (~55km)
      const bound = 0.4;
      url += `&viewbox=${userLocation.lng - bound},${userLocation.lat + bound},${userLocation.lng + bound},${userLocation.lat - bound}&bounded=1`;
    } else {
      // Country level: entire Nigeria with strict bounds
      url += `&viewbox=${NIGERIA_BOUNDS.west},${NIGERIA_BOUNDS.north},${NIGERIA_BOUNDS.east},${NIGERIA_BOUNDS.south}&bounded=1`;
    }

    const response = await fetch(url);
    const results = await response.json();

    // Filter to ensure results are actually in Nigeria
    return results.filter(result => {
      const lat = parseFloat(result.lat);
      const lon = parseFloat(result.lon);
      return lat >= NIGERIA_BOUNDS.south && lat <= NIGERIA_BOUNDS.north &&
        lon >= NIGERIA_BOUNDS.west && lon <= NIGERIA_BOUNDS.east;
    });

  } catch (error) {
    console.error(`Search error for scope ${scope}:`, error);
    return [];
  }
}

// Show suggestions
function showSuggestions() {
  const suggestions = document.getElementById('locationSuggestions');
  if (suggestions && suggestions.innerHTML) {
    suggestions.style.display = 'block';
  }
}

// Select a location
function selectLocation(address) {
  const addressInput = document.getElementById('addressInput');
  const suggestions = document.getElementById('locationSuggestions');

  selectedAddress = address;
  addressInput.value = address;
  suggestions.innerHTML = '';
  suggestions.style.display = 'none';
}

// Handle home checkbox
async function handleHomeCheckbox(e) {
  const addressInput = document.getElementById('addressInput');

  if (e.target.checked) {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async function (position) {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;

          try {
            // Reverse geocode to get address
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
            );
            const data = await response.json();

            selectedAddress = data.address
              ? `${data.address.road || ''} ${data.address.postcode || ''} ${data.address.city || data.address.town || ''}`.trim()
              : `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

            addressInput.value = selectedAddress;
          } catch (error) {
            selectedAddress = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
            addressInput.value = selectedAddress;
          }
        },
        function (error) {
          console.error('Geolocation error:', error);
          alert('Unable to get your location. Please enable location services.');
          e.target.checked = false;
        }
      );
    } else {
      alert('Geolocation is not supported by your browser');
      e.target.checked = false;
    }
  } else {
    addressInput.value = '';
    selectedAddress = null;
  }
}

// Locate caterers
function locateCaterers() {
  const addressInput = document.getElementById('addressInput');

  if (!addressInput.value || !selectedAddress) {
    alert('Please select a delivery address');
    return;
  }

  displayCaterers();
}

// Display available caterers
function displayCaterers() {
  const modal = document.getElementById('caterersModal');
  const caterersList = document.getElementById('caterersList');

  if (!modal || !caterersList) return;

  caterersList.innerHTML = '';

  mockCaterers.forEach(caterer => {
    const card = document.createElement('div');
    card.className = 'caterer-card';
    card.innerHTML = `
      <div class="caterer-header">
        <div class="caterer-name">${caterer.name}</div>
        <div class="caterer-rating">⭐ ${caterer.rating}</div>
      </div>
      <div class="caterer-phone">📞 ${caterer.phone}</div>
      <button type="button" class="select-caterer-btn" onclick="selectCaterer(${caterer.id}, '${caterer.name}')">
        Select this Caterer
      </button>
    `;
    caterersList.appendChild(card);
  });

  modal.style.display = 'flex';
}

// Select a caterer
function selectCaterer(id, name) {
  console.log('Selected caterer:', id, name);
  alert(`You selected ${name}!`);
  document.getElementById('caterersModal').style.display = 'none';
}
