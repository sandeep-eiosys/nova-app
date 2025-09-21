// dirname-loader.mjs
import { fileURLToPath } from "url";
import path from "path";

export function resolve(specifier, context, defaultResolve) {
  return defaultResolve(specifier, context, defaultResolve);
}

export async function load(url, context, defaultLoad) {
  // Inject polyfill so vite.config.ts can use import.meta.dirname
  if (!("dirname" in import.meta)) {
    Object.defineProperty(import.meta, "dirname", {
      get() {
        return path.dirname(fileURLToPath(import.meta.url));
      },
    });
  }

  return defaultLoad(url, context, defaultLoad);
}
