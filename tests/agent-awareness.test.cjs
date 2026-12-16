const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
const helperStart = html.indexOf('const CONTEXTUAL_CHECKIN_MIN_MS =');
const askStart = html.indexOf('async function askAI(userText) {');
const askEnd = html.indexOf('\n// ================= النطق =================', askStart);

if (helperStart < 0 || askStart < 0 || askEnd < 0) {
  throw new Error('Could not locate Golo awareness functions in index.html');
}

function createHarness() {
  const timers = [];
  const spoken = [];
  const commands = [];
  let response = '';
  let sentMessages;

  const context = {
    state: {
      lang: 'en',
      apiKey: 'configured',
      isConnected: false,
      alwaysLiveCamera: false,
      visionMemory: [{ time: 'today', text: 'Saw a red bicycle.' }],
      savedMemories: [{ title: 'Preference', text: 'Likes tea.', keywords: ['tea'] }],
      awarenessSummaries: [{ text: 'Talked about a bicycle.' }],
      awarenessEvents: [],
      reminders: [{ message: 'Take medicine', dueAt: Date.now() + 60_000 }],
      alarms: [],
      cameraStream: null,
      creatorReferenceImage: '',
      batteryPercent: null,
      distanceCm: null,
      mood: 'idle',
      expression: 'idle',
      lastCommand: '',
      lastCommandAt: 0,
      commandedMotion: 'unknown',
      lastAddressedInput: '',
      lastAddressedAt: 0,
      chatHistory: [],
      angerLocked: false,
      proactiveCheckInTimer: null,
      proactiveCheckInPending: false,
      lastProactiveCheckInAt: 0,
      wantListening: true,
      speaking: false,
      isListening: true
    },
    Date,
    navigator: { mediaDevices: {} },
    document: { hidden: false },
    recognition: {},
    setTimeout(callback, delay) {
      const timer = { callback, delay };
      timers.push(timer);
      return timer;
    },
    clearTimeout() {},
    setExpression() {},
    showExpr() {},
    sendRobotCommand(command) { commands.push(command); },
    speakReply(text) { spoken.push(text); },
    detectEmotion() { return 'idle'; },
    norm(text) { return text.toLowerCase(); },
    recordAwarenessEvent() {},
    appendLog() {},
    $() { return { textContent: '' }; },
    i18n: {
      en: { thinking: 'Thinking', notConnected: 'Not connected' },
      ar: { thinking: 'يفكر', notConnected: 'غير متصل' }
    },
    MAX_CHAT_HISTORY: 16,
    async callGroq(messages) {
      sentMessages = messages;
      return response;
    }
  };

  vm.createContext(context);
  context.trimHistory = vm.runInContext(
    '(max) => { state.chatHistory = state.chatHistory.slice(-max); }',
    context
  );
  vm.runInContext(
    `${html.slice(helperStart, askStart)}\n${html.slice(askStart, askEnd)}`,
    context
  );

  return {
    context,
    timers,
    spoken,
    commands,
    sentMessages: () => sentMessages,
    setResponse(value) { response = value; }
  };
}

test('AI receives local memories and schedules a contextual follow-up', async () => {
  const harness = createHarness();
  harness.setResponse('I am here to help. [CHECKIN:120:How did the bicycle ride go?]');

  await harness.context.askAI('I am going for a bike ride.');

  const prompt = harness.sentMessages()[0].content;
  assert.match(prompt, /batteryPercent.*unknown/s);
  assert.match(prompt, /distanceCm.*unknown/s);
  assert.match(prompt, /Saw a red bicycle/);
  assert.match(prompt, /Likes tea/);
  assert.match(prompt, /Take medicine/);
  assert.equal(harness.timers[0].delay, 120_000);

  harness.timers[0].callback();
  assert.equal(harness.context.state.proactiveCheckInPending, true);
  assert.equal(harness.spoken.at(-1), 'How did the bicycle ride go?');
});

test('unrequested movement is blocked and silent replies stay silent', async () => {
  const harness = createHarness();
  harness.setResponse('I will move forward now. [CMD:FORWARD]');

  await harness.context.askAI('What do you think?');

  assert.equal(harness.commands.length, 0);
  assert.match(harness.spoken.at(-1), /will not move on my own/);

  harness.setResponse('[SILENT]');
  const spokenCount = harness.spoken.length;
  await harness.context.askAI('...');
  assert.equal(harness.spoken.length, spokenCount);
});

test('explicit movement still requires an active Bluetooth connection', async () => {
  const harness = createHarness();
  harness.setResponse('Moving right. [CMD:RIGHT]');

  await harness.context.askAI('Move right.');

  assert.equal(harness.commands.length, 0);
  assert.equal(harness.spoken.at(-1), 'Not connected');

  harness.context.state.isConnected = true;
  await harness.context.askAI('Move right.');
  assert.deepEqual(harness.commands, ['CMD:RIGHT']);
});
