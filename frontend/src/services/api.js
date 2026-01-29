const API_URL = "http://localhost:3000";

class ApiService {
  constructor() {
    this.token = localStorage.getItem("token");
    this.refreshToken = localStorage.getItem("refreshToken");
    this._refreshPromise = null;
  }

  setTokens(token, refreshToken) {
    this.token = token;
    this.refreshToken = refreshToken;
    localStorage.setItem("token", token);
    localStorage.setItem("refreshToken", refreshToken);
  }

  clearTokens() {
    this.token = null;
    this.refreshToken = null;
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
  }

  async request(endpoint, options = {}, _isRetry = false) {
    const headers = {
      "Content-Type": "application/json",
      ...options.headers,
    };

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 401 && !_isRetry && this.refreshToken) {
      const refreshed = await this._tryRefresh();
      if (refreshed) {
        return this.request(endpoint, options, true);
      }
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "An error occurred");
    }

    return data;
  }

  async _tryRefresh() {
    // Deduplicate concurrent refresh attempts
    if (this._refreshPromise) {
      return this._refreshPromise;
    }

    this._refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_URL}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: this.refreshToken }),
        });

        if (!response.ok) {
          this.clearTokens();
          return false;
        }

        const data = await response.json();
        this.setTokens(data.token, data.refreshToken);
        return true;
      } catch {
        this.clearTokens();
        return false;
      } finally {
        this._refreshPromise = null;
      }
    })();

    return this._refreshPromise;
  }

  async register(email, password, name) {
    const data = await this.request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, name }),
    });
    this.setTokens(data.token, data.refreshToken);
    return data;
  }

  async login(email, password) {
    const data = await this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    this.setTokens(data.token, data.refreshToken);
    return data;
  }

  async logout() {
    if (this.refreshToken) {
      try {
        await this.request("/auth/logout", {
          method: "POST",
          body: JSON.stringify({ refreshToken: this.refreshToken }),
        });
      } catch {
        // Logout should succeed locally even if server call fails
      }
    }
    this.clearTokens();
  }

  async getProjects({ page = 1, limit = 100 } = {}) {
    const params = new URLSearchParams();
    if (page) params.append("page", String(page));
    if (limit) params.append("limit", String(limit));
    const query = params.toString() ? `?${params.toString()}` : "";
    return this.request(`/projects${query}`);
  }

  async createProject(name) {
    return this.request("/projects", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  }

  async addProjectMember(projectId, email) {
    return this.request(`/projects/${projectId}/members`, {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  }

  async getTasks(projectId, { status = null, page = 1, limit = 20 } = {}) {
    const params = new URLSearchParams();
    if (status) params.append("status", status);
    if (page) params.append("page", String(page));
    if (limit) params.append("limit", String(limit));
    const query = params.toString() ? `?${params.toString()}` : "";
    return this.request(`/projects/${projectId}/tasks${query}`);
  }

  async createTask(projectId, data) {
    return this.request(`/projects/${projectId}/tasks`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateTask(taskId, data) {
    return this.request(`/projects/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }
}

export default new ApiService();
