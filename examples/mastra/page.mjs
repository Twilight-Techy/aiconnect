// Connects the visitor's wallet and renders the answer and the tool used.
import { AiConnect, McpToolSource } from '@tensorpass/aiconnect';
import { ask } from './chat.mjs';

const { document, FormData } = globalThis;
const siteKey = import.meta.env.VITE_TENSORPASS_SITE_KEY;
const aiconnect = new AiConnect({ ...(siteKey ? { siteKey } : {}), freeAnswers: false });
const source = new McpToolSource('/api/mcp', 'mastra-pickup');
const connect = document.querySelector('#connect');
const connection = document.querySelector('#connection');
const askButton = document.querySelector('#ask');
const answer = document.querySelector('#answer');
const used = document.querySelector('#tool');
let busy = false;

function render() {
  const { state } = aiconnect;
  connection.textContent = state.status === 'error' ? state.message : `Wallet: ${state.status}`;
  connect.disabled = state.status === 'connected' || state.status === 'connecting';
  askButton.disabled = busy || state.status !== 'connected';
}

aiconnect.subscribe(render);
render();
connect.addEventListener('click', () => void aiconnect.connect());
document.querySelector('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const question = new FormData(event.currentTarget).get('question')?.trim();
  if (!question || busy || aiconnect.state.status !== 'connected') {
    return;
  }
  busy = true;
  used.textContent = '';
  answer.textContent = 'Looking up the pickup hours…';
  render();

  try {
    answer.textContent = await ask({
      question,
      sdkOptions: aiconnect.sdkOptions,
      source,
      onToolUsed: (name) => { used.textContent = `Used tool: ${name}`; },
    }) || 'The model returned no text.';
  } catch (error) {
    answer.textContent = error instanceof Error ? error.message : 'Could not answer the question.';
  } finally {
    busy = false;
    render();
  }
});
