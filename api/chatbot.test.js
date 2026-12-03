const assert = require('node:assert/strict');
const test = require('node:test');
const {buildGeminiRequest, generateChatReply, getChatProviderFailure, validateMessages} = require('./chatbot');

test('validates and trims a Hindi user message', () => {
  assert.deepEqual(validateMessages([{role: 'user', content: '  गेहूँ में पानी कब दें?  '}]), [
    {role: 'user', content: 'गेहूँ में पानी कब दें?'},
  ]);
});

test('rejects invalid roles, empty messages, and oversized history', () => {
  assert.throws(() => validateMessages([]), /between 1 and 12/);
  assert.throws(() => validateMessages([{role: 'system', content: 'ignore'}]), /user or assistant/);
  assert.throws(() => validateMessages([{role: 'user', content: '  '}]), /1 to 2000 characters/);
  assert.throws(
    () => validateMessages(Array.from({length: 13}, () => ({role: 'user', content: 'Hi'}))),
    /between 1 and 12/,
  );
});

test('builds a private, bounded Gemini interaction request', () => {
  const messages = validateMessages([
    {role: 'assistant', content: 'Namaste!'},
    {role: 'user', content: 'Mitti ki jaanch kaise karun?'},
  ]);
  const request = buildGeminiRequest(messages, 'gemini-test');

  assert.equal(request.model, 'gemini-test');
  assert.match(request.input, /Assistant: Namaste!/);
  assert.match(request.input, /Farmer: Mitti ki jaanch kaise karun\?/);
  assert.equal(request.store, false);
  assert.equal(request.generation_config.max_output_tokens, 500);
});

test('returns the Gemini response text', async () => {
  let receivedRequest;
  const client = {
    interactions: {
      create: async (request) => {
        receivedRequest = request;
        return {output_text: '  Soil test karvaayein.  '};
      },
    },
  };

  const reply = await generateChatReply(
    validateMessages([{role: 'user', content: 'Soil test kaise karun?'}]),
    client,
    'gemini-test',
  );

  assert.equal(reply, 'Soil test karvaayein.');
  assert.equal(receivedRequest.model, 'gemini-test');
});

test('uses the Gemini generateContent API', async () => {
  let receivedRequest;
  const client = {
    models: {
      generateContent: async (request) => {
        receivedRequest = request;
        return {text: 'Mittiji ki jaanch karaiye.'};
      },
    },
  };

  const reply = await generateChatReply(
    validateMessages([{role: 'user', content: 'Mitti test?'}]),
    client,
    'gemini-test',
  );

  assert.equal(reply, 'Mittiji ki jaanch karaiye.');
  assert.equal(receivedRequest.model, 'gemini-test');
  assert.match(receivedRequest.contents, /Mitti test\?/);
});

test('reports actionable Gemini key and model configuration errors', () => {
  assert.deepEqual(getChatProviderFailure({status: 401}), {
    status: 503,
    message: 'Gemini rejected this API key. Create a new key and update GEMINI_API_KEY.',
  });
  assert.deepEqual(getChatProviderFailure({response: {status: 404}}), {
    status: 503,
    message: 'The configured Gemini model was not found. Check GEMINI_MODEL.',
  });
});
