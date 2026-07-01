import { GoogleGenAI } from '@google/genai';
import fs from 'fs/promises';
import path from 'path';

// Groq configuration
const groqApiKey = process.env.GROQ_API_KEY;
const isGroqConfigured = groqApiKey && groqApiKey !== 'YOUR_GROQ_API_KEY_HERE' && groqApiKey.trim() !== '';

// Gemini configuration
const geminiApiKey = process.env.GEMINI_API_KEY;
const isGeminiConfigured = geminiApiKey && geminiApiKey !== 'YOUR_GEMINI_API_KEY_HERE' && geminiApiKey.trim() !== '';

let geminiClient = null;
function getGeminiClient() {
  if (!isGeminiConfigured) return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey: geminiApiKey });
  }
  return geminiClient;
}

// Shared System Prompt for both Gemini and Llama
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
- summary: A detailed audit report in Arabic assessing each of the evaluation criteria (Opening & Rapport, Discovery, Objection Handling, Product Knowledge, The Close/Next Steps).
- strengths: The "Gold" Moments (اللحظات الذهبية) - An array of 2-3 strings containing specific quotes from the transcript where the caller did an excellent job, along with explanation.
- improvements: The "Growth" Moments (لحظات النمو والتطوير) - An array of 2-3 strings identifying specific points where the caller lost the lead or sounded hesitant, along with a rewritten dialogue showing how they should have handled it.
- actionItems: Action Plan (خطة العمل) - An array of exactly 3 concrete, actionable steps the caller can take to improve in the next session.
- transcript: The transcribed dialogue structured cleanly into an array of objects: {"speaker": "البائع" أو "العميل", "text": "نص الكلام", "timestamp": "توقيت العبارة مثل 0:05"}.

Additional Analysis Metrics & Fields (لضمان توافق النظام):
- talkListenRatio: Estimate the ratio of talk time between Seller and Client (e.g., "60% / 40%").
- longestMonologue: Estimate the longest continuous talk by the seller (e.g., "25 ثانية تقريباً").
- openQuestionsCount: Count of open questions asked by the seller.
- negativeSellerBehaviors: Any negative behaviors by the seller or "لم يتم رصد أي ملاحظات."
- negativeClientBehaviors: Any resistance or negative behaviors by the client or "لم يتم رصد أي ملاحظات."
- sbiFeedback: Provide a structured SBI (Situation-Behavior-Impact) feedback paragraph.
- activeProcess: Set to true if the deal is active and has a clear next step, false otherwise.
- activeProcessReason: Reason for the activeProcess status in Arabic.
- rootCause: Explain the main issue or root cause if the call was unsuccessful or had issues, or "لا يوجد" if successful.

Return the result strictly as a JSON object matching this structure (no markdown formatting, no markdown code blocks, just raw JSON string):
{
  "score": 7,
  "summary": "التقييم المفصل لمعايير المكالمة باللغة العربية الفصحى...",
  "talkListenRatio": "60% / 40%",
  "longestMonologue": "20 ثانية تقريباً",
  "openQuestionsCount": 2,
  "negativeSellerBehaviors": "سلوكيات البائع السلبية أو 'لم يتم رصد أي ملاحظات.'",
  "negativeClientBehaviors": "سلوكيات العميل السلبية أو 'لم يتم رصد أي ملاحظات.'",
  "strengths": [
    "الموقف القوي الأول مع الاقتباس والتوضيح..."
  ],
  "improvements": [
    "اللحظة التي تطلبت تطويراً + إعادة صياغة الحوار المقترح..."
  ],
  "sbiFeedback": "الموقف: ... السلوك: ... الأثر: ...",
  "activeProcess": true,
  "activeProcessReason": "توضيح حالة الصفقة...",
  "actionItems": [
    "خطوة العمل الأولى من خطة العمل لزيادة التحسين...",
    "خطوة العمل الثانية...",
    "خطوة العمل الثالثة..."
  ],
  "transcript": [
    {
      "speaker": "البائع",
      "text": "نص الكلام...",
      "timestamp": "0:02"
    }
  ]
}

