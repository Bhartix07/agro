const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 2000;

const SYSTEM_INSTRUCTION = [
  "You are Agrogen's agricultural support assistant.",
  'Reply in the same language as the latest user message, including Hindi or Hinglish.',
  'Give concise, practical farming guidance and ask a clarifying question when needed.',
  'Do not invent local weather, market prices, or product labels.',
  'For pesticide or fertilizer use, tell users to follow the product label and consult a local agricultural extension officer; do not guess dosages.',
];

function validateMessages(value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_MESSAGES) {
    throw new Error(`Send between 1 and ${MAX_MESSAGES} messages.`);
  }

  const messages = value.map((message) => {
    if (!message || !['user', 'assistant'].includes(message.role)) {
      throw new Error('Each message must have a user or assistant role.');
    }

    if (typeof message.content !== 'string') {
      throw new Error('Each message must contain text.');
    }

    const content = message.content.trim();
    if (content.length === 0 || content.length > MAX_MESSAGE_LENGTH) {
      throw new Error(`Messages must contain 1 to ${MAX_MESSAGE_LENGTH} characters.`);
    }

    return {role: message.role, content};
  });

  if (messages[messages.length - 1].role !== 'user') {
    throw new Error('The latest message must be from the user.');
  }

  return messages;
}

function buildGeminiRequest(messages, model) {
  const transcript = messages
    .map(({role, content}) => `${role === 'assistant' ? 'Assistant' : 'Farmer'}: ${content}`)
    .join('\n\n');

  return {
    model,
    input: transcript,
    system_instruction: SYSTEM_INSTRUCTION.join(' '),
    generation_config: {max_output_tokens: 500},
    store: false,
  };
}

function getChatProviderFailure(error) {
  const status = Number(error?.status || error?.response?.status);

  if (error?.code === 'ETIMEDOUT') {
    return {status: 503, message: 'AI is taking too long to respond. Please try again.'};
  }
  if (status === 429) {
    return {status: 503, message: 'AI is temporarily busy. Please try again shortly.'};
  }
  if (status === 401 || status === 403) {
    return {status: 503, message: 'Gemini rejected this API key. Create a new key and update GEMINI_API_KEY.'};
  }
  if (status === 404) {
    return {status: 503, message: 'The configured Gemini model was not found. Check GEMINI_MODEL.'};
  }

  return {status: 502, message: 'AI could not respond right now. Please try again.'};
}

async function generateChatReply(messages, client, model) {
  let timeout;
  const timeoutError = new Promise((_, reject) => {
    timeout = setTimeout(() => {
      const error = new Error('Gemini request timed out');
      error.code = 'ETIMEDOUT';
      reject(error);
    }, 25000);
  });

  let response;
  try {
    const request = buildGeminiRequest(messages, model);
    if (client.models?.generateContent) {
      response = await Promise.race([
        client.models.generateContent({
          model,
          contents: request.input,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION.join(' '),
            maxOutputTokens: 500,
          },
        }),
        timeoutError,
      ]);
    } else if (client.interactions?.create) {
      response = await Promise.race([
        client.interactions.create(request),
        timeoutError,
      ]);
    } else {
      throw new Error('Gemini client does not support chat generation.');
    }
  } finally {
    clearTimeout(timeout);
  }

  const reply = (response.text || response.output_text || '').trim();

  if (!reply) {
    throw new Error('Gemini returned an empty response.');
  }

  return reply;
}

module.exports = {buildGeminiRequest, generateChatReply, getChatProviderFailure, validateMessages};
