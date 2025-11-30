// LINE Channel Access Token and Group ID
const CHANNEL_ACCESS_TOKEN = 'YOZ7UftinQaO3OyBDaloYu4cXzhYtLzmqBzAGNvCIJRg7h+DoqsX0n6OXdfOFZ9vI7/+VIOKgdWLHJ6yBmeAi6kPqz4+FZ3vpHQTBEAQSHA81c9tQLH/8oP8UUyRpnHxvmJ0QlaAjZWiraJeO38tBgdB04t89/1O/w1cDnyilFU=';
const GROUP_ID = 'C5a5b36e27a78ed6cfbb74839a8a9d04e';

// Spreadsheet ID (Replace with your actual Spreadsheet ID)
// You can find this in the URL of your spreadsheet: https://docs.google.com/spreadsheets/d/YOUR_SPREADSHEET_ID/edit
const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID'; 

function doPost(e) {
  const json = JSON.parse(e.postData.contents);
  const type = json.type;
  const data = json.data;
  
  let result = {};
  
  try {
    if (type === 'clockIn') {
      result = handleClockIn(data);
    } else if (type === 'clockOut') {
      result = handleClockOut(data);
    } else if (type === 'taskReport') {
      result = handleTaskReport(data);
    } else {
      result = { status: 'error', message: 'Invalid type' };
    }
  } catch (err) {
    result = { status: 'error', message: err.toString() };
  }
  
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function handleClockIn(data) {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('打刻記録');
  const timestamp = new Date();
  
  // Append to Spreadsheet
  sheet.appendRow([
    timestamp,
    data.traineeId,
    data.name,
    formatTime(timestamp), // Clock In Time
    '', // Clock Out Time
    ''  // Duration
  ]);
  
  // Send LINE Notification
  const message = `【出勤】\n${data.name}さんが出勤しました。\n時刻: ${formatTime(timestamp)}`;
  sendLineMessage(message);
  
  return { status: 'success', message: 'Clock in recorded' };
}

function handleClockOut(data) {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('打刻記録');
  const timestamp = new Date();
  const lastRow = sheet.getLastRow();
  const dataRange = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
  
  // Find the last clock-in record for this user that doesn't have a clock-out time
  let rowIndex = -1;
  for (let i = dataRange.length - 1; i >= 0; i--) {
    if (dataRange[i][1] == data.traineeId && dataRange[i][4] === '') {
      rowIndex = i + 2; // +2 because of header and 0-based index
      break;
    }
  }
  
  if (rowIndex === -1) {
    return { status: 'error', message: 'No active clock-in found' };
  }
  
  const clockInTime = new Date(dataRange[rowIndex - 2][0]);
  const durationMs = timestamp - clockInTime;
  const durationHours = Math.floor(durationMs / (1000 * 60 * 60));
  const durationMinutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
  const durationStr = `${durationHours}時間${durationMinutes}分`;
  
  // Update Spreadsheet
  sheet.getRange(rowIndex, 5).setValue(formatTime(timestamp)); // Clock Out Time
  sheet.getRange(rowIndex, 6).setValue(durationStr); // Duration
  
  // Send LINE Notification
  const message = `【退勤】\n${data.name}さんが退勤しました。\n時刻: ${formatTime(timestamp)}\n勤務時間: ${durationStr}`;
  sendLineMessage(message);
  
  return { status: 'success', message: 'Clock out recorded' };
}

function handleTaskReport(data) {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('課題完了記録');
  const timestamp = new Date();
  
  // Append to Spreadsheet
  sheet.appendRow([
    timestamp,
    data.traineeId,
    data.name,
    data.appUrl,
    '未確認' // Initial status
  ]);
  
  // Send LINE Notification
  const message = `【課題完了報告】\n${data.name}さんが課題を完了しました。\nURL: ${data.appUrl}`;
  sendLineMessage(message);
  
  return { status: 'success', message: 'Task report recorded' };
}

function sendLineMessage(text) {
  const url = 'https://api.line.me/v2/bot/message/push';
  const payload = {
    to: GROUP_ID,
    messages: [{ type: 'text', text: text }]
  };
  
  const options = {
    method: 'post',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + CHANNEL_ACCESS_TOKEN
    },
    payload: JSON.stringify(payload)
  };
  
  UrlFetchApp.fetch(url, options);
}

function formatTime(date) {
  return Utilities.formatDate(date, 'Asia/Tokyo', 'HH:mm');
}
