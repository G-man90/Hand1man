(function () {
  function getCurrentUser() {
    if (!window.HandimanApp) return null;
    return window.HandimanApp.getCurrentUser();
  }

  function initPortalChrome() {
    const menuButton = document.querySelector("[data-menu-open]");
    const closeButton = document.querySelector("[data-menu-close]");
    const nav = document.querySelector(".portal-nav");

    if (menuButton && nav) {
      menuButton.addEventListener("click", () => nav.classList.add("open"));
    }

    if (closeButton && nav) {
      closeButton.addEventListener("click", () => nav.classList.remove("open"));
    }

    document.addEventListener("click", (event) => {
      if (!nav || window.innerWidth > 980) return;
      const insideNav = event.target.closest(".portal-nav");
      const openTrigger = event.target.closest("[data-menu-open]");
      if (!insideNav && !openTrigger) nav.classList.remove("open");
    });

    bindProtectedLinks();
    bindLogoutButtons();
    renderUserBlocks();
  }

  function bindProtectedLinks() {
    document.querySelectorAll("[data-protected-link]").forEach((node) => {
      node.addEventListener("click", (event) => {
        const user = getCurrentUser();
        if (!user) {
          event.preventDefault();
          const redirect = encodeURIComponent(resolveAbsoluteHref(node.getAttribute("href")));
          window.location.href = `../Auth/auth.html?redirect=${redirect}`;
        }
      });
    });

    document.querySelectorAll("[data-role-link]").forEach((node) => {
      node.addEventListener("click", (event) => {
        const required = node.dataset.roleLink;
        const user = getCurrentUser();
        if (!user) {
          event.preventDefault();
          const redirect = encodeURIComponent(resolveAbsoluteHref(node.getAttribute("href")));
          window.location.href = `../Auth/auth.html?redirect=${redirect}`;
          return;
        }
        if (required && user.role !== required) {
          event.preventDefault();
          alert(`This area is only available to ${required} accounts.`);
        }
      });
    });
  }

  function bindLogoutButtons() {
    document.querySelectorAll("[data-logout]").forEach((button) => {
      button.addEventListener("click", () => {
        if (window.HandimanApp) {
          window.HandimanApp.signOut();
        }
        window.location.href = "../../handiman.html";
      });
    });
  }

  function renderUserBlocks() {
    const user = getCurrentUser();
    const block = document.querySelector("[data-user-block]");
    if (!block) return;

    if (!user) {
      block.innerHTML = `
        <p>Guest session</p>
        <a href="../Auth/auth.html" class="action-link">Login</a>
      `;
      return;
    }

    const role =
      user.role === "provider" ? "Service Provider" : user.role === "admin" ? "Admin" : "Customer";

    block.innerHTML = `
      <strong>${escapeHtml(user.name)}</strong>
      <div>${escapeHtml(role)}</div>
      <div>${escapeHtml(user.email)}</div>
      <button class="btn" data-logout>Logout</button>
    `;

    block.querySelector("[data-logout]").addEventListener("click", () => {
      window.HandimanApp.signOut();
      window.location.href = "../../handiman.html";
    });
  }

  function requireAuth(options) {
    const user = getCurrentUser();
    const roles = options && Array.isArray(options.roles) ? options.roles : [];
    if (!user) {
      const redirect = encodeURIComponent(window.location.pathname);
      window.location.href = `../Auth/auth.html?redirect=${redirect}`;
      return null;
    }

    if (roles.length && !roles.includes(user.role)) {
      window.location.href = "../../handiman.html";
      return null;
    }
    return user;
  }

  function formatDate(value) {
    if (!value) return "Not set";
    try {
      return new Date(value).toLocaleString();
    } catch (error) {
      return value;
    }
  }

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function resolveAbsoluteHref(href) {
    try {
      if (!href) return window.location.href;
      return new URL(href, window.location.href).href;
    } catch (error) {
      return window.location.href;
    }
  }

  window.HandimanPortal = {
    initPortalChrome,
    requireAuth,
    formatDate,
    escapeHtml
  };
})();

document.addEventListener("DOMContentLoaded", () => {
  if (window.HandimanPortal) {
    window.HandimanPortal.initPortalChrome();
  }
});
