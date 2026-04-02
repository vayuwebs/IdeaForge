import { NextResponse } from 'next/server';
import { parseCommandIntent } from '@/lib/owner-voice';

export async function POST(request: Request) {
  try {
    const { command } = await request.json();
    
    if (!command) {
      return NextResponse.json({ success: false, error: "Command string required" }, { status: 400 });
    }

    const parsed = await parseCommandIntent(command);
    return NextResponse.json({ success: true, parsed });

  } catch (error: any) {
    console.error("Command AI Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
