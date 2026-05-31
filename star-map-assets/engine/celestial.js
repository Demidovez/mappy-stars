"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Celestial = void 0;
const engine_global_1 = require("./engine-global");
const util_1 = require("./util");
const config_1 = require("./config");
const form_1 = require("./form");
const location_1 = require("./location");
const Celestial = {
    version: "0.7.35",
    container: null,
    data: [],
};
exports.Celestial = Celestial;
let ANIMDISTANCE = 0, // Rotation animation threshold, ~2deg in radians
ANIMSCALE = 0, // Zoom animation threshold, scale factor
ANIMINTERVAL_R = 0, // Rotation duration scale in ms
ANIMINTERVAL_P = 0, // Projection duration in ms
ANIMINTERVAL_Z = 0, // Zoom duration scale in ms
zoomextent = 10, // Default maximum extent of zoom (max/min)
zoomlevel = 1, // Default zoom level, 1 = 100%
hasCallback = false;
let cfg, mapProjection, parentElement, zoom, map, circle, daylight, starnames = {}, dsonames = {};
// Show it all, with the given config, otherwise with default settings
Celestial.display = function (config) {
    let animationID, container = Celestial.container, animations = [], current = 0, repeat = false;
    //Mash config with default settings, todo: if globalConfig exists, make another one
    cfg = config_1.settings.set(config).applyDefaults(config);
    (0, engine_global_1.engineGlobal)().cfg = cfg;
    if ((0, util_1.isNumber)(cfg.zoomextend))
        zoomextent = cfg.zoomextend;
    if ((0, util_1.isNumber)(cfg.zoomlevel))
        zoomlevel = cfg.zoomlevel;
    //if (cfg.disableAnimations) ANIMDISTANCE = Infinity;
    const parent = document.getElementById(cfg.container);
    if (parent) {
        parentElement = "#" + cfg.container;
        const st = window.getComputedStyle(parent, null);
        if (!parseInt(st.width) && !cfg.width)
            parent.style.width = (0, util_1.px)(parent.parentNode ? parent.parentNode.clientWidth : 0);
    }
    else {
        parentElement = "body";
    }
    const margin = [0, 0], width = getWidth(), canvaswidth = (0, util_1.isNumber)(cfg.background.width)
        ? width + cfg.background.width
        : width, pixelRatio = window.devicePixelRatio || 1, projectionSetting = getProjection(cfg.projection, cfg.projectionRatio);
    if (!projectionSetting)
        return;
    if (cfg.lines.graticule.lat && cfg.lines.graticule.lat.pos[0] === "outline")
        projectionSetting.scale -= 2;
    const ratio = projectionSetting.ratio, height = Math.round(width / ratio), canvasheight = Math.round(canvaswidth / ratio), scale = (projectionSetting.scale * width) / 1024;
    let starbase = cfg.stars.size, dsobase = cfg.dsos.size || starbase, starexp = cfg.stars.exponent, dsoexp = cfg.dsos.exponent || starexp, //Object size base & exponent
    adapt = 1, rotation = getAngles(cfg.center), path = cfg.datapath;
    if (parentElement !== "body" && parent)
        parent.style.height = (0, util_1.px)(canvasheight);
    mapProjection = Celestial.projection(cfg.projection)
        .rotate(rotation)
        .translate([canvaswidth / 2, canvasheight / 2])
        .scale(scale * zoomlevel);
    zoom = d3.geo
        .zoom()
        .projection(mapProjection)
        .center([canvaswidth / 2, canvasheight / 2])
        .scaleExtent([scale, scale * zoomextent])
        .on("zoom.redraw", redraw);
    let currentScale = scale * zoomlevel;
    let canvas = d3.select(parentElement).selectAll("canvas"), culture = cfg.culture !== "" && cfg.culture !== "iau" ? cfg.culture : "";
    if (canvas.empty())
        canvas = d3.select(parentElement).append("canvas");
    canvas
        .style("width", (0, util_1.px)(canvaswidth))
        .style("height", (0, util_1.px)(canvasheight))
        .attr("width", canvaswidth * pixelRatio)
        .attr("height", canvasheight * pixelRatio);
    const context = canvas.node().getContext("2d");
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const graticule = d3.geo.graticule().minorStep([15, 10]);
    map = d3.geo.path().projection(mapProjection).context(context);
    //parent div with id #celestial-map or body
    if (container)
        container.selectAll(parentElement + " *").remove();
    else
        container = d3.select(parentElement).append("container");
    if (cfg.interactive) {
        canvas.call(zoom);
        d3.select(parentElement).on("dblclick", function () {
            zoomBy(1.5625);
            return false;
        });
    }
    else {
        canvas.attr("style", "cursor: default!important");
    }
    setClip(projectionSetting.clip);
    d3.select(window).on("resize", resize);
    if (cfg.interactive === true &&
        cfg.controls === true &&
        (0, util_1.$)("celestial-zoomin") === null) {
        d3.select(parentElement)
            .append("input")
            .attr("type", "button")
            .attr("id", "celestial-zoomin")
            .attr("value", "\u002b")
            .on("click", function () {
            zoomBy(1.25);
            return false;
        });
        d3.select(parentElement)
            .append("input")
            .attr("type", "button")
            .attr("id", "celestial-zoomout")
            .attr("value", "\u2212")
            .on("click", function () {
            zoomBy(0.8);
            return false;
        });
    }
    circle = d3.geo.circle().angle([90]);
    daylight = d3.geo.circle().angle([179.9]);
    (0, form_1.form)(cfg);
    if ((0, util_1.$)("error") === null)
        d3.select("body").append("div").attr("id", "error");
    if ((0, util_1.$)("loc") === null)
        (0, location_1.geo)(cfg);
    else if (cfg.location === true && cfg.follow === "zenith")
        rotate({ center: Celestial.zenith() });
    if (cfg.location === true || cfg.formFields.location === true) {
        d3.select(parentElement + " #location").style("display", "inline-block");
        fldEnable("horizon-show", projectionSetting.clip);
        fldEnable("daylight-show", !projectionSetting.clip);
    }
    function load() {
        //Background
        setClip(projectionSetting.clip);
        container.append("path").datum(graticule.outline).attr("class", "outline");
        container.append("path").datum(circle).attr("class", "horizon");
        container.append("path").datum(daylight).attr("class", "daylight");
        //Celestial planes
        if (cfg.transform === "equatorial")
            graticule.minorStep([15, 10]);
        else
            graticule.minorStep([10, 10]);
        for (const key in cfg.lines) {
            if (!(0, util_1.has)(cfg.lines, key))
                continue;
            if (key === "graticule") {
                container.append("path").datum(graticule).attr("class", "graticule");
                if ((0, util_1.has)(cfg.lines.graticule, "lon") &&
                    cfg.lines.graticule.lon.pos.length > 0)
                    container
                        .selectAll(parentElement + " .gridvalues_lon")
                        .data(getGridValues("lon", cfg.lines.graticule.lon.pos))
                        .enter()
                        .append("path")
                        .attr("class", "graticule_lon");
                if ((0, util_1.has)(cfg.lines.graticule, "lat") &&
                    cfg.lines.graticule.lat.pos.length > 0)
                    container
                        .selectAll(parentElement + " .gridvalues_lat")
                        .data(getGridValues("lat", cfg.lines.graticule.lat.pos))
                        .enter()
                        .append("path")
                        .attr("class", "graticule_lat");
            }
            else {
                container
                    .append("path")
                    .datum(d3.geo
                    .circle()
                    .angle([90])
                    .origin(transformDeg(poles[key], euler[cfg.transform])))
                    .attr("class", key);
            }
        }
        //Milky way outline
        d3.json(path + "mw.json", function (error, json) {
            if (error) {
                window.alert("Data file could not be loaded or doesn't exist. See readme.md");
                console.warn(error);
                return;
            }
            const mw = getData(json, cfg.transform);
            const mw_back = getMwbackground(mw);
            container
                .selectAll(parentElement + " .mway")
                .data(mw.features)
                .enter()
                .append("path")
                .attr("class", "mw");
            container
                .selectAll(parentElement + " .mwaybg")
                .data(mw_back.features)
                .enter()
                .append("path")
                .attr("class", "mwbg");
            redraw();
        });
        //Constellation names or designation
        d3.json(path + filename("constellations"), function (error, json) {
            if (error) {
                console.warn(error);
                return;
            }
            const con = getData(json, cfg.transform);
            container
                .selectAll(parentElement + " .constnames")
                .data(con.features)
                .enter()
                .append("text")
                .attr("class", "constname");
            Celestial.constellations = getConstellationList(con);
            redraw();
        });
        //Constellation boundaries
        d3.json(path + filename("constellations", "borders"), function (error, json) {
            if (error) {
                console.warn(error);
                return;
            }
            //var cb = getData(topojson.feature(json, json.objects.constellations_bounds), cfg.transform);
            const cb = getData(json, cfg.transform);
            container
                .selectAll(parentElement + " .bounds")
                .data(cb.features)
                .enter()
                .append("path")
                .attr("class", "boundaryline");
            redraw();
        });
        //Constellation lines
        d3.json(path + filename("constellations", "lines"), function (error, json) {
            if (error) {
                console.warn(error);
                return;
            }
            const conl = getData(json, cfg.transform);
            container
                .selectAll(parentElement + " .lines")
                .data(conl.features)
                .enter()
                .append("path")
                .attr("class", "constline");
            listConstellations();
            redraw();
        });
        //Stars
        d3.json(path + cfg.stars.data, function (error, json) {
            if (error) {
                console.warn(error);
                return;
            }
            const st = getData(json, cfg.transform);
            container
                .selectAll(parentElement + " .stars")
                .data(st.features)
                .enter()
                .append("path")
                .attr("class", "star");
            redraw();
        });
        //Star names
        d3.json(path + filename("starnames"), function (error, json) {
            if (error) {
                console.warn(error);
                return;
            }
            Object.assign(starnames, json);
            // svg.ts reads engine-global starnames for exportSVG; keep in sync with module scope
            const g = (0, engine_global_1.engineGlobal)();
            if (!g.starnames)
                g.starnames = {};
            Object.assign(g.starnames, json);
            redraw();
        });
        //Deep space objects
        d3.json(path + cfg.dsos.data, function (error, json) {
            if (error) {
                console.warn(error);
                return;
            }
            const ds = getData(json, cfg.transform);
            container
                .selectAll(parentElement + " .dsos")
                .data(ds.features)
                .enter()
                .append("path")
                .attr("class", "dso");
            redraw();
        });
        //DSO names
        d3.json(path + filename("dsonames"), function (error, json) {
            if (error) {
                console.warn(error);
                return;
            }
            Object.assign(dsonames, json);
            const g = (0, engine_global_1.engineGlobal)();
            if (!g.dsonames)
                g.dsonames = {};
            Object.assign(g.dsonames, json);
            redraw();
        });
        //Planets, Sun & Moon
        d3.json(path + filename("planets"), function (error, json) {
            if (error) {
                console.warn(error);
                return;
            }
            const pl = getPlanets(json, cfg.transform);
            container
                .selectAll(parentElement + " .planets")
                .data(pl)
                .enter()
                .append("path")
                .attr("class", "planet");
            redraw();
        });
        if (Celestial.data.length > 0) {
            Celestial.data.forEach(function (d) {
                if ((0, util_1.has)(d, "file"))
                    d3.json(d.file, d.callback);
                else
                    setTimeout(d.callback, 0);
            });
        }
        if (cfg.lang && cfg.lang != "")
            apply(Celestial.setLanguage(cfg.lang));
        //redraw();
    }
    // Zoom by factor; >1 larger <1 smaller
    function zoomBy(factor) {
        if (!factor || factor === 1)
            return;
        const sc0 = mapProjection.scale(), sc1 = sc0 * factor, ext = zoom.scaleExtent(), interval = ANIMINTERVAL_Z * Math.sqrt(Math.abs(1 - factor));
        let targetScale = sc1;
        if (targetScale < ext[0])
            targetScale = ext[0];
        if (targetScale > ext[1])
            targetScale = ext[1];
        if (cfg.disableAnimations === true) {
            mapProjection.scale(targetScale);
            zoom.scale(targetScale);
            redraw();
            return 0;
        }
        const zTween = d3.interpolateNumber(sc0, targetScale);
        d3.select({})
            .transition()
            .duration(interval)
            .tween("scale", function () {
            return function (t) {
                const z = zTween(t);
                mapProjection.scale(z);
                redraw();
            };
        })
            .transition()
            .duration(0)
            .tween("scale", function () {
            zoom.scale(targetScale);
            redraw();
        });
        return interval;
    }
    function apply(config) {
        cfg = config_1.settings.set(config);
        redraw();
    }
    function rotate(config) {
        const cFrom = cfg.center, rot = mapProjection.rotate(), sc = mapProjection.scale(), interval = ANIMINTERVAL_R;
        let keep = false, cTween, zTween, oTween, oof = cfg.orientationfixed;
        if ((0, util_1.Round)(rot[1], 1) === -(0, util_1.Round)(config.center[1], 1))
            keep = true; //keep lat fixed if equal
        cfg = config_1.settings.set(config); // Should use settings.set or similar
        const d = (0, util_1.Round)(d3.geo.distance(cFrom, cfg.center), 2);
        const o = d3.geo.distance([cFrom[2], 0], [cfg.center[2], 0]);
        if ((d < ANIMDISTANCE && o < ANIMDISTANCE) ||
            cfg.disableAnimations === true) {
            const rotation = getAngles(cfg.center);
            mapProjection.rotate(rotation);
            redraw();
            return 0;
        }
        // Zoom interpolator
        if (sc > currentScale * ANIMSCALE)
            zTween = d3.interpolateNumber(sc, currentScale);
        else
            zTween = function () {
                return sc;
            };
        // Orientation interpolator
        if (o === 0)
            oTween = function () {
                return rot[2];
            };
        else
            oTween = interpolateAngle(cFrom[2], cfg.center[2]);
        if (d > 3.14)
            cfg.center[0] -= 0.01; //180deg turn doesn't work well
        cfg.orientationfixed = false;
        // Rotation interpolator
        if (d === 0)
            cTween = function () {
                return cfg.center;
            };
        else
            cTween = d3.geo.interpolate(cFrom, cfg.center);
        const finalInterval = d !== 0 ? interval * d : interval * o; // duration scaled by ang. distance
        d3.select({})
            .transition()
            .duration(finalInterval)
            .tween("center", function () {
            return function (t) {
                const c = getAngles(cTween(t));
                c[2] = oTween(t);
                const z = t < 0.5 ? zTween(t) : zTween(1 - t);
                if (keep)
                    c[1] = rot[1];
                mapProjection.scale(z);
                mapProjection.rotate(c);
                redraw();
            };
        })
            .transition()
            .duration(0)
            .tween("center", function () {
            cfg.orientationfixed = oof;
            const rotation = getAngles(cfg.center);
            mapProjection.rotate(rotation);
            redraw();
        });
        return finalInterval;
    }
    function resize(set) {
        const width = getWidth();
        if (cfg.width === width && !set)
            return;
        const height = width / ratio;
        const canvaswidth = (0, util_1.isNumber)(cfg.background.width)
            ? width + cfg.background.width
            : width;
        const canvasheight = Math.round(canvaswidth / ratio);
        const scale = (projectionSetting.scale * width) / 1024;
        //canvas.attr("width", width).attr("height", height);
        canvas
            .style("width", (0, util_1.px)(canvaswidth))
            .style("height", (0, util_1.px)(canvasheight))
            .attr("width", canvaswidth * pixelRatio)
            .attr("height", canvasheight * pixelRatio);
        zoom.scaleExtent([scale, scale * zoomextent]).scale(scale * zoomlevel);
        mapProjection
            .translate([canvaswidth / 2, canvasheight / 2])
            .scale(scale * zoomlevel);
        if (parent)
            parent.style.height = (0, util_1.px)(height);
        currentScale = scale * zoomlevel;
        redraw();
    }
    function reproject(config) {
        const prj = getProjection(config.projection, config.projectionRatio);
        if (!prj)
            return;
        const rot = mapProjection.rotate(), ctr = mapProjection.center(), sc = mapProjection.scale(), ext = zoom.scaleExtent();
        const prjFrom = Celestial.projection(cfg.projection)
            .center(ctr)
            .translate([canvaswidth / 2, canvasheight / 2])
            .scale([ext[0]]);
        let interval = ANIMINTERVAL_P, delay = 0;
        const rTween = d3.interpolateNumber(ratio, prj.ratio);
        if (projectionSetting.clip != prj.clip || cfg.disableAnimations === true) {
            interval = 0; // Different clip = no transition
        }
        setClip(prj.clip);
        const prjTo = Celestial.projection(config.projection)
            .center(ctr)
            .translate([canvaswidth / 2, canvaswidth / prj.ratio / 2])
            .scale([(prj.scale * width) / 1024]);
        const bAdapt = cfg.adaptable;
        if (sc > ext[0]) {
            delay = zoomBy(0.1) || 0;
            setTimeout(reproject, delay, config);
            return delay + interval;
        }
        if (cfg.location || cfg.formFields.location) {
            fldEnable("horizon-show", prj.clip);
            fldEnable("daylight-show", !prj.clip);
        }
        mapProjection = projectionTween(prjFrom, prjTo);
        cfg.adaptable = false;
        d3.select({})
            .transition()
            .duration(interval)
            .tween("projection", function () {
            return function (_) {
                mapProjection.alpha(_).rotate(rot);
                map.projection(mapProjection);
                /*if (clipTween) mapProjection.clipAngle(clipTween(_));
              else*/ setClip(prj.clip);
                const currentRatio = rTween(_);
                const currentHeight = width / currentRatio;
                //canvas.attr("width", width).attr("height", height);
                canvas
                    .style("width", (0, util_1.px)(canvaswidth))
                    .style("height", (0, util_1.px)(canvasheight))
                    .attr("width", canvaswidth * pixelRatio)
                    .attr("height", canvasheight * pixelRatio);
                if (parent)
                    parent.style.height = (0, util_1.px)(canvasheight);
                redraw();
            };
        })
            .transition()
            .duration(0)
            .tween("projection", function () {
            const projectionSetting = prj;
            const ratio = projectionSetting.ratio;
            const height = width / projectionSetting.ratio;
            const canvasheight = (0, util_1.isNumber)(cfg.background.width)
                ? height + cfg.background.width
                : height;
            const scale = (projectionSetting.scale * width) / 1024;
            //canvas.attr("width", width).attr("height", height);
            canvas
                .style("width", (0, util_1.px)(canvaswidth))
                .style("height", (0, util_1.px)(canvasheight))
                .attr("width", canvaswidth * pixelRatio)
                .attr("height", canvasheight * pixelRatio);
            if (parent)
                parent.style.height = (0, util_1.px)(canvasheight);
            cfg.projection = config.projection;
            mapProjection = Celestial.projection(config.projection)
                .rotate(rot)
                .translate([canvaswidth / 2, canvasheight / 2])
                .scale(scale * zoomlevel);
            map.projection(mapProjection);
            setClip(projectionSetting.clip);
            zoom
                .projection(mapProjection)
                .scaleExtent([scale, scale * zoomextent])
                .scale(scale * zoomlevel);
            cfg.adaptable = bAdapt;
            currentScale = scale * zoomlevel;
            redraw();
        });
        return interval;
    }
    function redraw() {
        const rot = mapProjection.rotate();
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        let adapt = 1;
        if (cfg.adaptable)
            adapt = Math.sqrt(mapProjection.scale() / currentScale);
        if (!adapt)
            adapt = 1;
        starbase = cfg.stars.size;
        starexp = cfg.stars.exponent;
        dsobase = cfg.dsos.size || starbase;
        dsoexp = cfg.dsos.exponent;
        if (cfg.orientationfixed && cfg.center.length > 2) {
            rot[2] = cfg.center[2];
            mapProjection.rotate(rot);
        }
        cfg.center = [-rot[0], -rot[1], rot[2]];
        setCenter(cfg.center, cfg.transform);
        clear();
        drawOutline();
        //Draw all types of objects on the canvas
        if (cfg.mw.show) {
            container.selectAll(parentElement + " .mw").each(function (d) {
                setStyle(cfg.mw.style);
                map(d);
                context.fill();
            });
            // paint mw-outside in background color
            if (cfg.transform !== "supergalactic" && cfg.background.opacity > 0.95)
                container.selectAll(parentElement + " .mwbg").each(function (d) {
                    setStyle(cfg.background);
                    map(d);
                    context.fill();
                });
        }
        for (const key in cfg.lines) {
            if (!(0, util_1.has)(cfg.lines, key))
                continue;
            if (cfg.lines[key].show !== true)
                continue;
            setStyle(cfg.lines[key]);
            container.selectAll(parentElement + " ." + key).attr("d", map);
            context.stroke();
        }
        if ((0, util_1.has)(cfg.lines.graticule, "lon")) {
            setTextStyle(cfg.lines.graticule.lon);
            container.selectAll(parentElement + " .graticule_lon").each(function (d) {
                if (clip(d.geometry.coordinates)) {
                    const pt = mapProjection(d.geometry.coordinates);
                    gridOrientation(pt, d.properties.orientation);
                    context.fillText(d.properties.value, pt[0], pt[1]);
                }
            });
        }
        if ((0, util_1.has)(cfg.lines.graticule, "lat")) {
            setTextStyle(cfg.lines.graticule.lat);
            container.selectAll(parentElement + " .graticule_lat").each(function (d) {
                if (clip(d.geometry.coordinates)) {
                    const pt = mapProjection(d.geometry.coordinates);
                    gridOrientation(pt, d.properties.orientation);
                    context.fillText(d.properties.value, pt[0], pt[1]);
                }
            });
        }
        if (cfg.constellations.bounds) {
            container.selectAll(parentElement + " .boundaryline").each(function (d) {
                setStyle(cfg.constellations.boundStyle);
                if (Celestial.constellation) {
                    const re = new RegExp("\\b" + Celestial.constellation + "\\b");
                    if (d.ids.search(re) !== -1) {
                        context.lineWidth *= 1.5;
                        context.globalAlpha = 1;
                        context.setLineDash([]);
                    }
                }
                map(d);
                context.stroke();
            });
            context.setLineDash([]);
        }
        if (cfg.constellations.lines) {
            container.selectAll(parentElement + " .constline").each(function (d) {
                setStyleA(d.properties.rank, cfg.constellations.lineStyle);
                map(d);
                context.stroke();
            });
        }
        drawOutline(true);
        if (cfg.constellations.names) {
            //setTextStyle(cfg.constellations.nameStyle);
            container.selectAll(parentElement + " .constname").each(function (d) {
                if (clip(d.geometry.coordinates)) {
                    setStyleA(d.properties.rank, cfg.constellations.nameStyle);
                    const pt = mapProjection(d.geometry.coordinates);
                    context.fillText(constName(d), pt[0], pt[1]);
                }
            });
        }
        if (cfg.stars.show) {
            setStyle(cfg.stars.style);
            container.selectAll(parentElement + " .star").each(function (d) {
                if (clip(d.geometry.coordinates) &&
                    d.properties.mag <= cfg.stars.limit) {
                    const pt = mapProjection(d.geometry.coordinates), r = starSize(d);
                    context.fillStyle = starColor(d);
                    context.beginPath();
                    context.arc(pt[0], pt[1], r, 0, 2 * Math.PI);
                    context.closePath();
                    context.fill();
                    if (cfg.stars.designation &&
                        d.properties.mag <= cfg.stars.designationLimit * adapt) {
                        setTextStyle(cfg.stars.designationStyle);
                        context.fillText(starDesignation(d.id), pt[0] + r, pt[1]);
                    }
                    if (cfg.stars.propername &&
                        d.properties.mag <= cfg.stars.propernameLimit * adapt) {
                        setTextStyle(cfg.stars.propernameStyle);
                        context.fillText(starPropername(d.id), pt[0] - r, pt[1]);
                    }
                }
            });
        }
        if (cfg.dsos.show) {
            container.selectAll(parentElement + " .dso").each(function (d) {
                if (clip(d.geometry.coordinates) &&
                    dsoDisplay(d.properties, cfg.dsos.limit)) {
                    const pt = mapProjection(d.geometry.coordinates), type = d.properties.type;
                    if (cfg.dsos.colors === true)
                        setStyle(cfg.dsos.symbols[type]);
                    else
                        setStyle(cfg.dsos.style);
                    const r = dsoSymbol(d, pt);
                    if ((0, util_1.has)(cfg.dsos.symbols[type], "stroke"))
                        context.stroke();
                    else
                        context.fill();
                    if (cfg.dsos.names &&
                        dsoDisplay(d.properties, cfg.dsos.nameLimit * adapt)) {
                        setTextStyle(cfg.dsos.nameStyle);
                        if (cfg.dsos.colors === true)
                            context.fillStyle = cfg.dsos.symbols[type].fill;
                        context.fillText(dsoName(d), pt[0] + r, pt[1] - r);
                    }
                }
            });
        }
        if ((cfg.location || cfg.formFields.location) &&
            cfg.planets.show &&
            Celestial.origin) {
            const dt = Celestial.date(), o = Celestial.origin(dt).spherical();
            container.selectAll(parentElement + " .planet").each(function (d) {
                const id = d.id(), r = 12 * adapt, p = d(dt).equatorial(o), pos = transformDeg(p.ephemeris.pos, euler[cfg.transform]); //transform;
                if (clip(pos)) {
                    const pt = mapProjection(pos), sym = cfg.planets.symbols[id];
                    if (cfg.planets.symbolType === "letter") {
                        setTextStyle(cfg.planets.symbolStyle);
                        context.fillStyle = sym.fill;
                        context.fillText(sym.letter, pt[0], pt[1]);
                    }
                    else if (id === "lun") {
                        let moonR = r;
                        if ((0, util_1.has)(sym, "size") && (0, util_1.isNumber)(sym.size))
                            moonR = sym.size * adapt;
                        context.fillStyle = sym.fill;
                        Celestial.Canvas.symbol()
                            .type("crescent")
                            .size(moonR * moonR)
                            .age(p.ephemeris.age)
                            .position(pt)(context);
                    }
                    else if (cfg.planets.symbolType === "disk") {
                        let diskR = (0, util_1.has)(sym, "size") && (0, util_1.isNumber)(sym.size)
                            ? sym.size * adapt
                            : planetSize(p.ephemeris);
                        context.fillStyle = sym.fill;
                        Celestial.Canvas.symbol()
                            .type("circle")
                            .size(diskR * diskR)
                            .position(pt)(context);
                        context.fill();
                    }
                    else if (cfg.planets.symbolType === "symbol") {
                        setTextStyle(cfg.planets.symbolStyle);
                        context.font = planetSymbol(cfg.planets.symbolStyle.font);
                        context.fillStyle = sym.fill;
                        context.fillText(sym[cfg.planets.symbolType], pt[0], pt[1]);
                    }
                    //name
                    if (cfg.planets.names) {
                        const name = p[cfg.planets.namesType];
                        setTextStyle(cfg.planets.nameStyle);
                        //context.direction = "ltr" || "rtl" ar il ir
                        context.fillStyle = sym.fill;
                        context.fillText(name, pt[0] - r / 2, pt[1] + r / 2);
                    }
                }
            });
        }
        if (Celestial.data.length > 0) {
            Celestial.data.forEach(function (d) {
                d.redraw();
            });
        }
        if ((cfg.location || cfg.formFields.location) &&
            cfg.daylight.show &&
            projectionSetting.clip) {
            const sol = getPlanet("sol");
            if (sol) {
                const up = Celestial.zenith(), solpos = sol.ephemeris.pos, dist = d3.geo.distance(up, solpos), pt = mapProjection(solpos);
                daylight.origin(solpos);
                setSkyStyle(dist, pt);
                container
                    .selectAll(parentElement + " .daylight")
                    .datum(daylight)
                    .attr("d", map);
                context.fill();
                context.fillStyle = "#fff";
                if (clip(solpos)) {
                    context.beginPath();
                    context.arc(pt[0], pt[1], 6, 0, 2 * Math.PI);
                    context.closePath();
                    context.fill();
                }
            }
        }
        if ((cfg.location || cfg.formFields.location) &&
            cfg.horizon.show &&
            !projectionSetting.clip) {
            circle.origin(Celestial.nadir());
            setStyle(cfg.horizon);
            container
                .selectAll(parentElement + " .horizon")
                .datum(circle)
                .attr("d", map);
            context.fill();
            if (cfg.horizon.stroke)
                context.stroke();
        }
        if (cfg.controls) {
            zoomState(mapProjection.scale());
        }
        if (hasCallback) {
            Celestial.runCallback();
        }
        //Celestial.updateForm();
    }
    function drawOutline(stroke) {
        const rot = mapProjection.rotate();
        // prj is unused here but kept from original
        // const prj = getProjection(cfg.projection, config.projectionRatio);
        mapProjection.rotate([0, 0]);
        setStyle(cfg.background);
        container.selectAll(parentElement + " .outline").attr("d", map);
        if (stroke === true) {
            context.globalAlpha = 1;
            context.stroke();
        }
        else {
            context.fill();
        }
        mapProjection.rotate(rot);
    }
    // Helper functions -------------------------------------------------
    function clip(coords) {
        return projectionSetting.clip && d3.geo.distance(cfg.center, coords) > halfπ
            ? 0
            : 1;
    }
    function setStyle(s) {
        context.fillStyle = s.fill || null;
        context.strokeStyle = s.stroke || null;
        context.lineWidth = s.width || null;
        context.globalAlpha = s.opacity !== null ? s.opacity : 1;
        context.font = s.font || null;
        if ((0, util_1.has)(s, "dash"))
            context.setLineDash(s.dash);
        else
            context.setLineDash([]);
        context.beginPath();
    }
    function setTextStyle(s) {
        context.fillStyle = s.fill;
        context.textAlign = s.align || "left";
        context.textBaseline = s.baseline || "bottom";
        context.globalAlpha = s.opacity !== null ? s.opacity : 1;
        context.font = s.font;
    }
    function setStyleA(rank, s) {
        const r = rank || 1;
        context.fillStyle = (0, util_1.isArray)(s.fill) ? s.fill[r - 1] : null;
        context.strokeStyle = (0, util_1.isArray)(s.stroke) ? s.stroke[r - 1] : null;
        context.lineWidth = (0, util_1.isArray)(s.width) ? s.width[r - 1] : null;
        context.globalAlpha = (0, util_1.isArray)(s.opacity) ? s.opacity[r - 1] : 1;
        context.font = (0, util_1.isArray)(s.font) ? s.font[r - 1] : null;
        if ((0, util_1.has)(s, "dash"))
            context.setLineDash(s.dash);
        else
            context.setLineDash([]);
        context.textAlign = s.align || "left";
        context.textBaseline = s.baseline || "bottom";
        context.beginPath();
    }
    function setSkyStyle(dist, pt) {
        let factor, color1, color2, color3;
        const upper = 1.36, lower = 1.885;
        if (dist > lower) {
            context.fillStyle = "transparent";
            context.globalAlpha = 0;
            return;
        }
        if (dist <= upper) {
            color1 = "#daf1fa";
            color2 = "#93d7f0";
            color3 = "#57c0e8";
            factor = -(upper - dist) / 10;
        }
        else {
            factor = (dist - upper) / (lower - upper);
            color1 = d3.interpolateLab("#daf1fa", "#e8c866")(factor);
            color2 = d3.interpolateLab("#93c7d0", "#ff854a")(factor);
            color3 = d3.interpolateLab("#57b0c8", "#6caae2")(factor);
        }
        const grad = context.createRadialGradient(pt[0], pt[1], 0, pt[0], pt[1], 300);
        grad.addColorStop(0, color1);
        grad.addColorStop(0.2 + 0.4 * factor, color2);
        grad.addColorStop(1, color3);
        context.fillStyle = grad;
        context.globalAlpha = 0.9 * (1 - skyTransparency(factor, 1.4));
    }
    function skyTransparency(t, a) {
        return (Math.pow(Math.E, t * a) - 1) / (Math.pow(Math.E, a) - 1);
    }
    function zoomState(sc) {
        const czi = (0, util_1.$)("celestial-zoomin"), czo = (0, util_1.$)("celestial-zoomout"), defscale = (projectionSetting.scale * width) / 1024;
        if (!czi || !czo)
            return;
        czi.disabled = sc >= defscale * zoomextent * 0.99;
        czo.disabled = sc <= defscale;
    }
    function setClip(setit) {
        if (setit) {
            mapProjection.clipAngle(90);
        }
        else {
            mapProjection.clipAngle(null);
        }
    }
    function filename(what, sub, ext) {
        const cult = (0, util_1.has)(formats[what], culture) ? "." + culture : "";
        const extension = ext ? "." + ext : ".json";
        const subfolder = sub ? "." + sub : "";
        return what + subfolder + cult + extension;
    }
    function dsoDisplay(prop, limit) {
        return ((prop.mag === 999 && Math.sqrt(parseInt(prop.dim)) > limit) ||
            (prop.mag !== 999 && prop.mag <= limit));
    }
    function dsoSymbol(d, pt) {
        const prop = d.properties;
        const size = dsoSize(prop) || 9, type = dsoShape(prop.type);
        Celestial.Canvas.symbol().type(type).size(size).position(pt)(context);
        return Math.sqrt(size) / 2;
    }
    function dsoShape(type) {
        if (!type || !(0, util_1.has)(cfg.dsos.symbols, type))
            return "circle";
        else
            return cfg.dsos.symbols[type].shape;
    }
    function dsoSize(prop) {
        if (!prop.mag || prop.mag === 999)
            return Math.pow((parseInt(prop.dim) * dsobase * adapt) / 7, 0.5);
        return Math.pow(2 * dsobase * adapt - prop.mag, dsoexp);
    }
    function dsoName(d) {
        //return d.properties[cfg.dsos.namesType];
        const lang = cfg.dsos.namesType, id = d.id;
        if (lang === "desig" || !(0, util_1.has)(dsonames, id))
            return d.properties.desig;
        return (0, util_1.has)(dsonames[id], lang) ? dsonames[id][lang] : d.properties.desig;
    }
    /* Star designation  */
    function starDesignation(id) {
        if (!(0, util_1.has)(starnames, id))
            return "";
        return starnames[id][cfg.stars.designationType];
    }
    function starPropername(id) {
        const lang = cfg.stars.propernameType;
        if (!(0, util_1.has)(starnames, id))
            return "";
        return (0, util_1.has)(starnames[id], lang) ? starnames[id][lang] : starnames[id].name;
    }
    function starSize(d) {
        const mag = d.properties.mag;
        if (mag === null)
            return 0.1;
        const r = starbase * adapt * Math.exp(starexp * (mag + 2));
        return Math.max(r, 0.1);
    }
    function starColor(d) {
        const bv = d.properties.bv;
        if (!cfg.stars.colors || isNaN(bv)) {
            return cfg.stars.style.fill;
        }
        return bvcolor(bv);
    }
    function constName(d) {
        return d.properties[cfg.constellations.namesType];
    }
    function planetSize(d) {
        const mag = d.mag;
        if (mag === null)
            return 2;
        const r = 4 * adapt * Math.exp(-0.05 * (mag + 2));
        return Math.max(r, 2);
    }
    function planetSymbol(s) {
        const size = s.replace(/(^\D*)(\d+)(\D.+$)/i, "$2");
        const newSize = Math.round(adapt * parseInt(size));
        return s.replace(/(^\D*)(\d+)(\D.+$)/i, "$1" + newSize + "$3");
    }
    function gridOrientation(pos, orient) {
        const o = orient.split("");
        let h = "center", v = "middle";
        for (let i = o.length - 1; i >= 0; i--) {
            switch (o[i]) {
                case "N":
                    v = "bottom";
                    break;
                case "S":
                    v = "top";
                    break;
                case "E":
                    h = "left";
                    pos[0] += 2;
                    break;
                case "W":
                    h = "right";
                    pos[0] -= 2;
                    break;
            }
        }
        context.textAlign = h;
        context.textBaseline = v;
        return pos;
    }
    function clear() {
        context.clearRect(0, 0, canvaswidth + margin[0], canvasheight + margin[1]);
    }
    function getWidth() {
        let w = 0;
        if ((0, util_1.isNumber)(cfg.width) && cfg.width > 0)
            w = cfg.width;
        else if (parent)
            w = parent.getBoundingClientRect().width - margin[0] * 2;
        else
            w = window.innerWidth - margin[0] * 2;
        //if (isNumber(cfg.background.width)) w -= cfg.background.width;
        return w;
    }
    function getProjection(p, ratioOverride) {
        if (!(0, util_1.has)(projections, p))
            return;
        const res = projections[p];
        if (!(0, util_1.has)(res, "ratio"))
            res.ratio = 2; // Default w/h ratio 2:1
        res.ratio = ratioOverride ? ratioOverride : res.ratio;
        return res;
    }
    function animate() {
        if (!animations || animations.length < 1)
            return;
        let d = 0;
        const a = animations[current];
        switch (a.param) {
            case "projection":
                d = reproject({ projection: a.value });
                break;
            case "center":
                d = rotate({ center: a.value });
                break;
            case "zoom":
                d = zoomBy(a.value);
        }
        if (a.callback)
            setTimeout(a.callback, d);
        current++;
        if (repeat === true && current === animations.length)
            current = 0;
        const finalD = a.duration === 0 || a.duration < d ? d : a.duration;
        if (current < animations.length)
            animationID = setTimeout(animate, finalD);
    }
    function stop() {
        clearTimeout(animationID);
        //current = 0;
        //repeat = false;
    }
    // Exported objects and functions for adding data
    this.container = container;
    this.clip = clip;
    this.map = map;
    this.mapProjection = mapProjection;
    this.context = context;
    this.metrics = function () {
        return {
            width: width,
            height: height,
            margin: margin,
            scale: mapProjection.scale(),
        };
    };
    this.setStyle = setStyle;
    this.setTextStyle = setTextStyle;
    this.setStyleA = setStyleA;
    this.setConstStyle = function (rank, font) {
        const f = (0, util_1.arrayfy)(font);
        context.font = f[rank];
    };
    this.symbol = Celestial.Canvas.symbol;
    this.dsoSymbol = dsoSymbol;
    this.redraw = redraw;
    this.resize = function (config) {
        if (config !== undefined) {
            if ((0, util_1.has)(config, "width"))
                cfg.width = config.width;
            else if ((0, util_1.isNumber)(config))
                cfg.width = config;
        }
        resize(true);
        return cfg.width;
    };
    this.reload = function (config) {
        let ctr;
        //if (!config || !has(config, "transform")) return;
        //cfg.transform = config.transform;
        if (config)
            Object.assign(cfg, config_1.settings.set(config));
        if (cfg.follow === "center" && (0, util_1.has)(cfg, "center")) {
            ctr = getAngles(cfg.center);
        }
        else if (cfg.follow === "zenith") {
            ctr = getAngles(Celestial.zenith());
        }
        if (ctr)
            mapProjection.rotate(ctr);
        container.selectAll(parentElement + " *").remove();
        load();
    };
    this.apply = function (config) {
        apply(config);
    };
    this.reproject = function (config) {
        return reproject(config);
    };
    this.rotate = function (config) {
        if (!config)
            return cfg.center;
        return rotate(config);
    };
    this.zoomBy = function (factor) {
        if (!factor)
            return mapProjection.scale() / currentScale;
        return zoomBy(factor);
    };
    this.color = function (type) {
        if (!type)
            return "#000";
        if ((0, util_1.has)(cfg.dsos.symbols, type))
            return cfg.dsos.symbols[type].fill;
        return "#000";
    };
    this.starColor = starColor;
    this.animate = function (anims, dorepeat) {
        if (!anims)
            return;
        animations = anims;
        current = 0;
        repeat = dorepeat ? true : false;
        animate();
    };
    this.stop = function (wipe) {
        stop();
        if (wipe === true)
            animations = [];
    };
    this.go = function (index) {
        if (animations.length < 1)
            return;
        if (index && index < animations.length)
            current = index;
        animate();
    };
    /* obsolete
    if (!has(this, "date"))
      this.date = function() { console.log("Celestial.date() needs config.location = true to work." ); };
    */
    load();
};
