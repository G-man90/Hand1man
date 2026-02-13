document.addEventListener("DOMContentLoaded", () => {
  if (!window.HandimanPortal || !window.HandimanApp) return;

  const page = document.body.dataset.page;
  if (!page) return;

  markActiveLink(page);

  if (page === "support") {
    renderSupport();
    return;
  }

  const user = window.HandimanPortal.requireAuth({ roles: ["user", "provider", "admin"] });
  if (!user) return;

  if (page === "ongoing") renderOngoing(user);
  if (page === "finished") renderFinished(user);
  if (page === "account") renderAccount(user);
  if (page === "notifications") renderNotifications(user);
  if (page === "settings") renderSettings(user);
});

function markActiveLink(page) {
  const mapping = {
    ongoing: "ongoing",
    finished: "finished",
    account: "account",
    notifications: "notifications",
    support: "support",
    settings: "settings"
  };
  const target = mapping[page];
  if (!target) return;
  document.querySelectorAll(".portal-links a").forEach((link) => {
    if (link.dataset.nav === target) {
      link.classList.add("active");
    }
  });
}

function renderOngoing(user) {
  const host = document.querySelector("[data-content]");
  if (!host) return;

  const source =
    user.role === "provider"
      ? getProviderRequests(user)
      : window.HandimanApp.getRequestsForCurrentUser();
  const requests = source.filter((request) =>
    ["pending", "matched", "in_progress"].includes(request.status)
  );

  host.innerHTML = `
    <div class="grid cols-3">
      ${renderKpi("Open Requests", requests.length)}
      ${renderKpi("Matched", requests.filter((item) => item.status === "matched").length)}
      ${renderKpi("In Progress", requests.filter((item) => item.status === "in_progress").length)}
    </div>
    <div class="card">
      <h3>Active Services</h3>
      ${renderRequestList(requests, user.role === "provider")}
    </div>
  `;
}

function renderFinished(user) {
  const host = document.querySelector("[data-content]");
  if (!host) return;

  const source =
    user.role === "provider"
      ? getProviderRequests(user)
      : window.HandimanApp.getRequestsForCurrentUser();
  const requests = source.filter((request) =>
    ["completed", "cancelled"].includes(request.status)
  );

  host.innerHTML = `
    <div class="grid cols-3">
      ${renderKpi("Completed", requests.filter((item) => item.status === "completed").length)}
      ${renderKpi("Cancelled", requests.filter((item) => item.status === "cancelled").length)}
      ${renderKpi("Total", requests.length)}
    </div>
    <div class="card">
      <h3>History</h3>
      ${renderRequestList(requests, false)}
    </div>
  `;
}

function renderAccount(user) {
  const host = document.querySelector("[data-content]");
  if (!host) return;
  const provider = window.HandimanApp.getProviderByUserId(user.id);

  host.innerHTML = `
    <div class="grid cols-2">
      <div class="card">
        <h3>Profile</h3>
        <form id="accountForm">
          <div class="form-row">
            <div>
              <label for="accName">Full Name</label>
              <input id="accName" name="name" value="${escapeHtml(user.name)}" />
            </div>
            <div>
              <label for="accPhone">Phone</label>
              <input id="accPhone" name="phone" value="${escapeHtml(user.phone || "")}" />
            </div>
          </div>
          <div class="form-row">
            <div>
              <label for="accEmail">Email</label>
              <input id="accEmail" value="${escapeHtml(user.email)}" disabled />
            </div>
            <div>
              <label for="accRole">Role</label>
              <input id="accRole" value="${escapeHtml(user.role)}" disabled />
            </div>
          </div>
          <div class="inline-actions">
            <button type="submit" class="btn primary">Save Profile</button>
          </div>
        </form>
      </div>
      <div class="card">
        <h3>Role Actions</h3>
        ${
          user.role === "provider"
            ? `<p class="muted">Your provider profile is active.</p>
               <a class="btn primary" href="../Provider/dashboard.html">Open Provider Dashboard</a>`
            : `<p class="muted">Switch to a provider account to receive jobs.</p>
               <a class="btn primary" href="../Auth/auth.html?mode=signup&role=provider">Sign up as provider</a>`
        }
        ${
          user.role === "admin"
            ? `<div class="inline-actions"><a class="btn" href="../Admin/dashboard.html">Open Admin Dashboard</a></div>`
            : ""
        }
        ${
          provider
            ? `<p class="muted">Business: ${escapeHtml(provider.name)}</p>`
            : ""
        }
      </div>
    </div>
  `;

  const form = document.getElementById("accountForm");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("accName").value.trim();
    const phone = document.getElementById("accPhone").value.trim();
    try {
      window.HandimanApp.updateCurrentUserProfile({ name, phone });
      alert("Profile updated.");
      window.location.reload();
    } catch (error) {
      alert(error.message || "Unable to update profile.");
    }
  });
}

function renderNotifications(user) {
  const host = document.querySelector("[data-content]");
  if (!host) return;
  const notifications = window.HandimanApp.getNotificationsForUser(user);

  host.innerHTML = `
    <div class="card">
      <h3>Notifications</h3>
      <div class="list">
        ${
          notifications.length
            ? notifications
                .map(
                  (item) => `
              <article class="request-item">
                <h4>${escapeHtml(item.title)}</h4>
                <div class="request-meta">${escapeHtml(item.body)}</div>
                <div class="request-meta">${window.HandimanPortal.formatDate(item.createdAt)}</div>
                ${
                  item.read
                    ? ""
                    : `<div class="inline-actions"><button type="button" data-mark-read="${item.id}">Mark as read</button></div>`
                }
              </article>
            `
                )
                .join("")
            : `<div class="empty">No notifications yet.</div>`
        }
      </div>
    </div>
  `;

  host.querySelectorAll("[data-mark-read]").forEach((button) => {
    button.addEventListener("click", () => {
      window.HandimanApp.markNotificationRead(button.dataset.markRead);
      renderNotifications(user);
    });
  });
}

