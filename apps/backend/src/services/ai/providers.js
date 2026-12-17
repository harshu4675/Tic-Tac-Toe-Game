import { env } from '../../config/env.js';

async function fetchWithTimeout(url, options, timeoutMs = env.aiTimeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

export class OpenAICompatibleProvider {
  constructor({ baseUrl, apiKey, model, name = 'openai' }) {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;
    this.model = model;
    this.name = name;
  }

  isAvailable() {
    if (this.name === 'ollama') {
      return Boolean(this.baseUrl && this.model);
    }
    return Boolean(this.baseUrl && this.apiKey && this.model);
  }

  async complete({ systemPrompt, messages }) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }

    const res = await fetchWithTimeout(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: this.model,
        temperature: 0.7,
        max_tokens: 320,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.map((m) => ({ role: m.role, content: m.content }))
        ]
      })
    });

    if (!res.ok) {
      throw new Error(`AI provider HTTP ${res.status}`);
    }
    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error('Empty AI completion');
    }
    return { content, provider: this.name };
  }
}

export class AnthropicProvider {
  constructor({ apiKey, model }) {
    this.apiKey = apiKey;
    this.model = model || 'claude-3-5-haiku-latest';
    this.name = 'anthropic';
  }

  isAvailable() {
    return Boolean(this.apiKey);
  }

  async complete({ systemPrompt, messages }) {
    const res = await fetchWithTimeout('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 320,
        system: systemPrompt,
        messages: messages.map((m) => ({ role: m.role, content: m.content }))
      })
    });

    if (!res.ok) {
      throw new Error(`Anthropic HTTP ${res.status}`);
    }
    const json = await res.json();
    const content = json?.content?.[0]?.text?.trim();
    if (!content) {
      throw new Error('Empty Anthropic completion');
    }
    return { content, provider: this.name };
  }
}

export function resolveExternalProvider() {
  if (env.aiProvider === 'openai') {
    const provider = new OpenAICompatibleProvider({
      baseUrl: env.aiBaseUrl,
      apiKey: env.aiApiKey,
      model: env.aiModel,
      name: 'openai'
    });
    return provider.isAvailable() ? provider : null;
  }

  if (env.aiProvider === 'ollama') {
    const provider = new OpenAICompatibleProvider({
      baseUrl: env.aiBaseUrl || 'http://127.0.0.1:11434/v1',
      apiKey: env.aiApiKey,
      model: env.aiModel || 'llama3.2',
      name: 'ollama'
    });
    return provider.isAvailable() ? provider : null;
  }

  if (env.aiProvider === 'anthropic') {
    const provider = new AnthropicProvider({
      apiKey: env.aiApiKey,
      model: env.aiModel
    });
    return provider.isAvailable() ? provider : null;
  }

  return null;
}

export function getAiProviderStatus() {
  const external = resolveExternalProvider();
  return {
    configuredProvider: env.aiProvider,
    activeProvider: external ? external.name : 'local_fallback',
    externalEnabled: Boolean(external),
    localFallbackAvailable: true
  };
}
