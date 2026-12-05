function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

export function coincide(consulta: string, ...campos: string[]): boolean {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) {
    return true;
  }
  const texto = normalizar(campos.join(' '));
  return palabras.every((palabra) => texto.includes(palabra));
}
