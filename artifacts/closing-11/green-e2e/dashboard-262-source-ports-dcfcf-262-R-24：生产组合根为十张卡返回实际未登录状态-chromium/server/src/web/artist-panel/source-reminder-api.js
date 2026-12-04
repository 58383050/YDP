// seq 1：读取缺失来源的提醒状态，提交用户明确选择的暂缓。
async function reminderResult(response) {
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error ?? `HTTP ${response.status}`);
  return payload;
}

export const fetchSourceReminders = (artistId) =>
  fetch(`/api/notifications/source-reminders/${artistId}`).then(reminderResult);

export const snoozeSourceReminder = (artistId, platform) =>
  fetch('/api/notifications/snooze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ artistId, platform }),
  }).then(reminderResult);
