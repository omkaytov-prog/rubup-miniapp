// Инъекция Buffer в браузерный бандл (нужно @ton/*). Выполняется esbuild'ом
// ПЕРЕД кодом модулей (--inject), поэтому Buffer доступен на этапе их загрузки.
import { Buffer as _Buffer } from "buffer";
if (typeof globalThis.Buffer === "undefined") globalThis.Buffer = _Buffer;
