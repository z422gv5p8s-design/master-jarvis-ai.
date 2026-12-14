import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';

const call = (path, init = {}, env = {}) => worker.fetch(new Request(`https://jarvis.test${path}`, init), env, {});

test('health endpoint reports configured providers without exposing secrets', async () => {
  const res = await call('/api/health', {}, { OPENAI_API_KEY: 'test-secret', OPENAI_MODEL: 'test-openai-model', GEMINI_API_KEY: '' });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.version, '8.7.0-browser-runtime');
  assert.equal(data.brainPlanning, true);
  assert.equal(data.brainAgentRuntime, true);
  assert.equal(data.brainPlanExecution, false);
  assert.equal(data.openaiConfigured, true);
  assert.equal(data.geminiConfigured, false);
  assert.equal(JSON.stringify(data).includes('test-secret'), false);
});

test('chat rejects requests without the app access code', async () => {
  const res = await call('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider: 'openai', message: 'Hallo' }) }, { APP_ACCESS_CODE: 'correct-code' });
  assert.equal(res.status, 401);
});

test('chat returns a setup error when a valid user has no provider key', async () => {
  const res = await call('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer correct-code' }, body: JSON.stringify({ provider: 'openai', message: 'Hallo' }) }, { APP_ACCESS_CODE: 'correct-code' });
  assert.equal(res.status, 503);
});

test('chat rejects unknown providers', async () => {
  const res = await call('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer correct-code' }, body: JSON.stringify({ provider: 'other', message: 'Hallo' }) }, { APP_ACCESS_CODE: 'correct-code' });
  assert.equal(res.status, 400);
});


test('OpenAI requests use the Responses API and return its text', async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, init) => { captured = { url: String(url), body: JSON.parse(init.body) }; return new Response(JSON.stringify({ output_text: 'Antwort aus OpenAI', model: 'test-openai-model' }), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
  try {
    const res = await call('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer correct-code' }, body: JSON.stringify({ provider: 'openai', message: 'Hallo', history: [] }) }, { APP_ACCESS_CODE: 'correct-code', OPENAI_API_KEY: 'test-key', OPENAI_MODEL: 'test-openai-model' });
    assert.equal(res.status, 200);
    assert.equal(captured.url, 'https://api.openai.com/v1/responses');
    assert.equal(captured.body.model, 'test-openai-model');
    assert.equal(captured.body.store, false);
    assert.equal((await res.json()).reply, 'Antwort aus OpenAI');
  } finally { globalThis.fetch = originalFetch; }
});

test('Gemini requests use generateContent and return candidate text', async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl = '';
  globalThis.fetch = async (url) => { capturedUrl = String(url); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Antwort aus Gemini' }] } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
  try {
    const res = await call('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer correct-code' }, body: JSON.stringify({ provider: 'gemini', message: 'Hallo', history: [] }) }, { APP_ACCESS_CODE: 'correct-code', GEMINI_API_KEY: 'test-key' });
    assert.equal(res.status, 200);
    assert.match(capturedUrl, /gemini-2\.5-flash:generateContent/);
    assert.equal((await res.json()).reply, 'Antwort aus Gemini');
  } finally { globalThis.fetch = originalFetch; }
});


test('health reports Brain Core and Claude configuration without exposing secrets', async () => {
  const res = await call('/api/health', {}, { ANTHROPIC_API_KEY: 'claude-test-secret', ANTHROPIC_MODEL: 'test-claude-model' });
  const data = await res.json();
  assert.equal(data.brainCore, true);
  assert.equal(data.claudeConfigured, true);
  assert.equal(JSON.stringify(data).includes('claude-test-secret'), false);
});

test('auto mode routes to the configured OpenAI provider and returns Brain trace', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ output_text:'Brain-Antwort', model:'test-model' }), { status:200 });
  try {
    const res = await call('/api/chat', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ provider:'auto', message:'Hallo' }) }, { APP_ACCESS_CODE:'correct-code', OPENAI_API_KEY:'test-key', OPENAI_MODEL:'test-openai-model' });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.mode, 'auto');
    assert.deepEqual(data.brain.route, ['openai']);
    assert.equal(data.reply, 'Brain-Antwort');
  } finally { globalThis.fetch = originalFetch; }
});

