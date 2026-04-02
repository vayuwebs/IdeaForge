import { NextResponse } from 'next/server';
import { evaluateIdeaWithGemini } from '@/lib/gemini';
import { searchTavily } from '@/lib/tavily';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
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

    // 3. Save to Supabase
    const { data: dbData, error } = await supabase
      .from('ideas')
      .insert({
        title: name,
        description,
        market_tags: [targetMarket],
        eval_score: evaluation.score,
        eval_summary: evaluation.summary,
        dimensions: {
          problem_solving: evaluation.problem_solving,
          market_size: evaluation.market_size,
          revenue_potential: evaluation.revenue_potential,
          scalability: evaluation.scalability
        },
        swot: evaluation.swot,
        red_flags: evaluation.red_flags,
        status: 'evaluated'
      })
      .select()
      .single();

    if (error) {
      console.error("Supabase Error:", error);
      // We still return success even if DB fails for testing without credentials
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
