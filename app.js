// Replace with your deployed Web App URL
const GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbxAWfxOWy0BuMPWpaecghAOqXQh9-eaqXxoxb3tMh7X7jBJkMCt8DZNnV19bfS2Iqsi/exec';

document.addEventListener('DOMContentLoaded', () => {
    const dateElement = document.getElementById('current-date');
    const now = new Date();
    dateElement.textContent = now.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });

    // Load saved user info
    const savedId = localStorage.getItem('traineeId');
    const savedName = localStorage.getItem('traineeName');
    if (savedId) document.getElementById('trainee-id').value = savedId;
    if (savedName) document.getElementById('trainee-name').value = savedName;

    // Register Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js')
            .then(registration => console.log('ServiceWorker registered'))
            .catch(err => console.log('ServiceWorker registration failed: ', err));
    }
});

document.getElementById('clock-in-btn').addEventListener('click', () => handleAction('clockIn'));
document.getElementById('clock-out-btn').addEventListener('click', () => handleAction('clockOut'));
document.getElementById('report-btn').addEventListener('click', () => handleAction('taskReport'));

async function handleAction(type) {
    const traineeId = document.getElementById('trainee-id').value;
    const name = document.getElementById('trainee-name').value;
    const appUrl = document.getElementById('app-url').value;

    if (!traineeId || !name) {
        showStatus('研修生IDと氏名を入力してください', true);
        return;
    }

    // Save user info
    localStorage.setItem('traineeId', traineeId);
    localStorage.setItem('traineeName', name);

    if (type === 'taskReport' && !appUrl) {
        showStatus('アプリURLを入力してください', true);
        return;
    }

    const data = {
        traineeId: traineeId,
        name: name,
        appUrl: appUrl
    };

    showStatus('送信中...');

    try {
        // Since we are calling from a different domain (GitHub Pages vs Google), we need to handle CORS or use no-cors
        // However, with no-cors we can't get the response.
        // Standard way for GAS Web App is to use redirect, but fetch follows it.
        // We will use 'no-cors' mode for simplicity if we don't strictly need the response content,
        // BUT we want to know if it succeeded.
        // Actually, GAS Web App returns 302 to a content serving URL. fetch follows it.
        // We need to ensure the GAS script returns ContentService.createTextOutput.

        const response = await fetch(GAS_WEB_APP_URL, {
            method: 'POST',
            mode: 'no-cors', // Important for simple requests to GAS from external
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                type: type,
                data: data
            })
        });

        // With no-cors, we can't check response.ok or json()
        // We assume success if no network error occurred.
        showStatus('送信しました');

        if (type === 'taskReport') {
            document.getElementById('app-url').value = '';
        }

    } catch (error) {
        console.error('Error:', error);
        showStatus('送信に失敗しました', true);
    }
}

function showStatus(message, isError = false) {
    const statusEl = document.getElementById('status-message');
    statusEl.textContent = message;
    statusEl.style.backgroundColor = isError ? '#EF4444' : '#333';
    statusEl.classList.remove('hidden');

    setTimeout(() => {
        statusEl.classList.add('hidden');
    }, 3000);
}
