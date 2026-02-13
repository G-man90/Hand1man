document.addEventListener("DOMContentLoaded", () => {
  if (!window.HandimanPortal || !window.HandimanApp) return;
  const user = window.HandimanPortal.requireAuth({ roles: ["provider"] });
  if (!user) return;
  renderProviderDashboard(user);
});

function renderProviderDashboard(user) {
  const host = document.getElementById("providerContent");
  if (!host) return;

  const provider = window.HandimanApp.getProviderByUserId(user.id);
  if (!provider) {
    host.innerHTML = `<div class="empty">No provider profile found for this account.</div>`;
    return;
  }

  const requests = window.HandimanApp.getRequestsForProvider(provider.id);
  const active = requests.filter((request) =>
    ["pending", "matched", "in_progress"].includes(request.status)
  );
  const completed = requests.filter((request) => request.status === "completed");
  const notifications = window.HandimanApp.getNotificationsForUser(user).slice(0, 8);

  host.innerHTML = `
    <div class="grid cols-3">
      <div class="card kpi">
        <span class="muted">Active Jobs</span>
        <strong>${active.length}</strong>
      </div>
      <div class="card kpi">
        <span class="muted">Completed Jobs</span>
        <strong>${completed.length}</strong>
      </div>
      <div class="card kpi">
        <span class="muted">Rating</span>
        <strong>${provider.rating}</strong>
      </div>
    </div>
    <div class="grid cols-2">
      <section class="card">
        <h3>Incoming & Active Requests</h3>
        <div class="list">
          ${renderRequestCards(active)}
        </div>
      </section>
      <section class="card">
        <h3>Recent Notifications</h3>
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
                </article>
              `
                  )
                  .join("")
              : `<div class="empty">No updates yet.</div>`
          }
        </div>
      </section>
    </div>
  `;
}

function renderRequestCards(requests) {
  if (!requests.length) return `<div class="empty">No active requests assigned.</div>`;

  return requests
    .map(
      (request) => `
      <article class="request-item">
        <h4>${escapeHtml(request.serviceLabel)} <span class="badge ${request.status}">${request.status}</span></h4>
        <div class="request-meta">${escapeHtml(request.address || "No address")}</div>
        <div class="request-meta">Customer: ${escapeHtml(request.createdByName)}</div>
        <div class="request-meta">Created: ${window.HandimanPortal.formatDate(request.createdAt)}</div>
        <div class="inline-actions">
          <button type="button" data-provider-status="${request.id}|matched">Accept</button>
          <button type="button" data-provider-status="${request.id}|in_progress">Start</button>
          <button type="button" data-provider-status="${request.id}|completed">Complete</button>
          <button type="button" data-provider-status="${request.id}|cancelled">Decline</button>
        </div>
      </article>
    `
    )
    .join("");
}

document.addEventListener("click", (event) => {
  const action = event.target.closest("[data-provider-status]");
  if (!action || !window.HandimanApp) return;
  const [requestId, status] = action.dataset.providerStatus.split("|");
  const current = window.HandimanApp.getCurrentUser();
  const actor = current ? current.name : "Provider";
  try {
    window.HandimanApp.updateRequestStatus({
      requestId,
      status,
      actor,
      message: `Status updated by provider ${actor}.`
    });
    window.location.reload();
  } catch (error) {
    alert(error.message || "Unable to update request status.");
  }
});

function escapeHtml(value) {
  return window.HandimanPortal.escapeHtml(value);
}
