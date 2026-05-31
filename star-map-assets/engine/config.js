"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formats_all = exports.formats = exports.projections = exports.bvcolor = exports.settings = void 0;
/* global d3, Celestial, has, isArray, formats, projections */
const engine_global_1 = require("./engine-global");
const util_1 = require("./util");
// Central configuration object
let globalConfig = {};
(0, engine_global_1.engineGlobal)().globalConfig = globalConfig;
//Defaults
exports.settings = {
    width: 0, // Default width; height is determined by projection
    projection: "aitoff", // Map projection used
    projectionRatio: null, // Optional override for default projection ratio
    transform: "equatorial", // Coordinate transformation
    center: null, // Initial center coordinates
    geopos: null, // optional initial geographic position
    follow: "zenith", // on which coordinates to center the map
    orientationfixed: true, // Keep orientation angle the same as center[2]
    zoomlevel: null, // initial zoom level
    zoomextend: 10, // maximum zoom level
    adaptable: true, // Sizes are increased with higher zoom-levels
    interactive: true, // Enable zooming and rotation
    disableAnimations: true, // Disable all animations
    form: false, // Display settings form
    location: false, // Display location settings
    formFields: {
        location: true,
        general: true,
        stars: true,
        dsos: true,
        constellations: true,
        lines: true,
        other: true,
        download: false,
    },
    advanced: true, // Display fewer form fields if false
    daterange: [], // Calender date range
    settimezone: true, // Automatically set time zone
    timezoneid: "AEFXZPQ3FDPF", // Account ID for TimeZoneDB service
    controls: true, // Display zoom controls
    lang: "", // Global language override
    culture: "", // Constellation lines, default "iau"
    container: "celestial-map", // ID of parent element
    datapath: "data/", // Path/URL to data files
    stars: {
        show: true,
        limit: 6,
        colors: true,
        style: { fill: "#ffffff", opacity: 1 },
        designation: true,
        designationType: "desig",
        designationStyle: {
            fill: "#ddddbb",
            font: "11px 'Palatino Linotype', Georgia, Times, 'Times Roman', serif",
            align: "left",
            baseline: "top",
        },
        designationLimit: 2.5,
        propername: false,
        propernameType: "name",
        propernameStyle: {
            fill: "#ddddbb",
            font: "13px 'Palatino Linotype', Georgia, Times, 'Times Roman', serif",
            align: "right",
            baseline: "bottom",
        },
        propernameLimit: 1.5,
        size: 7,
        exponent: -0.28,
        data: "stars.6.json",
    },
    dsos: {
        show: true,
        limit: 6,
        colors: true,
        style: { fill: "#cccccc", stroke: "#cccccc", width: 2, opacity: 1 },
        names: true,
        namesType: "desig",
        nameStyle: {
            fill: "#cccccc",
            font: "11px 'Lucida Sans Unicode', 'DejaVu Sans', Helvetica, Arial, serif",
            align: "left",
            baseline: "bottom",
        },
        nameLimit: 4,
        size: null,
        exponent: 1.4,
        data: "dsos.bright.json",
        symbols: {
            gg: { shape: "circle", fill: "#ff0000" },
            g: { shape: "ellipse", fill: "#ff0000" },
            s: { shape: "ellipse", fill: "#ff0000" },
            s0: { shape: "ellipse", fill: "#ff0000" },
            sd: { shape: "ellipse", fill: "#ff0000" },
            e: { shape: "ellipse", fill: "#ff0000" },
            i: { shape: "ellipse", fill: "#ff0000" },
            oc: { shape: "circle", fill: "#ff9900", stroke: "#ff9900", width: 2 },
            gc: { shape: "circle", fill: "#ff9900" },
            en: { shape: "square", fill: "#ff00cc" },
            bn: { shape: "square", fill: "#ff00cc" },
            sfr: { shape: "square", fill: "#cc00ff" },
            rn: { shape: "square", fill: "#0000ff" },
            pn: { shape: "diamond", fill: "#00cccc" },
            snr: { shape: "diamond", fill: "#ff00cc" },
            dn: { shape: "square", fill: "#999999", stroke: "#999999", width: 2 },
            pos: { shape: "marker", fill: "#cccccc", stroke: "#cccccc", width: 1.5 },
        },
    },
    constellations: {
        show: true,
        names: true,
        namesType: "desig",
        nameStyle: {
            fill: "#cccc99",
            align: "center",
            baseline: "middle",
            opacity: 0.8,
            font: [
                "14px 'Lucida Sans Unicode', 'DejaVu Sans', Helvetica, Arial, sans-serif",
                "12px 'Lucida Sans Unicode', 'DejaVu Sans', Helvetica, Arial, sans-serif",
                "11px 'Lucida Sans Unicode', 'DejaVu Sans', Helvetica, Arial, sans-serif",
            ],
        },
        lines: true,
        lineStyle: { stroke: "#cccccc", width: 1.5, opacity: 0.6 },
        bounds: false,
        boundStyle: { stroke: "#ccff00", width: 1.0, opacity: 0.8, dash: [4, 4] },
    },
    mw: {
        show: true,
        style: { fill: "#ffffff", opacity: "0.15" },
    },
    lines: {
        graticule: {
            show: true,
            stroke: "#cccccc",
            width: 0.6,
            opacity: 0.8,
            lon: {
                pos: [],
                fill: "#eee",
                font: "10px 'Lucida Sans Unicode', Helvetica, Arial, sans-serif",
            },
            lat: {
                pos: [],
                fill: "#eee",
                font: "10px 'Lucida Sans Unicode', Helvetica, Arial, sans-serif",
            },
        },
        equatorial: { show: true, stroke: "#aaaaaa", width: 1.3, opacity: 0.7 },
        ecliptic: { show: true, stroke: "#66cc66", width: 1.3, opacity: 0.7 },
        galactic: { show: false, stroke: "#cc6666", width: 1.3, opacity: 0.7 },
        supergalactic: { show: false, stroke: "#cc66cc", width: 1.3, opacity: 0.7 },
    },
    background: {
        fill: "#000000",
        opacity: 1,
        stroke: "#000000",
        width: 1.5,
    },
    horizon: {
        show: false,
        stroke: "#cccccc",
        width: 1.0,
        fill: "#000000",
        opacity: 0.4,
    },
    daylight: {
        show: false,
    },
    planets: {
        show: false,
        which: [
            "sol",
            "mer",
            "ven",
            "ter",
            "lun",
            "mar",
            "jup",
            "sat",
            "ura",
            "nep",
            "cer",
            "plu",
        ],
        symbols: {
            sol: { symbol: "\u2609", letter: "Su", fill: "#ffff00", size: 12 },
            mer: { symbol: "\u263f", letter: "Me", fill: "#cccccc" },
            ven: { symbol: "\u2640", letter: "V", fill: "#eeeecc" },
            ter: { symbol: "\u2295", letter: "T", fill: "#00ccff" },
            lun: { symbol: "\u25cf", letter: "L", fill: "#ffffff", size: 12 },
            mar: { symbol: "\u2642", letter: "Ma", fill: "#ff6600" },
            cer: { symbol: "\u26b3", letter: "C", fill: "#cccccc" },
            ves: { symbol: "\u26b6", letter: "Ma", fill: "#cccccc" },
            jup: { symbol: "\u2643", letter: "J", fill: "#ffaa33" },
            sat: { symbol: "\u2644", letter: "Sa", fill: "#ffdd66" },
            ura: { symbol: "\u2645", letter: "U", fill: "#66ccff" },
            nep: { symbol: "\u2646", letter: "N", fill: "#6666ff" },
            plu: { symbol: "\u2647", letter: "P", fill: "#aaaaaa" },
            eri: { symbol: "\u26aa", letter: "E", fill: "#eeeeee" },
        },
        symbolStyle: {
            fill: "#cccccc",
            opacity: 1,
            font: "bold 20px 'DejaVu Sans Mono', 'Arial Unicode MS', sans-serif",
            align: "center",
            baseline: "middle",
        },
        symbolType: "symbol",
        names: false,
        nameStyle: {
            fill: "#cccccc",
            font: "14px 'Lucida Sans Unicode', 'DejaVu Sans', sans-serif",
            align: "right",
            baseline: "top",
        },
        namesType: "en",
    },
    set: function (cfg) {
        let prop, key, config = {}, res = {};
        if (Object.entries(globalConfig).length === 0)
            Object.assign(config, this);
        else
            Object.assign(config, globalConfig);
        if (!cfg)
            return config;
        for (prop in config) {
            if (!has(config, prop))
                continue;
            if (!has(cfg, prop) || cfg[prop] === null) {
                res[prop] = config[prop];
            }
            else if (config[prop] === null || config[prop].constructor != Object) {
                res[prop] = cfg[prop];
            }
            else {
                res[prop] = {};
                for (key in config[prop]) {
                    if (has(cfg[prop], key)) {
                        res[prop][key] = cfg[prop][key];
                    }
                    else {
                        res[prop][key] = config[prop][key];
                    }
                }
            }
        }
        res.constellations.nameStyle.font = (0, util_1.arrayfy)(res.constellations.nameStyle.font);
        res.constellations.nameStyle.opacity = (0, util_1.arrayfy)(res.constellations.nameStyle.opacity);
        res.constellations.nameStyle.fill = (0, util_1.arrayfy)(res.constellations.nameStyle.fill);
        res.constellations.lineStyle.width = (0, util_1.arrayfy)(res.constellations.lineStyle.width);
        res.constellations.lineStyle.opacity = (0, util_1.arrayfy)(res.constellations.lineStyle.opacity);
        res.constellations.lineStyle.stroke = (0, util_1.arrayfy)(res.constellations.lineStyle.stroke);
        Object.assign(globalConfig, res);
        return res;
    },
    applyDefaults: function (cfg) {
        let res = {};
        Object.assign(res, globalConfig);
        res.stars.size = res.stars.size || 7;
        res.stars.exponent = res.stars.exponent || -0.28;
        if (!res.center || res.center.length <= 0)
            res.center = [0, 0, 0];
        res.datapath = res.datapath || "";
        res.datapath = res.datapath.replace(/([^\/]$)/, "$1\/");
        if (!res.transform || res.transform === "")
            res.transform = "equatorial";
        if (!res.culture || res.culture.search(/^cn$/) === -1)
            res.culture = "iau";
        if (cfg) {
            if (has(cfg, "stars")) {
                if (has(cfg.stars, "names"))
                    res.stars.designation = cfg.stars.names;
                if (has(cfg.stars, "namelimit"))
                    res.stars.designationLimit = cfg.stars.namelimit;
                if (has(cfg.stars, "namestyle"))
                    Object.assign(res.stars.designationStyle, cfg.stars.namestyle);
                if (has(cfg.stars, "proper"))
                    res.stars.propername = cfg.stars.proper;
                if (has(cfg.stars, "propernamelimit"))
                    res.stars.propernameLimit = cfg.stars.propernamelimit;
                if (has(cfg.stars, "propernamestyle"))
                    Object.assign(res.stars.propernameStyle, cfg.stars.propernamestyle);
            }
            if (has(cfg, "dsos")) {
                if (has(cfg.dsos, "desig") && cfg.dsos.desig === true)
                    res.dsos.namesType = "desig";
                if (has(cfg.dsos, "namelimit"))
                    res.dsos.nameLimit = cfg.dsos.namelimit;
                if (has(cfg.dsos, "namestyle"))
                    Object.assign(res.dsos.nameStyle, cfg.dsos.namestyle);
            }
            if (has(cfg, "constellations")) {
                if (has(cfg.constellations, "show") && cfg.constellations.show === true)
                    res.constellations.names = true;
                if (has(cfg.constellations, "desig") &&
                    cfg.constellations.desig === true)
                    res.constellations.namesType = "desig";
                if (res.constellations.namesType === "latin")
                    res.constellations.namesType = "la";
                if (res.constellations.namesType === "iau")
                    res.constellations.namesType = "name";
                if (has(cfg.constellations, "namestyle"))
                    Object.assign(res.constellations.nameStyle, cfg.constellations.namestyle);
                if (has(cfg.constellations, "linestyle"))
                    Object.assign(res.constellations.lineStyle, cfg.constellations.linestyle);
                if (has(cfg.constellations, "boundstyle"))
                    Object.assign(res.constellations.boundStyle, cfg.constellations.boundstyle);
            }
            if (has(cfg, "planets")) {
                if (has(cfg.planets, "style"))
                    Object.assign(res.planets.style, cfg.planets.symbolStyle);
            }
        }
        if (!res.stars.designationType || res.stars.designationType === "")
            res.stars.designationType = "desig";
        if (!has(exports.formats.starnames[res.culture].designation, res.stars.designationType))
            res.designationType = "desig";
        if (!res.stars.propernameType || res.stars.propernameType === "")
            res.stars.propernameType = "name";
        if (!has(exports.formats.starnames[res.culture].propername, res.stars.propernameType))
            res.propernameType = "name";
        if (!res.dsos.namesType || res.dsos.namesType === "")
            res.dsos.namesType = "desig";
        if (!res.constellations.namesType || res.constellations.namesType === "")
            res.constellations.namesType = "desig";
        if (!has(exports.formats.constellations[res.culture].names, res.constellations.namesType))
            res.constellations.namesType = "name";
        if (!res.planets.symbolType || res.planets.symbolType === "")
            res.planets.symbolType = "symbol";
        if (!res.planets.namesType || res.planets.namesType === "")
            res.planets.namesType = "desig";
        if (!has(exports.formats.planets[res.culture].names, res.planets.namesType))
            res.planets.namesType = "desig";
        res.constellations.nameStyle.font = (0, util_1.arrayfy)(res.constellations.nameStyle.font);
        res.constellations.nameStyle.opacity = (0, util_1.arrayfy)(res.constellations.nameStyle.opacity);
        res.constellations.nameStyle.fill = (0, util_1.arrayfy)(res.constellations.nameStyle.fill);
        res.constellations.lineStyle.width = (0, util_1.arrayfy)(res.constellations.lineStyle.width);
        res.constellations.lineStyle.opacity = (0, util_1.arrayfy)(res.constellations.lineStyle.opacity);
        res.constellations.lineStyle.stroke = (0, util_1.arrayfy)(res.constellations.lineStyle.stroke);
        Object.assign(globalConfig, res);
        return res;
    },
};
Celestial.settings = function () {
    return exports.settings;
};
//b-v color index to rgb color value scale
exports.bvcolor = d3.scale
    .quantize()
    .domain([3.347, -0.335])
    .range([
    "#ff4700",
    "#ff4b00",
    "#ff4f00",
    "#ff5300",
    "#ff5600",
    "#ff5900",
    "#ff5b00",
    "#ff5d00",
    "#ff6000",
    "#ff6300",
    "#ff6500",
    "#ff6700",
    "#ff6900",
    "#ff6b00",
    "#ff6d00",
    "#ff7000",
    "#ff7300",
    "#ff7500",
    "#ff7800",
    "#ff7a00",
    "#ff7c00",
    "#ff7e00",
    "#ff8100",
    "#ff8300",
    "#ff8506",
    "#ff870a",
    "#ff8912",
    "#ff8b1a",
    "#ff8e21",
    "#ff9127",
    "#ff932c",
    "#ff9631",
    "#ff9836",
    "#ff9a3c",
    "#ff9d3f",
    "#ffa148",
    "#ffa34b",
    "#ffa54f",
    "#ffa753",
    "#ffa957",
    "#ffab5a",
    "#ffad5e",
    "#ffb165",
    "#ffb269",
    "#ffb46b",
    "#ffb872",
    "#ffb975",
    "#ffbb78",
    "#ffbe7e",
    "#ffc184",
    "#ffc489",
    "#ffc78f",
    "#ffc892",
    "#ffc994",
    "#ffcc99",
    "#ffce9f",
    "#ffd1a3",
    "#ffd3a8",
    "#ffd5ad",
    "#ffd7b1",
    "#ffd9b6",
    "#ffdbba",
    "#ffddbe",
    "#ffdfc2",
    "#ffe1c6",
    "#ffe3ca",
    "#ffe4ce",
    "#ffe8d5",
    "#ffe9d9",
    "#ffebdc",
    "#ffece0",
    "#ffefe6",
    "#fff0e9",
    "#fff2ec",
    "#fff4f2",
    "#fff5f5",
    "#fff6f8",
    "#fff9fd",
    "#fef9ff",
    "#f9f6ff",
    "#f6f4ff",
    "#f3f2ff",
    "#eff0ff",
    "#ebeeff",
    "#e9edff",
    "#e6ebff",
    "#e3e9ff",
    "#e0e7ff",
    "#dee6ff",
    "#dce5ff",
    "#d9e3ff",
    "#d7e2ff",
    "#d3e0ff",
    "#c9d9ff",
    "#bfd3ff",
    "#b7ceff",
    "#afc9ff",
    "#a9c5ff",
    "#a4c2ff",
    "#9fbfff",
    "#9bbcff",
]);
exports.projections = {
    airy: {
        n: "Airy’s Minimum Error",
        arg: Math.PI / 2,
        scale: 360,
        ratio: 1.0,
        clip: true,
    },
    aitoff: { n: "Aitoff", arg: null, scale: 162 },
    armadillo: { n: "Armadillo", arg: 0, scale: 250 },
    august: { n: "August", arg: null, scale: 94, ratio: 1.4 },
    azimuthalEqualArea: {
        n: "Azimuthal Equal Area",
        arg: null,
        scale: 340,
        ratio: 1.0,
        clip: true,
    },
    azimuthalEquidistant: {
        n: "Azimuthal Equidistant",
        arg: null,
        scale: 320,
        ratio: 1.0,
        clip: true,
    },
    baker: { n: "Baker Dinomic", arg: null, scale: 160, ratio: 1.4 },
    berghaus: { n: "Berghaus Star", arg: 0, scale: 320, ratio: 1.0, clip: true },
    boggs: { n: "Boggs Eumorphic", arg: null, scale: 170 },
    bonne: { n: "Bonne", arg: Math.PI / 2.5, scale: 225, ratio: 0.88 },
    bromley: { n: "Bromley", arg: null, scale: 162 },
    cassini: { n: "Cassini", arg: null, scale: 325, ratio: 1.0, clip: true },
    collignon: { n: "Collignon", arg: null, scale: 100, ratio: 2.6 },
    craig: {
        n: "Craig Retroazimuthal",
        arg: 0,
        scale: 310,
        ratio: 1.5,
        clip: true,
    },
    craster: { n: "Craster Parabolic", arg: null, scale: 160 },
    cylindricalEqualArea: {
        n: "Cylindrical Equal Area",
        arg: Math.PI / 6,
        scale: 190,
        ratio: 2.3,
    },
    cylindricalStereographic: {
        n: "Cylindrical Stereographic",
        arg: Math.PI / 4,
        scale: 230,
        ratio: 1.3,
    },
    eckert1: { n: "Eckert I", arg: null, scale: 175 },
    eckert2: { n: "Eckert II", arg: null, scale: 175 },
    eckert3: { n: "Eckert III", arg: null, scale: 190 },
    eckert4: { n: "Eckert IV", arg: null, scale: 190 },
    eckert5: { n: "Eckert V", arg: null, scale: 182 },
    eckert6: { n: "Eckert VI", arg: null, scale: 182 },
    eisenlohr: { n: "Eisenlohr", arg: null, scale: 102 },
    equirectangular: { n: "Equirectangular", arg: null, scale: 165 },
    fahey: { n: "Fahey", arg: null, scale: 196, ratio: 1.4 },
    mtFlatPolarParabolic: { n: "Flat Polar Parabolic", arg: null, scale: 175 },
    mtFlatPolarQuartic: {
        n: "Flat Polar Quartic",
        arg: null,
        scale: 230,
        ratio: 1.65,
    },
    mtFlatPolarSinusoidal: {
        n: "Flat Polar Sinusoidal",
        arg: null,
        scale: 175,
        ratio: 1.9,
    },
    foucaut: { n: "Foucaut", arg: null, scale: 142 },
    ginzburg4: { n: "Ginzburg IV", arg: null, scale: 180, ratio: 1.7 },
    ginzburg5: { n: "Ginzburg V", arg: null, scale: 196, ratio: 1.55 },
    ginzburg6: { n: "Ginzburg VI", arg: null, scale: 190, ratio: 1.4 },
    ginzburg8: { n: "Ginzburg VIII", arg: null, scale: 205, ratio: 1.3 },
    ginzburg9: { n: "Ginzburg IX", arg: null, scale: 190, ratio: 1.4 },
    homolosine: { n: "Goode Homolosine", arg: null, scale: 160, ratio: 2.2 },
    hammer: { n: "Hammer", arg: 2, scale: 180 },
    hatano: { n: "Hatano", arg: null, scale: 186 },
    healpix: { n: "HEALPix", arg: 1, scale: 320, ratio: 1.2 },
    hill: { n: "Hill Eucyclic", arg: 2, scale: 190, ratio: 1.1 },
    kavrayskiy7: { n: "Kavrayskiy VII", arg: null, scale: 185, ratio: 1.75 },
    lagrange: {
        n: "Lagrange",
        arg: Math.PI / 4,
        scale: 88,
        ratio: 1.6,
        clip: false,
    },
    larrivee: { n: "l'Arrivée", arg: null, scale: 160, ratio: 1.25 },
    laskowski: { n: "Laskowski Tri-Optimal", arg: null, scale: 165, ratio: 1.7 },
    loximuthal: { n: "Loximuthal", arg: Math.PI / 4, scale: 175, ratio: 1.8 },
    mercator: { n: "Mercator", arg: null, scale: 160, ratio: 1.3 },
    miller: { n: "Miller", arg: null, scale: 160, ratio: 1.5 },
    mollweide: { n: "Mollweide", arg: null, scale: 180 },
    naturalEarth: { n: "Natural Earth", arg: null, scale: 185, ratio: 1.85 },
    nellHammer: { n: "Nell Hammer", arg: null, scale: 160, ratio: 2.6 },
    orthographic: {
        n: "Orthographic",
        arg: null,
        scale: 480,
        ratio: 1.0,
        clip: true,
    },
    patterson: { n: "Patterson Cylindrical", arg: null, scale: 160, ratio: 1.75 },
    polyconic: { n: "Polyconic", arg: null, scale: 160, ratio: 1.3 },
    quincuncial: { n: "Quincuncial", arg: null, scale: 160, ratio: 1.3 },
    rectangularPolyconic: {
        n: "Rectangular Polyconic",
        arg: 0,
        scale: 160,
        ratio: 1.65,
    },
    robinson: { n: "Robinson", arg: null, scale: 160 },
    sinusoidal: { n: "Sinusoidal", arg: null, scale: 160, ratio: 2 },
    stereographic: {
        n: "Stereographic",
        arg: null,
        scale: 500,
        ratio: 1.0,
        clip: true,
    },
    times: { n: "Times", arg: null, scale: 210, ratio: 1.4 },
    twoPointEquidistant: {
        n: "Two-Point Equidistant",
        arg: Math.PI / 2,
        scale: 320,
        ratio: 1.15,
        clip: true,
    },
    vanDerGrinten: { n: "van Der Grinten", arg: null, scale: 160, ratio: 1.0 },
    vanDerGrinten2: {
        n: "van Der Grinten II",
        arg: null,
        scale: 160,
        ratio: 1.0,
    },
    vanDerGrinten3: {
        n: "van Der Grinten III",
        arg: null,
        scale: 160,
        ratio: 1.0,
    },
    vanDerGrinten4: {
        n: "van Der Grinten IV",
        arg: null,
        scale: 160,
        ratio: 1.6,
    },
    wagner4: { n: "Wagner IV", arg: null, scale: 185 },
    wagner6: { n: "Wagner VI", arg: null, scale: 160 },
    wagner7: { n: "Wagner VII", arg: null, scale: 190, ratio: 1.8 },
    wiechel: { n: "Wiechel", arg: null, scale: 360, ratio: 1.0, clip: true },
    winkel3: { n: "Winkel Tripel", arg: null, scale: 196, ratio: 1.7 },
};
Celestial.projections = function () {
    return exports.projections;
};
exports.formats = {
    starnames: {
        iau: {
            designation: {
                desig: "Designation",
                bayer: "Bayer",
                flam: "Flamsteed",
                var: "Variable",
                gl: "Gliese",
                hd: "Draper",
                hip: "Hipparcos",
            },
            propername: {
                name: "IAU Name",
                ar: "Arabic",
                zh: "Chinese",
                en: "English",
                fi: "Finnish",
                fr: "French",
                de: "German",
                el: "Greek",
                he: "Hebrew",
                hi: "Hindi",
                it: "Italian",
                ja: "Japanese",
                ko: "Korean",
                la: "Latin",
                fa: "Persian",
                ru: "Russian",
                es: "Spanish",
                tr: "Turkish",
            },
        },
        cn: {
            propername: { name: "Proper name", en: "English", pinyin: "Pinyin" },
            designation: { desig: "IAU Designation" },
        },
    },
    constellations: {
        iau: {
            names: {
                desig: "Designation",
                name: "IAU Name",
                ar: "Arabic",
                zh: "Chinese",
                cz: "Czech",
                en: "English",
                ee: "Estonian",
                fi: "Finnish",
                fr: "French",
                de: "German",
                el: "Greek",
                he: "Hebrew",
                hi: "Hindi",
                it: "Italian",
                ja: "Japanese",
                sw: "Kiswahili",
                ko: "Korean",
                la: "Latin",
                fa: "Persian",
                ru: "Russian",
                es: "Spanish",
                tr: "Turkish",
            },
        },
        cn: {
            names: { name: "Proper name", en: "English", pinyin: "Pinyin" },
        },
    },
    planets: {
        iau: {
            symbol: {
                symbol: "\u263e Symbol",
                letter: "\u216c Letter",
                disk: "\u25cf Disk",
            },
            names: {
                desig: "Designation",
                ar: "Arabic",
                zh: "Chinese",
                en: "English",
                fr: "French",
                de: "German",
                el: "Greek",
                he: "Hebrew",
                hi: "Hindi",
                it: "Italian",
                ja: "Japanese",
                ko: "Korean",
                la: "Latin",
                fa: "Persian",
                ru: "Russian",
                es: "Spanish",
            },
        },
        cn: {
            symbol: {
                symbol: "\u263e Symbol",
                letter: "\u216c Letter",
                disk: "\u25cf Disk",
            },
            names: {
                desig: "Designation",
                name: "Chinese",
                pinyin: "Pinyin",
                en: "English",
            },
        },
    },
    dsonames: {
        iau: {
            names: {
                desig: "Designation",
                name: "English",
                ar: "Arabic",
                zh: "Chinese",
                fi: "Finnish",
                fr: "French",
                de: "German",
                el: "Greek",
                hi: "Hindi",
                it: "Italian",
                ja: "Japanese",
                ko: "Korean",
                la: "Latin",
                fa: "Persian",
                ru: "Russian",
                es: "Spanish",
                tr: "Turkish",
            },
        },
        cn: {
            names: {
                desig: "Designation",
                name: "Chinese",
                pinyin: "Pinyin",
                en: "English",
            },
        },
    },
};
exports.formats_all = {
    iau: Object.keys(exports.formats.constellations.iau.names)
        .concat(Object.keys(exports.formats.planets.iau.names))
        .filter((value, index, self) => self.indexOf(value) === index),
    cn: Object.keys(exports.formats.constellations.cn.names)
        .concat(Object.keys(exports.formats.starnames.cn.propername))
        .filter((value, index, self) => self.indexOf(value) === index),
};
