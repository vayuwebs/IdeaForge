export async function generatePDF(data: any): Promise<void> {
  console.log('[MOCK EXPORT] Generating PDF...', data);
  
  // Simulate network generation delay
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  const content = `Mock IdeaForge PDF Report for: ${data.id}\nTo implement real PDFs, install \`jspdf\` or \`pdfmake\`.\n`;
  const blob = new Blob([content], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `ideaforge-report-${data.id}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  
  window.URL.revokeObjectURL(url);
}

export async function generatePitchDeck(data: any): Promise<void> {
  console.log('[MOCK EXPORT] Generating Pitch Deck...', data);
  
  // Simulate heavy processing delay
  await new Promise(resolve => setTimeout(resolve, 2500));
  
  const content = `Mock IdeaForge Pitch Deck\nTo implement real presentations, install \`pptxgenjs\`.\n`;
  const blob = new Blob([content], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  const url = window.URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `ideaforge-deck-${data.id}.pptx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  
  window.URL.revokeObjectURL(url);
}
