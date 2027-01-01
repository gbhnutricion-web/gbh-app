// Runtime de JSX de la app (vite.config.js → jsxImportSource): el de React, con los textos pasados por capa.js.
// Con español o inglés devuelve las propiedades tal cual.
import * as R from "react/jsx-runtime";
import { propiedades } from "./capa.js";
import { conIconos } from "../iconosJsx.js";
export const Fragment = R.Fragment;
const visible = (t) => typeof t === "string" || t === R.Fragment;
export const jsx = (t, p, k) => R.jsx(t, visible(t) ? conIconos(t, propiedades(t, p)) : p, k);
export const jsxs = (t, p, k) => R.jsxs(t, visible(t) ? conIconos(t, propiedades(t, p)) : p, k);