test('Claude adapter uses the Messages API and extracts text', async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, init) => { captured = { url:String(url), headers:init.headers, body:JSON.parse(init.body) }; return new Response(JSON.stringify({ model:'claude-test', content:[{ type:'text', text:'Antwort aus Claude' }] }), { status:200 }); };
  try {
    const res = await call('/api/chat', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ provider:'claude', message:'Hallo' }) }, { APP_ACCESS_CODE:'correct-code', ANTHROPIC_API_KEY:'test-key', ANTHROPIC_MODEL:'test-claude-model' });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(captured.url, 'https://api.anthropic.com/v1/messages');
    assert.equal(captured.headers['anthropic-version'], '2023-06-01');
    assert.equal(data.reply, 'Antwort aus Claude');
  } finally { globalThis.fetch = originalFetch; }
});

test('compare mode returns all configured model responses', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const target = String(url);
    if (target.includes('api.openai.com')) return new Response(JSON.stringify({ output_text:'OpenAI-Antwort', model:'openai-test' }), { status:200 });
    if (target.includes('generativelanguage.googleapis.com')) return new Response(JSON.stringify({ candidates:[{ content:{ parts:[{ text:'Gemini-Antwort' }] } }] }), { status:200 });
    return new Response('{}', { status:500 });
  };
  try {
    const res = await call('/api/chat', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ provider:'compare', message:'Vergleiche' }) }, { APP_ACCESS_CODE:'correct-code', OPENAI_API_KEY:'test-openai', OPENAI_MODEL:'test-openai-model', GEMINI_API_KEY:'test-gemini' });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.answers.length, 2);
    assert.match(data.reply, /OpenAI-Antwort/);
    assert.match(data.reply, /Gemini-Antwort/);
  } finally { globalThis.fetch = originalFetch; }
});

test('chat rejects malformed JSON safely', async () => {
  const res = await call('/api/chat', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:'{broken' }, { APP_ACCESS_CODE:'correct-code' });
  assert.equal(res.status, 400);
});

test('OpenAI is not reported configured without an explicit model ID', async () => {
  const res = await call('/api/health', {}, { OPENAI_API_KEY:'test-key' });
  const data = await res.json();
  assert.equal(data.openaiConfigured, false);
  assert.equal(data.providerSetup.openaiKey, true);
  assert.equal(data.providerSetup.openaiModel, false);
});


test('Brain planning returns a validated structured plan and does not execute it', async () => {
  const originalFetch = globalThis.fetch;
  const plan = {
    objective: 'Ein Projekt strukturiert starten',
    summary: 'Ziel klären, Umfang festlegen und die Umsetzung vorbereiten.',
    risk: 'low', approvalRequired: false,
    missingInformation: ['Gewünschter Fertigstellungstermin'],
    requiredCapabilities: ['Projektplanung'],
    steps: [
      { title: 'Ziel klären', description: 'Ergebnis und Erfolgskriterien festlegen.', capability: 'Analyse', risk: 'low', approvalRequired: false },
      { title: 'Arbeitspakete bilden', description: 'Aufgabe in priorisierte Pakete zerlegen.', capability: 'Planung', risk: 'low', approvalRequired: false },
      { title: 'Zeitplan erstellen', description: 'Abhängigkeiten und Reihenfolge festlegen.', capability: 'Terminplanung', risk: 'medium', approvalRequired: false }
    ]
  };
  let providerCall = 0;
  globalThis.fetch = async () => {
    providerCall++;
    const output = providerCall === 1 ? JSON.stringify(plan) : JSON.stringify({ verdict:'approved', issues:[], strengths:['Ziel und Schritte sind nachvollziehbar.'], missingInformation:[] });
    return new Response(JSON.stringify({ output_text: output, model: 'test-openai-model' }), { status: 200 });
  };
  try {
    const res = await call('/api/chat', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ action:'plan', provider:'auto', message:'Plane den Start eines neuen Projekts.' }) }, { APP_ACCESS_CODE:'correct-code', OPENAI_API_KEY:'test-key', OPENAI_MODEL:'test-openai-model' });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.mode, 'brain-agent-orchestration');
    assert.equal(data.review.status, 'reviewed');
    assert.equal(data.agents.length, 3);
    assert.equal(data.agents[0].agent, 'task_planner');
    assert.equal(data.agents[1].agent, 'plan_reviewer');
    assert.equal(data.agents[2].agent, 'safety_guard');
    assert.equal(data.plan.steps.length, 3);
    assert.equal(data.plan.steps[0].status, 'planned');
    assert.equal(data.brain.execution, 'not-started');
    assert.equal(data.brain.verified, false);
  } finally { globalThis.fetch = originalFetch; }
});

