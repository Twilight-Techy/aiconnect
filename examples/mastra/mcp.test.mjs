// Exercises the real Mastra endpoint and Vercel tool loop with a scripted model response.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import test from 'node:test';
import { McpToolSource } from '@tensorpass/aiconnect';
import { ask } from './chat.mjs';
import { serveTools } from './mcp.mjs';

function completion(message, finishReason) {
  return Response.json({
    id: 'test-completion',
    object: 'chat.completion',
    created: 0,
    model: 'test-model',
    choices: [{ index: 0, message: { role: 'assistant', ...message }, finish_reason: finishReason }],
    usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
  });
}

test('the model can ask Mastra for pickup hours and receive its result', async (t) => {
  const server = createServer((request, response) => {
    void serveTools(request, response, new URL(request.url, 'http://127.0.0.1'));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });

  const source = new McpToolSource(`http://127.0.0.1:${server.address().port}/api/mcp`, 'mastra-test');
  const used = [];
  let calls = 0;
  const answer = await ask({
    question: 'When is Riverside open?',
    source,
    onToolUsed: (name) => used.push(name),
    sdkOptions: {
      apiKey: 'test-only',
      fetch: async (url, init) => {
        assert.match(String(url), /\/chat\/completions$/);
        const body = JSON.parse(init.body);
        calls += 1;
        if (calls === 1) {
          assert.deepEqual(body.tools.map(({ function: definition }) => definition.name), ['get_pickup_hours']);
          return completion({
            content: null,
            tool_calls: [{
              id: 'pickup-call',
              type: 'function',
              function: { name: 'get_pickup_hours', arguments: JSON.stringify({ location: 'riverside' }) },
            }],
          }, 'tool_calls');
        }

        const result = body.messages.find((message) => message.role === 'tool');
        assert.equal(result.tool_call_id, 'pickup-call');
        assert.match(result.content, /10:00/);
        assert.match(result.content, /Africa\/Lagos/);
        return completion({ content: 'Riverside opens Saturday at 10:00 Lagos time.' }, 'stop');
      },
    },
  });
  assert.equal(calls, 2);
  assert.deepEqual(used, ['get_pickup_hours']);
  assert.equal(answer, 'Riverside opens Saturday at 10:00 Lagos time.');
});
