type ExportPayload = {
  id: string;
  title: string;
  score: number;
  summary: string;
  input?: {
    description?: string;
    targetMarket?: string;
    capital?: string;
    timeline?: string;
  };
  result?: Record<string, any>;
};

export async function generatePDF(data: ExportPayload): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();

  doc.setFontSize(20);
  doc.text(data.title, 20, 20);
  doc.setFontSize(12);
  doc.text(`Overall score: ${data.score}/100`, 20, 30);

  const summaryLines = doc.splitTextToSize(data.summary || 'No summary available.', 170);
  doc.text(summaryLines, 20, 42);

  const details = [
    `Target market: ${data.input?.targetMarket || 'N/A'}`,
    `Capital: ${data.input?.capital || 'N/A'}`,
    `Timeline: ${data.input?.timeline || 'N/A'}`,
  ];
  doc.text(details, 20, 72);

  const descriptionLines = doc.splitTextToSize(data.input?.description || 'No description available.', 170);
  doc.text('Business summary', 20, 92);
  doc.text(descriptionLines, 20, 102);

  doc.save(`ideaforge-report-${data.id}.pdf`);
}

export async function generatePitchDeck(data: ExportPayload): Promise<void> {
  const swot = data.result?.swot || {};
  const redFlags = Array.isArray(data.result?.red_flags) ? data.result.red_flags : [];
  const outline = [
    `${data.title} Pitch Outline`,
    `Overall score: ${data.score}/100`,
    '',
    'Executive summary',
    data.summary || 'No summary available.',
    '',
    'Business snapshot',
    `Target market: ${data.input?.targetMarket || 'N/A'}`,
    `Capital: ${data.input?.capital || 'N/A'}`,
    `Timeline: ${data.input?.timeline || 'N/A'}`,
    '',
    'Business description',
    data.input?.description || 'No description available.',
    '',
    'SWOT',
    `Strengths: ${(swot.strengths || []).join(', ') || 'N/A'}`,
    `Weaknesses: ${(swot.weaknesses || []).join(', ') || 'N/A'}`,
    `Opportunities: ${(swot.opportunities || []).join(', ') || 'N/A'}`,
    `Threats: ${(swot.threats || []).join(', ') || 'N/A'}`,
    '',
    'Red flags',
    redFlags.map((flag: any) => `- ${flag.title || flag}`).join('\n') || 'None',
  ].join('\n');

  const blob = new Blob([outline], { type: 'text/plain;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ideaforge-deck-outline-${data.id}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