أعد كود الـ JSON فقط دون أي نصوص توضيحية أو أقواس خارجية (\`\`\`json).
`;

/**
 * Helper function to retry transient API errors with exponential backoff.
 */
async function retryWithBackoff(fn, retries = 3, delay = 2000) {
  try {
    return await fn();
  } catch (error) {
    const errMsg = error.message || '';
    const errStatus = error.status || error.code || 0;
    const isTransient = errStatus === 503 || errStatus === 502 || errStatus === 504 || errStatus === 429 ||
      errMsg.includes('503') || errMsg.includes('502') || errMsg.includes('504') || errMsg.includes('429') ||
      errMsg.toLowerCase().includes('unavailable') || errMsg.toLowerCase().includes('rate limit') ||
      errMsg.toLowerCase().includes('high demand') || errMsg.toLowerCase().includes('too many requests');

    if (retries > 0 && isTransient) {
      console.warn(`⚠️ Transient API error encountered (status/message: ${errStatus || errMsg}). Retrying in ${delay}ms... (${retries} retries left)`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return retryWithBackoff(fn, retries - 1, delay * 2);
    }
    throw error;
  }
}

/**
 * Main function that transcribes and analyzes a sales call recording.
 * Delegates to Gemini or Groq depending on the chosen provider, with retry logic and failover.
 * 
 * @param {string} filePath - Absolute path to local audio file
 * @param {string} mimeType - MIME type (e.g. 'audio/mpeg')
 * @param {string} provider - Provider key: 'gemini' or 'groq'
 * @returns {Promise<object>} - Transcribed dialogue and coaching analysis result
 */
export async function analyzeSalesCall(filePath, mimeType, provider = 'groq') {
  if (provider === 'gemini') {
    try {
      console.log('[analyzeSalesCall] Attempting analysis using Gemini (gemini-2.5-flash)...');
      return await analyzeWithGemini(filePath, mimeType);
    } catch (error) {
      console.error('❌ Gemini analysis failed completely:', error.message);
      if (isGroqConfigured) {
        console.warn('🔄 Falling back to Groq/Llama provider as backup failover...');
        return await analyzeWithGroq(filePath, mimeType);
      }
      throw error;
    }
  } else {
    try {
      console.log('[analyzeSalesCall] Attempting analysis using Groq...');
      return await analyzeWithGroq(filePath, mimeType);
    } catch (error) {
      console.error('❌ Groq analysis failed completely:', error.message);
      if (isGeminiConfigured) {
        console.warn('🔄 Falling back to Gemini provider as backup failover...');
        return await analyzeWithGemini(filePath, mimeType);
      }
      throw error;
    }
  }
}

// Groq Whisper hard limit is 25MB per request
const GROQ_WHISPER_MAX_BYTES = 25 * 1024 * 1024; // 25MB
const CHUNK_DURATION_SECS = 600; // 10-minute chunks

/**
 * Splits an audio file into smaller chunks using ffmpeg.
 * Returns a list of { filePath, offsetSecs } for each chunk.
 */
async function splitAudioIntoChunks(filePath) {
  const { execFile } = await import('child_process');
  const { promisify } = await import('util');
  const execFileAsync = promisify(execFile);

  const tmpDir = path.join(path.dirname(filePath), `chunks_${path.basename(filePath, path.extname(filePath))}`);
  await fs.mkdir(tmpDir, { recursive: true });

  const chunkPattern = path.join(tmpDir, 'chunk_%04d.mp3');

  // Use ffmpeg to split into fixed-duration MP3 chunks (mono, 64kbps to stay small)
  await execFileAsync('ffmpeg', [
    '-i', filePath,
    '-f', 'segment',
    '-segment_time', String(CHUNK_DURATION_SECS),
    '-ac', '1',          // mono
    '-ar', '16000',      // 16kHz sample rate (optimal for Whisper)
    '-b:a', '64k',       // 64kbps — keeps each 10-min chunk well under 25MB (~48MB raw → ~5MB at 64kbps)
    '-reset_timestamps', '1',
    '-map', '0:a',
    chunkPattern
  ]);

  // Collect all generated chunk files
  const files = (await fs.readdir(tmpDir))
    .filter(f => f.startsWith('chunk_') && f.endsWith('.mp3'))
    .sort();

  return {
    tmpDir,
    chunks: files.map((f, i) => ({
      filePath: path.join(tmpDir, f),
      offsetSecs: i * CHUNK_DURATION_SECS,
    }))
  };
}

/**
 * Transcribes a single audio file (must be < 25MB) with Groq Whisper.
 * Returns { text, segments } where segment start times are offset by offsetSecs.
 */
async function transcribeSingleChunk(chunkPath, offsetSecs = 0) {
  const fileBuffer = await fs.readFile(chunkPath);
  const fileBlob = new Blob([fileBuffer], { type: 'audio/mpeg' });

  const formData = new FormData();
  formData.append('file', fileBlob, path.basename(chunkPath));
  formData.append('model', 'whisper-large-v3');
  formData.append('language', 'ar');
  formData.append('response_format', 'verbose_json');
  formData.append('timestamp_granularities[]', 'segment');

  const response = await retryWithBackoff(async () => {
    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${groqApiKey}` },
      body: formData
    });
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Groq Whisper API error ${res.status}: ${errorText}`);
    }
    return res;
  });

  const result = await response.json();
  const text = result.text || '';
  const segments = (result.segments || []).map(seg => ({
    ...seg,
    start: (seg.start || 0) + offsetSecs,
    end: (seg.end || 0) + offsetSecs,
  }));

  return { text, segments };
}

