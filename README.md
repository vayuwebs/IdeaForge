# IdeaForge Management Suite

IdeaForge is an AI-powered Business Idea Evaluator and Management Suite. This application leverages Next.js 14 (App Router), Tailwind CSS, Shadcn UI, Supabase, and Google Gemini 1.5 to provide a holistic view of evaluating ideas, tracking tasks, sending AI-assisted emails, scheduling Google Calendar events, and generating comprehensive pitch decks.

## Features Included
1. **AI Idea Evaluation Pipeline**: Analyze new business ideas using Gemini, with structure, market, and final weighted scoring.
2. **AI Command Centre**: Interact with a multi-modal assistant to send emails, schedule meetings, or query your tasks.
3. **Multi-Account Email**: Manage multiple Gmail accounts with an AI co-pilot capturing the owner's voice.
4. **Google Calendar + Meet**: Deep integration with Google Workspace to plan out ideas and organize team syncs.
5. **Project Management Modules**: Built-in support for Staff directory, Kanban Tasks, Financial breakdown, and Notes.
6. **Export Documents**: 1-click Export to PDF and 10-slide PowerPoint (PPTX) Generator for pitch decks.

## Environment Variables

For this project to fully function, a number of third-party API keys are required. Create a `.env.local` file in the root directory:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Google Gemini AI
GEMINI_API_KEY=your_gemini_api_key

# Google Workspace / OAuth Credentials
# You need a GCP project with Gmail and Calendar APIs enabled.
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback

# Tavily API (Search for Market Context if needed)
TAVILY_API_KEY=your_tavily_api_key
```

> **Note**: For local development and demonstration, if these keys are missing, the UI remains fully navigable with mock datasets, however actual AI generation or fetching real emails will naturally fail or return stub responses where implemented.

## Running the Application

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) with your browser to explore the modules.

## Deployment

This app is easily deployed to Vercel. Be sure to include all environmental variables in the Vercel project settings prior to your first deployment.
