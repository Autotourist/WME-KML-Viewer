"use strict";
// ==UserScript==
// @name                WME KML Viewer
// @version             2026.12.13.1
// @license             MIT
// @description         Import recorded files into Waze Map Editor. Supports GeoJSON, GML, WKT, KML and GPX. Includes tag filtering, custom colors and line width adjustments.
// @match               https://www.waze.com/*/editor*
// @match               https://www.waze.com/editor*
// @match               https://beta.waze.com/*/editor*
// @match               https://beta.waze.com/editor*
// @exclude             https://www.waze.com/*user/*editor/*
// @require             https://cdn.jsdelivr.net/npm/@tmcw/togeojson@7.1.1/dist/togeojson.umd.min.js
// @require             https://cdn.jsdelivr.net/npm/@terraformer/wkt@2.2.1/dist/t-wkt.umd.min.js
// @require             https://cdn.jsdelivr.net/npm/gml2geojson@0.0.7/dist/gml2geojson.min.js
// @require             https://cdn.jsdelivr.net/npm/@turf/turf@7/turf.min.js
// @require             https://cdn.jsdelivr.net/npm/@placemarkio/geojson-rewind@1.0.2/dist/rewind.umd.min.js
// @grant               none
// @namespace           https://github.com/Autotourist/WME-KML-Viewer
// @author              Autotourist
// @run-at              document-idle
// @icon         data:image/svg+xml;charset=utf-8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%231e88e5'/><text x='32' y='34' dominant-baseline='central' text-anchor='middle' fill='white' font-family='sans-serif' font-size='34' font-weight='bold'>Ат</text></svg>
// @downloadURL https://update.greasyfork.org/scripts/609338/WME%20KML%20viewer.user.js
// @updateURL https://update.greasyfork.org/scripts/609338/WME%20KML%20viewer.meta.js
// ==/UserScript==

/* global turf, toGeoJSON, Terraformer, gml2geojson, rewind, $ */

let sdk;
window.SDK_INITIALIZED.then(() => {
    if (!window.getWmeSdk) {
        throw new Error("SDK is not installed");
    }
    sdk = window.getWmeSdk({
        scriptId: "kml-viewer",
        scriptName: "KML viewer",
    });
    console.log(`SDK v ${sdk.getSDKVersion()} on ${sdk.getWMEVersion()} initialized`);
    geometries();
});

