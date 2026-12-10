// shim.js — on the public site there is no claude.ai runtime, so this provides the same small API
// (window.claude.use('sample' | 'tts' | 'downloads')) backed by the visitor's own free Gemini key,
// the browser's speech voices, and normal file downloads.
(function () {
  const KEY = 'c3a-gemini-key';
  const getKey = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  const err = (code, message) => { window.__aiErr = message || ''; return Object.assign(new Error(message || code), { code }); };
  const API = 'https://generativelanguage.googleapis.com/v1beta';
  // Try Google directly; if the browser cannot reach it (blocked network, extension, CORS), go through ai.php on this site.
  let route = (() => { try { return localStorage.getItem('c3a-route') || 'direct'; } catch (e) { return 'direct'; } })();
  async function gfetch(path, key, init = {}) {
    const headers = Object.assign({ 'x-goog-api-key': key }, init.body ? { 'Content-Type': 'application/json' } : {});
    const direct = () => fetch(`${API}/${path}${path === 'models' ? '?pageSize=200' : ''}`, Object.assign({}, init, { headers }));
    const relay = () => fetch(`ai.php?p=${encodeURIComponent(path)}`, Object.assign({}, init, { headers }));
    const order = route === 'relay' ? [relay, direct] : [direct, relay];
    let lastErr;
    for (const f of order) {
      try { const r = await f(); const which = f === relay ? 'relay' : 'direct'; if (which !== route) { route = which; try { localStorage.setItem('c3a-route', which); } catch (e) { } } return r; }
      catch (e) { lastErr = e; if (init.signal?.aborted) throw e; }
    }
    throw err('upstream_error', 'Tidak tersambung ke Google AI, langsung maupun lewat server situs. Periksa koneksi internet. (' + (lastErr?.message || 'network') + ')');
  }
  // ask Google which models this key can use, then prefer the newest stable "flash" text model
  let modelList = null, ttsList = null; const noThink = {};
  async function models(key, refresh) {
    const ck = 'c3a-gemini-models';
    if (!refresh && !modelList) { try { const c = JSON.parse(localStorage.getItem(ck) || 'null'); if (c && c.k === key.slice(-6) && Date.now() - c.at < 864e5) modelList = c.m; } catch (e) { } }
    if (modelList && !refresh) return modelList;
    const r = await gfetch('models', key);
    if (r.status === 400 || r.status === 401 || r.status === 403) { const j = await r.json().catch(() => ({})); throw err('bad_key', j?.error?.message || 'Kunci ditolak'); }
    const j = await r.json().catch(() => ({}));
    const ver = (n) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
    const score = (n) => ver(n) * 10 + (/flash/.test(n) ? 5 : /pro/.test(n) ? 2 : 0) - (/lite/.test(n) ? 3 : 0) - (/preview|exp/.test(n) ? 4 : 0);
    const ok = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''))
      .filter(n => /^gemini/.test(n) && !/tts|image|audio|live|embedding|vision|aqa|thinking|learnlm|robotics|computer/.test(n));
    const sorted = ok.sort((a, b) => score(b) - score(a));
    // the best few, plus older stable models from other families: when one model is overloaded (503) another usually answers
    const extra = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-2.5-pro'].filter(n => ok.includes(n));
    modelList = [...new Set([...sorted.slice(0, 3), ...extra, ...sorted.slice(3, 6)])].slice(0, 8);
    ttsList = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, '')).filter(n => /tts/.test(n)).sort((a, b) => (/flash/.test(b) ? 1 : 0) - (/flash/.test(a) ? 1 : 0));
    if (!modelList.length) modelList = ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
    try { localStorage.setItem(ck, JSON.stringify({ k: key.slice(-6), at: Date.now(), m: modelList })); } catch (e) { }
    return modelList;
  }
  async function blobToB64(b) { const buf = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); return btoa(s); }
  function parseJSON(text) {
    try { return JSON.parse(text); } catch (e) { }
    const f = text.match(/```(?:json)?\s*([\s\S]*?)```/); if (f) { try { return JSON.parse(f[1]); } catch (e) { } }
    const a = text.search(/[\[{]/), b = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
    if (a >= 0 && b > a) { try { return JSON.parse(text.slice(a, b + 1)); } catch (e) { } }
    throw err('invalid_json', 'Jawaban AI tidak terbaca');
  }
  async function gemini(input, opts = {}, asJSON) {
    const key = getKey(); if (!key) throw err('need_key');
    const text = typeof input === 'string' ? input : input.map(m => m.content).join('\n\n');
    const parts = [{ text }];
    for (const im of opts.images || []) parts.push({ inline_data: { mime_type: im.type || 'image/jpeg', data: await blobToB64(im) } });
    const body = { contents: [{ role: 'user', parts }], generationConfig: Object.assign({ temperature: 0.9, maxOutputTokens: 16384 }, asJSON ? { responseMimeType: 'application/json' } : {}) };
    let last, list = await models(key); let busy = 0;
    const good = (() => { try { return localStorage.getItem('c3a-good-model'); } catch (e) { return null; } })();
    for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt > 0 && busy) { const w = [0, 2500, 6000, 12000][attempt]; window.__aiNote = `Server Google sedang sibuk, mencoba lagi (${attempt}/3)…`; await new Promise(z => setTimeout(z, w)); if (opts.signal?.aborted) throw err('aborted'); }
    busy = 0;
    const order = good && list.includes(good) ? [good, ...list.filter(m => m !== good)] : list;
    for (const model of order) {
      let r;
      // thinking makes newer models slow for this kind of writing; turn it off or down (older models ignore it)
      const think = /gemini-2\.5-flash/.test(model) ? { thinkingBudget: 0 } : /gemini-2\.5-pro/.test(model) ? { thinkingBudget: 128 } : /gemini-([3-9])/.test(model) ? { thinkingLevel: 'low' } : null;
      const b2 = think && !noThink[model] ? Object.assign({}, body, { generationConfig: Object.assign({}, body.generationConfig, { thinkingConfig: think }) }) : body;
      r = await gfetch(`models/${model}:generateContent`, key, { method: 'POST', body: JSON.stringify(b2), signal: opts.signal });
      if (r.status === 400 && b2 !== body) { const jt = await r.clone().json().catch(() => ({})); if (/think/i.test(jt?.error?.message || '')) { noThink[model] = true; r = await gfetch(`models/${model}:generateContent`, key, { method: 'POST', body: JSON.stringify(body), signal: opts.signal }); } }
      const j0 = (r.status !== 200) ? await r.json().catch(() => ({})) : null; const m0 = j0?.error?.message || '';
      if (r.status === 404) { last = err('upstream_error', `Model ${model} tidak tersedia.`); modelList = (modelList || []).filter(x => x !== model); try { localStorage.setItem('c3a-gemini-models', JSON.stringify({ k: key.slice(-6), at: Date.now(), m: modelList })); } catch (e) { } continue; }
      if (r.status === 429) { busy++; last = err('rate_limited', 'Kuota gratis Gemini untuk menit/hari ini habis. ' + m0.slice(0, 120)); continue; }
      if (r.status === 503 || r.status === 500 || r.status === 502 || r.status === 504) { busy++; last = err('upstream_error', `Server Google sedang sibuk (${r.status}). Kunci kamu benar; semua model Gemini yang dicoba sedang penuh. Tunggu 1–2 menit lalu coba lagi.`); continue; }
      if (r.status === 400 && /API key/i.test(m0) || r.status === 401 || r.status === 403) throw err('bad_key', m0 || 'Kunci ditolak');
      if (r.status === 400) { last = err('invalid_request', m0.slice(0, 160)); continue; }
      if (!r.ok) { last = err('upstream_error', `Google AI sedang bermasalah (${r.status}). ${m0.slice(0, 120)}`); continue; }
      const j = await r.json();
      const out = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
      if (!out) { last = err(j.promptFeedback?.blockReason ? 'refused' : 'empty_completion', `Model ${model} tidak memberi jawaban (${j.candidates?.[0]?.finishReason || j.promptFeedback?.blockReason || 'kosong'}).`); continue; }
      window.__aiNote = ''; try { localStorage.setItem('c3a-good-model', model); } catch (e) { }
      if (opts.onText) try { opts.onText({ text: out, delta: out }); } catch (e) { }
      if (!asJSON) return { text: out, truncated: j.candidates?.[0]?.finishReason === 'MAX_TOKENS' };
      try { return parseJSON(out); } catch (e) { last = err('invalid_json', `Jawaban ${model} terpotong atau bukan JSON (${j.candidates?.[0]?.finishReason || ''}).`); continue; }
    }
    if (attempt === 0 && last?.code === 'upstream_error' && /tidak tersedia/.test(last.message)) { list = await models(key, true); continue; }
    if (busy && attempt === 0 && getGroq() && !opts.noCross && !(opts.images || []).length) { window.__aiNote = 'Gemini penuh, pindah ke Groq…'; try { return await groq(input, Object.assign({}, opts, { noCross: true }), asJSON); } catch (e) { if (e?.code === 'bad_key') throw e; } }
    if (busy) continue;   // every model was busy or rate limited: wait and go round again
    break;
    }
    throw last || err('upstream_error', 'Tidak ada model Gemini yang bisa dipakai untuk kunci ini.');
  }
  // ---------- Groq (free key, very fast; OpenAI-compatible) ----------
  const GKEY = 'c3a-groq-key', PKEY = 'c3a-provider';
  const getGroq = () => { try { return localStorage.getItem(GKEY) || ''; } catch (e) { return ''; } };
  const prov = () => { try { const p = localStorage.getItem(PKEY); if (p) return p; } catch (e) { } return getGroq() || !getKey() ? 'groq' : 'gemini'; };
  const GAPI = 'https://api.groq.com/openai/v1';
  let groute = (() => { try { return localStorage.getItem('c3a-groute') || 'direct'; } catch (e) { return 'direct'; } })();
  async function qfetch(path, key, init = {}) {
    const headers = Object.assign({ Authorization: 'Bearer ' + key }, init.body ? { 'Content-Type': 'application/json' } : {});
    const direct = () => fetch(`${GAPI}/${path}`, Object.assign({}, init, { headers }));
    const relay = () => fetch(`ai.php?prov=groq&p=${encodeURIComponent(path)}`, Object.assign({}, init, { headers: Object.assign({ 'X-Ai-Key': key }, init.body ? { 'Content-Type': 'application/json' } : {}) }));
    let lastErr;
    for (const f of groute === 'relay' ? [relay, direct] : [direct, relay]) {
      try { const r = await f(); const w = f === relay ? 'relay' : 'direct'; if (w !== groute) { groute = w; try { localStorage.setItem('c3a-groute', w); } catch (e) { } } return r; }
      catch (e) { lastErr = e; if (init.signal?.aborted) throw e; }
    }
    throw err('upstream_error', 'Tidak tersambung ke Groq, langsung maupun lewat server situs. (' + (lastErr?.message || 'network') + ')');
  }
  let qList = null;
  const QPREF = ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'moonshotai/kimi-k2-instruct-0905', 'moonshotai/kimi-k2-instruct', 'meta-llama/llama-4-maverick-17b-128e-instruct', 'openai/gpt-oss-20b', 'qwen/qwen3-32b', 'meta-llama/llama-4-scout-17b-16e-instruct', 'llama-3.1-8b-instant'];
  async function qmodels(key, refresh) {
    if (qList && !refresh) return qList;
    const r = await qfetch('models', key);
    if (r.status === 401 || r.status === 403) { const j = await r.json().catch(() => ({})); throw err('bad_key', j?.error?.message || 'Kunci Groq ditolak'); }
    const j = await r.json().catch(() => ({})); const have = (j.data || []).filter(m => m.active !== false).map(m => m.id);
    qList = QPREF.filter(m => have.includes(m)); if (!qList.length) qList = have.filter(m => !/whisper|tts|guard|playai|orpheus|compound|prompt/.test(m)).slice(0, 5);
    if (!qList.length) qList = QPREF.slice(0, 3);
    return qList;
  }
  const qMax = {};
  async function groq(input, opts = {}, asJSON) {
    const key = getGroq(); if (!key) throw err('need_key');
    const text = typeof input === 'string' ? input : input.map(m => m.content).join('\n\n');
    let content = text, list = await qmodels(key);
    if ((opts.images || []).length) {
      content = [{ type: 'text', text }]; for (const im of opts.images) content.push({ type: 'image_url', image_url: { url: `data:${im.type || 'image/jpeg'};base64,${await blobToB64(im)}` } });
      list = list.filter(m => /llama-4/.test(m)); if (!list.length) throw new Error('noimg');
    }
    let last;
    for (let round = 0; round < 3; round++) {
      let busy = 0;
      for (const model of list) {
        const body = { model, messages: [{ role: 'user', content }], temperature: 0.9, max_tokens: qMax[model] || (/gpt-oss/.test(model) ? 6000 : 4096) };
        if (asJSON) body.response_format = { type: 'json_object' };
        if (/gpt-oss/.test(model)) body.reasoning_effort = 'low';
        if (/qwen3/.test(model)) body.reasoning_effort = 'none';
        let r = await qfetch('chat/completions', key, { method: 'POST', body: JSON.stringify(body), signal: opts.signal });
        let j = await r.json().catch(() => ({})); let m0 = j?.error?.message || '';
        if (r.status === 400 && (body.reasoning_effort || body.response_format) && /reasoning|response_format|json_validate|failed_generation/i.test(m0 + (j?.error?.code || ''))) {
          // the model refused the extra options or failed strict JSON mode: ask again in plain mode and parse it ourselves
          delete body.reasoning_effort; delete body.response_format;
          r = await qfetch('chat/completions', key, { method: 'POST', body: JSON.stringify(body), signal: opts.signal }); j = await r.json().catch(() => ({})); m0 = j?.error?.message || '';
        }
        if (r.status === 401 || r.status === 403) throw err('bad_key', m0 || 'Kunci Groq ditolak');
        // free keys count the reserved answer length per minute: ask for less and try the same model again
        if ((r.status === 413 || r.status === 429) && /Limit (\d+), Requested (\d+)/.test(m0)) { const [, lim, req] = m0.match(/Limit (\d+), Requested (\d+)/).map(Number); const mt = body.max_tokens - (req - lim) - 300; if (req > lim && mt >= 1200) { qMax[model] = mt; body.max_tokens = mt; window.__aiNote = 'Menyesuaikan panjang jawaban dengan batas gratis Groq…'; r = await qfetch('chat/completions', key, { method: 'POST', body: JSON.stringify(body), signal: opts.signal }); j = await r.json().catch(() => ({})); m0 = j?.error?.message || ''; } }
        // a short wait is cheaper than switching to a weaker model
        if (r.status === 429) { const w = parseFloat((m0.match(/try again in ([\d.]+)s/) || [])[1] || 'NaN'); if (w > 0 && w <= 12) { window.__aiNote = `Groq penuh sebentar, menunggu ${Math.ceil(w)} detik…`; await new Promise(z => setTimeout(z, w * 1000 + 300)); r = await qfetch('chat/completions', key, { method: 'POST', body: JSON.stringify(body), signal: opts.signal }); j = await r.json().catch(() => ({})); m0 = j?.error?.message || ''; } }
        if (r.status === 429 || r.status === 413 || r.status >= 500) { busy++; last = err(r.status === 429 ? 'rate_limited' : 'upstream_error', `Groq sedang penuh/batas gratis per menit tercapai (${r.status}). ${m0.slice(0, 120)}`); continue; }
        if (r.status === 404 || r.status === 400) { last = err('invalid_request', `${model}: ${m0.slice(0, 140)}`); continue; }
        if (!r.ok) { last = err('upstream_error', `Groq error ${r.status}. ${m0.slice(0, 120)}`); continue; }
        let out = j.choices?.[0]?.message?.content || ''; out = out.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
        if (!out) { last = err('empty_completion', `Model ${model} tidak memberi jawaban.`); continue; }
        window.__aiNote = '';
        if (opts.onText) try { opts.onText({ text: out, delta: out }); } catch (e) { }
        if (!asJSON) return { text: out, truncated: j.choices?.[0]?.finish_reason === 'length' };
        try { return parseJSON(out); } catch (e) { last = err('invalid_json', `Jawaban ${model} terpotong atau bukan JSON.`); continue; }
      }
      if (!busy) break;
      if (getKey() && !opts.noCross && !(opts.images || []).length) { window.__aiNote = 'Groq penuh, pindah ke Gemini…'; try { return await gemini(input, Object.assign({}, opts, { noCross: true }), asJSON); } catch (e) { if (e?.code === 'bad_key') throw e; last = e; } }
      window.__aiNote = `Groq sedang penuh, mencoba lagi (${round + 1}/2)…`; await new Promise(z => setTimeout(z, [4000, 12000][round] || 12000));
    }
    // Groq could not answer: use Gemini if the visitor also saved a Gemini key
    if (getKey() && !(opts.images || []).length && !opts.noCross) { window.__aiNote = 'Groq tidak menjawab, pindah ke Gemini…'; return gemini(input, Object.assign({}, opts, { noCross: true }), asJSON); }
    throw last || err('upstream_error', 'Groq tidak bisa dipakai saat ini.');
  }
  // ---------- listening: Whisper on Groq turns a recording into words with times ----------
  async function transcribe(blob) {
    const key = getGroq(); if (!key) return null;
    for (const model of ['whisper-large-v3-turbo', 'whisper-large-v3']) {
      const fd = new FormData(); fd.append('file', blob, 'suara.wav'); fd.append('model', model); fd.append('response_format', 'verbose_json'); fd.append('timestamp_granularities[]', 'word'); fd.append('timestamp_granularities[]', 'segment'); fd.append('language', 'id'); fd.append('temperature', '0');
      let r = null;
      for (let round = 0; round < 3 && !r?.ok; round++) {
        try { r = groute === 'relay' ? null : await fetch(`${GAPI}/audio/transcriptions`, { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: fd }); } catch (e) { r = null; }
        if (!r) { try { r = await fetch(`ai.php?prov=groq&p=audio/transcriptions&model=${encodeURIComponent(model)}`, { method: 'POST', headers: { 'X-Ai-Key': key, 'Content-Type': 'audio/wav' }, body: blob }); } catch (e) { r = null; } }
        if (r && (r.status === 429 || r.status >= 500)) { window.__aiNote = 'Groq sibuk, mencoba lagi…'; await new Promise(z => setTimeout(z, 5000 * (round + 1))); r = null; continue; }
        break;
      }
      if (!r) continue;
      if (r.status === 404 || r.status === 400) continue;
      if (!r.ok) return null;
      const j = await r.json().catch(() => null);
      const words = j?.words?.length ? j.words : (j?.segments || []).flatMap(sg => { const ws = String(sg.text).trim().split(/\s+/); const d = (sg.end - sg.start) / Math.max(1, ws.length); return ws.map((w, i) => ({ word: w, start: sg.start + i * d, end: sg.start + (i + 1) * d })); });
      return words.length ? words : null;
    }
    return null;
  }
  window.__transcribe = Object.assign(transcribe, { ready: () => !!getGroq() });
  // the chosen provider first; if it is busy or fails and the other one has a key, that one takes over
  const run = async (input, opts, asJSON) => {
    const order = prov() === 'groq' ? ['groq', 'gemini'] : ['gemini', 'groq'];
    const have = order.filter(p => p === 'groq' ? getGroq() : getKey());
    if (!have.length) throw err('need_key');
    let last;
    // up to 3 rounds: when every provider is only busy, wait a little and ask again
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < have.length; i++) {
        try { return await (have[i] === 'groq' ? groq : gemini)(input, opts, asJSON); }
        catch (e) { last = e; if (opts?.signal?.aborted || e?.name === 'AbortError') throw e; if (i + 1 < have.length) window.__aiNote = (have[i] === 'groq' ? 'Groq' : 'Gemini') + ' sedang penuh, pindah ke ' + (have[i + 1] === 'groq' ? 'Groq' : 'Gemini') + '…'; }
      }
      if (!(last?.code === 'upstream_error' || last?.code === 'rate_limited') || round === 2) break;
      const w = 6 + round * 6;
      for (let k = w; k > 0; k--) { if (opts?.signal?.aborted) throw last; window.__aiNote = `AI sedang penuh, mencoba lagi dalam ${k} detik…`; await new Promise(z => setTimeout(z, 1000)); }
    }
    throw last;
  };
  const sample = Object.assign((input, opts) => run(input, opts, false), {
    json: (input, opts) => run(input, opts, true),
    limits: async () => ({ maxInputBytes: 900000, images: { maxCount: 1, maxBytes: 15e6, mediaTypes: ['image/jpeg', 'image/png', 'image/webp'] } }),
  });

  // browser voices: one Indonesian voice varied by pitch for each character
  const PITCH = { buttery: 1.0, airy: 1.35, glassy: 1.18, rounded: 0.82 };
  let voices = [];
  const loadVoices = () => { voices = (window.speechSynthesis?.getVoices() || []); };
  if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
  const pickVoice = () => voices.find(v => /^id/i.test(v.lang)) || voices.find(v => /^ms/i.test(v.lang)) || null;
  // ---------- AI voice as a real audio file (Gemini speech generation), so it can go into the video ----------
  const GV = { buttery: 'Puck', rounded: 'Charon', airy: 'Aoede', glassy: 'Kore' };
  async function geminiVoice(text, o = {}) {
    const key = getKey(); if (!key) return null;
    if (!ttsList) { try { await models(key, true); } catch (e) { } }
    const list = ttsList?.length ? ttsList : ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts'];
    const pace = o.rate > 1.08 ? ', agak cepat' : o.rate < 0.92 ? ', agak pelan' : '';
    const body = { contents: [{ role: 'user', parts: [{ text: `Bacakan dalam bahasa Indonesia yang natural, hangat dan ekspresif${pace}. Beri jeda yang jelas di antara setiap paragraf:\n\n${text}` }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: GV[o.voice] || (o.female ? 'Kore' : 'Puck') } } } } };
    let last = '';
    for (let round = 0; round < 3; round++) {
      for (const model of list) {
        const r = await gfetch(`models/${model}:generateContent`, key, { method: 'POST', body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (r.status === 429 || r.status >= 500) { last = j?.error?.message || String(r.status); continue; }
        if (!r.ok) { last = j?.error?.message || String(r.status); continue; }
        const part = (j.candidates?.[0]?.content?.parts || []).find(p => p.inlineData || p.inline_data); const inl = part && (part.inlineData || part.inline_data);
        if (!inl?.data) { last = 'tanpa audio'; continue; }
        const rate = +(String(inl.mimeType || inl.mime_type || '').match(/rate=(\d+)/) || [])[1] || 24000;
        const bin = atob(inl.data), n = bin.length >> 1, pcm = new Float32Array(n);
        for (let i = 0; i < n; i++) { let v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8); if (v >= 32768) v -= 65536; pcm[i] = v / 32768; }
        window.__aiNote = ''; return { pcm, rate };
      }
      window.__aiNote = `Suara AI sedang penuh, mencoba lagi (${round + 1}/2)…`; await new Promise(z => setTimeout(z, [6000, 15000][round] || 15000));
    }
    throw err('upstream_error', 'Suara AI Gemini belum bisa dibuat: ' + last.slice(0, 140));
  }
  const tts = window.speechSynthesis ? {
    canRender: () => !!getKey(), render: geminiVoice,
    speak(text, o = {}) {
      return new Promise((res, rej) => {
        const u = new SpeechSynthesisUtterance(String(text)); const v = pickVoice(); if (v) u.voice = v; u.lang = v?.lang || 'id-ID';
        u.pitch = PITCH[o.voice] ?? 1; u.rate = o.rate || 1;
        const est = 600 + String(text).length * 70 / (o.rate || 1); let done = false; const fin = () => { if (!done) { done = true; res(); } };
        u.onend = fin; u.onerror = () => setTimeout(fin, est);   // no usable voice: keep the estimated length so the video still lines up
        speechSynthesis.cancel(); speechSynthesis.speak(u);
        setTimeout(fin, est * 2.5 + 1500);
      });
    },
    stop() { speechSynthesis.cancel(); },
  } : null;

  const downloads = {
    async save({ filename, data }) { const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); const a = document.createElement('a'); a.href = url; a.download = filename || 'file'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); },
  };
  window.claude = { use: async (name) => name === 'sample' ? sample : name === 'tts' ? tts : name === 'downloads' ? downloads : null };
  // "Tes kunci": a quick end-to-end check the visitor can run; returns a sentence describing what works
  window.__groqTest = async () => {
    const key = getGroq(); if (!key) return 'Belum ada kunci. Tempel kunci Groq lalu tekan Simpan.';
    try { qList = null; const list = await qmodels(key, true); const t0 = Date.now(); const r = await groq('Balas HANYA JSON {"ok":true}', {}, true);
      return r?.ok ? `Tersambung ✓ (${groute === 'relay' ? 'lewat server situs' : 'langsung'}). Model: ${list[0]}, jawab dalam ${((Date.now() - t0) / 1000).toFixed(1)} dtk.` : 'Tersambung, tapi jawabannya tidak sesuai. Coba lagi.';
    } catch (e) { return 'Gagal: ' + (e.message || e.code); }
  };
  window.__aiKey = {
    prov, setProv: (p) => { try { localStorage.setItem(PKEY, p); } catch (e) { } },
    get: (p) => (p || prov()) === 'groq' ? getGroq() : getKey(),
    set: (p, k) => { if (p === 'groq') { try { k = String(k || '').replace(/[\s"'`]/g, ''); k ? localStorage.setItem(GKEY, k) : localStorage.removeItem(GKEY); qList = null; } catch (e) { } } else window.__geminiKey.set(k); },
    test: (p) => (p || prov()) === 'groq' ? window.__groqTest() : window.__geminiTest(),
  };
  window.__geminiTest = async () => {
    const key = getKey(); if (!key) return 'Belum ada kunci. Tempel kunci Gemini lalu tekan Simpan.';
    try {
      modelList = null; try { localStorage.removeItem('c3a-gemini-models'); } catch (e) { }
      const list = await models(key, true);
      const r = await gemini('Balas HANYA JSON {"ok":true}', {}, true);
      return r?.ok ? `Tersambung ✓ (${route === 'relay' ? 'lewat server situs' : 'langsung'}). Model: ${list[0]}.` : 'Tersambung, tapi jawabannya tidak sesuai. Coba lagi.';
    } catch (e) { if (modelList?.length && (e.code === 'upstream_error' || e.code === 'rate_limited') && !/tidak tersedia|Tidak tersambung/.test(e.message)) return 'Kunci BENAR ✓ — tapi ' + e.message; return 'Gagal: ' + (e.message || e.code); }
  };
  window.__geminiKey = { get: getKey, set: (k) => { try { k = String(k || '').replace(/[\s"'`]/g, ''); k ? localStorage.setItem(KEY, k) : localStorage.removeItem(KEY); modelList = null; localStorage.removeItem('c3a-gemini-models'); } catch (e) { } } };
})();
