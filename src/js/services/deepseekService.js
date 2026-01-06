/**
 * @file deepseekService.js
 * @description Minimal client for DeepSeek (OpenAI-compatible) Chat Completions.
 *
 * Notes:
 * - Some AI providers do NOT allow browser-to-API calls due to CORS and security.
 *   If you hit CORS errors, proxy the request through your backend (PocketBase).
 * - This service is optional; app still works without it.
 *
 * @ts-check
 */

/**
 * @typedef {{
 *  apiKey: string,
 *  baseUrl?: string,
 *  model?: string,
 *  messages: Array<{role: 'system'|'user'|'assistant', content: string}>,
 *  temperature?: number,
 *  max_tokens?: number
 * }} DeepSeekChatArgs
 */

/**
 * @param {DeepSeekChatArgs} args
 * @returns {Promise<string>} assistant message
 */
export async function deepseekChat(args) {
  const apiKey = (args.apiKey || "").trim();
  if (!apiKey) throw new Error("MISSING_API_KEY");

  const baseUrl = (args.baseUrl || "https://api.deepseek.com").replace(/\/+$/, "");
  const url = `${baseUrl}/chat/completions`;
  const model = (args.model || "deepseek-chat").trim();

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: args.messages,
      temperature: typeof args.temperature === "number" ? args.temperature : 0.4,
      max_tokens: typeof args.max_tokens === "number" ? args.max_tokens : 800
    })
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const err = new Error(`DEEPSEEK_HTTP_${res.status}`);
    // @ts-ignore
    err.details = text;
    throw err;
  }

  /** @type {any} */
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("DEEPSEEK_EMPTY_RESPONSE");
  }
  return content.trim();
}

/**
 * @param {{apiKey:string, baseUrl?:string, model?:string}} cfg
 * @returns {Promise<string>}
 */
export async function deepseekTest(cfg) {
  return deepseekChat({
    apiKey: cfg.apiKey,
    baseUrl: cfg.baseUrl,
    model: cfg.model,
    messages: [
      { role: "system", content: "You are a helpful assistant." },
      { role: "user", content: "Reply with the single word: OK" }
    ],
    temperature: 0,
    max_tokens: 10
  });
}

/**
 * @param {{apiKey:string, baseUrl?:string, model?:string, title:string, description?:string}} cfg
 * @returns {Promise<string>}
 */
export async function deepseekPlanForIdea(cfg) {
  const ideaText = [cfg.title, (cfg.description || "").trim()].filter(Boolean).join("\n\n");
  return deepseekChat({
    apiKey: cfg.apiKey,
    baseUrl: cfg.baseUrl,
    model: cfg.model,
    messages: [
      {
        role: "system",
        content: "أنت مساعد عربي متخصص في التخطيط. اكتب خطة عملية قصيرة ومحددة وبنقاط واضحة."
      },
      {
        role: "user",
        content: `ضع خطة عمل لهذه الفكرة، تتضمن:\n- خطوات تنفيذ مرتبة\n- قائمة مهام قصيرة قابلة للقياس\n- تقدير زمني تقريبي\n\nالفكرة:\n${ideaText}`
      }
    ],
    temperature: 0.4,
    max_tokens: 900
  });
}
