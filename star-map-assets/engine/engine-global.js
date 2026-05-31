"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.engineGlobal = engineGlobal;
/**
 * JS realm global used by the Celestial engine for shared state (cfg, euler,
 * projections, etc.). Under JSDOM, code run via `window.eval` uses that
 * document's realm global — distinct per `JSDOM` instance and isolated from
 * Node's `global`. Never copy per-render engine state onto `global`.
 */
function engineGlobal() {
    return globalThis;
}
