import { Config } from "@remotion/cli/config";
import fs from "fs";
// Navegador local (en este entorno no se puede descargar Chrome). REMOTION_BROWSER lo sobrescribe.
const local = ["/opt/pw-browsers/chromium_headless_shell", "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", "/opt/pw-browsers/chromium"].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
if (process.env.REMOTION_BROWSER || local) Config.setBrowserExecutable(process.env.REMOTION_BROWSER || local!);
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setChromiumOpenGlRenderer("swiftshader");
Config.setConcurrency(3);
