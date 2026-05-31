"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPoint = getPoint;
exports.getData = getData;
exports.getPlanets = getPlanets;
exports.getPlanet = getPlanet;
exports.getConstellationList = getConstellationList;
exports.getMwbackground = getMwbackground;
exports.getTimezones = getTimezones;
exports.getGridValues = getGridValues;
/* global Celestial, Kepler, euler, transformDeg, isArray, isNumber, has, cfg */
const engine_global_1 = require("./engine-global");
const util_1 = require("./util");
function appCfg() {
    return (0, engine_global_1.engineGlobal)().cfg;
}
function getPoint(coords, trans) {
    return (0, engine_global_1.engineGlobal)().transformDeg(coords, (0, engine_global_1.engineGlobal)().euler[trans]);
}
function getData(d, trans) {
    if (trans === "equatorial")
        return d;
    const leo = (0, engine_global_1.engineGlobal)().euler[trans], f = d.features;
    for (let i = 0; i < f.length; i++)
        f[i].geometry.coordinates = translate(f[i], leo);
    return d;
}
function getPlanets(d) {
    const res = [];
    const cfg = appCfg();
    if (!cfg?.planets?.which)
        return res;
    for (const key in d) {
        if (!(0, util_1.has)(d, key))
            continue;
        if (cfg.planets.which.indexOf(key) === -1)
            continue;
        const dat = Kepler().id(key);
        if ((0, util_1.has)(d[key], "parent"))
            dat.parentBody(d[key].parent);
        dat.elements(d[key].elements[0]).params(d[key]);
        if (key === "ter")
            Celestial.origin = dat;
        else
            res.push(dat);
    }
    return res;
}
function getPlanet(id, dt) {
    const date = dt || Celestial.date();
    if (!Celestial.origin)
        return;
    const o = Celestial.origin(date).spherical();
    let res;
    Celestial.container.selectAll(".planet").each(function (d) {
        if (id === d.id()) {
            res = d(date).equatorial(o);
        }
    });
    return res;
}
function getConstellationList(d) {
    const res = {}, f = d.features;
    for (let i = 0; i < f.length; i++) {
        res[f[i].id] = {
            center: f[i].properties.display.slice(0, 2),
            scale: f[i].properties.display[2],
        };
    }
    return res;
}
function getMwbackground(d) {
    // geoJson object to darken the mw-outside, prevent greying of whole map in some orientations
    const res = {
        type: "FeatureCollection",
        features: [
            { type: "Feature", geometry: { type: "MultiPolygon", coordinates: [] } },
        ],
    };
    // reverse the polygons, inside -> outside
    const l1 = d.features[0].geometry.coordinates[0];
    res.features[0].geometry.coordinates[0] = [];
    for (let i = 0; i < l1.length; i++) {
        res.features[0].geometry.coordinates[0][i] = l1[i].slice().reverse();
    }
    return res;
}
function getTimezones() { }
function translate(d, leo) {
    let res = [];
    switch (d.geometry.type) {
        case "Point":
            res = (0, engine_global_1.engineGlobal)().transformDeg(d.geometry.coordinates, leo);
            break;
        case "LineString":
            res.push(transLine(d.geometry.coordinates, leo));
            break;
        case "MultiLineString":
            res = transMultiLine(d.geometry.coordinates, leo);
            break;
        case "Polygon":
            res.push(transLine(d.geometry.coordinates[0], leo));
            break;
        case "MultiPolygon":
            res.push(transMultiLine(d.geometry.coordinates[0], leo));
            break;
    }
    return res;
}
function getGridValues(type, loc) {
    let lines = [];
    if (!loc)
        return [];
    if (!(0, util_1.isArray)(loc))
        loc = [loc];
    const cfg = appCfg();
    if (!cfg?.center)
        return [];
    //center, outline, values
    for (let i = 0; i < loc.length; i++) {
        switch (loc[i]) {
            case "center":
                if (type === "lat")
                    lines = lines.concat(getLine(type, cfg.center[0], "N"));
                else
                    lines = lines.concat(getLine(type, cfg.center[1], "S"));
                break;
            case "outline":
                if (type === "lon") {
                    lines = lines.concat(getLine(type, cfg.center[1] - 89.99, "S"));
                    lines = lines.concat(getLine(type, cfg.center[1] + 89.99, "N"));
                }
                else {
                    // TODO: hemi
                    lines = lines.concat(getLine(type, cfg.center[0] - 179.99, "E"));
                    lines = lines.concat(getLine(type, cfg.center[0] + 179.99, "W"));
                }
                break;
            default:
                if ((0, util_1.isNumber)(loc[i])) {
                    if (type === "lat")
                        lines = lines.concat(getLine(type, loc[i], "N"));
                    else
                        lines = lines.concat(getLine(type, loc[i], "S"));
                    break;
                }
        }
    }
    //return [{coordinates, value, orientation}, ...]
    return jsonGridValues(lines);
}
function jsonGridValues(lines) {
    const res = [];
    for (let i = 0; i < lines.length; i++) {
        const f = {
            type: "Feature",
            id: i,
            properties: {},
            geometry: { type: "Point" },
        };
        f.properties.value = lines[i].value;
        f.properties.orientation = lines[i].orientation;
        f.geometry.coordinates = lines[i].coordinates;
        res.push(f);
    }
    return res;
}
function getLine(type, loc, orient) {
    const cfg = appCfg();
    if (!cfg)
        return [];
    let min, max, step, val, coord, tp = type, res = [], lr = loc;
    if (cfg.transform === "equatorial" && tp === "lon")
        tp = "ra";
    if (tp === "ra") {
        min = 0;
        max = 23;
        step = 1;
    }
    else if (tp === "lon") {
        min = 0;
        max = 350;
        step = 10;
    }
    else {
        min = -80;
        max = 80;
        step = 10;
    }
    for (let i = min; i <= max; i += step) {
        let o = orient;
        if (tp === "lat") {
            coord = [lr, i];
            val = i.toString() + "\u00b0";
            if (i < 0)
                o += "S";
            else
                o += "N";
        }
        else if (tp === "ra") {
            coord = [i * 15, lr];
            val = i.toString() + "\u02b0";
        }
        else {
            coord = [i, lr];
            val = i.toString() + "\u00b0";
        }
        res.push({ coordinates: coord, value: val, orientation: o });
    }
    return res;
}
function transLine(c, leo) {
    const line = [];
    for (let i = 0; i < c.length; i++)
        line.push((0, engine_global_1.engineGlobal)().transformDeg(c[i], leo));
    return line;
}
function transMultiLine(c, leo) {
    const lines = [];
    for (let i = 0; i < c.length; i++)
        lines.push(transLine(c[i], leo));
    return lines;
}
Celestial.getData = getData;
Celestial.getPoint = getPoint;
Celestial.getPlanet = getPlanet;