/**
 * Main Groq Whisper transcription helper.
 * Automatically chunks files > 25MB using ffmpeg, transcribes all chunks,
 * then merges the results with correct global timestamps.
 *
 * @returns {{ text: string, segments: Array<{id, start, end, text}> }}
 */
async function transcribeWithGroqWhisper(filePath, mimeType) {
  if (!isGroqConfigured) {
    throw new Error('Groq API Key is not configured.');
  }

  const stat = await fs.stat(filePath);
  const fileSizeBytes = stat.size;

  console.log(`[Groq STT] File size: ${(fileSizeBytes / 1024 / 1024).toFixed(1)}MB`);

  let allSegments = [];
  let allText = '';
  let tmpDir = null;

  if (fileSizeBytes > GROQ_WHISPER_MAX_BYTES) {
    // --- CHUNKED PATH: file is too large, split with ffmpeg ---
    console.log(`[Groq STT] File exceeds 25MB — splitting into ${CHUNK_DURATION_SECS}s chunks with ffmpeg...`);
    const splitResult = await splitAudioIntoChunks(filePath);
    tmpDir = splitResult.tmpDir;
    const chunks = splitResult.chunks;
    console.log(`[Groq STT] Created ${chunks.length} chunks. Transcribing sequentially...`);

    for (let i = 0; i < chunks.length; i++) {
      const { filePath: chunkPath, offsetSecs } = chunks[i];
      console.log(`[Groq STT] Transcribing chunk ${i + 1}/${chunks.length} (offset: ${offsetSecs}s)...`);
      const { text, segments } = await transcribeSingleChunk(chunkPath, offsetSecs);
      allText += (allText ? ' ' : '') + text;
      allSegments = allSegments.concat(segments);
    }

    // Cleanup temp chunk directory
    try {
      await fs.rm(tmpDir, { recursive: true, force: true });
      console.log(`[Groq STT] Cleaned up temp chunks at ${tmpDir}`);
    } catch (e) {
      console.warn('[Groq STT] Could not clean up chunks dir:', e.message);
    }
  } else {
    // --- DIRECT PATH: file is within limit, transcribe directly ---
    console.log(`[Groq STT] Transcribing directly with Groq Whisper-large-v3 (verbose_json)...`);
    const { text, segments } = await transcribeSingleChunk(filePath, 0);
    allText = text;
    allSegments = segments;
  }

  console.log(`[Groq STT] Done. ${allSegments.length} total segments, ${allText.length} characters.`);

  if (!allText || allText.trim() === '') {
    throw new Error('لم يتم استخراج أي نصوص من الملف الصوتي.');
  }

  return { text: allText, segments: allSegments };
}

/**
 * Converts Whisper verbose_json segments to a timestamped text block for LLM input.
 * Format: "[MM:SS] sentence text"
 */
function formatSegmentsForLLM(segments, rawText) {
  if (!segments || segments.length === 0) return rawText;

  return segments
    .map(seg => {
      const totalSecs = Math.round(seg.start || 0);
      const mins = String(Math.floor(totalSecs / 60)).padStart(2, '0');
      const secs = String(totalSecs % 60).padStart(2, '0');
      return `[${mins}:${secs}] ${seg.text.trim()}`;
    })
    .join('\n');
}

/**
 * Analyzes call using Google Gemini — native multimodal audio upload.
 * Sends the audio file directly to Gemini 2.5 Flash for transcription + coaching analysis.
 * maxOutputTokens is set to 65536 (maximum for Gemini 2.5 Flash).
 */
