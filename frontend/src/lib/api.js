const TOKEN_STORAGE_KEY = 'skillnova_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

let runtimeAiConfig = { provider: '', apiKey: '' };

export function getRuntimeAiConfig() {
  return { ...runtimeAiConfig };
}

export function setRuntimeAiConfig(provider, apiKey) {
  runtimeAiConfig = {
    provider: provider || '',
    apiKey: apiKey || '',
  };
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (runtimeAiConfig.provider && runtimeAiConfig.apiKey) {
    headers.set('x-ai-provider', runtimeAiConfig.provider);
    headers.set('x-ai-key', runtimeAiConfig.apiKey);
  }

  const isFormData = options.body instanceof FormData;
  if (!isFormData && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers,
      body: isFormData || typeof options.body === 'string' || !options.body
        ? options.body
        : JSON.stringify(options.body),
    });
  } catch {
    throw new Error('Unable to reach the Skill Nova server. Please check your connection and try again.');
  }

  const contentType = response.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  } else {
    data = await response.text().catch(() => '');
  }

  if (!response.ok) {
    const looksLikeHtml = typeof data === 'string' && data.trim().startsWith('<');
    const message =
      (typeof data === 'object' && data?.error) ||
      (!looksLikeHtml && typeof data === 'string' && data) ||
      `Request failed (HTTP ${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}
