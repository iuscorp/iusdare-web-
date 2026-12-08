import "@fontsource-variable/inter";
import { Easing } from "remotion";

/** Tokens de marca Iris Notificaciones. No inventar colores fuera de esta lista. */
export const C = {
  accent: "#007BEE", // azul Iris: solo acentos
  ink: "#0D0D0D",
  ink2: "#4A4F57",
  paper: "#FFFFFF", // fondo blanco de títulos (pedido de Jaritza: primer frame en fondo blanco)
  light: "#F3F4F6",
  line: "#D8DBDF",
  dark: "#090909",
};
export const FONT = "'Inter Variable', Inter, system-ui, sans-serif";
export const EASE = { out: Easing.bezier(0.16, 1, 0.3, 1), inOut: Easing.bezier(0.65, 0, 0.35, 1) };
export const FORMATS = { reel: { w: 1080, h: 1920 }, landscape: { w: 1920, h: 1080 } } as const;
export type FormatId = keyof typeof FORMATS;
/** escala tipográfica: en 9:16 manda el ancho, en 16:9 el alto */
export const unit = (w: number, h: number) => (w > h ? (1.15 * h) / 1080 : w / 1080);
