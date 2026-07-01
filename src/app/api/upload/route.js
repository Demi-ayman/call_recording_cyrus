import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { saveCall } from '@/lib/db';
import { analyzeSalesCall } from '@/lib/ai';

// Allow this route up to 5 minutes to complete — required for long call transcription
export const maxDuration = 300;


export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const date = formData.get('date') || new Date().toISOString().split('T')[0];
    const notes = formData.get('notes') || '';
    const provider = formData.get('provider') || 'groq'; // Default to Groq

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'لم يتم تقديم أي ملف صوتي. الرجاء اختيار ملف أولاً.' }, { status: 400 });
    }

    // Verify it is an audio file
    if (!file.type.startsWith('audio/')) {
      return NextResponse.json({ error: 'الملف المرفوع ليس ملفاً صوتياً.' }, { status: 400 });
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Ensure uploads directory exists
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await fs.mkdir(uploadsDir, { recursive: true });

    // Generate unique file name and path
    const fileId = crypto.randomUUID();
    const originalExt = path.extname(file.name) || '.mp3';
    const filename = `${fileId}${originalExt}`;
    const filePath = path.join(uploadsDir, filename);

    // Save audio file locally
    await fs.writeFile(filePath, buffer);
    const audioPath = `/uploads/${filename}`;

    console.log(`Saved uploaded file to ${filePath}. Starting Arabic AI analysis using provider: ${provider}...`);

    // Call chosen STT/LLM provider pipeline to transcribe and analyze the call in Arabic
    let analysisResult;
    try {
      analysisResult = await analyzeSalesCall(filePath, file.type, provider);
    } catch (aiError) {
      console.error('AI Analysis failed, cleaning up file:', aiError);
      // Clean up uploaded file if analysis fails
      try {
        await fs.unlink(filePath);
      } catch (err) {
        // ignore
      }
      return NextResponse.json({ 
        error: `فشل تحليل الذكاء الاصطناعي: ${aiError.message}. يرجى التحقق من إعداد مفتاح API الخاص بالنموذج المختار.` 
      }, { status: 500 });
    }

    // Save call record to database (incorporating full analysis results)
    const callRecord = {
      id: fileId,
      date,
      notes,
      provider, // Record the AI model provider used
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      audioPath,
      // Merge analysis results
      score: analysisResult.score || 0,
      summary: analysisResult.summary || '',
      rootCause: analysisResult.rootCause || '',
      talkListenRatio: analysisResult.talkListenRatio || '',
      longestMonologue: analysisResult.longestMonologue || '',
      openQuestionsCount: analysisResult.openQuestionsCount || 0,
      negativeSellerBehaviors: analysisResult.negativeSellerBehaviors || '',
      negativeClientBehaviors: analysisResult.negativeClientBehaviors || '',
      strengths: analysisResult.strengths || [],
      improvements: analysisResult.improvements || [],
      sbiFeedback: analysisResult.sbiFeedback || '',
      activeProcess: analysisResult.activeProcess !== undefined ? analysisResult.activeProcess : true,
      activeProcessReason: analysisResult.activeProcessReason || '',
      actionItems: analysisResult.actionItems || [],
      transcript: analysisResult.transcript || [],
    };

    const savedRecord = await saveCall(callRecord);
    console.log(`Call record ${fileId} successfully analyzed via ${provider} and saved.`);

    return NextResponse.json(savedRecord);

  } catch (error) {
    console.error('Error in /api/upload:', error);
    return NextResponse.json({ error: `فشلت معالجة الرفع: ${error.message}` }, { status: 500 });
  }
}
