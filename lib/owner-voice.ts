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
    
    // Default fallback to QUERY
    return { 
      intent: 'QUERY', 
      data: { 
        response: `I've analyzed your request: "${command}". However, without live integration to your database, I cannot retrieve the specific metrics.` 
      }, 
      originalCommand: command 
    };
  }

  const model = genAI.getGenerativeModel({ model: "gemini-2.5-pro" });
  
  const prompt = `
    You are an AI assistant for an executive named Arjun. Parse the following command and return structured JSON.
    Command: "${command}"
    
    Determine the intent and return one of these EXACT JSON structures:

    For EMAIL (drafting/sending emails):
    { "intent": "EMAIL", "data": { "to": "recipient name", "subject": "email subject", "draft": "full email body text" }, "originalCommand": "${command}" }

    For MEETING (scheduling events):
    { "intent": "MEETING", "data": { "title": "meeting title", "time": "when", "duration": "how long" }, "originalCommand": "${command}" }

    For TASK (creating tasks/reminders):
    { "intent": "TASK", "data": { "title": "task description", "priority": "High/Medium/Low", "assignee": "person name" }, "originalCommand": "${command}" }

    For QUERY (questions about data, analytics, finances, or general questions):
    { "intent": "QUERY", "data": { "response": "your detailed professional answer here" }, "originalCommand": "${command}" }

    Return ONLY valid JSON. No markdown, no explanation, just the JSON object.
  `;

  const result = await model.generateContent(prompt);
  try {
    const jsonStr = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(jsonStr);
  } catch (e) {
    throw new Error('Failed to parse AI command.');
  }
}
