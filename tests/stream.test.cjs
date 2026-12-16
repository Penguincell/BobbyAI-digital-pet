const { test } = require("node:test");
const assert = require("node:assert/strict");

global.window = {
  BobbyConfig: { SYSTEM_PROMPT_BASE: "测试", API_PROVIDERS: { claude: {} } },
  BobbyStorage: { buildStateSummaryText: () => "正常" }
};
require("../js/chat/api.js");

function simulate(t, provider, data, onChunk) {
  // 逐字节发送，覆盖中文字符和 JSON 跨网络分块的情况。
  const bytes = new TextEncoder().encode(data);
  t.mock.method(global, "fetch", async () => new Response(new ReadableStream({
    start(controller) {
      for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    }
  })));
  return window.BobbyChatEngine.streamOnlineReply({
    apiConfig: { provider }, history: [], userText: "你好", onChunk
  });
}

test("DeepSeek 读取没有末尾换行的最后一段正文", async (t) => {
  const chunks = [];
  const result = await simulate(t, "deepseek", [
    'data: {"choices":[{"delta":{"content":"上"}}]}',
    'data: {"choices":[{"delta":{"content":"课"}}]}'
  ].join("\r\n\r\n"), text => chunks.push(text));
  assert.deepEqual(chunks, ["上", "课"]);
  assert.equal(result.fullText, "上课");
});

test("Claude 读取最后一条用量事件", async (t) => {
  const result = await simulate(t, "claude", [
    'event: message_start',
    'data: {"type":"message_start","message":{"usage":{"input_tokens":5}}}',
    'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"你好"}}',
    'data: {"type":"message_delta","usage":{"output_tokens":2}}'
  ].join("\n\n"));
  assert.equal(result.fullText, "你好");
  assert.equal(result.usage.totalTokens, 7);
});

test("服务端报错时不把半截回复当作成功", async (t) => {
  await assert.rejects(simulate(t, "deepseek",
    'data: {"choices":[{"delta":{"content":"上"}}]}\n\ndata: {"error":{"message":"请求失败"}}\n\n'
  ), /请求失败/);
});
