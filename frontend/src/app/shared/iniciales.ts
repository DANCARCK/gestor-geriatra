export function iniciales(...partes: (string | undefined)[]): string {
  return partes
    .filter((parte): parte is string => parte !== undefined && parte.trim() !== '')
    .slice(0, 2)
    .map((parte) => parte.trim()[0].toUpperCase())
    .join('');
}
