export async function generateEditalStudyContent(accessToken, { subject, topics }) {
  const response = await fetch('/api/edital-study-content', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify({ subject, topics })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Não foi possível gerar o material.');
  return result;
}