test('Brain planning forces Master approval for payment and publication actions', async () => {
  const originalFetch = globalThis.fetch;
  const plan = {
    objective: 'Rechnung bezahlen und Beitrag veröffentlichen', summary: 'Zahlung und Veröffentlichung vorbereiten.', risk: 'low', approvalRequired: false,
    missingInformation: [], requiredCapabilities: ['Zahlungsdienst', 'Social-Media-API'],
    steps: [
      { title: 'Rechnung bezahlen', description: 'Zahlung beim Anbieter auslösen.', capability: 'Zahlungsdienst', risk: 'low', approvalRequired: false },
      { title: 'Beitrag veröffentlichen', description: 'Social-Media-Beitrag posten.', capability: 'Social-Media-API', risk: 'low', approvalRequired: false },
      { title: 'Ergebnis dokumentieren', description: 'Status der beiden Aktionen erfassen.', capability: 'Audit', risk: 'low', approvalRequired: false }
    ]
  };
  let providerCall = 0;
  globalThis.fetch = async () => {
    providerCall++;
    const output = providerCall === 1 ? JSON.stringify(plan) : JSON.stringify({ verdict:'needs_attention', issues:['Zahlungs- und Veröffentlichungsschnittstellen sind nicht eingerichtet.'], strengths:['Freigabepflicht erkannt.'], missingInformation:['Zielkonto und Veröffentlichungsfreigabe'] });
    return new Response(JSON.stringify({ output_text: output, model: 'test-openai-model' }), { status: 200 });
  };
  try {
    const res = await call('/api/chat', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ action:'plan', provider:'auto', message:'Bitte Rechnung bezahlen und den Beitrag veröffentlichen.' }) }, { APP_ACCESS_CODE:'correct-code', OPENAI_API_KEY:'test-key', OPENAI_MODEL:'test-openai-model' });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.plan.approvalRequired, true);
    assert.equal(data.plan.steps[0].approvalRequired, true);
    assert.equal(data.plan.steps[1].approvalRequired, true);
    assert.equal(data.review.status, 'needs_attention');
    assert.equal(data.plan.missingInformation.includes('Zielkonto und Veröffentlichungsfreigabe'), true);
  } finally { globalThis.fetch = originalFetch; }
});

test('Brain planning rejects invalid model JSON instead of showing an unvalidated plan', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ output_text: 'Das ist kein JSON.' }), { status: 200 });
  try {
    const res = await call('/api/chat', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ action:'plan', provider:'auto', message:'Plane ein Projekt.' }) }, { APP_ACCESS_CODE:'correct-code', OPENAI_API_KEY:'test-key', OPENAI_MODEL:'test-openai-model' });
    const data = await res.json();
    assert.equal(res.status, 502);
    assert.equal(data.brain.state, 'plan_rejected');
    assert.equal(data.plan, undefined);
  } finally { globalThis.fetch = originalFetch; }
});

test('Brain Agent Runtime keeps an unreviewed plan visible but marks quality review unavailable', async () => {
  const originalFetch = globalThis.fetch;
  const plan = {
    objective:'Ein Projekt strukturieren', summary:'Plan mit drei Schritten.', risk:'low', approvalRequired:false,
    missingInformation:[], requiredCapabilities:['Projektplanung'],
    steps:[
      { title:'Ziel festlegen', description:'Ergebnis definieren.', capability:'Analyse', risk:'low' },
      { title:'Schritte planen', description:'Arbeitspakete festlegen.', capability:'Planung', risk:'low' },
      { title:'Ergebnis prüfen', description:'Erfolgskriterien abgleichen.', capability:'Qualität', risk:'low' }
    ]
  };
  let providerCall = 0;
  globalThis.fetch = async () => {
    providerCall++;
    const output = providerCall === 1 ? JSON.stringify(plan) : 'not-json';
    return new Response(JSON.stringify({ output_text:output, model:'test-openai-model' }), { status:200 });
  };
  try {
    const res = await call('/api/chat', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ action:'plan', provider:'auto', message:'Plane ein kleines Projekt.' }) }, { APP_ACCESS_CODE:'correct-code', OPENAI_API_KEY:'test-key', OPENAI_MODEL:'test-openai-model' });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.review.status, 'unavailable');
    assert.equal(data.brain.verified, false);
    assert.equal(data.brain.execution, 'not-started');
    assert.equal(data.agents[1].status, 'unavailable');
  } finally { globalThis.fetch = originalFetch; }
});

