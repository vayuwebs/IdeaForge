import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { startTimer } from '@/lib/perf';

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export async function POST(request: Request) {
  const timer = startTimer('api.email.draft');
  try {
    const { emailContext, instruction } = await request.json();

    if (!genAI) {
      console.log('[MOCK AI DRAFT] Creating mock drafted email');
      await new Promise(resolve => setTimeout(resolve, 1500));
      timer.end({ mock: true });
      return NextResponse.json({
        draft: `Hi Sarah,\n\nThanks for sending over the Q3 Marketing Budget spreadsheet. I've reviewed the digital spend allocations and everything looks great. Approved from my end!\n\nBest,\nArjun`
      });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    
    const prompt = `
      You are drafting an email reply on behalf of Arjun, an executive.
      Original Email Context: ${emailContext}
      Instruction/Intent from Arjun: ${instruction}
      
      Draft a professional, concise, and friendly reply. 
      Only return the body of the email. Do not include subject lines or Markdown formatting wrappers.
    `;

    const result = await model.generateContent(prompt);
    timer.end();
    return NextResponse.json({ draft: result.response.text().trim() });
  } catch (error: any) {
    console.error("AI Draft Error:", error);
    timer.end({ error: true });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
