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

function normalizeList(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).filter(Boolean);
  }
  return [String(value)];
}

export async function generatePDF(data: ExportPayload): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed = 24) => {
    if (y + needed <= pageHeight - margin) return;
    doc.addPage();
    y = margin;
  };

  const writeParagraph = (text: string, size = 11, color = '#334155', gap = 18) => {
    doc.setFontSize(size);
    doc.setTextColor(color);
    const lines = doc.splitTextToSize(text || 'N/A', contentWidth);
    const blockHeight = lines.length * (size + 4);
    ensureSpace(blockHeight + gap);
    doc.text(lines, margin, y);
    y += blockHeight + gap;
  };

  const writeListSection = (title: string, items: string[], color: string) => {
    if (items.length === 0) return;
    ensureSpace(54);
    doc.setFontSize(13);
    doc.setTextColor(color);
    doc.text(title, margin, y);
    y += 18;

    items.forEach((item) => {
      const lines = doc.splitTextToSize(`- ${item}`, contentWidth);
      const blockHeight = lines.length * 15;
      ensureSpace(blockHeight + 8);
      doc.setFontSize(10.5);
      doc.setTextColor('#334155');
      doc.text(lines, margin, y);
      y += blockHeight + 8;
    });
    y += 6;
  };

  const swot = data.result?.swot || {};
  const redFlags = Array.isArray(data.result?.red_flags) ? data.result?.red_flags : [];

  doc.setFillColor(15, 23, 42);
  doc.roundedRect(margin, y, contentWidth, 116, 20, 20, 'F');
  doc.setTextColor('#ffffff');
  doc.setFontSize(12);
  doc.text('IdeaForge Evaluation Report', margin + 20, y + 28);
  doc.setFontSize(24);
  doc.text(data.title, margin + 20, y + 56);
  doc.setFontSize(14);
  doc.setTextColor('#93c5fd');
  doc.text(`Overall score: ${data.score}/100`, margin + 20, y + 84);
  y += 144;

  doc.setFontSize(12);
  doc.setTextColor('#2563eb');
  doc.text('Executive Summary', margin, y);
  y += 20;
  writeParagraph(data.summary || 'No summary available.', 12, '#0f172a', 24);

  ensureSpace(88);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 72, 16, 16, 'F');
  doc.setFontSize(11);
  doc.setTextColor('#64748b');
  doc.text('Target market', margin + 18, y + 24);
  doc.text('Capital', margin + contentWidth / 3 + 6, y + 24);
  doc.text('Timeline', margin + (contentWidth / 3) * 2 - 6, y + 24);
  doc.setFontSize(14);
  doc.setTextColor('#0f172a');
  doc.text(data.input?.targetMarket || 'N/A', margin + 18, y + 48);
  doc.text(data.input?.capital || 'N/A', margin + contentWidth / 3 + 6, y + 48);
  doc.text(data.input?.timeline || 'N/A', margin + (contentWidth / 3) * 2 - 6, y + 48);
  y += 96;

  doc.setFontSize(12);
  doc.setTextColor('#2563eb');
  doc.text('Business Description', margin, y);
  y += 20;
  writeParagraph(data.input?.description || 'No description available.', 11, '#334155', 24);

  writeListSection('Strengths', normalizeList(swot.strengths), '#15803d');
  writeListSection('Weaknesses', normalizeList(swot.weaknesses), '#b91c1c');
  writeListSection('Opportunities', normalizeList(swot.opportunities), '#1d4ed8');
  writeListSection('Threats', normalizeList(swot.threats), '#b45309');

  if (redFlags.length > 0) {
    const normalizedFlags = redFlags.map((flag: any) =>
      typeof flag === 'string'
        ? flag
        : [flag.title || flag.name || 'Issue', flag.description || flag.detail || '', flag.fix ? `Fix: ${flag.fix}` : '']
            .filter(Boolean)
            .join(' - ')
    );
    writeListSection('Red Flags', normalizedFlags, '#b45309');
  }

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