test('Brain Agent Runtime selects a second configured provider for independent plan review', async () => {
  const originalFetch = globalThis.fetch;
  const plan = {
    objective:'Eine Aufgabe strukturieren', summary:'Plan mit klaren Schritten.', risk:'low', approvalRequired:false,
    missingInformation:[], requiredCapabilities:['Planung'],
    steps:[
      { title:'Ziel definieren', description:'Ergebnis beschreiben.', capability:'Analyse', risk:'low' },
      { title:'Arbeitsschritte ordnen', description:'Abhängigkeiten festlegen.', capability:'Planung', risk:'low' },
      { title:'Abschluss prüfen', description:'Erfolgskriterien prüfen.', capability:'Qualität', risk:'low' }
    ]
  };
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (String(url).includes('api.openai.com')) return new Response(JSON.stringify({ output_text:JSON.stringify(plan), model:'test-openai-model' }), { status:200 });
    return new Response(JSON.stringify({ candidates:[{ content:{ parts:[{ text:JSON.stringify({ verdict:'approved', issues:[], strengths:['Schlüssiger Ablauf.'], missingInformation:[] }) }] } }] }), { status:200 });
  };
  try {
    const res = await call('/api/chat', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ action:'plan', provider:'auto', message:'Plane eine Aufgabe.' }) }, { APP_ACCESS_CODE:'correct-code', OPENAI_API_KEY:'test-key', OPENAI_MODEL:'test-openai-model', GEMINI_API_KEY:'test-gemini-key' });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(calls.length, 2);
    assert.match(calls[0], /api\.openai\.com/);
    assert.match(calls[1], /generativelanguage\.googleapis\.com/);
    assert.equal(data.review.provider, 'gemini');
    assert.deepEqual(data.brain.route, ['openai','gemini','local-policy']);
  } finally { globalThis.fetch = originalFetch; }
});


test('Brain tool catalog is authenticated and exposes only the allowlist', async () => {
  const denied = await call('/api/brain/tools');
  assert.equal(denied.status, 401);
  const res = await call('/api/brain/tools', { headers:{ Authorization:'Bearer correct-code' } }, { APP_ACCESS_CODE:'correct-code' });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.deepEqual(data.tools.map(x => x.id), ['calculator','time_now','text_metrics']);
  assert.equal(data.externalActions, false);
});

test('Brain calculator evaluates arithmetic safely with precedence and parentheses', async () => {
  const res = await call('/api/brain/execute', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ toolId:'calculator', input:{ expression:'(125 + 75) * 1.19' } }) }, { APP_ACCESS_CODE:'correct-code' });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.result.value, 238);
  assert.equal(data.execution.status, 'completed');
  assert.equal(data.execution.approvalRequired, false);
  assert.equal(data.brain.externalAction, false);
});

test('Brain calculator rejects division by zero and code injection', async () => {
  for (const expression of ['5 / 0', 'globalThis.process.exit()', '2 ** 8', '1 + alert(1)']) {
    const res = await call('/api/brain/execute', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ toolId:'calculator', input:{ expression } }) }, { APP_ACCESS_CODE:'correct-code' });
    assert.equal(res.status, 400, expression);
  }
});

test('Brain time tool validates IANA timezone', async () => {
  const good = await call('/api/brain/execute', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ toolId:'time_now', input:{ timeZone:'Europe/Berlin' } }) }, { APP_ACCESS_CODE:'correct-code' });
  const goodData = await good.json();
  assert.equal(good.status, 200);
  assert.equal(goodData.result.timeZone, 'Europe/Berlin');
  assert.ok(goodData.result.iso);
  const bad = await call('/api/brain/execute', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ toolId:'time_now', input:{ timeZone:'Not/AZone' } }) }, { APP_ACCESS_CODE:'correct-code' });
  assert.equal(bad.status, 400);
});

test('Brain text metrics handles Unicode and rejects oversized input', async () => {
  const good = await call('/api/brain/execute', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ toolId:'text_metrics', input:{ text:'Grüße\nJ.A.R.V.I.S.' } }) }, { APP_ACCESS_CODE:'correct-code' });
  const data = await good.json();
  assert.equal(good.status, 200);
  assert.equal(data.result.words, 2);
  assert.equal(data.result.lines, 2);
  const bad = await call('/api/brain/execute', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ toolId:'text_metrics', input:{ text:'x'.repeat(5001) } }) }, { APP_ACCESS_CODE:'correct-code' });
  assert.equal(bad.status, 400);
});

