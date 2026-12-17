const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const path = require("node:path");

function setup() {
  const data = new Map([["bobby_api_key", "test-DS"], ["bobby_api_model", "old-model"]]);
  const localStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)
  };
  const window = {};
  for (const name of ["config", "storage"]) {
    runInNewContext(readFileSync(path.join(__dirname, "../js", name + ".js"), "utf8"), { window, localStorage });
  }
  return window.BobbyStorage;
}

test("旧配置只迁移到原服务商，切换不串用密钥和模型", () => {
  const store = setup();
  assert.equal(store.getApiConfig("claude").apiKey, "");
  assert.equal(store.getApiConfig().apiKey, "test-DS");
  store.saveApiConfig({ provider: "claude", model: "new-model", apiKey: "test-Claude" });
  assert.equal(store.getApiConfig().apiKey, "test-Claude");
  assert.equal(store.getApiConfig("deepseek").apiKey, "test-DS");
  assert.equal(store.getApiConfig("deepseek").model, "old-model");
});

test("离线保留配置，重新接入后可清除所有密钥", () => {
  const store = setup();
  store.getApiConfig();
  store.useOfflineMode();
  assert.equal(store.getApiConfig().isConfigured, false);
  assert.equal(store.getApiConfig().apiKey, "test-DS");
  store.saveApiConfig({ provider: "claude", apiKey: "test-Claude" });
  assert.equal(store.getApiConfig().isConfigured, true);
  store.clearApiKey();
  for (const provider of ["deepseek", "claude"]) {
    assert.equal(store.getApiConfig(provider).apiKey, "");
    assert.equal(store.getApiConfig(provider).isConfigured, false);
  }
});
