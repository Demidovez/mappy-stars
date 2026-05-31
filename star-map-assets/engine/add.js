"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
//Add more JSON data to the map
let hasCallback = false;
Celestial.add = function (dat) {
    const res = {};
    //dat: {file: path, type:'json|raw', callback: func(), redraw: func()}
    //or {file:file, size:null, shape:null, color:null}  TBI
    //  with size,shape,color: "prop=val:result;.." || function(prop) { .. return res; }
    if (!has(dat, "type")) {
        console.log("Missing type");
        return;
    }
    if ((dat.type === "dso" || dat.type === "json") &&
        (!has(dat, "file") || !has(dat, "callback"))) {
        console.log("Can't add data file");
        return;
    }
    if ((dat.type === "line" || dat.type === "raw") && !has(dat, "callback")) {
        console.log("Can't add data");
        return;
    }
    if (has(dat, "file"))
        res.file = dat.file;
    res.type = dat.type;
    if (has(dat, "callback"))
        res.callback = dat.callback;
    if (has(dat, "redraw"))
        res.redraw = dat.redraw;
    if (has(dat, "save"))
        res.save = dat.save;
    Celestial.data.push(res);
};
Celestial.remove = function (i) {
    if (i !== null && i < Celestial.data.length) {
        return Celestial.data.splice(i, 1);
    }
    return undefined;
};
Celestial.clear = function () {
    Celestial.data = [];
};
Celestial.addCallback = function (dat) {
    if (dat) {
        Celestial.callback = dat;
    }
    else {
        delete Celestial.callback;
    }
    hasCallback = dat !== null;
};
Celestial.runCallback = function () {
    hasCallback = false; // avoid recursion
    if (Celestial.callback) {
        Celestial.callback();
    }
    hasCallback = true;
};