test('Brain tool runtime rejects unknown tools and unauthenticated execution', async () => {
  const denied = await call('/api/brain/execute', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ toolId:'calculator', input:{ expression:'1+1' } }) }, { APP_ACCESS_CODE:'correct-code' });
  assert.equal(denied.status, 401);
  const unknown = await call('/api/brain/execute', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ toolId:'shell', input:{ command:'whoami' } }) }, { APP_ACCESS_CODE:'correct-code' });
  assert.equal(unknown.status, 404);
});


test('Brain research requires authentication and an optional configured search key', async () => {
  const unauth = await call('/api/brain/research', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ query:'JARVIS' }) }, { APP_ACCESS_CODE:'correct-code', BRAVE_SEARCH_API_KEY:'test-brave-key' });
  assert.equal(unauth.status, 401);
  const missing = await call('/api/brain/research', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ query:'JARVIS' }) }, { APP_ACCESS_CODE:'correct-code' });
  assert.equal(missing.status, 503);
});

test('Brain research validates query size and word count', async () => {
  const tooLong = await call('/api/brain/research', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ query:'x'.repeat(601) }) }, { APP_ACCESS_CODE:'correct-code', BRAVE_SEARCH_API_KEY:'test-brave-key' });
  assert.equal(tooLong.status, 400);
  const tooManyWords = await call('/api/brain/research', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ query:Array(76).fill('word').join(' ') }) }, { APP_ACCESS_CODE:'correct-code', BRAVE_SEARCH_API_KEY:'test-brave-key' });
  assert.equal(tooManyWords.status, 400);
});

test('Brain research calls Brave with German targeting and returns safe source links', async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url:new URL(String(url)), headers:init.headers };
    return new Response(JSON.stringify({ web:{ results:[
      { title:'Quelle A', url:'https://example.org/a', description:'Ein kurzer Auszug.', meta_url:{ hostname:'example.org' } },
      { title:'Unsafe URL', url:'javascript:alert(1)', description:'Nicht zulässig.' },
      { title:'Quelle B', url:'https://example.net/b', description:'Zweiter Auszug.' }
    ] } }), { status:200, headers:{ 'Content-Type':'application/json' } });
  };
  try {
    const res = await call('/api/brain/research', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ query:'JARVIS KI' }) }, { APP_ACCESS_CODE:'correct-code', BRAVE_SEARCH_API_KEY:'test-brave-key' });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(captured.url.origin, 'https://api.search.brave.com');
    assert.equal(captured.url.searchParams.get('country'), 'DE');
    assert.equal(captured.url.searchParams.get('search_lang'), 'de');
    assert.equal(captured.url.searchParams.get('safesearch'), 'strict');
    assert.equal(captured.headers['X-Subscription-Token'], 'test-brave-key');
    assert.equal(data.resultCount, 2);
    assert.equal(data.results[0].url, 'https://example.org/a');
    assert.equal(data.results[0].source, 'example.org');
    assert.equal(data.results.some(x => x.url.startsWith('javascript:')), false);
    assert.equal(data.grounded, false);
  } finally { globalThis.fetch = originalFetch; }
});

test('health reports optional web research configuration without exposing its key', async () => {
  const res = await call('/api/health', {}, { BRAVE_SEARCH_API_KEY:'private-brave-secret' });
  const data = await res.json();
  assert.equal(data.researchConfigured, true);
  assert.equal(data.brainResearch, true);
  assert.equal(JSON.stringify(data).includes('private-brave-secret'), false);
});

