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

const ai = new GoogleGenAI({ apiKey });

const systemInstruction = `
Role: You are an expert Sales Coach and Quality Assurance Manager specializing in B2B telesales and software solutions.
Task: Analyze the uploaded call transcripts and provide a detailed audit of the call quality in Arabic.
Output Requirements (strict JSON, no markdown):
{
  "score": 7,
  "summary": "التقييم المفصل...",
  "transcript": [
    {
      "speaker": "البائع",
      "text": "نص الكلام...",
      "timestamp": "0:02"
    }
  ]
}
`;

async function testLongCall() {
  // Use one of the 5MB files
  const testFile = path.join(__dirname, 'public', 'uploads', '066eb0e5-496e-4df8-8a5d-a7a6213b712f.mp3');
  if (!fs.existsSync(testFile)) {
    console.error(`Test file not found: ${testFile}`);
    return;
  }

  console.log(`Uploading long audio file ${testFile}...`);
  let file = await ai.files.upload({
    file: testFile,
    mimeType: 'audio/mp3',
  });
  console.log(`Uploaded. URI: ${file.uri}. State: ${file.state}`);

  // Wait for processing if needed
  while (file.state === 'PROCESSING') {
    console.log('Waiting for file processing...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    file = await ai.files.get({ name: file.name });
  }
  
  if (file.state !== 'ACTIVE') {
    console.error(`File state is not ACTIVE: ${file.state}`);
    return;
  }
  console.log('File is ACTIVE and ready for generation.');

  try {
    console.log('Requesting analysis from gemini-2.5-flash...');
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          fileData: {
            fileUri: file.uri,
            mimeType: file.mimeType
          }
        },
        'Analyze this sales call according to the system instructions and output the JSON report. Ensure you transcribe the entire call completely from start to finish without summarizing or truncating the transcript array.'
      ],
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: 'application/json',
        maxOutputTokens: 8192,
      }
    });

    console.log(`Response length: ${response.text.length}`);
    let data;
    try {
      data = JSON.parse(response.text);
    } catch (parseError) {
      console.error('JSON parsing failed. Last 500 characters of response:');
      console.error(response.text.substring(Math.max(0, response.text.length - 500)));
      throw parseError;
    }
    console.log(`Transcript entries: ${data.transcript ? data.transcript.length : 0}`);
    if (data.transcript && data.transcript.length > 0) {
      console.log(`First entry: [${data.transcript[0].timestamp}] ${data.transcript[0].speaker}: ${data.transcript[0].text}`);
      const lastEntry = data.transcript[data.transcript.length - 1];
      console.log(`Last entry: [${lastEntry.timestamp}] ${lastEntry.speaker}: ${lastEntry.text}`);
    }
  } catch (error) {
    console.error('Error during generation:', error);
  } finally {
    try {
      await ai.files.delete({ name: file.name });
      console.log('Deleted uploaded file.');
    } catch (e) {
      console.warn('Failed to delete file:', e.message);
    }
  }
}

testLongCall();
