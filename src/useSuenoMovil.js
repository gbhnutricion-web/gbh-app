// El sueño, solo (2-ene-2027). Lee al abrir la app y al volver a ella: una noche no cambia en vivo.
// Con 7 horas o más marca la misión de hoy una vez; nunca la desmarca. El permiso lo pide la app una
// sola vez por móvil, con Inicio a la vista y nunca el mismo día que pidió el de los pasos.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { suenoDisponible, permisoSueno, pedirPermisoSueno, leerSueno, abrirAjustesSueno } from './suenoNativo';
import { estadoSueno, debeMarcar, fundirNoches, claveNoche } from './motorSueno';

const ESPERA_PEDIR_MS = 2500;
const ESPERA_MARCAR_MS = 1800;

export function useSuenoMovil({ nativo, activo, perfilId, hoyKey, puedePedir, libre, yaMarcado, marcar,
  nochesGuardadas, guardarNoches, leerLocal, escribirLocal }) {
  const kCfg = perfilId ? `gbh:suenoMovil:${perfilId}` : null;
  const [cfg, setCfg] = useState(() => (kCfg && leerLocal(kCfg, null)) || {});     // {pedido, marcado} en ESTE móvil
  const [disponible, setDisponible] = useState(false);
  const [permiso, setPermiso] = useState('desconocido');
  const [noches, setNoches] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const plataforma = (() => { try { return Capacitor.getPlatform(); } catch { return 'web'; } })();
  const refs = useRef({});
  refs.current = { nochesGuardadas, guardarNoches, escribirLocal, leerLocal, marcar, cfg };

  useEffect(() => { setCfg((kCfg && refs.current.leerLocal(kCfg, null)) || {}); setNoches(null); }, [kCfg]);

  const guardarCfg = useCallback((p) => {
    const n = { ...refs.current.cfg, ...p };
    refs.current.cfg = n; setCfg(n);
    if (kCfg) refs.current.escribirLocal(kCfg, n);
  }, [kCfg]);

  const mirar = useCallback(async () => {
    if (!nativo || !activo || !perfilId) return;
    const d = await suenoDisponible();
    setDisponible(d);
    if (!d) return;
    let p = await permisoSueno();
    if (p === 'pendiente' && refs.current.cfg.pedido) p = 'denegado';     // ya se preguntó y dijo que no
    setPermiso(p);
    if (p !== 'concedido') return;
    const n = await leerSueno(new Date());
    if (!n) return;
    setNoches(n);
    const f = fundirNoches(refs.current.nochesGuardadas, n);
    if (f) refs.current.guardarNoches(f);
  }, [nativo, activo, perfilId]);

  useEffect(() => {
    mirar();
    const on = () => { if (document.visibilityState === 'visible') mirar(); };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, [mirar, hoyKey]);

  const pedir = useCallback(async () => {
    if (ocupado) return;
    setOcupado(true);
    try {
      guardarCfg({ pedido: claveNoche(new Date()) });
      setPermiso(await pedirPermisoSueno());
    } finally { setOcupado(false); }
    mirar();
  }, [ocupado, guardarCfg, mirar]);

  const minutos = noches ? noches[hoyKey] : undefined;
  const estado = estadoSueno({ nativo, activo, disponible, permiso, minutos });

  // El permiso, sin que haya que pulsar nada.
  useEffect(() => {
    if (estado !== 'pedir' || !puedePedir || ocupado || cfg.pedido) return undefined;
    const t = setTimeout(pedir, ESPERA_PEDIR_MS);
    return () => clearTimeout(t);
  }, [estado, puedePedir, ocupado, cfg.pedido, pedir]);

  // Siete horas: la misión se marca sola. `marcado` evita repetir premio si el registro aún no ha bajado.
  const toca = estado === 'vivo' && debeMarcar({ minutos, yaMarcado, marcadoSolo: cfg.marcado === hoyKey });
  useEffect(() => {
    if (!toca || !libre) return undefined;
    const t = setTimeout(() => { guardarCfg({ marcado: hoyKey }); refs.current.marcar(minutos); }, ESPERA_MARCAR_MS);
    return () => clearTimeout(t);
  }, [toca, libre, hoyKey, minutos, guardarCfg]);

  return { estado, plataforma, minutos, ocupado, pedir, abrirAjustes: abrirAjustesSueno };
}
