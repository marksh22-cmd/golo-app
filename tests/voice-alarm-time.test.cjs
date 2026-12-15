const test = require('node:test');
const assert = require('node:assert/strict');
const { parseVoiceAlarmTime } = require('../voice-alarm-time.js');

const cases = [
  ['يا جيرو ظبط لي المنبه الساعة 5:30 مساءً', { hour: 17, minute: 30, second: 0 }],
  ['يا جيرو ظبط لي المنبه الساعة 5 ونص مساءً', { hour: 17, minute: 30, second: 0 }],
  ['اضبط المنبه الساعة ٥:٣٠ مساءً', { hour: 17, minute: 30, second: 0 }],
  ['اضبط المنبه الساعة 12 صباحًا', { hour: 0, minute: 0, second: 0 }],
  ['اضبط المنبه الساعة 7:15 صباحًا', { hour: 7, minute: 15, second: 0 }]
];

for (const [phrase, expected] of cases) {
  test(`${phrase} -> ${String(expected.hour).padStart(2, '0')}:${String(expected.minute).padStart(2, '0')}`, () => {
    const after = new Date(2026, 0, 1, 10, 0, 0);
    const alarm = parseVoiceAlarmTime(phrase, after);
    assert.ok(alarm);
    assert.deepEqual(
      { hour: new Date(alarm.dueAt).getHours(), minute: new Date(alarm.dueAt).getMinutes(), second: alarm.second },
      expected
    );
  });
}
