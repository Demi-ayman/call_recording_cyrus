const { GoogleGenAI } = require('@google/genai');
const fs = require('fs');
const path = require('path');

// Load API key from .env.local
const envPath = path.join(__dirname, '.env.local');
let apiKey = process.env.GEMINI_API_KEY;

if (!apiKey && fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  const match = envContent.match(/GEMINI_API_KEY\s*=\s*([^\r\n]*)/);
  if (match && match[1]) {
    apiKey = match[1].trim();
  }
}

if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE' || apiKey.trim() === '') {
  console.error('❌ Error: GEMINI_API_KEY is not configured in .env.local.');
  console.log('Please open the .env.local file, replace "YOUR_GEMINI_API_KEY_HERE" with your actual key, and save the file.');
  process.exit(1);
}

console.log('Connecting to Google Gen AI API with key: ' + apiKey.substring(0, 8) + '...');

const ai = new GoogleGenAI({ apiKey });

async function runTest() {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'مرحباً، هل تعمل بشكل صحيح؟ أجب بنعم وبأنك جاهز لتحليل المكالمات البيعية.',
    });
    console.log('\n✅ SUCCESS! The Gemini API is working correctly.');
    console.log('--------------------------------------------------');
    console.log('Response from Gemini:\n', response.text.trim());
    console.log('--------------------------------------------------');
  } catch (error) {
    console.error('\n❌ ERROR: FAILED to connect to Gemini API.');
    console.error('Details:', error.message);
    console.log('\nTroubleshooting Checklist:');
    console.log('1. Verify you copied the complete API key from https://aistudio.google.com/');
    console.log('2. Check that your internet connection can reach Google API servers.');
    console.log('3. Ensure your Google AI Studio account is in good standing.');
  }
}

runTest();
