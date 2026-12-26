import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { prepararIdioma } from './i18n/capa.js'

// Teclado (MAESTRO-2026-1234): Intro o espacio sobre una zona con role="button" que no es un <button>
// la pulsa, como haría un botón de verdad.
document.addEventListener('keydown', (e) => {
  const el = e.target
  if ((e.key === 'Enter' || e.key === ' ') && el instanceof HTMLElement
      && el.getAttribute('role') === 'button' && el.tagName !== 'BUTTON') {
    e.preventDefault()
    el.click()
  }
})

const pintar = () => ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
// En alemán se espera al diccionario; en español e inglés se pinta al momento
const espera = prepararIdioma()
if (espera) espera.then(pintar, pintar)
else pintar()