function geometries() {
    const defaultLabelName = /^name|name$/;
    const colorList = new Set(["#00BFFF", "#FF00FF", "#32CD32", "#FFA500", "#008080", "#000080", "#800000"]);
    const usedColors = new Set();
    const pathorfigureLayers = new Set();
    const formathelp = "GeoJSON, KML, WKT, GPX, GML";
    let layerindex = 0;
    let selectedAttrib = "";
    let selectedDefaultColor = "auto";
    const redrawCallbacks = [];

    const BASE_COLORS = [
        { name: "Red", value: "#FF0000" },
        { name: "Blue", value: "#0000FF" },
        { name: "Purple", value: "#800080" },
        { name: "Green", value: "#00FF00" }
    ];

    // Blacklist of technical attributes that shouldn't be used for labels
    const ignoredAttributes = ['styleurl', 'stylehash', 'stylemaphash', 'stroke', 'stroke-opacity', 'stroke-width', 'fill', 'fill-opacity'];

    sdk.Events.on({
        eventName: "wme-layer-checkbox-toggled",
        eventHandler(payload) {
            sdk.Map.setLayerVisibility({ layerName: payload.name, visibility: payload.checked });
        },
    });

    class LayerStoreObj {
        constructor(fileContent, color, fileext, filename) {
            this.fileContent = fileContent;
            this.color = color;
            this.fileExt = fileext;
            this.fileName = filename;
            this.formatType = fileext.toUpperCase();
        }
    }

    let geolist;
    const geobox = document.createElement("div");

    function appendGeoBox(sidepanel) {
        if (sidepanel && !document.contains(geobox)) {
            sidepanel.append(geobox);
        }
    }

    // Создаёт блок взаимоисключающих чекбоксов с цветным образцом линии
    function createColorCheckboxGroup(options, initialValue, onSelect) {
        const wrap = document.createElement("div");
        wrap.style.display = "flex";
        wrap.style.flexWrap = "wrap";
        wrap.style.gap = "6px 10px";
        wrap.style.margin = "4px 0 6px 0";

        const checkboxes = [];

        options.forEach(opt => {
            const lbl = document.createElement("label");
            lbl.style.display = "inline-flex";
            lbl.style.alignItems = "center";
            lbl.style.gap = "4px";
            lbl.style.cursor = "pointer";
            lbl.style.fontSize = "12px";
            lbl.style.color = "#222";
            lbl.style.userSelect = "none";

            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.value = opt.value;
            cb.checked = (opt.value === initialValue);
            cb.style.margin = "0";
            cb.style.cursor = "pointer";

            const swatch = document.createElement("span");
            swatch.style.display = "inline-block";
            swatch.style.width = "22px";
            swatch.style.height = "5px";
            swatch.style.borderRadius = "3px";
            swatch.style.border = "1px solid rgba(0,0,0,0.25)";
            swatch.style.background = opt.value === "auto"
                ? "linear-gradient(90deg, #00BFFF, #FF00FF, #32CD32, #FFA500)"
                : opt.value;

            const text = document.createElement("span");
            text.textContent = opt.name;

            cb.addEventListener("change", () => {
                // Оставляем всегда выбранным ровно один цвет
                checkboxes.forEach(other => {
                    other.checked = (other === cb);
                });
                onSelect(opt.value);
            });

            checkboxes.push(cb);
            lbl.appendChild(cb);
            lbl.appendChild(swatch);
            lbl.appendChild(text);
            wrap.appendChild(lbl);
        });

        return wrap;
    }

    async function init() {
        geobox.style.padding = "6px 4px";
        console.group();

        const geotitle = document.createElement("h4");
        geotitle.innerHTML = "Import Record File";
        geotitle.style.marginBottom = "8px";
        geobox.appendChild(geotitle);

        geolist = document.createElement("ul");
        geolist.style.margin = "8px 0";
        geolist.style.padding = "0";
        geolist.style.listStyle = "none";
        geobox.appendChild(geolist);

        const geoform = document.createElement("form");
        geobox.appendChild(geoform);

        // UI: Default Color Selection (Checkboxes with line swatch)
        const colorTitle = document.createElement("div");
        colorTitle.innerHTML = "<b>Default color:</b>";
        colorTitle.style.fontSize = "12px";
        geoform.appendChild(colorTitle);

        const defaultColorOptions = [
            { name: "Auto", value: "auto" },
            ...BASE_COLORS
        ];
        const defaultColorGroup = createColorCheckboxGroup(defaultColorOptions, selectedDefaultColor, (val) => {
            selectedDefaultColor = val;
        });
        geoform.appendChild(defaultColorGroup);

        // UI: File Input
        const inputfile = document.createElement("input");
        inputfile.type = "file";
        inputfile.id = "PathorfigureFile";
        inputfile.title = ".geojson, .gml, .kml, .gpx or .wkt";
        inputfile.style.margin = "8px 0 10px 0";
        inputfile.style.width = "100%";
        inputfile.addEventListener("change", addPathorfigureLayer, false);
        geoform.appendChild(inputfile);

        // UI: Line Thickness (Slider with live redraw)
        const widthBox = document.createElement("div");
        widthBox.style.marginBottom = "8px";

        const widthHeader = document.createElement("div");
        widthHeader.style.display = "flex";
        widthHeader.style.justifyContent = "space-between";
        widthHeader.style.fontSize = "12px";
        widthHeader.innerHTML = `<b>Line width:</b><span id="GeometriesLineWidthVal" style="font-weight:bold; color:#008cc9;">8 px</span>`;
        widthBox.appendChild(widthHeader);

        const widthInput = document.createElement("input");
        widthInput.id = "GeometriesLineWidth";
        widthInput.type = "range";
        widthInput.min = "1";
        widthInput.max = "10";
        widthInput.step = "1";
        widthInput.value = "8";
        widthInput.title = "Line width (1-10 px)";
        widthInput.style.width = "100%";
        widthInput.style.cursor = "pointer";
        widthInput.addEventListener("input", () => {
            const valEl = document.getElementById("GeometriesLineWidthVal");
            if (valEl) valEl.textContent = `${widthInput.value} px`;
            redrawCallbacks.forEach(cb => cb());
        });
        widthBox.appendChild(widthInput);
        geoform.appendChild(widthBox);

        const notes = document.createElement("p");
        notes.style.marginTop = "10px";
        notes.style.fontSize = "11px";
        notes.innerHTML = `<b>Formats:</b> <span id="formathelp">${formathelp}</span><br><b>Coords:</b> EPSG:4326, EPSG:4269, EPSG:3857`;
        geoform.appendChild(notes);

        const inputclear = document.createElement("input");
        inputclear.type = "button";
        inputclear.value = "Clear All";
        inputclear.style.marginTop = "6px";
        inputclear.style.padding = "5px 12px";
        inputclear.style.cursor = "pointer";
        inputclear.onclick = removePathorfigureLayers;
        geoform.appendChild(inputclear);

        // Author profile footer link
        const isRu = (navigator.language || navigator.userLanguage || "en").toLowerCase().startsWith("ru");
        const authorFooter = document.createElement("div");
        Object.assign(authorFooter.style, {
            marginTop: "14px",
            paddingTop: "10px",
            borderTop: "1px solid #e0e0e0",
            textAlign: "center",
            fontSize: "11.5px"
        });
        const authorLink = document.createElement("a");
        authorLink.href = isRu
            ? "https://greasyfork.org/ru/users/1670546-autotourist"
            : "https://greasyfork.org/en/users/1670546-autotourist";
        authorLink.target = "_blank";
        authorLink.rel = "noopener noreferrer";
        authorLink.textContent = isRu ? "Другие скрипты от Autotourist ↗" : "More scripts by Autotourist ↗";
        Object.assign(authorLink.style, {
            color: "#1e88e5",
            textDecoration: "none",
            fontWeight: "500"
        });
        authorLink.addEventListener("mouseenter", () => { authorLink.style.textDecoration = "underline"; });
        authorLink.addEventListener("mouseleave", () => { authorLink.style.textDecoration = "none"; });
        authorFooter.appendChild(authorLink);
        geobox.appendChild(authorFooter);

        const { tabLabel, tabPane } = await sdk.Sidebar.registerScriptTab();
        tabLabel.innerText = "KML viewer";
        appendGeoBox(tabPane);

        console.log("KML viewer is now available....");
        console.groupEnd();
    }

    const layerConfig = {
        defaultRule: {
            styleContext: {
                strokeColor: (context) => context?.feature?.properties?.style?.strokeColor,
                fillColor: (context) => context?.feature?.properties?.style?.fillColor,
                labelOutlineColor: (context) => context?.feature?.properties?.style?.labelOutlineColor,
                label: (context) => context?.feature?.properties?.style?.label,
                strokeWidth: (context) => context?.feature?.properties?.style?.strokeWidth || parseInt(document.getElementById("GeometriesLineWidth")?.value, 10) || 8,
            },
            styleRules: [
                {
                    predicate: () => true,
                    style: {
                        strokeColor: "${strokeColor}",
                        strokeOpacity: 0.75,
                        strokeWidth: "${strokeWidth}",
                        fillColor: "${fillColor}",
                        fillOpacity: 0.1,
                        pointRadius: 6,
                        fontColor: "white",
                        labelOutlineColor: "${labelOutlineColor}",
                        labelOutlineWidth: 4,
                        labelAlign: "center",
                        label: "${label}",
                    },
                },
            ],
        },
    };

    function addPathorfigureLayer() {
        const fileListElement = document.getElementById("PathorfigureFile");
        const fileList = fileListElement.files;
        if (!fileList) return;
        const file = fileList[0];
        fileListElement.value = "";
        processPathorfigureFile(file);
    }

    function processPathorfigureFile(file) {
        let fileext = file?.name?.split(".").pop();
        const filename = file?.name?.replace(`.${fileext}`, "");
        if (!file?.name || !fileext || !filename) return;
        fileext = fileext ? fileext.toUpperCase() : "";

        let color = selectedDefaultColor;
        if (color === "auto") {
            if (colorList.size === 0) {
                console.error("Cannot add Any more Layers at this point");
                return;
            }
            color = colorList.values().next().value;
            colorList.delete(color);
            usedColors.add(color);
        }

        const reader = new FileReader();
        reader.onload = ((theFile) => (ev) => {
            const tObj = new LayerStoreObj(ev.target?.result, color, fileext, filename);
            parseFile(tObj);
        })(file);
        reader.readAsText(file);
    }

    function polygonSanitization(f) {
        f = rewind.rewindFeature(f, "RFC7946");
        const resPolygonCoordinates = [];
        for (const poly of f.geometry.coordinates) {
            const resSubPolyCoordinates = [];
            const positionMap = new Map();
            for (let ix = 0; ix < poly.length - 1; ++ix) {
                const key = poly[ix].toString();
                if (positionMap.has(key)) positionMap.get(key)?.push(ix);
                else positionMap.set(key, [ix]);
                resSubPolyCoordinates.push(poly[ix]);
            }
            resSubPolyCoordinates.push(resSubPolyCoordinates[0]);
            let removeSpliced = false;
            positionMap.forEach((value) => {
                if (value.length > 1) {
                    if (value.length % 2 !== 0) {
                        const message = `Currently Polygons with multiple intersects of the same vertex are not supported.`;
                        console.error(message);
                        throw new Error(message);
                    }
                    for (let vix = 0; vix < value.length; vix += 2) {
                        if (value[vix + 1] - value[vix] > 1) {
                            resPolygonCoordinates.push(resSubPolyCoordinates.slice(value[vix], value[vix + 1] + 1));
                        }
                        resSubPolyCoordinates.fill([], value[vix] + 1, value[vix + 1] + 1);
                        removeSpliced = true;
                    }
                }
            });
            if (removeSpliced) {
                for (let i = 0; i < resSubPolyCoordinates.length; ++i) {
                    if (resSubPolyCoordinates[i].length === 0) {
                        resSubPolyCoordinates.splice(i, 1);
                        --i;
                    }
                }
            }
            if (resSubPolyCoordinates.length > 3) {
                resPolygonCoordinates.push(resSubPolyCoordinates);
            }
        }
        return turf.polygon(resPolygonCoordinates, f.properties, { id: f.id });
    }

    function remove3DPoints(feature) {
        let resFeature;
        switch (feature.geometry.type) {
            case "Point":
                feature.geometry.coordinates.splice(2);
                resFeature = feature;
                break;
            case "LineString": {
                const lsPos = feature.geometry.coordinates.map((pos) => pos.splice(2) === undefined ? pos : pos);
                resFeature = turf.lineString(lsPos, feature.properties, { bbox: feature.bbox, id: feature.id });
                break;
            }
            case "Polygon": {
                const polyPos = feature.geometry.coordinates.map((poly) => poly.map((pos) => (pos.splice(2) ? pos : pos)) ? poly : poly);
                resFeature = turf.polygon(polyPos, feature.properties, { bbox: feature.bbox, id: feature.id });
                break;
            }
            default:
                console.log("Unsupported Type of Feature for 3D Points Removal");
        }
        return resFeature;
    }

    function sanityCheck(source) {
        if (!source) return undefined;
        const resFeatures = [];
        for (let f of source) {
            f = remove3DPoints(f);
            switch (f.geometry.type) {
                case "Polygon":
                    resFeatures.push(polygonSanitization(f));
                    break;
                default:
                    resFeatures.push(f);
                    break;
            }
        }
        return resFeatures.length === 0 ? undefined : resFeatures;
    }

    function parseFile(layerObj) {
        const layerid = `WME KML viewer ${++layerindex}`;
        let layerSelectedAttrib = selectedAttrib;

        sdk.Map.addLayer({
            layerName: layerid,
            styleRules: layerConfig.defaultRule.styleRules,
            styleContext: layerConfig.defaultRule.styleContext,
        });
        sdk.Map.setLayerVisibility({ layerName: layerid, visibility: true });
        sdk.LayerSwitcher.addLayerCheckbox({ name: layerid });
        sdk.LayerSwitcher.setLayerCheckboxChecked({ name: layerid, isChecked: true });

        let features = [];
        if (layerObj.fileContent) {
            switch (layerObj.formatType) {
                case "GEOJSON": {
                    let jsonObject = JSON.parse(layerObj.fileContent);
                    jsonObject = turf.flatten(jsonObject);
                    features = sanityCheck(jsonObject.features);
                    break;
                }
                case "KML": {
                    const kmlData = new DOMParser().parseFromString(layerObj.fileContent, "application/xml");
                    let geoJson = toGeoJSON.kml(kmlData);
                    geoJson = turf.flatten(geoJson);
                    features = sanityCheck(geoJson.features);
                    break;
                }
                case "GPX": {
                    const gpxData = new DOMParser().parseFromString(layerObj.fileContent, "application/xml");
                    let gpxGeoGson = toGeoJSON.gpx(gpxData);
                    gpxGeoGson = turf.flatten(gpxGeoGson);
                    features = sanityCheck(gpxGeoGson.features);
                    break;
                }
                case "WKT": {
                    const wktGeoJson = Terraformer.wktToGeoJSON(layerObj.fileContent);
                    switch (wktGeoJson.type) {
                        case "Polygon":
                            features = sanityCheck([{ type: "Feature", properties: { name: layerObj.fileName }, geometry: wktGeoJson }]);
                            break;
                        case "GeometryCollection": {
                            features = [];
                            for (const g in wktGeoJson.geometries) {
                                features.push({ type: "Feature", properties: { name: layerObj.fileName }, geometry: wktGeoJson.geometries[g] });
                            }
                            let featureCollection = turf.featureCollection(features);
                            featureCollection = turf.flatten(featureCollection);
                            features = sanityCheck(featureCollection.features);
                            break;
                        }
                        default:
                            throw Error("Unknown Type has been Encountered");
                    }
                    break;
                }
                case "GML": {
                    let gmlGeoJSON = gml2geojson.parseGML(layerObj.fileContent);
                    gmlGeoJSON = turf.flatten(gmlGeoJSON);
                    features = sanityCheck(gmlGeoJSON.features);
                    break;
                }
                default:
                    throw new Error(`Format Type: ${layerObj.formatType} is not implemented`);
            }
        } else {
            throw new Error("File Content is Empty");
        }

        pathorfigureLayers.add(layerid);

        if (!features) return;

        const tagGroups = new Map();
        for (const f of features) {
            let tagName = f.properties?.name || "Unnamed";
            if (typeof tagName === "string" && tagName.toLowerCase().includes("mark")) {
                tagName = "Mark (group)";
            }
            if (!tagGroups.has(tagName)) {
                tagGroups.set(tagName, []);
            }
            tagGroups.get(tagName).push(f);
        }

        const cardId = `kml-card-${layerindex}`;
        const liObj = document.createElement("li");
        liObj.id = cardId;
        liObj.style.color = "black";
        liObj.style.border = `2px solid ${layerObj.color}`;
        liObj.style.borderRadius = "6px";
        liObj.style.background = "#fafafa";
        liObj.style.padding = "8px";
        liObj.style.marginBottom = "8px";
        geolist.appendChild(liObj);

        if (features.length === 0) {
            liObj.innerHTML = "No features loaded :(";
            liObj.style.color = "red";
            return;
        }

        // Header: File name + WME Layer name
        const headerDiv = document.createElement("div");
        headerDiv.style.marginBottom = "6px";
        headerDiv.innerHTML = `
            <div style="font-weight:bold; font-size:13px; word-break:break-word;">${layerObj.fileName} <span style="font-weight:normal; color:#666;">(${layerObj.fileExt.toUpperCase()})</span></div>
            <div style="font-size:11px; color:#555; margin-top:2px;">Layer: <b>${layerid}</b></div>
        `;
        liObj.appendChild(headerDiv);
        liObj.title = `${layerObj.fileExt.toUpperCase()}: ${features.length} features loaded`;

        // Color selector for specific layer (Checkboxes with line swatch, live update)
        const layerColorOptions = [];
        if (!BASE_COLORS.some(c => c.value === layerObj.color)) {
            layerColorOptions.push({ name: "Auto", value: layerObj.color });
        }
        layerColorOptions.push(...BASE_COLORS);

        const colorPickerGroup = createColorCheckboxGroup(layerColorOptions, layerObj.color, (newColor) => {
            layerObj.color = newColor;
            liObj.style.border = `2px solid ${layerObj.color}`;
            const btn = document.getElementById(`clear-${layerid}`);
            if (btn) {
                btn.style.backgroundColor = layerObj.color;
                btn.dataset.color = layerObj.color;
            }
            updateVisibleFeatures();
        });
        liObj.appendChild(colorPickerGroup);

        // Tags filtering logic
        const filterContainer = document.createElement("div");
        filterContainer.style.margin = "6px 0";
        filterContainer.style.color = "black";
        filterContainer.innerHTML = "<b>Show tags:</b><br>";

        const selectAllLabel = document.createElement("label");
        const selectAllCb = document.createElement("input");
        selectAllCb.type = "checkbox";
        selectAllCb.checked = true;
        selectAllCb.style.marginRight = "5px";
        selectAllLabel.appendChild(selectAllCb);
        selectAllLabel.appendChild(document.createTextNode("All / None"));
        filterContainer.appendChild(selectAllLabel);
        filterContainer.appendChild(document.createElement("br"));

        const tagCheckboxes = new Map();
        for (const tagName of tagGroups.keys()) {
            const lbl = document.createElement("label");
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.checked = true;
            cb.style.marginRight = "5px";
            tagCheckboxes.set(tagName, cb);

            lbl.appendChild(cb);
            lbl.appendChild(document.createTextNode(tagName));
            filterContainer.appendChild(lbl);
            filterContainer.appendChild(document.createElement("br"));

            $(cb).on("change", () => updateVisibleFeatures());
        }

        $(selectAllCb).on("change", (e) => {
            const isChecked = e.target.checked;
            tagCheckboxes.forEach(cb => cb.checked = isChecked);
            updateVisibleFeatures();
        });

        liObj.appendChild(filterContainer);

        // Labels selection logic (Filtered)
        const layersList = document.createElement("ul");
        layersList.className = "geometries-cb-list";
        layersList.style.marginTop = "5px";
        layersList.style.paddingLeft = "16px";
        layersList.innerHTML = "<b style='color:black;'>Label property:</b>";

        let trigger = null;
        let validAttributesFound = 0;

        for (const attrib in features[0].properties) {
            const attribLC = attrib.toLowerCase();

            if (ignoredAttributes.includes(attribLC)) continue;

            validAttributesFound++;
            const attribIdName = `geometries-${layerindex}-${attribLC}`;
            const listElement = document.createElement("li");
            const inputElement = document.createElement("input");
            inputElement.className = `geometries-${layerindex}-${attribLC}`;
            inputElement.id = attribIdName;
            inputElement.setAttribute("type", "radio");
            inputElement.setAttribute("name", `geometries-name-label-${layerindex}`);
            inputElement.textContent = attrib;
            inputElement.value = attrib;

            listElement.appendChild(inputElement);
            const labelElement = document.createElement("label");
            labelElement.textContent = attrib;
            labelElement.className = "geometries-cb-label";
            labelElement.setAttribute("for", attribIdName);
            labelElement.style.color = "black";
            labelElement.style.marginLeft = "4px";
            listElement.appendChild(labelElement);
            layersList.appendChild(listElement);

            $(inputElement).on("change", (event) => {
                selectedAttrib = event.target.value || event.target.textContent;
                layerSelectedAttrib = selectedAttrib;
                updateVisibleFeatures();
            });

            if (selectedAttrib && selectedAttrib === attrib) {
                trigger = $(inputElement);
            } else if (!selectedAttrib && defaultLabelName.test(attribLC) === true) {
                trigger = $(inputElement);
            }
        }

        if (validAttributesFound > 0) {
            liObj.appendChild(layersList);
        }

        const clearButtonObject = document.createElement("button");
        clearButtonObject.textContent = "Clear Line";
        clearButtonObject.id = `clear-${layerid}`;
        clearButtonObject.className = "clear-layer-button";
        clearButtonObject.style.backgroundColor = layerObj.color;
        clearButtonObject.dataset.color = layerObj.color;
        clearButtonObject.style.color = "white";
        clearButtonObject.style.border = "none";
        clearButtonObject.style.borderRadius = "4px";
        clearButtonObject.style.padding = "4px 10px";
        clearButtonObject.style.cursor = "pointer";
        clearButtonObject.style.marginTop = "6px";
        liObj.appendChild(clearButtonObject);

        console.info(`KML viewer: Loaded ${liObj.title}`);

        $(clearButtonObject).on("click", function () {
            const clearLayerId = this.id.replace("clear-", "");
            sdk.Map.removeLayer({ layerName: clearLayerId });
            pathorfigureLayers.delete(clearLayerId);
            sdk.LayerSwitcher.removeLayerCheckbox({ name: clearLayerId });

            const elementToRemove = this.parentElement;
            elementToRemove?.remove();

            const layerColor = this.dataset.color || layerObj.color;
            if (layerColor !== "auto" && !BASE_COLORS.some(c => c.value === layerColor)) {
                colorList.add(layerColor);
                usedColors.delete(layerColor);
            }

            const indexToRemove = redrawCallbacks.indexOf(updateVisibleFeatures);
            if (indexToRemove > -1) redrawCallbacks.splice(indexToRemove, 1);
        });

        function updateVisibleFeatures() {
            sdk.Map.removeAllFeaturesFromLayer({ layerName: layerid });
            const currentWidth = parseInt(document.getElementById("GeometriesLineWidth")?.value, 10) || 8;
            let featureCounter = 0;
            const drawSequenceId = Date.now(); // Generate unique ID to force WME redraw

            tagCheckboxes.forEach((cb, tagName) => {
                if (cb.checked) {
                    const groupFeats = tagGroups.get(tagName) || [];
                    for (const f of groupFeats) {
                        if (!f.properties) f.properties = {};

                        // Force purge native KML styling properties
                        delete f.properties.stroke;
                        delete f.properties['stroke-width'];
                        delete f.properties['stroke-opacity'];
                        delete f.properties.fill;
                        delete f.properties['fill-opacity'];

                        // Overwrite entire style object to prevent caching issues
                        f.properties.style = {
                            strokeColor: layerObj.color,
                            fillColor: layerObj.color,
                            labelOutlineColor: layerObj.color,
                            strokeWidth: currentWidth,
                            label: typeof f.properties[layerSelectedAttrib] === "string" || typeof f.properties[layerSelectedAttrib] === "number"
                                ? `${f.properties[layerSelectedAttrib]}`
                                : "undefined",
                        };

                        f.id = `${layerid}_f_${drawSequenceId}_${featureCounter++}`;
                        try {
                            sdk.Map.addFeatureToLayer({ feature: f, layerName: layerid });
                        } catch (err) {
                            console.error(err);
                        }
                    }
                }
            });
        }

        redrawCallbacks.push(updateVisibleFeatures);

        if (trigger && trigger.length > 0) {
            trigger[0].checked = true;
            trigger.trigger("change");
        } else {
            if (validAttributesFound > 0) {
                const firstRadio = layersList.querySelector('input[type="radio"]');
                if (firstRadio) {
                    firstRadio.checked = true;
                    selectedAttrib = firstRadio.value || firstRadio.textContent;
                    layerSelectedAttrib = selectedAttrib;
                }
            }
            updateVisibleFeatures();
        }
    }

    function removePathorfigureLayers() {
        for (const l of pathorfigureLayers) {
            sdk.Map.removeLayer({ layerName: l });
            sdk.LayerSwitcher.removeLayerCheckbox({ name: l });
        }
        pathorfigureLayers.clear();
        geolist.innerHTML = "";
        layerindex = 0;
        redrawCallbacks.length = 0;

        for (const c of usedColors) {
            colorList.add(c);
        }
        usedColors.clear();
        return false;
    }
    init();
}
