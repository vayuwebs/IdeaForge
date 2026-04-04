import { NextResponse } from 'next/server';
import { evaluateIdeaWithGemini } from '@/lib/gemini';
import { searchTavily } from '@/lib/tavily';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { ensureProfile } from '@/lib/profiles';

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    await ensureProfile(admin, user);

    const body = await request.json();
    const { name, description, targetMarket, capital, timeline } = body;

    if (!name || !description) {
      return NextResponse.json({ success: false, error: "Missing required fields." }, { status: 400 });
    }

    // 1. Research via Tavily
    const query = `market size and competitors for ${name} ${targetMarket}`;
    const competitors = await searchTavily(query);

    // 2. Evaluate via Gemini
    const evaluation = await evaluateIdeaWithGemini(
      name, description, targetMarket, capital, timeline, competitors
    );

    // 3. Save to Supabase tied to active user session constraint
    const { data: dbData, error } = await supabase
      .from('ideas')
      .insert({
        user_id: user.id,
        title: name,
        input_text: JSON.stringify({ description, targetMarket, capital, timeline }),
        overall_score: evaluation.score,
        result_json: evaluation
      })
      .select()
      .single();

    if (error) {
      console.error("Supabase Error:", error);
      throw new Error("Failed to save evaluation to database. " + error.message);
    }

    return NextResponse.json({ 
      success: true, 
      id: dbData?.id || '1', 
      evaluation 
    });

  } catch (error: any) {
    console.error("Evaluation API Error:", error);
    return NextResponse.json({ success: false, error: error.message || "Unknown error" }, { status: 500 });
  }
}
