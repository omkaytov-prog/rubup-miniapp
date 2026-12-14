// Point the bot's menu button at the Mini App URL.
// Usage: node --env-file=.env.local scripts/set-telegram-menu.mjs https://<host> ["Button text"]
const token = process.env.TELEGRAM_BOT_TOKEN;
const url = process.argv[2];
const text = process.argv[3] ?? "Открыть";
if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set (.env.local)");
if (!url?.startsWith("https://")) throw new Error("Pass the https:// URL of the app");

const call = async (method, body) => {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const json = await res.json();
  if (!json.ok) throw new Error(`${method}: ${json.description}`);
  return json.result;
};

const me = await call("getMe");
await call("setChatMenuButton", { menu_button: { type: "web_app", text, web_app: { url } } });
const button = await call("getChatMenuButton");
console.log(`@${me.username}: menu button "${button.text}" -> ${button.web_app?.url}`);
