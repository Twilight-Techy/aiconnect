// Runs the model loop in the page and sends tool calls to the site's MCP endpoint.
import { createOpenAI } from '@ai-sdk/openai';
import { isToolError } from '@tensorpass/aiconnect';
import { generateText, jsonSchema, stepCountIs, tool } from 'ai';

export async function ask({ question, sdkOptions, source, onToolUsed }) {
  const openai = createOpenAI({ apiKey: sdkOptions.apiKey, fetch: sdkOptions.fetch });
  const catalog = await source.listTools();
  const tools = Object.fromEntries(catalog.map(({ name, description, inputSchema }) => [name, tool({
    description,
    inputSchema: jsonSchema(inputSchema),
    execute: async (args) => {
      const result = await source.callTool(name, args);
      if (typeof result !== 'string' || !isToolError(result)) {
        onToolUsed(name);
      }
      return result;
    },
  })]));

  const result = await generateText({
    model: openai.chat('gpt-6-luna'),
    system: 'You answer questions about fictional pickup desks. Always look up hours using the tool.',
    prompt: question,
    tools,
    stopWhen: stepCountIs(3),
    maxRetries: 0,
  });
  return result.text;
}
