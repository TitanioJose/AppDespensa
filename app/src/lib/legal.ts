import * as WebBrowser from 'expo-web-browser';
import { urlDatos } from './almacen';

// Páginas públicas de las políticas, publicadas con GitHub Pages junto a los precios (docs/legal).
// Las tiendas de apps (Google Play y App Store) piden un Aviso de Privacidad en una URL pública.
export const PRIVACIDAD_URL = () => `${urlDatos()}legal/privacidad.html`;
export const TERMINOS_URL = () => `${urlDatos()}legal/terminos.html`;

export const abrirPrivacidad = () => WebBrowser.openBrowserAsync(PRIVACIDAD_URL());
export const abrirTerminos = () => WebBrowser.openBrowserAsync(TERMINOS_URL());
