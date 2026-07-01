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

async function listAllModels() {
  console.log('Querying all models across all pages...');
  try {
    let allModels = [];
    let pageToken = undefined;
    
    do {
      const response = await ai.models.list(pageToken ? { pageToken } : {});
      const plain = JSON.parse(JSON.stringify(response));
      
      if (plain.pageInternal) {
        allModels = allModels.concat(plain.pageInternal.map(item => item.name));
      }
      
      // Get next page token
      pageToken = plain.paramsInternal?.config?.pageToken || 
                  (plain.pageToken) || 
                  undefined;
                  
      // Check if pageToken has changed or is valid
      if (pageToken === undefined) {
        break;
      }
    } while (pageToken);

    console.log(`\nFound a total of ${allModels.length} models.`);
    console.log('\nSearching for gemini-1.5 models:');
    const gemini15 = allModels.filter(name => name.includes('1.5'));
    console.log(gemini15);
    
    console.log('\nSearching for gemini-2.0 or 2.5 or 3.5 models with generateContent:');
    const geminiLatest = allModels.filter(name => name.includes('gemini') && (name.includes('2.') || name.includes('3.')));
    console.log(geminiLatest);

  } catch (error) {
    console.error('Error listing all models:', error.message);
  }
}

listAllModels();
