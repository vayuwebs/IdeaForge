import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export async function parseCommandIntent(command: string) {
  if (!genAI) {
    console.log('[MOCK COMMAND AI] Parsing:', command);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const lowerCmd = command.toLowerCase();
    
    if (lowerCmd.includes('email') || lowerCmd.includes('message')) {
      return { 
        intent: 'EMAIL', 
        data: { 
          to: 'Sarah Lee', 
          subject: 'Budget Finalization', 
          draft: 'Hi Sarah,\n\nI have reviewed the budget layout you submitted. It aligns with our goals for Q3. Please proceed.\n\nBest,\nArjun' 
        }, 
        originalCommand: command 
      };
    }
    
    if (lowerCmd.includes('meet') || lowerCmd.includes('schedule') || lowerCmd.includes('calendar')) {
      return { 
        intent: 'MEETING', 
        data: { 
          title: 'Quarterly Strategy Sync', 
          time: 'Tomorrow at 2:00 PM',
          duration: '1 Hour'
        }, 
        originalCommand: command 
      };
    }
    
    // Default fallback to TASK
    return { 
      intent: 'TASK', 
      data: { 
        title: command, 
        priority: 'High', 
        assignee: 'Arjun (Self)' 
      }, 
      originalCommand: command 
    };
  }

  const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro-latest" });
  
  const prompt = `
    You are an AI assistant parsing an executive's commands.
    Command: "${command}"
    
    Determine the intent: EMAIL, MEETING, or TASK.
    Extract relevant entities depending on the intent.
    Return JSON format: 
    { "intent": "EMAIL|MEETING|TASK", "data": { ...entities }, "originalCommand": "${command}" }
  `;

  const result = await model.generateContent(prompt);
  try {
    const jsonStr = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(jsonStr);
  } catch (e) {
    throw new Error('Failed to parse AI command.');
  }
}
