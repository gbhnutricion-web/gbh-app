// Con mucha gente pidiendo menú a la vez, el servidor puede pasar de los 75 s que espera la app y
// terminar el menú igualmente. Antes salía «no se pudo generar» y la persona repetía la petición, que
// cargaba más al servidor. Ahora se sigue mirando la base un rato más.
// Solo si se agotó el tiempo: sin red, o con un error del servidor, se avisa enseguida.
export const seguirEsperando = async ({ agotado, mirar, dormir, veces = 8, cada = 8000 }) => {
  if (!agotado) return null;
  for (let i = 0; i < veces; i++) {
    await dormir(cada);
    const plan = await mirar().catch(() => null);
    if (plan) return plan;
  }
  return null;
};
