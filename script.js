const services = [
  { label: "Event catering", target: "catering" },
  { label: "Private chef", target: "catering" },
  { label: "Car diagnostics", target: "vehicle" },
  { label: "Battery replacement", target: "vehicle" },
  { label: "Plumbing repair", target: "home" },
  { label: "Electrical install", target: "home" },
  { label: "Laundry pickup", target: "laundry" },
  { label: "Dry cleaning", target: "laundry" },
  { label: "Parcel courier", target: "delivery" },
  { label: "Food delivery", target: "delivery" },
  { label: "Office cleaning", target: "janitorial" },
  { label: "Deep cleaning", target: "janitorial" },
  { label: "Airport taxi", target: "taxi" },
  { label: "City ride", target: "taxi" }
];

const cardLinks = {
  catering: "./SubPages/Catering Service/catering.html",
  vehicle: "./SubPages/Vehicle Services/vehicle.html",
  home: "./SubPages/Home services/home.html",
  laundry: "./SubPages/Laundry Services/laundry.html",
  delivery: "./SubPages/Delivery and Pickup Services/delivery.html",
  janitorial: "./SubPages/Janitorial Services/janitorial.html",
  taxi: "./SubPages/Taxi Services/taxi.html"
};

const dom = {
  sidebar: document.getElementById("sidebar"),
  openSidebar: document.getElementById("openSidebar"),
  closeSidebar: document.getElementById("closeSidebar"),
  topAuthButton: document.getElementById("topAuthButton"),
  sidebarUser: document.getElementById("sidebarUser"),
  searchInput: document.getElementById("searchInput"),
  dropdown: document.getElementById("dropdown")
};

document.addEventListener("DOMContentLoaded", () => {
  bindSidebar();
  bindServiceCards();
  bindSearch();
  bindNavigationProtection();
  renderUserState();
});

function bindSidebar() {
  if (dom.openSidebar) {
    dom.openSidebar.addEventListener("click", () => {
      dom.sidebar.classList.add("open");
    });
  }

  if (dom.closeSidebar) {
    dom.closeSidebar.addEventListener("click", () => {
      dom.sidebar.classList.remove("open");
    });
  }

  document.addEventListener("click", (event) => {
    if (window.innerWidth > 860) return;
    const clickedInsideSidebar = event.target.closest(".sidebar");
    const clickedToggle = event.target.closest("#openSidebar");
    if (!clickedInsideSidebar && !clickedToggle) {
      dom.sidebar.classList.remove("open");
    }
  });
}

function bindServiceCards() {
  document.querySelectorAll("[data-service-card]").forEach((card) => {
    card.addEventListener("click", () => {
      const key = card.dataset.serviceCard;
      navigateToService(key);
    });
  });
}

function bindSearch() {
  if (!dom.searchInput || !dom.dropdown) return;

  dom.searchInput.addEventListener("input", () => {
    const value = dom.searchInput.value.trim().toLowerCase();
    if (!value) {
      dom.dropdown.style.display = "none";
      dom.dropdown.innerHTML = "";
      return;
    }

    const matches = services.filter((service) =>
      service.label.toLowerCase().includes(value)
    );
    renderDropdown(matches);
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".search-box")) {
      dom.dropdown.style.display = "none";
    }
  });
}

function renderDropdown(matches) {
  dom.dropdown.innerHTML = "";
  if (!matches.length) {
    dom.dropdown.innerHTML = '<div class="item">No matching services</div>';
    dom.dropdown.style.display = "block";
    return;
  }

  matches.forEach((match) => {
    const item = document.createElement("div");
    item.className = "item";
    item.textContent = match.label;
    item.addEventListener("click", () => navigateToService(match.target));
    dom.dropdown.appendChild(item);
  });
  dom.dropdown.style.display = "block";
}

function navigateToService(target) {
  const path = cardLinks[target];
  if (!path) return;
  window.location.href = path;
}

function bindNavigationProtection() {
  document.querySelectorAll(".sidebar-nav a").forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const user = getCurrentUser();
      const requiresAuth = anchor.dataset.protected === "true";
      const role = anchor.dataset.role;

      if (requiresAuth && !user) {
        event.preventDefault();
        redirectToAuth(anchor.getAttribute("href"));
        return;
      }

      if (role && role === "provider") {
        if (!user) {
          event.preventDefault();
          redirectToAuth(anchor.getAttribute("href"));
          return;
        }
        if (user.role !== "provider") {
          event.preventDefault();
          alert("Provider portal is available to service provider accounts only.");
        }
      }
    });
  });
}

function renderUserState() {
  const user = getCurrentUser();

  if (!dom.topAuthButton || !dom.sidebarUser) return;

  if (!user) {
    dom.topAuthButton.textContent = "Login";
    dom.topAuthButton.onclick = () => {
      window.location.href = "./SubPages/Auth/auth.html";
    };
    dom.sidebarUser.innerHTML = `
      <p>Not signed in</p>
      <a class="sidebar-auth-link" href="./SubPages/Auth/auth.html">Login / Sign up</a>
    `;
    return;
  }

  dom.topAuthButton.textContent = "Logout";
  dom.topAuthButton.onclick = () => {
    window.HandimanApp.signOut();
    renderUserState();
  };

  const roleLabel =
    user.role === "provider" ? "Service Provider" : user.role === "admin" ? "Admin" : "Customer";

  dom.sidebarUser.innerHTML = `
    <p>${user.name}<br /><small>${roleLabel}</small></p>
    <a class="sidebar-auth-link" href="./SubPages/App/account.html">Manage account</a>
  `;
}

function getCurrentUser() {
  if (!window.HandimanApp) return null;
  return window.HandimanApp.getCurrentUser();
}

function redirectToAuth(next) {
  let target = window.location.href;
  try {
    target = next ? new URL(next, window.location.href).href : window.location.href;
  } catch (error) {
    target = window.location.href;
  }
  const encoded = encodeURIComponent(target);
  window.location.href = `./SubPages/Auth/auth.html?redirect=${encoded}`;
}