function renderSettings(user) {
  const host = document.querySelector("[data-content]");
  if (!host) return;
  const key = `handiman_settings_${user.id}`;
  const saved = readJson(key, {
    notifications: true,
    maxDistanceKm: 60,
    compactView: false
  });

  host.innerHTML = `
    <div class="card">
      <h3>Settings</h3>
      <form id="settingsForm">
        <div class="form-row">
          <div>
            <label for="distanceLimit">Provider search radius (km)</label>
            <input type="number" min="5" max="200" id="distanceLimit" value="${saved.maxDistanceKm}" />
          </div>
          <div>
            <label for="notifToggle">Enable notifications</label>
            <select id="notifToggle">
              <option value="true" ${saved.notifications ? "selected" : ""}>Enabled</option>
              <option value="false" ${!saved.notifications ? "selected" : ""}>Disabled</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div>
            <label for="compactToggle">Use compact list view</label>
            <select id="compactToggle">
              <option value="false" ${!saved.compactView ? "selected" : ""}>Standard</option>
              <option value="true" ${saved.compactView ? "selected" : ""}>Compact</option>
            </select>
          </div>
          <div></div>
        </div>
        <div class="inline-actions">
          <button type="submit" class="btn primary">Save Settings</button>
        </div>
      </form>
    </div>
  `;

  document.getElementById("settingsForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const payload = {
      maxDistanceKm: Number.parseInt(document.getElementById("distanceLimit").value, 10) || 60,
      notifications: document.getElementById("notifToggle").value === "true",
      compactView: document.getElementById("compactToggle").value === "true"
    };
    localStorage.setItem(key, JSON.stringify(payload));
    alert("Settings saved.");
  });
}

function renderSupport() {
  const host = document.querySelector("[data-content]");
  if (!host) return;

  host.innerHTML = `
    <div class="grid cols-2">
      <div class="card">
        <h3>Help Center</h3>
        <p class="muted">Need support? Reach us at support@handiman.local or +1 800 555 0199.</p>
        <div class="list">
          <div class="request-item">
            <h4>How do I track a request?</h4>
            <div class="request-meta">Open Ongoing Services from the sidebar for live status updates.</div>
          </div>
          <div class="request-item">
            <h4>How do I become a provider?</h4>
            <div class="request-meta">Go to Account and choose "Sign up as provider".</div>
          </div>
          <div class="request-item">
            <h4>How can admin update requests?</h4>
            <div class="request-meta">Admin can login from the Admin page and manage status assignments.</div>
          </div>
        </div>
      </div>
      <div class="card">
        <h3>Platform Status</h3>
        <p class="muted">All systems operational.</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Auth</td><td>Online</td></tr>
              <tr><td>Provider Matching</td><td>Online</td></tr>
              <tr><td>Admin Tools</td><td>Online</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderKpi(label, value) {
  return `
    <div class="card kpi">
      <span class="muted">${label}</span>
      <strong>${value}</strong>
    </div>
  `;
}

function getProviderRequests(user) {
  const provider = window.HandimanApp.getProviderByUserId(user.id);
  if (!provider) return [];
  return window.HandimanApp.getRequestsForProvider(provider.id);
}

function renderRequestList(requests, forProvider) {
  if (!requests.length) {
    return `<div class="empty">No requests to show.</div>`;
  }

  return `
    <div class="list">
      ${requests
        .map((request) => {
          const scheduled = request.scheduledDate || request.scheduledTime
            ? `${request.scheduledDate || "Date not set"} ${request.scheduledTime || ""}`
            : "Schedule not set";
          return `
            <article class="request-item">
              <h4>${escapeHtml(request.serviceLabel)} <span class="badge ${request.status}">${request.status}</span></h4>
              <div class="request-meta">${escapeHtml(request.address || "No address")}</div>
              <div class="request-meta">${escapeHtml(scheduled)}</div>
              <div class="request-meta">Created ${window.HandimanPortal.formatDate(request.createdAt)}</div>
              <div class="inline-actions">
                ${
                  forProvider
                    ? `
                    <button type="button" data-status="${request.id}|in_progress">Start</button>
                    <button type="button" data-status="${request.id}|completed">Complete</button>
                  `
                    : `
                    <button type="button" data-status="${request.id}|cancelled">Cancel</button>
                  `
                }
              </div>
            </article>
          `;
        })
        .join("")}
    </div>
  `;
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-status]");
  if (!target || !window.HandimanApp) return;
  const [requestId, status] = target.dataset.status.split("|");
  const user = window.HandimanApp.getCurrentUser();
  if (!user) return;

  try {
    window.HandimanApp.updateRequestStatus({
      requestId,
      status,
      actor: user.name,
      message: `Updated by ${user.name}`
    });
    window.location.reload();
  } catch (error) {
    alert(error.message || "Unable to update request.");
  }
});

function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    return fallback;
  }
}

function escapeHtml(value) {
  return window.HandimanPortal.escapeHtml(value);
}
