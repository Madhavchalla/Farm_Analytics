const STORAGE_PLOTS_KEY = 'dhanyatrack_plots_cache_v1';
const STORAGE_HARVESTS_KEY = 'dhanyatrack_harvests_cache_v1';

async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore non-json error body
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export function saveLocalCache(plots, harvests) {
  try {
    localStorage.setItem(STORAGE_PLOTS_KEY, JSON.stringify(plots));
    localStorage.setItem(STORAGE_HARVESTS_KEY, JSON.stringify(harvests));
  } catch {
    // ignore quota errors
  }
}

export function clearLocalCache() {
  try {
    localStorage.removeItem(STORAGE_PLOTS_KEY);
    localStorage.removeItem(STORAGE_HARVESTS_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadLocalCache() {
  try {
    const plots = JSON.parse(localStorage.getItem(STORAGE_PLOTS_KEY) || 'null');
    const harvests = JSON.parse(localStorage.getItem(STORAGE_HARVESTS_KEY) || 'null');
    if (Array.isArray(plots) && Array.isArray(harvests)) {
      return { plots, harvests };
    }
  } catch {
    // ignore parse errors
  }
  return null;
}

export const api = {
  me() {
    return request('/api/auth/me');
  },

  login(username, password) {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  logout() {
    clearLocalCache();
    return request('/api/auth/logout', { method: 'POST' });
  },

  async fetchAll() {
    const [plots, harvests] = await Promise.all([
      request('/api/plots'),
      request('/api/harvests'),
    ]);
    saveLocalCache(plots, harvests);
    return { plots, harvests };
  },

  createPlot(payload) {
    return request('/api/plots', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updatePlot(id, payload) {
    return request(`/api/plots/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deletePlot(id, password) {
    return request(`/api/plots/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    });
  },

  createHarvest(payload) {
    return request('/api/harvests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateHarvest(id, payload) {
    return request(`/api/harvests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteHarvest(id, password) {
    return request(`/api/harvests/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    });
  },
};
