// Mensaje legible de un error de Supabase o de JavaScript.
export const errorText = (e: unknown) =>
  e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : 'Error desconocido';
