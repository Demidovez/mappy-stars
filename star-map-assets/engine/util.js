"use strict";
/* global τ, halfπ, deg2rad, parentElement, d3 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.tau = exports.quarterPi = exports.halfPi = exports.epsilon = exports.Trig = void 0;
exports.$ = $;
exports.px = px;
exports.Round = Round;
exports.sign = sign;
exports.pad = pad;
exports.has = has;
exports.when = when;
exports.isNumber = isNumber;
exports.isArray = isArray;
exports.isObject = isObject;
exports.isFunction = isFunction;
exports.isValidDate = isValidDate;
exports.fileExists = fileExists;
exports.findPos = findPos;
exports.hasParent = hasParent;
exports.attach = attach;
exports.stopPropagation = stopPropagation;
exports.dateDiff = dateDiff;
exports.dateParse = dateParse;
exports.interpolateAngle = interpolateAngle;
exports.cartesian = cartesian;
exports.cartesianCross = cartesianCross;
exports.cartesianNormalizeInPlace = cartesianNormalizeInPlace;
exports.longitude = longitude;
exports.arrayfy = arrayfy;
exports.poligonContains = poligonContains;
function $(id) {
    return document.querySelector(parentElement + " #" + id);
}
function px(n) {
    return n + "px";
}
function Round(x, dg) {
    return Math.round(Math.pow(10, dg) * x) / Math.pow(10, dg);
}
function sign(x) {
    return x ? (x < 0 ? -1 : 1) : 0;
}
function pad(n) {
    return n < 10 ? "0" + n : n;
}
function has(o, key) {
    return o !== null && Object.prototype.hasOwnProperty.call(o, key);
}
function when(o, key, val) {
    return o !== null && Object.prototype.hasOwnProperty.call(o, key)
        ? o[key]
        : val;
}
function isNumber(n) {
    return n !== null && !isNaN(parseFloat(n)) && isFinite(n);
}
function isArray(o) {
    return o !== null && Object.prototype.toString.call(o) === "[object Array]";
}
function isObject(o) {
    const type = typeof o;
    return type === "function" || (type === "object" && !!o);
}
function isFunction(o) {
    return typeof o == "function";
}
function isValidDate(d) {
    return d && d instanceof Date && !isNaN(d.getTime());
}
function fileExists(url) {
    const http = new XMLHttpRequest();
    http.open("HEAD", url, false);
    try {
        http.send();
        return http.status != 404;
    }
    catch (e) {
        return false;
    }
}
function findPos(o) {
    let l = 0, t = 0;
    let curr = o;
    if (curr.offsetParent) {
        do {
            l += curr.offsetLeft;
            t += curr.offsetTop;
            curr = curr.offsetParent;
        } while (curr !== null);
    }
    return [l, t];
}
function hasParent(t, id) {
    let curr = t;
    while (curr && curr.parentNode) {
        if (curr.id === id)
            return true;
        curr = curr.parentNode;
    }
    return false;
}
function attach(node, event, func) {
    if (node.addEventListener)
        node.addEventListener(event, func, false);
    else if (node.attachEvent)
        node.attachEvent("on" + event, func);
}
function stopPropagation(e) {
    if (typeof e.stopPropagation != "undefined")
        e.stopPropagation();
    else
        e.cancelBubble = true;
}
function dateDiff(dt1, dt2, type) {
    let diff = dt2.valueOf() - dt1.valueOf();
    const tp = type || "d";
    switch (tp) {
        case "y":
        case "yr":
            diff /= 31556926080;
            break;
        case "m":
        case "mo":
            diff /= 2629800000;
            break;
        case "d":
        case "dy":
            diff /= 86400000;
            break;
        case "h":
        case "hr":
            diff /= 3600000;
            break;
        case "n":
        case "mn":
            diff /= 60000;
            break;
        case "s":
        case "sec":
            diff /= 1000;
            break;
        case "ms":
            break;
    }
    return Math.floor(diff);
}
function dateParse(s) {
    if (!s)
        return;
    let t = s.split(".");
    if (t.length < 1)
        return;
    t = t[0].split("-");
    t[0] = t[0].replace(/\D/g, "");
    if (!t[0])
        return;
    t[1] = t[1] ? t[1].replace(/\D/g, "") : "1";
    t[2] = t[2] ? t[2].replace(/\D/g, "") : "1";
    //Fraction -> h:m:s
    return new Date(Date.UTC(parseInt(t[0]), parseInt(t[1]) - 1, parseInt(t[2])));
}
function interpolateAngle(a1, a2) {
    a1 = (a1 * deg2rad + τ) % τ;
    a2 = (a2 * deg2rad + τ) % τ;
    if (Math.abs(a1 - a2) > Math.PI) {
        if (a1 > a2)
            a1 = a1 - τ;
        else if (a2 > a1)
            a2 = a2 - τ;
    }
    return d3.interpolateNumber(a1 / deg2rad, a2 / deg2rad);
}
exports.Trig = {
    sinh: function (val) {
        return (Math.pow(Math.E, val) - Math.pow(Math.E, -val)) / 2;
    },
    cosh: function (val) {
        return (Math.pow(Math.E, val) + Math.pow(Math.E, -val)) / 2;
    },
    tanh: function (val) {
        return 2.0 / (1.0 + Math.exp(-2.0 * val)) - 1.0;
    },
    asinh: function (val) {
        return Math.log(val + Math.sqrt(val * val + 1));
    },
    acosh: function (val) {
        return Math.log(val + Math.sqrt(val * val - 1));
    },
    normalize0: function (val) {
        return ((val + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    },
    normalize: function (val) {
        return (val + Math.PI * 2) % (Math.PI * 2);
    },
    cartesian: function (p) {
        const ϕ = p[0], θ = halfπ - p[1], r = p[2];
        return {
            x: r * Math.sin(θ) * Math.cos(ϕ),
            y: r * Math.sin(θ) * Math.sin(ϕ),
            z: r * Math.cos(θ),
        };
    },
    spherical: function (p) {
        const r = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z), θ = Math.atan(p.y / p.x), ϕ = Math.acos(p.z / r);
        return [θ / deg2rad, ϕ / deg2rad, r];
    },
    distance: function (p1, p2) {
        return Math.acos(Math.sin(p1[1]) * Math.sin(p2[1]) +
            Math.cos(p1[1]) * Math.cos(p2[1]) * Math.cos(p1[0] - p2[0]));
    },
};
exports.epsilon = 1e-6, exports.halfPi = Math.PI / 2, exports.quarterPi = Math.PI / 4, exports.tau = Math.PI * 2;
function cartesian(spherical) {
    const lambda = spherical[0], phi = spherical[1], cosPhi = Math.cos(phi);
    return [cosPhi * Math.cos(lambda), cosPhi * Math.sin(lambda), Math.sin(phi)];
}
function cartesianCross(a, b) {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ];
}
function cartesianNormalizeInPlace(d) {
    const l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
    d[0] /= l;
    d[1] /= l;
    d[2] /= l;
}
function longitude(point) {
    if (Math.abs(point[0]) <= Math.PI)
        return point[0];
    else
        return sign(point[0]) * (((Math.abs(point[0]) + Math.PI) % exports.tau) - Math.PI);
}
function arrayfy(o) {
    if (!isArray(o))
        return [o, o, o];
    if (o.length >= 3)
        return o;
    if (o.length === 1)
        return [o[0], o[0], o[0]];
    if (o.length === 2)
        return [o[0], o[1], o[1]];
    return [o, o, o];
}
function poligonContains(polygon, point) {
    const lambda = longitude(point), phi = point[1], sinPhi = Math.sin(phi), normal = [Math.sin(lambda), -Math.cos(lambda), 0];
    let angle = 0, winding = 0, sum = 0;
    let pphi = phi;
    if (sinPhi === 1)
        pphi = exports.halfPi + exports.epsilon;
    else if (sinPhi === -1)
        pphi = -exports.halfPi - exports.epsilon;
    for (let i = 0, n = polygon.length; i < n; ++i) {
        const ring = polygon[i];
        const m = ring.length;
        if (!m)
            continue;
        let point0 = ring[m - 1], lambda0 = longitude(point0), phi0 = point0[1] / 2 + exports.quarterPi, sinPhi0 = Math.sin(phi0), cosPhi0 = Math.cos(phi0), point1, cosPhi1, sinPhi1, lambda1;
        for (let j = 0; j < m; ++j,
            lambda0 = lambda1,
            sinPhi0 = sinPhi1,
            cosPhi0 = cosPhi1,
            point0 = point1) {
            point1 = ring[j];
            lambda1 = longitude(point1);
            const phi1 = point1[1] / 2 + exports.quarterPi;
            sinPhi1 = Math.sin(phi1);
            cosPhi1 = Math.cos(phi1);
            const delta = lambda1 - lambda0, s = delta >= 0 ? 1 : -1, absDelta = s * delta, antimeridian = absDelta > Math.PI, k = sinPhi0 * sinPhi1;
            sum += Math.atan2(k * s * Math.sin(absDelta), cosPhi0 * cosPhi1 + k * Math.cos(absDelta));
            angle += antimeridian ? delta + s * exports.tau : delta;
            if (((antimeridian ? 1 : 0) ^ (lambda0 ? 1 : 0)) >=
                ((lambda ? 1 : 0) ^ (lambda1 ? 1 : 0)) &&
                ((lambda ? 1 : 0) ^ (lambda1 ? 1 : 0)) >= (lambda ? 1 : 0)) {
                const arc = cartesianCross(cartesian(point0), cartesian(point1));
                cartesianNormalizeInPlace(arc);
                const intersection = cartesianCross(normal, arc);
                cartesianNormalizeInPlace(intersection);
                const phiArc = ((antimeridian ? 1 : 0) ^ (delta >= 0 ? 1 : 0) ? -1 : 1) *
                    Math.asin(intersection[2]);
                if (pphi > phiArc || (pphi === phiArc && (arc[0] || arc[1]))) {
                    winding += (antimeridian ? 1 : 0) ^ (delta >= 0 ? 1 : 0) ? 1 : -1;
                }
            }
        }
    }
    return (((angle < -exports.epsilon || (angle < exports.epsilon && sum < -exports.epsilon) ? 1 : 0) ^
        (winding & 1)) !==
        0);
}