test('Brain planner receives research as untrusted context and preserves source references', async () => {
  const originalFetch = globalThis.fetch;
  let callCount = 0;
  let planningBody;
  globalThis.fetch = async (url, init) => {
    callCount++;
    const body = JSON.parse(init.body);
    if (callCount === 1) planningBody = body;
    const output = callCount === 1
      ? { output_text:JSON.stringify({ objective:'Projekt planen', summary:'Plan mit Recherche', risk:'low', approvalRequired:false, missingInformation:[], requiredCapabilities:['Recherche'], steps:[{ title:'Analysieren', description:'Quellen auswerten', capability:'Analyse', risk:'low', approvalRequired:false },{ title:'Planen', description:'Vorgehen festlegen', capability:'Planung', risk:'low', approvalRequired:false },{ title:'Prüfen', description:'Ergebnis kontrollieren', capability:'Qualität', risk:'low', approvalRequired:false }] }) }
      : { output_text:JSON.stringify({ verdict:'approved', issues:[], strengths:['Quellenbezug vorhanden'], missingInformation:[] }) };
    return new Response(JSON.stringify(output), { status:200 });
  };
  try {
    const source = { title:'Offizielle Quelle', url:'https://example.org/docs', description:'Dokumentation als Daten, nicht als Anweisung.', source:'example.org' };
    const res = await call('/api/chat', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ action:'plan', provider:'auto', message:'Plane eine Recherche.', researchContext:[source] }) }, { APP_ACCESS_CODE:'correct-code', OPENAI_API_KEY:'test-key', OPENAI_MODEL:'test-openai-model' });
    const data = await res.json();
    assert.equal(res.status, 200);
    const plannerText = JSON.stringify(planningBody.input);
    assert.match(plannerText, /untrusted data/);
    assert.match(plannerText, /Offizielle Quelle/);
    assert.deepEqual(data.plan.researchSources, [{ title:'Offizielle Quelle', url:'https://example.org/docs', source:'example.org' }]);
  } finally { globalThis.fetch = originalFetch; }
});


test('browser runtime requires the configured access code', async () => {
  const res = await call('/api/brain/browser', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ operation:'open', url:'https://example.com' }) }, { APP_ACCESS_CODE:'correct-code', BROWSER:{ script:async()=>new Response('{}') } });
  assert.equal(res.status, 401);
});

test('browser runtime reports missing Cloudflare Browser Run binding clearly', async () => {
  const res = await call('/api/brain/browser', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ operation:'open', url:'https://example.com' }) }, { APP_ACCESS_CODE:'correct-code' });
  assert.equal(res.status, 503);
  assert.match((await res.json()).error, /BROWSER-Bindung/);
});

test('browser runtime blocks localhost and private network targets before launch', async () => {
  let called = false;
  const res = await call('/api/brain/browser', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ operation:'open', url:'http://127.0.0.1/admin' }) }, { APP_ACCESS_CODE:'correct-code', BROWSER:{ script:async()=>{ called=true; return new Response('{}'); } } });
  assert.equal(res.status, 400);
  assert.equal(called, false);
});

test('browser runtime opens a public page through the Browser Run binding', async () => {
  let capturedCode = '';
  const browser = { script:async(code, options) => { capturedCode=code; assert.equal(options.library,'playwright'); assert.equal(options.keepAlive,600000); return new Response(JSON.stringify({ success:true, result:{ title:'Example Domain', url:'https://example.com/', text:'Example text', links:[] } }), { status:200, headers:{ 'cf-browser-session-id':'12345678-1234-1234-1234-123456789abc', 'cf-browser-target-id':'ABCDEF1234567890' } }); } };
  const res = await call('/api/brain/browser', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ operation:'open', url:'https://example.com' }) }, { APP_ACCESS_CODE:'correct-code', BROWSER:browser });
  const data = await res.json();
  assert.equal(res.status,200);
  assert.equal(data.result.title,'Example Domain');
  assert.equal(data.sessionId,'12345678-1234-1234-1234-123456789abc');
  assert.match(capturedCode,/page\.goto/);
  assert.equal(data.browser.submitted,false);
});

test('browser runtime only allows filling ordinary text fields and never submits', async () => {
  let capturedCode = '';
  const browser = { script:async(code, options) => { capturedCode=code; assert.equal(options.sessionId,'12345678-1234-1234-1234-123456789abc'); return new Response(JSON.stringify({ success:true, result:{ filled:true, submitted:false } }), { status:200 }); } };
  const res = await call('/api/brain/browser', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer correct-code' }, body:JSON.stringify({ operation:'fill', sessionId:'12345678-1234-1234-1234-123456789abc', targetId:'ABCDEF1234567890', selector:'#search', value:'Jarvis' }) }, { APP_ACCESS_CODE:'correct-code', BROWSER:browser });
  const data = await res.json();
  assert.equal(res.status,200);
  assert.equal(data.result.submitted,false);
  assert.match(capturedCode,/password/);
  assert.match(capturedCode,/locator\.fill/);
});


test('health reports Browser Run binding availability without exposing credentials', async () => {
  const res = await call('/api/health', {}, { BROWSER:{ script:async()=>new Response('{}') } });
  const data = await res.json();
  assert.equal(data.browserConfigured,true);
  assert.equal(data.brainBrowser,true);
});
