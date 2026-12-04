export async function searchTavily(query: string) {
  console.log('[MOCK TAVILY] Reverting to mock search for:', query);
  await new Promise(resolve => setTimeout(resolve, 1000));
  return [
    { title: "Competitor 1 Report", url: "https://example.com/1", content: "They have 20% market share." },
    { title: "Competitor 2 Analysis", url: "https://example.com/2", content: "Struggling with fast delivery times." }
  ];
}
