import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env.local
const envPath = path.resolve(__dirname, '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  const lines = envContent.split('\n');
  for (const line of lines) {
    const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (match) {
      const key = match[1];
      let val = match[2].trim();
      if (val.startsWith('"') && val.endsWith('"')) {
        val = val.substring(1, val.length - 1);
      }
      process.env[key] = val;
    }
  }
}

async function run() {
  const testFile = path.resolve(__dirname, 'public/uploads/066eb0e5-496e-4df8-8a5d-a7a6213b712f.mp3');
  if (!fs.existsSync(testFile)) {
    console.error(`Test file not found: ${testFile}`);
    return;
  }

  console.log(`Starting actual analysis using Gemini 2.5 Flash on: ${testFile}`);
  try {
    const { analyzeSalesCall } = await import('./src/lib/ai.js');
    const result = await analyzeSalesCall(testFile, 'audio/mp3', 'gemini');
    console.log('✅ Analysis completed successfully!');
    console.log(`Score: ${result.score}`);
    console.log(`Summary: ${result.summary ? result.summary.substring(0, 150) + '...' : 'None'}`);
    console.log(`Transcript entries count: ${result.transcript ? result.transcript.length : 0}`);
    if (result.transcript && result.transcript.length > 0) {
      console.log(`First entry: [${result.transcript[0].timestamp}] ${result.transcript[0].speaker}: ${result.transcript[0].text}`);
      const lastEntry = result.transcript[result.transcript.length - 1];
      console.log(`Last entry: [${lastEntry.timestamp}] ${lastEntry.speaker}: ${lastEntry.text}`);
    }
  } catch (error) {
    console.error('❌ Analysis failed:', error);
  }
}

run();
