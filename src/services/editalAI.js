export async function organizeEditalWithAI(accessToken, { text, title }) {
  const response = await fetch('/api/edital-assist', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify({ text, title })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Não foi possível organizar o edital.');
  return result.disciplines || [];
}
