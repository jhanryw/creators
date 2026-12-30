/** Remove caracteres de controle e neutraliza fórmulas (=, +, -, @) antes de ir para a planilha. */
export function sheetSafe(value: string): string {
  const clean = value.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028\u2029]/g, ' ').trim();
  return /^[=+\-@]/.test(clean) ? `'${clean}` : clean;
}
