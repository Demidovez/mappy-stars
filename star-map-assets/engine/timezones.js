"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.timezones = timezones;
/* global d3, topojson, Celestial, settings */
const config_1 = require("./config");
function timezones() {
    const cfg = config_1.settings.set();
    let world;
    d3.json(cfg.datapath + "timezones.json", function (error, json) {
        if (error)
            return console.warn(error);
        world = topojson.feature(json, json.objects.timezones);
        Celestial.container
            .selectAll(".timezones")
            .data(world.features)
            .enter()
            .append("path")
            .attr("class", "tz");
    });
    function getTimezone(pos) {
        let tz;
        Celestial.container.selectAll(".tz").each(function (d) {
            if (pointInPolygon(pos, d.geometry.coordinates[0])) {
                tz = getMinutes(d.properties.zone);
                return;
            }
        });
        return tz;
    }
    function getMinutes(s) {
        if (!s)
            return;
        return parseFloat(s) * 60;
    }
    function pointInPolygon(p, polygon) {
        let isInside = false;
        let minX = polygon[0][0], maxX = polygon[0][0];
        let minY = polygon[0][1], maxY = polygon[0][1];
        for (let n = 1; n < polygon.length; n++) {
            const q = polygon[n];
            minX = Math.min(q[0], minX);
            maxX = Math.max(q[0], maxX);
            minY = Math.min(q[1], minY);
            maxY = Math.max(q[1], maxY);
        }
        if (p[0] < minX || p[0] > maxX || p[1] < minY || p[1] > maxY) {
            return false;
        }
        let j = polygon.length - 1;
        for (let i = 0; i < polygon.length; j = i++) {
            if (polygon[i][1] > p[1] !== polygon[j][1] > p[1] &&
                p[0] <
                    ((polygon[j][0] - polygon[i][0]) * (p[1] - polygon[i][1])) /
                        (polygon[j][1] - polygon[i][1]) +
                        polygon[i][0]) {
                isInside = !isInside;
            }
        }
        return isInside;
    }
    Celestial.getTimezone = getTimezone;
}
