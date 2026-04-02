const apiKey = process.env.TAVILY_API_KEY;

export async function searchTavily(query: string) {
  if (!apiKey) {
    console.log('[MOCK TAVILY] Reverting to mock search for:', query);
    await new Promise(resolve => setTimeout(resolve, 1000));
    return [
      { title: "Competitor 1 Report", url: "https://example.com/1", content: "They have 20% market share." },
      { title: "Competitor 2 Analysis", url: "https://example.com/2", content: "Struggling with fast delivery times." }
    ];
  }

  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      api_key: apiKey,
      query: query,
      search_depth: "basic",
      include_answer: false,
      max_results: 3
    })
  });

  if (!response.ok) {
    throw new Error(`Tavily API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.results || [];
}
