"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.datetimepicker = void 0;
/* global dateDiff, $, $form, px, testNumber, isNumber, parentElement, d3 */
const util_1 = require("./util");
exports.datetimepicker = function (cfg, callback) {
    let date = new Date();
    // const tzFormat = d3.time.format("%Z"); // unused
    const tz = [
        { "−12:00": -720 },
        { "−11:00": -660 },
        { "−10:00": -600 },
        { "−09:30": -570 },
        { "−09:00": -540 },
        { "−08:00": -480 },
        { "−07:00": -420 },
        { "−06:00": -360 },
        { "−05:00": -300 },
        { "−04:30": -270 },
        { "−04:00": -240 },
        { "−03:30": -210 },
        { "−03:00": -180 },
        { "−02:30": -150 },
        { "−02:00": -120 },
        { "−01:00": -60 },
        { "±00:00": 0 },
        { "+01:00": 60 },
        { "+02:00": 120 },
        { "+03:00": 180 },
        { "+03:30": 210 },
        { "+04:00": 240 },
        { "+04:30": 270 },
        { "+05:00": 300 },
        { "+05:30": 330 },
        { "+05:45": 345 },
        { "+06:00": 360 },
        { "+06:30": 390 },
        { "+07:00": 420 },
        { "+08:00": 480 },
        { "+08:30": 510 },
        { "+08:45": 525 },
        { "+09:00": 540 },
        { "+09:30": 570 },
        { "+10:00": 600 },
        { "+10:30": 630 },
        { "+11:00": 660 },
        { "+12:00": 720 },
        { "+12:45": 765 },
        { "+13:00": 780 },
        { "+14:00": 840 },
    ];
    const months = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
    ];
    const days = ["Su", "M", "Tu", "W", "Th", "F", "Sa"];
    const dateFormat = d3.time.format("%Y-%m-%d");
    const dtrange = cfg.daterange || [];
    const picker = d3
        .select(parentElement + " ~ #celestial-form")
        .append("div")
        .attr("id", "celestial-date");
    nav("left");
    monSel();
    yrSel();
    nav("right");
    picker.append("div").attr("id", "cal");
    daySel();
    timeSel();
    tzSel();
    function daySel() {
        const moStr = $form("mon").value;
        const yrStr = $form("yr").value;
        const yr = parseInt(yrStr);
        const mo = parseInt(moStr);
        const curdt = new Date(yr, mo, 1);
        const cal = d3.select(parentElement + " ~ #celestial-form").select("#cal");
        const today = new Date();
        curdt.setDate(curdt.getDate() - curdt.getDay());
        const nd = cal.node();
        while (nd.firstChild)
            nd.removeChild(nd.firstChild);
        for (let i = 0; i < 7; i++) {
            cal.append("div").classed({ date: true, weekday: true }).html(days[i]);
        }
        for (let i = 0; i < 42; i++) {
            const curmon = curdt.getMonth();
            const curday = curdt.getDay();
            const curid = dateFormat(curdt);
            cal
                .append("div")
                .classed({
                date: true,
                grey: curmon !== mo,
                weekend: curmon === mo && (curday === 0 || curday === 6),
                today: (0, util_1.dateDiff)(curdt, today) === 0,
                selected: (0, util_1.dateDiff)(curdt, date) === 0,
            })
                .attr("id", curid)
                .on("click", pick)
                .html(curdt.getDate().toString());
            curdt.setDate(curdt.getDate() + 1);
        }
    }
    function yrSel() {
        picker
            .append("select")
            .attr("title", "Year")
            .attr("id", "yr")
            .on("change", daySel);
        fillYrSel();
    }
    function fillYrSel() {
        const sel = d3
            .select(parentElement + " ~ #celestial-form")
            .select("select#yr");
        const year = date.getFullYear();
        let selected = 0;
        const years = getYears(date);
        sel.selectAll("*").remove();
        sel
            .selectAll("option")
            .data(years)
            .enter()
            .append("option")
            .text(function (d, i) {
            if (d === year)
                selected = i;
            return d.toString();
        });
        sel.property("selectedIndex", selected);
    }
    function monSel() {
        const sel = picker
            .append("select")
            .attr("title", "Month")
            .attr("id", "mon")
            .on("change", daySel);
        let selected = 0;
        const month = date.getMonth();
        sel
            .selectAll("option")
            .data(months)
            .enter()
            .append("option")
            .attr("value", function (d, i) {
            if (i === month)
                selected = i;
            return i;
        })
            .text(function (d) {
            return d;
        });
        sel.property("selectedIndex", selected);
    }
    function nav(dir) {
        picker
            .append("div")
            .attr("id", dir)
            .on("click", function () {
            const mon = $form("mon");
            const yr = $form("yr");
            if (dir === "left") {
                if (mon.selectedIndex === 0) {
                    mon.selectedIndex = 11;
                    yr.selectedIndex--;
                }
                else
                    mon.selectedIndex--;
            }
            else {
                if (mon.selectedIndex === 11) {
                    mon.selectedIndex = 0;
                    yr.selectedIndex++;
                }
                else
                    mon.selectedIndex++;
            }
            daySel();
        });
    }
    function timeSel() {
        picker
            .append("input")
            .attr("type", "number")
            .attr("id", "hr")
            .attr("title", "Hours")
            .attr("max", "24")
            .attr("min", "-1")
            .attr("step", "1")
            .attr("value", date.getHours())
            .on("change", function () {
            if (testNumber(this) === true)
                pick();
        });
        picker
            .append("input")
            .attr("type", "number")
            .attr("id", "min")
            .attr("title", "Minutes")
            .attr("max", "60")
            .attr("min", "-1")
            .attr("step", "1")
            .attr("value", date.getMinutes())
            .on("change", function () {
            if (testNumber(this) === true)
                pick();
        });
        picker
            .append("input")
            .attr("type", "number")
            .attr("id", "sec")
            .attr("title", "Seconds")
            .attr("max", "60")
            .attr("min", "-1")
            .attr("step", "1")
            .attr("value", date.getSeconds())
            .on("change", function () {
            if (testNumber(this) === true)
                pick();
        });
    }
    function tzSel() {
        const sel = picker
            .append("select")
            .attr("title", "Time zone offset from UTC")
            .attr("id", "tz")
            .on("change", pick);
        let selected = 15;
        const tzOffset = -date.getTimezoneOffset();
        sel
            .selectAll("option")
            .data(tz)
            .enter()
            .append("option")
            .attr("value", function (d, i) {
            const k = Object.keys(d)[0];
            if (d[k] === tzOffset)
                selected = i;
            return d[k];
        })
            .text(function (d) {
            return Object.keys(d)[0];
        });
        sel.property("selectedIndex", selected);
    }
    function getYears(dt) {
        const r = getDateRange(dt.getFullYear());
        const res = [];
        for (let i = r[0]; i <= r[1]; i++)
            res.push(i);
        return res;
    }
    function getDateRange(yr) {
        if (!dtrange || dtrange.length < 1)
            return [yr - 10, yr + 10];
        if (dtrange.length === 1 && (0, util_1.isNumber)(dtrange[0])) {
            if (dtrange[0] >= 100)
                return [dtrange[0] - 10, dtrange[0] + 10];
            else
                return [yr - dtrange[0], yr + dtrange[0]];
        }
        if (dtrange.length === 2 && (0, util_1.isNumber)(dtrange[0]) && (0, util_1.isNumber)(dtrange[1])) {
            if (dtrange[1] >= 100)
                return [dtrange[0], dtrange[1]];
            else
                return [dtrange[0] - dtrange[1], dtrange[0] + dtrange[1]];
        }
        return [yr - 10, yr + 10];
    }
    function select(id, val) {
        const sel = $form(id);
        for (let i = 0; i < sel.childNodes.length; i++) {
            if (sel.childNodes[i].value == val) {
                sel.selectedIndex = i;
                break;
            }
        }
    }
    function set(dt) {
        if (dt)
            date.setTime(dt.valueOf());
        select("yr", date.getFullYear());
        select("mon", date.getMonth());
        daySel();
        $form("hr").value = date.getHours().toString();
        $form("min").value = date.getMinutes().toString();
        $form("sec").value = date.getSeconds().toString();
    }
    this.show = function (dt, tz) {
        const nd = $form("celestial-date");
        const src = $form("datepick");
        const left = src.offsetLeft + src.offsetWidth - nd.offsetWidth;
        const top = src.offsetTop - nd.offsetHeight - 1;
        if (nd.offsetTop === -9999) {
            date.setTime(dt.valueOf());
            select("tz", tz);
            set();
            d3.select(parentElement + " ~ #celestial-form")
                .select("#celestial-date")
                .style({ top: (0, util_1.px)(top), left: (0, util_1.px)(left), opacity: 1 });
            d3.select(parentElement + " ~ #celestial-form")
                .select("#datepick")
                .classed("active", true);
        }
        else {
            vanish();
        }
    };
    this.isVisible = function () {
        if (!document.getElementById("datepick"))
            return false;
        return (d3
            .select(parentElement + " ~ #celestial-form")
            .select("#datepick")
            .classed("active") === true);
    };
    this.hide = function () {
        vanish();
    };
    function vanish() {
        d3.select(parentElement + " ~ #celestial-form")
            .select("#celestial-date")
            .style("opacity", 0);
        d3.select("#error").style({ top: "-9999px", left: "-9999px", opacity: 0 });
        d3.select(parentElement + " ~ #celestial-form")
            .select("#datepick")
            .classed("active", false);
        setTimeout(function () {
            $form("celestial-date").style.top = (0, util_1.px)(-9999);
        }, 600);
    }
    function pick() {
        const h = $form("hr").value;
        const m = $form("min").value;
        const s = $form("sec").value;
        const tzValue = $form("tz").value;
        if (this && this.id && this.id.search(/^\d/) !== -1) {
            date = dateFormat.parse(this.id);
        }
        fillYrSel();
        date.setHours(parseInt(h), parseInt(m), parseInt(s));
        set();
        callback(date, parseInt(tzValue));
    }
};
