(function (root) {
  function parseAlarmClockTime(input) {
    const text = String(input)
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/[٠-٩۰-۹]/g, digit => String('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(digit) % 10));
    const prefix = /(?:ال)?ساعه?\s*/;
    const patterns = [
      new RegExp(prefix.source + '(\\d{1,2})\\s*:\\s*(\\d{1,2})(?:\\s*:\\s*(\\d{1,2}))?'),
      new RegExp(prefix.source + '(\\d{1,2})\\s+و\\s*(نص|نصف|ربع)'),
      new RegExp(prefix.source + '(\\d{1,2})\\s+و\\s*(\\d{1,2})'),
      new RegExp(prefix.source + '(\\d{1,2})\\s+(نص|نصف|ربع)'),
      new RegExp(prefix.source + '(\\d{1,2})\\b')
    ];
    let match = null;
    let minute = 0;
    let second = 0;

    for (const pattern of patterns) {
      match = text.match(pattern);
      if (!match) continue;
      if (pattern === patterns[0]) {
        minute = Number(match[2] || 0);
        second = Number(match[3] || 0);
      } else if (/(نص|نصف|ربع)/.test(match[2] || match[1])) {
        const fraction = match[2] || match[1];
        minute = fraction === 'ربع' ? 15 : 30;
      } else if (match[2]) {
        minute = Number(match[2]);
      }
      break;
    }

    if (!match) return null;
    let hour = Number(match[1]);
    const hasPeriod = /(صباح|صبح|am|مساء|ليل|pm)/.test(text);
    if (hour < 0 || hour > (hasPeriod ? 12 : 23) || minute > 59 || second > 59) return null;
    if (/(مساء|ليل|pm)/.test(text) && hour >= 1 && hour <= 11) hour += 12;
    if (/(صباح|صبح|am)/.test(text) && hour === 12) hour = 0;
    return { hour, minute, second };
  }

  function parseVoiceAlarmTime(input, after = new Date()) {
    const text = String(input).toLowerCase();
    if (!/(ظبط|اضبط|شغل|تفعيل|انشئ|نبهني|منبه|alarm)/.test(text)) return null;
    const clock = parseAlarmClockTime(input);
    if (!clock) return null;
    const due = new Date(after);
    due.setHours(clock.hour, clock.minute, clock.second, 0);
    if (due <= after) due.setDate(due.getDate() + 1);
    return { ...clock, dueAt: due.getTime() };
  }

  root.parseAlarmClockTime = parseAlarmClockTime;
  root.parseVoiceAlarmTime = parseVoiceAlarmTime;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseAlarmClockTime, parseVoiceAlarmTime };
  }
})(globalThis);
