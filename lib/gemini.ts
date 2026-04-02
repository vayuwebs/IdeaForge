import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export async function evaluateIdeaWithGemini(
  name: string, 
  description: string, 
  targetMarket: string, 
  capital: string, 
  timeline: string,
  competitors: any[]
) {
  if (!genAI) {
    console.log('[MOCK GEMINI] Generating mock evaluation for:', name);
    // Return mock data for testing UI without API key
    await new Promise(resolve => setTimeout(resolve, 2000));
    return {
      score: 79,
      summary: "Strong market timing with moderate execution risk. The high upfront infrastructure cost is balanced by significant long-term unit economics improvements.",
      problem_solving: 92,
      market_size: 88,
      revenue_potential: 74,
      scalability: 81,
      swot: {
        strengths: ["Patented quiet-motor technology", "First-mover in urban zones"],
        weaknesses: ["High maintenance costs", "Battery life constraints"],
        opportunities: ["Medicine delivery expansion", "Carbon credit monetization"],
        threats: ["Local aviation law shifts", "Established player adoption"]
      },
      red_flags: [
        {
          title: "Regulatory Approvals",
          severity: "High Severity",
          description: "DGCA permissions are pending in target Tier-1 cities.",
          fix: "Partner with established drone logistics firms."
        }
      ]
    };
  }

  const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro-latest" });
  
  const prompt = `
    You are an expert venture capitalist. Evaluate the following business idea:
    Name: ${name}
    Description: ${description}
    Target Market: ${targetMarket}
    Startup Capital: ${capital}
    Timeline: ${timeline}
    Competitor Data: ${JSON.stringify(competitors)}
    
    Provide your evaluation in strict JSON format matching this structure:
    {
      "score": number (0-100),
      "summary": "short summary paragraph",
      "problem_solving": number,
      "market_size": number,
      "revenue_potential": number,
      "scalability": number,
      "swot": {
        "strengths": ["list"], "weaknesses": ["list"], "opportunities": ["list"], "threats": ["list"]
      },
      "red_flags": [
        { "title": "string", "severity": "High/Medium/Low", "description": "string", "fix": "string" }
      ]
    }
  `;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  
  try {
    // Basic sanitization to parse JSON out of potential markdown blocks
    const jsonStr = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("Failed to parse Gemini response", responseText);
    throw new Error("Failed to parse AI evaluation.");
  }
}
