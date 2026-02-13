(function () {
  const STORAGE_KEYS = {
    users: "handiman_users_v1",
    session: "handiman_session_v1",
    providers: "handiman_providers_v1",
    requests: "handiman_requests_v1",
    notifications: "handiman_notifications_v1"
  };

  const SERVICE_META = {
    catering: { label: "Catering", color: "hsl(18, 100%, 62%)" },
    vehicle: { label: "Car Services", color: "hsl(0, 100%, 62%)" },
    home: { label: "Home Services", color: "hsl(328, 75%, 59%)" },
    laundry: { label: "Laundry", color: "hsl(207, 89%, 54%)" },
    delivery: { label: "Delivery & Pickup", color: "hsl(271, 100%, 39%)" },
    janitorial: { label: "Janitorial", color: "hsl(147, 55%, 49%)" },
    taxi: { label: "Taxi", color: "hsl(189, 97%, 31%)" }
  };

  const DEFAULT_PROVIDERS = [
    {
      id: "provider-1",
      name: "Swift Wheels Mobile Care",
      userId: null,
      services: ["vehicle"],
      phone: "+1 415 555 2101",
      rating: 4.8,
      baseLat: 37.7749,
      baseLng: -122.4194
    },
    {
      id: "provider-2",
      name: "Pink Hammer Home Pros",
      userId: null,
      services: ["home"],
      phone: "+1 415 555 2102",
      rating: 4.7,
      baseLat: 37.7849,
      baseLng: -122.4094
    },
    {
      id: "provider-3",
      name: "Blue Basket Laundry Co.",
      userId: null,
      services: ["laundry"],
      phone: "+1 415 555 2103",
      rating: 4.9,
      baseLat: 37.7649,
      baseLng: -122.4294
    },
    {
      id: "provider-4",
      name: "Rapid Purple Couriers",
      userId: null,
      services: ["delivery"],
      phone: "+1 415 555 2104",
      rating: 4.6,
      baseLat: 37.7699,
      baseLng: -122.4144
    },
    {
      id: "provider-5",
      name: "Green Shine Facility Team",
      userId: null,
      services: ["janitorial"],
      phone: "+1 415 555 2105",
      rating: 4.8,
      baseLat: 37.7799,
      baseLng: -122.4344
    },
    {
      id: "provider-6",
      name: "Orange Table Catering",
      userId: null,
      services: ["catering"],
      phone: "+1 415 555 2106",
      rating: 4.9,
      baseLat: 37.7899,
      baseLng: -122.4244
    },
    {
      id: "provider-7",
      name: "Teal Metro Taxi Fleet",
      userId: null,
      services: ["taxi"],
      phone: "+1 415 555 2107",
      rating: 4.5,
      baseLat: 37.7599,
      baseLng: -122.4044
    }
  ];

  function readStorage(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      if (!value) return fallback;
      return JSON.parse(value);
    } catch (error) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
    return value;
  }

  function createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  }

  function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
  }

  function hashPassword(password) {
    return btoa(unescape(encodeURIComponent(String(password || ""))));
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function formatServiceLabel(service) {
    return SERVICE_META[service] ? SERVICE_META[service].label : service;
  }

  function toRad(value) {
    return (value * Math.PI) / 180;
  }

  function distanceKm(aLat, aLng, bLat, bLng) {
    const earthRadiusKm = 6371;
    const dLat = toRad(bLat - aLat);
    const dLng = toRad(bLng - aLng);
    const lat1 = toRad(aLat);
    const lat2 = toRad(bLat);
    const segment =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
    return earthRadiusKm * 2 * Math.atan2(Math.sqrt(segment), Math.sqrt(1 - segment));
  }

  function ensureSeedData() {
    const users = readStorage(STORAGE_KEYS.users, []);
    if (!users.some((user) => user.role === "admin")) {
      users.push({
        id: "admin-1",
        name: "Handiman Admin",
        email: "admin@handiman.com",
        role: "admin",
        passwordHash: hashPassword("admin123"),
        createdAt: nowIso()
      });
      writeStorage(STORAGE_KEYS.users, users);
    }

    const providers = readStorage(STORAGE_KEYS.providers, []);
    if (!providers.length) {
      writeStorage(STORAGE_KEYS.providers, DEFAULT_PROVIDERS.slice());
    }

    if (!localStorage.getItem(STORAGE_KEYS.requests)) {
      writeStorage(STORAGE_KEYS.requests, []);
    }

    if (!localStorage.getItem(STORAGE_KEYS.notifications)) {
      writeStorage(STORAGE_KEYS.notifications, []);
    }
  }

  ensureSeedData();

  function getUsers() {
    return readStorage(STORAGE_KEYS.users, []);
  }

  function saveUsers(users) {
    return writeStorage(STORAGE_KEYS.users, users);
  }

  function getSession() {
    return readStorage(STORAGE_KEYS.session, null);
  }

  function setSession(userId) {
    if (!userId) {
      localStorage.removeItem(STORAGE_KEYS.session);
      return null;
    }
    return writeStorage(STORAGE_KEYS.session, { userId, at: nowIso() });
  }

  function getCurrentUser() {
    const session = getSession();
    if (!session || !session.userId) return null;
    return getUsers().find((user) => user.id === session.userId) || null;
  }

  function signOut() {
    setSession(null);
  }

  function updateCurrentUserProfile(payload) {
    const user = getCurrentUser();
    if (!user) throw new Error("No active session.");
    if (!payload || !payload.name) throw new Error("Name is required.");

    const users = getUsers();
    const updated = users.map((entry) => {
      if (entry.id !== user.id) return entry;
      return {
        ...entry,
        name: String(payload.name).trim(),
        phone: String(payload.phone || "").trim()
      };
    });

    saveUsers(updated);
    return getCurrentUser();
  }

  function saveNotification(notification) {
    const notifications = readStorage(STORAGE_KEYS.notifications, []);
    notifications.unshift(notification);
    writeStorage(STORAGE_KEYS.notifications, notifications);
  }

  function createNotification(payload) {
    saveNotification({
      id: createId("notif"),
      createdAt: nowIso(),
      read: false,
      ...payload
    });
  }

  function getNotificationsForUser(user) {
    if (!user) return [];
    const notifications = readStorage(STORAGE_KEYS.notifications, []);
    const provider = getProviderByUserId(user.id);

    return notifications.filter((item) => {
      if (item.recipientUserId && item.recipientUserId === user.id) return true;
      if (item.recipientRole && item.recipientRole === user.role) return true;
      if (provider && item.recipientProviderId === provider.id) return true;
      return false;
    });
  }

  function markNotificationRead(notificationId) {
    const notifications = readStorage(STORAGE_KEYS.notifications, []);
    const updated = notifications.map((item) =>
      item.id === notificationId ? { ...item, read: true } : item
    );
    writeStorage(STORAGE_KEYS.notifications, updated);
  }

  function getProviders() {
    return readStorage(STORAGE_KEYS.providers, []);
  }

  function saveProviders(providers) {
    return writeStorage(STORAGE_KEYS.providers, providers);
  }

  function getProviderById(providerId) {
    return getProviders().find((provider) => provider.id === providerId) || null;
  }

  function getProviderByUserId(userId) {
    return getProviders().find((provider) => provider.userId === userId) || null;
  }

  function createUser(payload) {
    const users = getUsers();
    const email = normalizeEmail(payload.email);
    if (!email || !payload.password || !payload.name) {
      throw new Error("Name, email, and password are required.");
    }

    if (users.some((user) => normalizeEmail(user.email) === email)) {
      throw new Error("An account with that email already exists.");
    }

    const role = payload.role === "provider" ? "provider" : "user";
    const user = {
      id: createId("user"),
      name: payload.name.trim(),
      email,
      role,
      phone: payload.phone || "",
      passwordHash: hashPassword(payload.password),
      createdAt: nowIso()
    };

    users.push(user);
    saveUsers(users);

    if (role === "provider") {
      const provider = {
        id: createId("provider"),
        userId: user.id,
        name: payload.businessName || `${user.name} Services`,
        services:
          Array.isArray(payload.services) && payload.services.length
            ? payload.services
            : ["home"],
        phone: payload.phone || "",
        rating: 5,
        baseLat:
          typeof payload.baseLat === "number" && Number.isFinite(payload.baseLat)
            ? payload.baseLat
            : 37.7749,
        baseLng:
          typeof payload.baseLng === "number" && Number.isFinite(payload.baseLng)
            ? payload.baseLng
            : -122.4194
      };

      const providers = getProviders();
      providers.push(provider);
      saveProviders(providers);
    }

    setSession(user.id);
    return user;
  }

  function signInWithPassword(payload) {
    const email = normalizeEmail(payload.email);
    const passwordHash = hashPassword(payload.password || "");
    const user = getUsers().find(
      (entry) => normalizeEmail(entry.email) === email && entry.passwordHash === passwordHash
    );

    if (!user) {
      throw new Error("Invalid email or password.");
    }

    if (payload.expectedRole && user.role !== payload.expectedRole) {
      throw new Error(`This login is only for ${payload.expectedRole} accounts.`);
    }

    setSession(user.id);
    return user;
  }

  function decodeGoogleJwtPayload(jwtToken) {
    try {
      const payload = jwtToken.split(".")[1];
      const parsed = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
      return JSON.parse(parsed);
    } catch (error) {
      return null;
    }
  }

  function signInWithGoogleToken(jwtToken, roleHint) {
    const payload = decodeGoogleJwtPayload(jwtToken);
    if (!payload || !payload.email) {
      throw new Error("Google sign-in failed to return a valid profile.");
    }
    return signInWithGoogleProfile(payload, roleHint);
  }

  function signInWithGoogleProfile(profile, roleHint) {
    const users = getUsers();
    const email = normalizeEmail(profile.email);
    let user = users.find((entry) => normalizeEmail(entry.email) === email);

    if (!user) {
      user = {
        id: createId("user"),
        name: profile.name || profile.given_name || "Google User",
        email,
        role: roleHint === "provider" ? "provider" : "user",
        phone: "",
        googleSub: profile.sub || "",
        createdAt: nowIso(),
        passwordHash: ""
      };
      users.push(user);
      saveUsers(users);

      if (user.role === "provider") {
        const providers = getProviders();
        providers.push({
          id: createId("provider"),
          userId: user.id,
          name: `${user.name} Services`,
          services: ["home"],
          phone: "",
          rating: 5,
          baseLat: 37.7749,
          baseLng: -122.4194
        });
        saveProviders(providers);
      }
    } else if (profile.sub && !user.googleSub) {
      user.googleSub = profile.sub;
      saveUsers(users.map((entry) => (entry.id === user.id ? user : entry)));
    }

    setSession(user.id);
    return user;
  }

  function getRequests() {
    return readStorage(STORAGE_KEYS.requests, []);
  }

  function saveRequests(requests) {
    return writeStorage(STORAGE_KEYS.requests, requests);
  }

  function findProvidersForService(payload) {
    const providers = getProviders().filter((provider) =>
      provider.services.includes(payload.service)
    );

    if (
      typeof payload.lat !== "number" ||
      !Number.isFinite(payload.lat) ||
      typeof payload.lng !== "number" ||
      !Number.isFinite(payload.lng)
    ) {
      return providers
        .slice()
        .sort((a, b) => b.rating - a.rating)
        .slice(0, payload.limit || 6)
        .map((provider) => ({ ...provider, distanceKm: null }));
    }

    return providers
      .map((provider) => ({
        ...provider,
        distanceKm: distanceKm(payload.lat, payload.lng, provider.baseLat, provider.baseLng)
      }))
      .filter((provider) => provider.distanceKm <= (payload.maxDistanceKm || 60))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, payload.limit || 6);
  }

  function createRequest(payload) {
    const currentUser = getCurrentUser();
    if (!currentUser) {
      throw new Error("Please login before requesting a service.");
    }

    const location = payload.location || null;
    const matches = findProvidersForService({
      service: payload.service,
      lat: location ? location.lat : null,
      lng: location ? location.lng : null,
      maxDistanceKm: 80,
      limit: 6
    });

    const request = {
      id: createId("req"),
      createdAt: nowIso(),
      createdByUserId: currentUser.id,
      createdByName: currentUser.name,
      service: payload.service,
      serviceLabel: formatServiceLabel(payload.service),
      status: "pending",
      address: payload.address || "No address provided",
      location,
      scheduledDate: payload.scheduledDate || "",
      scheduledTime: payload.scheduledTime || "",
      details: payload.details || "",
      formData: payload.formData || {},
      matchedProviders: matches.map((provider) => ({
        providerId: provider.id,
        distanceKm: provider.distanceKm
      })),
      assignedProviderId: matches.length ? matches[0].id : null,
      timeline: [
        {
          at: nowIso(),
          status: "pending",
          actor: currentUser.name,
          message: "Service request created."
        }
      ]
    };

    const requests = getRequests();
    requests.unshift(request);
    saveRequests(requests);

    createNotification({
      recipientUserId: currentUser.id,
      type: "request_created",
      title: "Request submitted",
      body: `${request.serviceLabel} request was submitted and is being matched.`,
      requestId: request.id
    });

    createNotification({
      recipientRole: "admin",
      type: "request_created",
      title: "New service request",
      body: `${request.serviceLabel} request from ${currentUser.name}.`,
      requestId: request.id
    });

    matches.forEach((provider) => {
      createNotification({
        recipientProviderId: provider.id,
        type: "provider_match",
        title: "New nearby request",
        body: `${request.serviceLabel} request near your service area.`,
        requestId: request.id
      });
    });

    return { request, matches };
  }

  function updateRequestStatus(payload) {
    const requests = getRequests();
    const target = requests.find((request) => request.id === payload.requestId);
    if (!target) throw new Error("Request not found.");

    target.status = payload.status;
    target.timeline.unshift({
      at: nowIso(),
      status: payload.status,
      actor: payload.actor || "System",
      message: payload.message || `Status changed to ${payload.status}.`
    });

    if (payload.assignedProviderId) {
      target.assignedProviderId = payload.assignedProviderId;
      if (!target.matchedProviders.some((entry) => entry.providerId === payload.assignedProviderId)) {
        target.matchedProviders.unshift({
          providerId: payload.assignedProviderId,
          distanceKm: null
        });
      }
    }

    saveRequests(requests);

    createNotification({
      recipientUserId: target.createdByUserId,
      type: "request_status",
      title: "Service update",
      body: `${target.serviceLabel} request is now ${payload.status}.`,
      requestId: target.id
    });

    if (target.assignedProviderId) {
      createNotification({
        recipientProviderId: target.assignedProviderId,
        type: "request_status",
        title: "Request status updated",
        body: `${target.serviceLabel} request is now ${payload.status}.`,
        requestId: target.id
      });
    }

    return target;
  }

  function assignProvider(payload) {
    const provider = getProviderById(payload.providerId);
    if (!provider) throw new Error("Provider not found.");
    return updateRequestStatus({
      requestId: payload.requestId,
      status: payload.status || "matched",
      assignedProviderId: provider.id,
      actor: payload.actor || "Admin",
      message: payload.message || `${provider.name} assigned to this request.`
    });
  }

  function getRequestsForCurrentUser() {
    const user = getCurrentUser();
    if (!user) return [];
    return getRequests().filter((request) => request.createdByUserId === user.id);
  }

  function getRequestsForProvider(providerId) {
    return getRequests().filter(
      (request) =>
        request.assignedProviderId === providerId ||
        request.matchedProviders.some((entry) => entry.providerId === providerId)
    );
  }

  function requireRole(roles) {
    const user = getCurrentUser();
    if (!user) return null;
    if (!Array.isArray(roles) || !roles.length) return user;
    return roles.includes(user.role) ? user : null;
  }

  function getServiceOptions() {
    return Object.keys(SERVICE_META).map((key) => ({
      value: key,
      label: SERVICE_META[key].label
    }));
  }

  window.HandimanApp = {
    SERVICE_META,
    STORAGE_KEYS,
    createUser,
    signInWithPassword,
    signInWithGoogleToken,
    signInWithGoogleProfile,
    updateCurrentUserProfile,
    getCurrentUser,
    getUsers,
    signOut,
    requireRole,
    getProviders,
    getProviderById,
    getProviderByUserId,
    getServiceOptions,
    findProvidersForService,
    createRequest,
    getRequests,
    getRequestsForCurrentUser,
    getRequestsForProvider,
    updateRequestStatus,
    assignProvider,
    getNotificationsForUser,
    markNotificationRead
  };
})();
