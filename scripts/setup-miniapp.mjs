// Wire your bot to open the RubUP Mini App.
//
// Reads BOT_TOKEN and MINIAPP_URL from the environment — put them in .env.local
// (gitignored) and run:
//
//   node --env-file=.env.local scripts/setup-miniapp.mjs
//
// It sets the bot's menu button to open <MINIAPP_URL>/rubup as a Telegram WebApp.
// The token is used only to call the Telegram Bot API from here; it is never
// written to disk or committed.

const token = process.env.BOT_TOKEN;
const base = process.env.MINIAPP_URL;

if (!token || !base) {
  console.error("Missing env. Set BOT_TOKEN and MINIAPP_URL in .env.local.");
  console.error("Example:\n  BOT_TOKEN=123456:AA...\n  MINIAPP_URL=https://your-app.example.com");
  process.exit(1);
}
if (!/^https:\/\//.test(base)) {
  console.error("MINIAPP_URL must be an https:// origin (Telegram requires HTTPS).");
  process.exit(1);
}

const api = (method, body) =>
  fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).then((r) => r.json());

const appUrl = new URL("/rubup", base).toString();

const me = await api("getMe", {});
if (!me.ok) {
  console.error("Bot token rejected by Telegram:", me.description || me);
  process.exit(1);
}
console.log(`Bot: @${me.result.username} (id ${me.result.id})`);

const res = await api("setChatMenuButton", {
  menu_button: {
    type: "web_app",
    text: "Открыть RubUP",
    web_app: { url: appUrl },
  },
});

if (res.ok) {
  console.log(`OK — menu button opens: ${appUrl}`);
  console.log("Open a chat with the bot and tap the menu button to launch the Mini App.");
} else {
  console.error("setChatMenuButton failed:", res.description || res);
  process.exit(1);
}
