// ============================================================================
// Content script на домене мини-аппа. РЕЛЕ: кладёт в страницу ТОЛЬКО текущую
// ссылку и статус {url, expiresAt, status}. Секретов не передаёт.
// Сторона мини-аппа принимает ссылку лишь на хосты из allowlist (см.
// src/components/sites/rubup/linkProvider.ts), поэтому подмена сообщения не
// может увести на посторонний адрес.
// ============================================================================
(function () {
  function postToPage(link) {
    try {
      window.postMessage(
        {
          __rubup_ext: true,
          kind: "link",
          url: (link && link.url) || null,
          expiresAt: link && typeof link.expiresAt === "number" ? link.expiresAt : null,
          status: (link && link.status) || "unknown",
          ts: Date.now(),
        },
        window.location.origin,
      );
    } catch (e) {
      /* ignore */
    }
  }

  // Пуш из SW (по обновлению ссылки) → в страницу.
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === "ext:link-update") postToPage(msg.link);
  });

  // Страница просит текущую ссылку → спрашиваем SW → кладём обратно.
  window.addEventListener("message", (e) => {
    if (e.source !== window || e.origin !== window.location.origin) return;
    const d = e.data;
    if (!d || d.__rubup_ext_req !== true) return;
    try {
      chrome.runtime.sendMessage({ type: "miniapp:get-link" }, (resp) => {
        if (chrome.runtime.lastError) return;
        postToPage(resp && resp.link);
      });
    } catch (err) {
      /* ignore */
    }
  });

  // При загрузке — сразу отдаём текущую ссылку, если она есть.
  try {
    chrome.runtime.sendMessage({ type: "miniapp:get-link" }, (resp) => {
      if (chrome.runtime.lastError) return;
      if (resp && resp.link) postToPage(resp.link);
    });
  } catch (e) {
    /* ignore */
  }
})();
