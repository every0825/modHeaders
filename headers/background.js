const RULE_ID = 1;

function buildRule(groups, globalEnabled) {
  if (!globalEnabled) return null;

  const enabledGroups = groups.filter(g => g.enabled && g.headers && g.headers.length > 0);
  if (enabledGroups.length === 0) return null;

  const operations = [];
  for (const group of enabledGroups) {
    for (const h of group.headers) {
      // 只添加启用的、且名称非空的请求头
      if (h.enabled !== false && h.name && h.name.trim() !== '') {
        operations.push({
          operation: "set",
          header: h.name.trim(),
          value: h.value || '' // 值可以为空
        });
      }
    }
  }

  if (operations.length === 0) return null;

  return {
    id: RULE_ID,
    priority: 1,
    action: {
      type: "modifyHeaders",
      requestHeaders: operations
    },
    condition: {
      urlFilter: "*",
      resourceTypes: [
        "main_frame", "sub_frame", "stylesheet", "script", "image",
        "font", "object", "xmlhttprequest", "ping", "csp_report",
        "media", "websocket", "webtransport", "webbundle", "other"
      ]
    }
  };
}

async function updateRules() {
  const { groups = [], globalEnabled = true } = await chrome.storage.local.get(["groups", "globalEnabled"]);
  const rule = buildRule(groups, globalEnabled);

  if (rule) {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [RULE_ID],
      addRules: [rule]
    });
  } else {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [RULE_ID]
    });
  }
}

chrome.runtime.onInstalled.addListener(updateRules);
chrome.runtime.onStartup.addListener(updateRules);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes.groups || changes.globalEnabled)) {
    updateRules();
  }
});