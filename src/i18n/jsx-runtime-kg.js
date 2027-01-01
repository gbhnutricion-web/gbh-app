// Como jsx-runtime.js, pero sin pasar los kg a libras: la halterofilia se compite en kg en todo el mundo.
import * as R from "react/jsx-runtime";
import { propiedades } from "./capa.js";
import { conIconos } from "../iconosJsx.js";
export const Fragment = R.Fragment;
const visible = (t) => typeof t === "string" || t === R.Fragment;
export const jsx = (t, p, k) => R.jsx(t, visible(t) ? conIconos(t, propiedades(t, p, true)) : p, k);
export const jsxs = (t, p, k) => R.jsxs(t, visible(t) ? conIconos(t, propiedades(t, p, true)) : p, k);
