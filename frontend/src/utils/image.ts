// Valida que un valor pueda usarse como src de una imagen sin provocar
// errores de red en la consola. El backend puede devolver placeholders
// inválidos (p. ej. "data:image/png;base64,PLACEHOLDER_EVIDENCE") que al
// cargarse en un <img> lanzan ERR_INVALID_URL.
export const isValidImageSrc = (src: string | null | undefined): boolean => {
  if (!src || !src.trim()) return false;
  const value = src.trim();
  // Placeholders de evidencia que no contienen una imagen real.
  if (/placeholder/i.test(value)) return false;
  // Data URL válida: debe tener un cuerpo base64 no vacío.
  if (value.startsWith('data:')) {
    const body = value.split(',')[1] ?? '';
    return value.includes(';base64,') && body.length > 0;
  }
  // Cualquier otra fuente (http/https, blob, etc.).
  return /^(https?:)?\/\//.test(value) || value.startsWith('blob:');
};