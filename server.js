// Super Tela IPTV — página de teste de 6 horas
// App Node.js sem dependências externas (só módulos internos + fetch).
// A chave da API fica SOMENTE no servidor (variáveis de ambiente).
// Nunca coloque a chave neste arquivo nem na página.

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const PORT = Number(process.env.PORT) || 3000;

// Configuração do painel (vem das variáveis de ambiente da hospedagem)
const PANEL_BASE_URL = (process.env.PANEL_BASE_URL || "").replace(/\/+$/, "");
const PANEL_USERNAME = process.env.PANEL_USERNAME || "";
const PANEL_API_KEY = process.env.PANEL_API_KEY || "";

// Pacotes (bouquets) do teste: 25 = Completo + Adultos, 31 = For Man (LGBTQIA+)
const BOUQUETS = ["25", "31"];
const TRIAL_HOURS = 6;
const APP_NAME = "RX Purple";
const APP_ACCESS_CODE = "1085";

// Limites contra abuso (memória do servidor; zera quando o servidor reinicia)
const MAX_PER_PHONE_PER_DAY = 1;
const MAX_PER_IP_PER_DAY = 5;
const trialsByPhone = new Map(); // telefone -> { day, count }
const trialsByIp = new Map(); // ip -> { day, count }
const credentialsByPhone = new Map(); // telefone -> { day, nome, username, password }

function today() {
  return new Date().toISOString().slice(0, 10);
}

function checkAndCount(map, key, max) {
  const day = today();
  const entry = map.get(key);
  if (!entry || entry.day !== day) {
    map.set(key, { day, count: 1 });
    return true;
  }
  if (entry.count >= max) return false;
  entry.count += 1;
  return true;
}

