import * as R from "react/jsx-dev-runtime";
import { propiedades } from "./capa.js";
import { conIconos } from "../iconosJsx.js";
export const Fragment = R.Fragment;
export const jsxDEV = (t, p, ...r) => R.jsxDEV(t, typeof t === "string" || t === R.Fragment ? conIconos(t, propiedades(t, p, true)) : p, ...r);
