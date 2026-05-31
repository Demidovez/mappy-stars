"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.poles = exports.eulerAngles = void 0;
exports.projectionTween = projectionTween;
/* global Celestial, projections, has, d3 */
const engine_global_1 = require("./engine-global");
const util_1 = require("./util");
//Flipped projection generated on the fly
Celestial.projection = function (projection) {
    let p, raw, forward;
    if (!(0, util_1.has)((0, engine_global_1.engineGlobal)().projections, projection)) {
        throw new Error("Projection not supported: " + projection);
    }
    p = (0, engine_global_1.engineGlobal)().projections[projection];
    if (p.arg !== null) {
        raw = d3.geo[projection].raw(p.arg);
    }
    else {
        raw = d3.geo[projection].raw;
    }
    forward = function (λ, φ) {
        const coords = raw(-λ, φ);
        return coords;
    };
    forward.invert = function (x, y) {
        try {
            const coords = raw.invert(x, y);
            if (coords) {
                coords[0] = -coords[0];
            }
            return coords;
        }
        catch (e) {
            console.log(e);
        }
    };
    return d3.geo.projection(forward);
};
function projectionTween(a, b) {
    let α;
    function raw(λ, φ) {
        const pa = a([(λ *= 180 / Math.PI), (φ *= 180 / Math.PI)]), pb = b([λ, φ]);
        return [(1 - α) * pa[0] + α * pb[0], (α - 1) * pa[1] - α * pb[1]];
    }
    const prj = d3.geo.projection(raw).scale(1);
    const center = prj.center;
    const translate = prj.translate;
    prj.alpha = function (_) {
        if (!arguments.length)
            return α;
        α = +_;
        const ca = a.center(), cb = b.center(), ta = a.translate(), tb = b.translate();
        center([(1 - α) * ca[0] + α * cb[0], (1 - α) * ca[1] + α * cb[1]]);
        translate([(1 - α) * ta[0] + α * tb[0], (1 - α) * ta[1] + α * tb[1]]);
        return prj;
    };
    prj.translate = undefined;
    prj.center = undefined;
    return prj.alpha(0);
}
(0, engine_global_1.engineGlobal)().projectionTween = projectionTween;
exports.eulerAngles = {
    equatorial: [0.0, 0.0, 0.0],
    ecliptic: [0.0, 0.0, 23.4393],
    galactic: [93.5949, 28.9362, -58.5988],
    supergalactic: [137.31, 59.5283, 57.7303],
};
exports.poles = {
    equatorial: [0.0, 90.0],
    ecliptic: [-90.0, 66.5607],
    galactic: [-167.1405, 27.1283],
    supergalactic: [-76.2458, 15.7089],
};
(0, engine_global_1.engineGlobal)().eulerAngles = exports.eulerAngles;
(0, engine_global_1.engineGlobal)().poles = exports.poles;
Celestial.eulerAngles = function () {
    return exports.eulerAngles;
};
Celestial.poles = function () {
    return exports.poles;
};
