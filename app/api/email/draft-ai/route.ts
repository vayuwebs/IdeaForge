import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export async function POST(request: Request) {
  try {
    const { emailContext, instruction } = await request.json();

    if (!genAI) {
      console.log('[MOCK AI DRAFT] Creating mock drafted email');
      await new Promise(resolve => setTimeout(resolve, 1500));
      return NextResponse.json({
        draft: `Hi Sarah,\n\nThanks for sending over the Q3 Marketing Budget spreadsheet. I've reviewed the digital spend allocations and everything looks great. Approved from my end!\n\nBest,\nArjun`
      });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro-latest" });
    
    const prompt = `
      You are drafting an email reply on behalf of Arjun, an executive.
      Original Email Context: ${emailContext}
      Instruction/Intent from Arjun: ${instruction}
      
      Draft a professional, concise, and friendly reply. 
      Only return the body of the email. Do not include subject lines or Markdown formatting wrappers.
    `;

    const result = await model.generateContent(prompt);
    
    return NextResponse.json({ draft: result.response.text().trim() });
  } catch (error: any) {
    console.error("AI Draft Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
