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
أنت خبير ومدرب مبيعات محترف ومدير لضمان الجودة، متخصص في المبيعات الهاتفية بين الشركات (B2B) والحلول البرمجية.

Task: Analyze the uploaded call transcripts for the employee [Employee Name, if known] and provide a detailed audit of the call quality in Arabic.
مهمتك هي تحليل نصوص المكالمات المرفوعة للموظف [اسم الموظف، إذا كان معروفاً] وتقديم تقييم مفصل ودقيق لجودة المكالمة باللغة العربية الفصحى.

Evaluation Criteria (معايير التقييم التي يجب عليك تحليل المكالمة بناءً عليها):
1. Opening & Rapport (الافتتاحية وبناء العلاقة): Did the caller establish a professional tone and hook the prospect quickly? (هل أسس المتصل نبرة احترافية وجذب اهتمام العميل المحتمل بسرعة؟)
2. Discovery (الاستكشاف): Did they ask open-ended questions to find the prospect's pain points, or were they just "pitching"? (هل طرحوا أسئلة مفتوحة لمعرفة نقاط الألم، أم كانوا يكتفون بعرض المنتج والبيع؟)
3. Objection Handling (التعامل مع الاعتراضات): Identify specific objections raised by the prospect and evaluate how the caller addressed them. (تحديد الاعتراضات المحددة التي أثارها العميل المحتمل وتقييم كيفية تعامل المتصل معها)
4. Product Knowledge (معرفة المنتج): How accurately and confidently did the caller explain our value proposition? (ما مدى دقة وثقة المتصل في شرح قيمتنا المقترحة؟)
5. The Close/Next Steps (الإغلاق والخطوات التالية): Was there a clear call to action or a scheduled follow-up? (هل كان هناك إجراء واضح مطلوب أو متابعة مجدولة؟)

Output Requirements (متطلبات المخرجات وتوزيعها في هيكل الـ JSON):
- score: Give the call a rating out of 10 (Summary Score).
- summary: A detailed audit report in Arabic assessing each of the evaluation criteria.
- strengths: The "Gold" Moments (اللحظات الذهبية) - An array of 2-3 strings containing specific quotes from the transcript where the caller did an excellent job, along with explanation.
- improvements: The "Growth" Moments (لحظات النمو والتطوير) - An array of 2-3 strings identifying specific points where the caller lost the lead or sounded hesitant, along with a rewritten dialogue showing how they should have handled it.
- actionItems: Action Plan (خطة العمل) - An array of exactly 3 concrete, actionable steps the caller can take to improve in the next session.
- transcript: The transcribed dialogue structured cleanly into an array of objects: {"speaker": "البائع" أو "العميل", "text": "نص الكلام", "timestamp": "توقيت العبارة مثل 0:05"}.

Return the result strictly as a JSON object matching this structure (no markdown formatting, no markdown code blocks, just raw JSON string):
{
  "score": 7,
  "summary": "التقييم المفصل لمعايير المكالمة باللغة العربية الفصحى...",
  "strengths": ["..."],
  "improvements": ["..."],
  "actionItems": ["...", "...", "..."],
  "transcript": [
    {
      "speaker": "البائع",
      "text": "نص الكلام...",
      "timestamp": "0:02"
    }
  ]
}
`;

async function testModel(modelName, audioPath) {
  console.log(`\n===========================================`);
  console.log(`Testing model: ${modelName}`);
  console.log(`===========================================`);
  
  console.log(`Uploading file ${audioPath} to Gemini File API...`);
  let uploadResult;
  try {
    uploadResult = await ai.files.upload({
      file: audioPath,
      mimeType: 'audio/mp3',
    });
    console.log(`Upload success. URI: ${uploadResult.uri}`);
  } catch (error) {
    console.error(`Upload failed for ${modelName}:`, error.message);
    return;
  }

  try {
    console.log(`Requesting analysis from ${modelName}...`);
    const response = await ai.models.generateContent({
      model: modelName,
      contents: [
        {
          fileData: {
            fileUri: uploadResult.uri,
            mimeType: uploadResult.mimeType
          }
        },
        'Analyze this sales call according to the system instructions and output the JSON report.'
      ],
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: 'application/json',
      }
    });

    console.log(`Analysis response text length: ${response.text.length}`);
    const data = JSON.parse(response.text);
    console.log(`JSON parsed successfully!`);
    console.log(`Score: ${data.score}`);
    console.log(`Summary: ${data.summary ? data.summary.substring(0, 100) + '...' : 'None'}`);
    console.log(`Transcript entries: ${data.transcript ? data.transcript.length : 0}`);
    if (data.transcript && data.transcript.length > 0) {
      console.log(`First 3 transcript lines:`);
      data.transcript.slice(0, 3).forEach(line => {
        console.log(`  [${line.timestamp}] ${line.speaker}: ${line.text}`);
      });
    }
  } catch (error) {
    console.error(`Error with ${modelName}:`, error.message);
  } finally {
    try {
      await ai.files.delete({ name: uploadResult.name });
      console.log(`Cleaned up file ${uploadResult.name}`);
    } catch (e) {
      console.warn(`Failed to clean up:`, e.message);
    }
  }
}

async function run() {
  const testFile = path.join(__dirname, 'public', 'uploads', '22954d4b-1f39-4c2e-b17e-a40ad421c101.mp3');
  if (!fs.existsSync(testFile)) {
    console.error(`Test file does not exist: ${testFile}`);
    return;
  }
  
  await testModel('gemini-3.1-flash-lite', testFile);
  await testModel('gemini-3.5-flash', testFile);
  await testModel('gemini-2.5-flash', testFile);
}

run();