async function analyzeWithGemini(filePath, mimeType) {
  if (!isGeminiConfigured) {
    console.warn('⚠️ GEMINI_API_KEY is not set. Running in DEMO MODE.');
    return generateMockAnalysis();
  }

  const ai = getGeminiClient();
  if (!ai) throw new Error('فشل تهيئة عميل Gemini. يرجى التحقق من مفتاح الـ API.');

  // Upload the raw audio file to Gemini Files API
  console.log(`[Gemini] Uploading audio file to Gemini Files API: ${filePath}`);
  let uploadResult = null;
  try {
    uploadResult = await ai.files.upload({ file: filePath, mimeType });
    console.log(`[Gemini] File uploaded successfully. URI: ${uploadResult.uri}`);
  } catch (error) {
    console.error('Gemini file upload failed:', error);
    throw new Error(`فشل رفع الملف الصوتي إلى Gemini: ${error.message}`);
  }

  // Wait briefly for Gemini to process the file if needed
  try {
    console.log('[Gemini] Requesting full transcription + analysis from gemini-2.5-flash...');
    const response = await retryWithBackoff(() => ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          fileData: {
            fileUri: uploadResult.uri,
            mimeType: uploadResult.mimeType,
          }
        },
        // Explicit instruction to never skip or truncate any part of the recording
        'Listen to this entire audio recording from start to finish — do not skip, summarize, or truncate ANY part of it. ' +
        'Transcribe every single word spoken by every speaker throughout the full duration of the call. ' +
        'Then produce the complete JSON coaching report as instructed. ' +
        'The transcript array MUST contain every utterance from the entire call, nothing omitted.',
      ],
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: 'application/json',
        maxOutputTokens: 65536, // Maximum allowed for Gemini 2.5 Flash
      }
    }));

    const parsedData = JSON.parse(response.text);
    console.log('[Gemini] Analysis + full transcript completed successfully.');

    // Clean up file from Gemini servers
    try { await ai.files.delete({ name: uploadResult.name }); } catch (e) {
      console.warn(`[Gemini] Could not delete uploaded file ${uploadResult.name}:`, e.message);
    }

    return parsedData;
  } catch (error) {
    console.error('[Gemini] Content generation failed:', error);
    // Attempt cleanup even on failure
    if (uploadResult) {
      try { await ai.files.delete({ name: uploadResult.name }); } catch (e) { /* ignore */ }
    }
    throw new Error(`فشل تحليل Gemini: ${error.message}`);
  }
}

/**
 * Analyzes call using Groq Whisper STT + Llama LLM pipeline.
 * Handles large files via automatic ffmpeg chunking.
 * Llama is explicitly instructed to identify and separate speakers.
 */