function peekCount(map, key) {
  const entry = map.get(key);
  if (!entry || entry.day !== today()) return 0;
  return entry.count;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function randomDigits(length) {
  let out = "";
  while (out.length < length) {
    out += String(crypto.randomInt(0, 10));
  }
  return out;
}

function generateUsername() {
  // Ex.: teste482913 (entre 6 e 255 caracteres, como o painel pede)
  return "teste" + randomDigits(6);
}

function generatePassword() {
  // Senha forte e fácil de digitar: letras, números e um símbolo
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz";
  let pwd = "";
  for (let i = 0; i < 8; i++) {
    pwd += letters[crypto.randomInt(0, letters.length)];
  }
  return pwd + "-" + randomDigits(4);
}

async function fetchWithTimeout(url, options, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function panelLogin() {
  const body = new URLSearchParams({
    username: PANEL_USERNAME,
    api_key: PANEL_API_KEY,
  });
  const res = await fetchWithTimeout(`${PANEL_BASE_URL}/api/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  const data = await res.json().catch(() => null);
  // A resposta pode vir em inglês (result/data) ou português (resultado/dados)
  const token =
    data?.data?.token || data?.dados?.token || data?.token || null;
  const ok =
    data?.result === "success" || data?.resultado === "sucesso" || Boolean(token);
  if (!res.ok || !ok || !token) {
    throw new Error("login_failed");
  }
  return token;
}

async function panelCreateTrial(token, { username, password, notes }) {
  const body = new URLSearchParams();
  body.set("create_custom_test", "1");
  body.set("username", username);
  body.set("password", password);
  body.set("reseller_notes", notes);
  for (const bouquet of BOUQUETS) {
    body.append("bouquets[]", bouquet);
  }
  const res = await fetchWithTimeout(`${PANEL_BASE_URL}/test/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Bearer ${token}`,
    },
    body: body.toString(),
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}


function findCredential(data, keys) {
  if (!data || typeof data !== "object") return null;
  for (const key of keys) {
    if (typeof data[key] === "string" && data[key]) return data[key];
    if (typeof data[key] === "number") return String(data[key]);
  }
  for (const value of Object.values(data)) {
    if (value && typeof value === "object") {
      const found = findCredential(value, keys);
      if (found) return found;
    }
  }
  return null;
}


async function panelGetClient(token, id) {
  const url = `${PANEL_BASE_URL}/clients/api/?get_clients&format=json&id=${encodeURIComponent(id)}`;
  const res = await fetchWithTimeout(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json().catch(() => null);
}

async function resolveCredentials(token, data, fallbackUser, fallbackPass) {
  let user = findCredential(data, ["username", "user_name", "usuario", "login"]);
  let pass = findCredential(data, ["password", "senha", "pass"]);
  const id = findCredential(data, ["client_id", "id"]);
  if ((!user || !pass) && id) {
    try {
      const client = await panelGetClient(token, id);
      user = user || findCredential(client, ["username", "user_name", "usuario", "login"]);
      pass = pass || findCredential(client, ["password", "senha", "pass"]);
    } catch {}
  }
  return { username: user || fallbackUser, password: pass || fallbackPass };
}

function pageShell(title, innerHtml) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
    background: linear-gradient(160deg, #000000 0%, #1a0505 55%, #5a0a0a 100%);
    color: #fff; padding: 20px;
  }
  .card {
    width: 100%; max-width: 420px; background: rgba(0,0,0,.45);
    border: 1px solid rgba(255,255,255,.18); border-radius: 18px; padding: 28px 24px;
    box-shadow: 0 18px 50px rgba(0,0,0,.5);
  }
  h1 { margin: 0 0 6px; font-size: 28px; text-align: center; }
  h1 .tela { color: #ff2a2a; }
  p.sub { margin: 0 0 22px; text-align: center; color: #f3d9d9; font-size: 15px; line-height: 1.45; }
  label { display: block; margin: 16px 0 6px; font-size: 14px; font-weight: 600; }
  input {
    width: 100%; padding: 13px 14px; border-radius: 10px; border: 1px solid rgba(255,255,255,.3);
    background: rgba(255,255,255,.08); color: #fff; font-size: 16px;
  }
  input::placeholder { color: rgba(255,255,255,.55); }
  button {
    width: 100%; margin-top: 24px; padding: 15px; border: 0; border-radius: 12px;
    background: #e01e1e; color: #fff; font-size: 17px; font-weight: 700; cursor: pointer;
  }
  button:hover { background: #f02a2a; }
  .aviso { margin-top: 16px; font-size: 13px; text-align: center; color: #e8caca; line-height: 1.5; }
  .erro {
    background: rgba(224,30,30,.18); border: 1px solid rgba(255,120,120,.6);
    border-radius: 10px; padding: 12px 14px; font-size: 15px; line-height: 1.5; text-align: center;
  }
  .dados {
    background: rgba(255,255,255,.08); border: 1px dashed rgba(255,207,77,.7);
    border-radius: 12px; padding: 16px; margin-top: 18px; font-size: 17px; line-height: 1.9;
    word-break: break-all;
  }
  .dados b { color: #ff2a2a; }
  .ok { text-align: center; font-size: 40px; margin-bottom: 4px; }
  .copiar { width: auto; margin: 4px 0 10px 8px; padding: 7px 12px; font-size: 14px; border-radius: 8px; }
  .logo { display: block; width: 190px; max-width: 75%; margin: 0 auto 14px; border-radius: 14px; background: #fff; padding: 6px; }
</style>
</head>
<body>
  <main class="card">${innerHtml}</main>
</body>
</html>`;
}

function formPage(errorMessage = "") {
  return pageShell(
    "Super Tela IPTV — Teste grátis de 6 horas",
    `
    <img class="logo" src="/logo.jpg" alt="Super Tela IPTV">
    <p class="sub">Preencha abaixo e receba na hora seu teste grátis de <b>6 horas</b>, com canais, filmes e séries.</p>
    ${errorMessage ? `<div class="erro">${escapeHtml(errorMessage)}</div>` : ""}
    <form method="POST" action="/criar-teste" autocomplete="on">
      <label for="nome">Seu nome</label>
      <input id="nome" name="nome" type="text" placeholder="Ex.: Maria Silva" maxlength="80" required>
      <label for="telefone">Seu WhatsApp (com DDD)</label>
      <input id="telefone" name="telefone" type="tel" inputmode="tel" placeholder="Ex.: (99) 99999-9999" maxlength="20" required>
      <button type="submit">Criar meu teste de 6 horas</button>
    </form>
    <p class="aviso">Um teste grátis por pessoa.<br>Planos: <b>R$ 35,00/mês</b> · <b>R$ 80,00/trimestre</b> · <b>R$ 240,00/ano</b>.</p>
    `
  );
}

function successPage({ nome, username, password }) {
  return pageShell(
    "Seu teste foi criado! — Super Tela IPTV",
    `
    <img class="logo" src="/logo.jpg" alt="Super Tela IPTV">
    <div class="ok">✅</div>
    <h1>Teste criado, ${escapeHtml(nome.split(" ")[0])}!</h1>
    <p class="sub">Seu teste de <b>${TRIAL_HOURS} horas</b> já está ativo. Baixe o aplicativo <b>${APP_NAME}</b> na sua TV e coloque estes dados, nesta ordem:</p>
    <div class="dados">
      1) Código de acesso: <b id="codigo">${APP_ACCESS_CODE}</b>
      <button type="button" class="copiar" onclick="navigator.clipboard.writeText(document.getElementById('codigo').textContent);this.textContent='Copiado!'">Copiar código</button><br>
      2) Usuário: <b id="usuario">${escapeHtml(username)}</b>
      <button type="button" class="copiar" onclick="navigator.clipboard.writeText(document.getElementById('usuario').textContent);this.textContent='Copiado!'">Copiar usuário</button><br>
      3) Senha: <b id="senha">${escapeHtml(password)}</b>
      <button type="button" class="copiar" onclick="navigator.clipboard.writeText(document.getElementById('senha').textContent);this.textContent='Copiado!'">Copiar senha</button>
    </div>
    <p class="aviso">Tire um print desta tela para não perder os dados. Se sair sem querer, volte aqui e preencha de novo com o mesmo WhatsApp que mostramos os mesmos dados.<br>
    Gostou? Chame no WhatsApp e assine: R$ 35,00/mês, R$ 80,00/trimestre ou R$ 240,00/ano.</p>
    `
  );
}

function sendHtml(res, status, html) {
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
  });
  res.end(html);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 16 * 1024) {
        reject(new Error("body_too_large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket.remoteAddress || "desconhecido";
}

async function handleCreateTrial(req, res) {
  let params;
  try {
    params = new URLSearchParams(await readBody(req));
  } catch {
    return sendHtml(res, 400, formPage("Não consegui ler o formulário. Tente de novo."));
  }

  const nome = (params.get("nome") || "").trim().slice(0, 80);
  const telefoneRaw = (params.get("telefone") || "").trim();
  const telefone = telefoneRaw.replace(/\D/g, "");

  if (nome.length < 2) {
    return sendHtml(res, 400, formPage("Por favor, escreva seu nome."));
  }
  if (telefone.length < 10 || telefone.length > 13) {
    return sendHtml(
      res,
      400,
      formPage("Confira o WhatsApp: precisa ter DDD e número, ex.: (99) 99999-9999.")
    );
  }

  if (!PANEL_BASE_URL || !PANEL_USERNAME || !PANEL_API_KEY) {
    console.error("Faltam variáveis de ambiente do painel (PANEL_BASE_URL, PANEL_USERNAME, PANEL_API_KEY).");
    return sendHtml(
      res,
      500,
      formPage("O teste está temporariamente indisponível. Chame a gente no WhatsApp que criamos para você.")
    );
  }

  const ip = clientIp(req);
  const saved = credentialsByPhone.get(telefone);
  if (saved && saved.day === today()) {
    return sendHtml(res, 200, successPage(saved));
  }
  if (saved) {
    return sendHtml(res, 429, formPage("Você já usou seu teste grátis com este WhatsApp. Para continuar assistindo, chame a gente no WhatsApp e assine um plano: R$ 35,00/mês, R$ 80,00/trimestre ou R$ 240,00/ano."));
  }
  if (peekCount(trialsByPhone, telefone) >= MAX_PER_PHONE_PER_DAY) {
    return sendHtml(
      res,
      429,
      formPage("Você já criou um teste hoje com este WhatsApp. Amanhã pode criar outro, ou chame no WhatsApp para assinar o plano completo.")
    );
  }
  if (peekCount(trialsByIp, ip) >= MAX_PER_IP_PER_DAY) {
    return sendHtml(
      res,
      429,
      formPage("Muitos testes criados nesta conexão hoje. Tente amanhã ou chame a gente no WhatsApp.")
    );
  }

  const username = generateUsername();
  const password = generatePassword();
  const notes = `Teste site - ${nome} - WhatsApp ${telefoneRaw}`;

  try {
    const token = await panelLogin();
    let { data } = await panelCreateTrial(token, { username, password, notes });

    // Se o usuário gerado já existir, tenta uma vez com outro nome
    const failed = data?.result === "failed" || data?.resultado === "falhou";
    if (failed && /usu|user|login/i.test(String(data?.message || data?.mensagem || ""))) {
      const retryUsername = generateUsername();
      ({ data } = await panelCreateTrial(token, {
        username: retryUsername,
        password,
        notes,
      }));
      if (data?.result === "success" || data?.resultado === "sucesso") {
        checkAndCount(trialsByPhone, telefone, MAX_PER_PHONE_PER_DAY);
        checkAndCount(trialsByIp, ip, MAX_PER_IP_PER_DAY);
        const { username: shownUser, password: shownPass } = await resolveCredentials(token, data, retryUsername, password);
        credentialsByPhone.set(telefone, { day: today(), nome, username: shownUser, password: shownPass });
        return sendHtml(res, 200, successPage({ nome, username: shownUser, password: shownPass }));
      }
    }

    if (data?.result === "success" || data?.resultado === "sucesso") {
      checkAndCount(trialsByPhone, telefone, MAX_PER_PHONE_PER_DAY);
      checkAndCount(trialsByIp, ip, MAX_PER_IP_PER_DAY);
      const { username: shownUser, password: shownPass } = await resolveCredentials(token, data, username, password);
      credentialsByPhone.set(telefone, { day: today(), nome, username: shownUser, password: shownPass });
      return sendHtml(res, 200, successPage({ nome, username: shownUser, password: shownPass }));
    }

    console.error("Painel recusou o teste:", JSON.stringify(data));
    return sendHtml(
      res,
      502,
      formPage("Não consegui criar seu teste agora. Espere um minutinho e tente de novo, ou chame a gente no WhatsApp.")
    );
  } catch (err) {
    console.error("Erro ao falar com o painel:", err.message);
    return sendHtml(
      res,
      502,
      formPage("Não consegui criar seu teste agora. Espere um minutinho e tente de novo, ou chame a gente no WhatsApp.")
    );
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (req.method === "GET" && url.pathname === "/") {
      return sendHtml(res, 200, formPage());
    }
    if (req.method === "GET" && url.pathname === "/logo.jpg") {
      const logo = fs.readFileSync(path.join(__dirname, "logo.jpg"));
      res.writeHead(200, { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" });
      return res.end(logo);
    }
    if (req.method === "GET" && url.pathname === "/healthz") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true }));
    }
    if (req.method === "POST" && url.pathname === "/criar-teste") {
      return await handleCreateTrial(req, res);
    }
    return sendHtml(res, 404, formPage("Página não encontrada."));
  } catch (err) {
    console.error("Erro inesperado:", err);
    return sendHtml(res, 500, formPage("Algo deu errado. Tente de novo em instantes."));
  }
});

server.listen(PORT, () => {
  console.log(`Super Tela teste rodando na porta ${PORT}`);
  if (!PANEL_BASE_URL || !PANEL_USERNAME || !PANEL_API_KEY) {
    console.warn("ATENÇÃO: faltam variáveis PANEL_BASE_URL, PANEL_USERNAME ou PANEL_API_KEY.");
  }
});
