const fs = require('fs');
const path = require('path');

// Load API key from .env.local
const envPath = path.join(__dirname, '.env.local');
let apiKey = process.env.GROQ_API_KEY;

if (!apiKey && fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  const match = envContent.match(/GROQ_API_KEY\s*=\s*([^\r\n]*)/);
  if (match && match[1]) {
    apiKey = match[1].trim();
  }
}

if (!apiKey || apiKey === 'YOUR_GROQ_API_KEY_HERE' || apiKey.trim() === '') {
  console.error('❌ Error: GROQ_API_KEY is not configured in .env.local.');
  console.log('Please open the .env.local file, replace "YOUR_GROQ_API_KEY_HERE" with your actual Groq key, and save the file.');
  process.exit(1);
}

console.log('Connecting to Groq API with key: ' + apiKey.substring(0, 8) + '...');

async function runTests() {
  // Test 1: Test Llama completions
  console.log('\n[Test 1] Testing Llama completions...');
  try {
    const requestBody = {
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'user', content: 'Say hello and confirm you are ready in Arabic.' }
      ]
    };
    
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API returned status ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    console.log('✅ Llama is working successfully!');
    console.log('Llama Response:', data.choices[0].message.content.trim());
  } catch (error) {
    console.error('❌ Llama Test Failed:');
    console.error(error.message);
  }

  // Test 2: Test Whisper Audio Transcription
  console.log('\n[Test 2] Testing Whisper audio transcription...');
  const testWavPath = path.join(__dirname, 'test-call.wav');
  if (!fs.existsSync(testWavPath)) {
    console.error(`❌ Whisper Test Skipped: test-call.wav not found at ${testWavPath}`);
    return;
  }

  try {
    const fileBuffer = fs.readFileSync(testWavPath);
    const fileBlob = new Blob([fileBuffer], { type: 'audio/wav' });
    
    const formData = new FormData();
    formData.append('file', fileBlob, 'test-call.wav');
    formData.append('model', 'whisper-large-v3');
    formData.append('language', 'ar');

    const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: formData
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API returned status ${response.status}: ${errorText}`);
    }

    const result = await response.json();
    console.log('✅ Whisper is working successfully!');
    console.log('Whisper Transcription Result:', JSON.stringify(result));
  } catch (error) {
    console.error('❌ Whisper Test Failed:');
    console.error(error.message);
  }
}

runTests();