async function analyzeWithGroq(filePath, mimeType) {
  if (!isGroqConfigured) {
    console.warn('⚠️ GROQ_API_KEY is not set. Running in DEMO MODE.');
    return generateMockAnalysis();
  }

  // 1. Transcribe full audio (with automatic chunking if > 25MB)
  const { text: rawText, segments } = await transcribeWithGroqWhisper(filePath, mimeType);
  const formattedTranscript = formatSegmentsForLLM(segments, rawText);

  // 2. Analyze + speaker-label the transcript using Groq Llama
  console.log('[Groq LLM] Sending timestamped transcript to Llama for speaker labeling + coaching analysis...');
  try {
    const userPrompt =
      `Below is the raw timestamped transcript of a phone sales call. ` +
      `Each line is formatted as [MM:SS] followed by the spoken text.\n\n` +
      `IMPORTANT — Speaker Identification Rules:\n` +
      `- This is a B2B sales call between ONE seller (البائع) and ONE client (العميل).\n` +
      `- The SELLER (البائع) is the one initiating the call, pitching a product or software, asking discovery questions, handling objections, and trying to close.\n` +
      `- The CLIENT (العميل) is the one being called, asking about price, expressing concerns or interest, and making decisions.\n` +
      `- Speakers alternate — when one person finishes speaking, the other responds. Use this rhythm to help assign turns.\n` +
      `- Do NOT assign the same speaker to consecutive long blocks unless it is clearly a monologue.\n` +
      `- Assign EVERY segment to either البائع or العميل — no "Unknown" or other labels.\n\n` +
      `Full Transcript:\n---\n${formattedTranscript}\n---\n\n` +
      `Now produce the complete JSON coaching report as specified in the system prompt. ` +
      `The transcript array must include every segment from the full recording with the correct speaker label.`;

    const requestBody = {
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: userPrompt }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1, // Lower temperature = more consistent speaker assignment
      max_tokens: 32768, // Max output tokens for llama-3.3-70b-versatile
    };

    const response = await retryWithBackoff(async () => {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Groq Llama API returned status ${res.status}: ${errorText}`);
      }
      return res;
    });

    const data = await response.json();
    const responseText = data.choices[0].message.content;

    console.log('[Groq LLM] Coaching report with speaker labels successfully generated.');
    return JSON.parse(responseText);

  } catch (error) {
    console.error('Error during LLM analysis:', error);
    throw new Error(`فشل تحليل النص بالذكاء الاصطناعي: ${error.message}`);
  }
}

/**
 * Generates structured Arabic mock analysis for demo purposes
 */
function generateMockAnalysis() {
  return {
    score: 6,
    summary: "دار هذا الاتصال القصير حول محاولة البائع تقديم حلول برمجية للضرائب من شركة Cyrus Company. بدأ البائع بتقديم التحية وعرض مميزات البرنامج بشكل مباشر، إلا أن العميلة لم تبدِ اهتماماً كبيراً في البداية. واصل البائع الحوار بشرح تفاصيل ممتازة للربط الفني والنسخة المكتبية وخدمات الدعم، مما جعل العميلة تبدي قبولاً ودياً وتطلب معاودة الاتصال لمناقشة التفاصيل في المساء.",
    talkListenRatio: "65% / 35%",
    longestMonologue: "22 ثانية تقريباً",
    openQuestionsCount: 1,
    negativeSellerBehaviors: "التسرع في ذكر التفاصيل الفنية والدعم قبل استكشاف حاجة العميل الفعلية بشكل أعمق.",
    negativeClientBehaviors: "إظهار عدم الاهتمام السريع بالخدمات في بداية الاتصال للتخلص من المكالمة البيعية.",
    strengths: [
      "المثابرة والمحافظة على الهدوء والاحترافية بعد الرفض الأول للعميل (عند الدقيقة 0:12).",
      "تقديم ميزات فنية واضحة وسريعة (الربط الفني والدعم) جذبت انتباه العميل في نهاية الحديث."
    ],
    improvements: [
      "يجب تجنب الافتراضات غير المبررة وسؤال العميل عن مهنته أو صفته بطريقة مباشرة وبناءة.",
      "طرح أسئلة مفتوحة لفهم النظام الذي يستخدمه العميل حالياً قبل البدء في شرح مواصفات النظام."
    ],
    sbiFeedback: "الموقف: عند محاولة استكشاف اهتمام العميلة بالبرنامج الضريبي بعد رفضها المبدئي. السلوك: قام البائع بسؤال العميلة بشكل مفاجئ 'حضرتك دكتور تسمع تفاصيل؟' مفترضاً مهنتها. الأثر: أدى هذا لرد العميل بالرفض مجدداً وتأكيد عدم رغبته، وكان بالإمكان صياغة سؤال مفتوح لاستكشاف اهتمامها بطريقة أكثر مهارية ولطف.",
    activeProcess: true,
    activeProcessReason: "الصفقة نشطة وتتقدم بخطى إيجابية؛ حيث انتهى الاتصال باتفاق صريح بين البائع والعميلة للحديث والتفاوض مساءً.",
    actionItems: [
      "معاودة الاتصال بالعميلة في المساء لمناقشة تفاصيل العرض البيعي.",
      "إعداد بريد إلكتروني ترويجي يضم حساب تجريبي مجاني لبرنامج الضرائب وإرساله قبل موعد الاتصال."
    ],
    transcript: [
      { speaker: "البائع", text: "مساء الخير يا فندم، معاكي من شركة Cyrus Company، بنقدم سوفت وير سيستم للضرائب، بنوفر جميع الخدمات وجميع الخصائص اللي ممكن تحتاجها.", timestamp: "0:02" },
      { speaker: "العميل", text: "طيب شكراً، شكراً لحضرتك. مش مهتمة.", timestamp: "0:12" },
      { speaker: "البائع", text: "حضرتك دكتور تسمع تفاصيل؟", timestamp: "0:16" },
      { speaker: "العميل", text: "لا لا شكراً.", timestamp: "0:19" },
      { speaker: "البائع", text: "أه أقول لك إيه اديني شوية تفاصيل؟ اوكي معاكي دلوقتي تفاصيل زي ما أنت عايز، مثلا عرض السوفت وير، وعرض الديسك توب أبلكيشن، والإيتا، كل ده متوفر بالسبورت تيم كامل.", timestamp: "0:21" },
      { speaker: "العميل", text: "أعتقد أنها طريقة جيدة. ليكن هذا الأمر، تعالي نتحدث المساء.", timestamp: "0:35" },
      { speaker: "البائع", text: "تمام شكراً لحضرتك.", timestamp: "0:41" }
    ]
  };
}
