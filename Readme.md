# WME KML viewer

**Language / Язык:** [English](#english) | [Русский](#русский)

## 🇬🇧 English

**WME KML viewer** is a userscript for **Waze Map Editor (WME)** that lets you display GPS tracks, routes, points, and polygons directly on the map. It is useful for tracing new roads, checking boundaries, or working with recorded field data.

[![Install from Greasy Fork](https://img.shields.io/badge/Install-Greasy%20Fork-670000?style=for-the-badge&logo=greasyfork&logoColor=white)](https://greasyfork.org/en/scripts/609338-wme-kml-viewer)

| Example of display on the WME screen |
| :---: |
| <a href="[https://raw.githubusercontent.com/Autotourist/WME-KML-Viewer/d87cb77d21831c2ba08c658a7a00e2c75cc15b7d/WME_KML.png](https://raw.githubusercontent.com/Autotourist/WME-KML-Viewer/d87cb77d21831c2ba08c658a7a00e2c75cc15b7d/WME_KML.png)"><img src="https://raw.githubusercontent.com/Autotourist/WME-KML-Viewer/d87cb77d21831c2ba08c658a7a00e2c75cc15b7d/WME_KML.png" width="100%"></a> |

### Supported Formats

* **KML** (`.kml`)
* **GPX** (`.gpx`)
* **GeoJSON** (`.geojson`)
* **GML** (`.gml`)
* **WKT** (`.wkt`)

*Supported coordinate systems: EPSG:4326, EPSG:4269, EPSG:3857.*

### Key Features

* **Easy Import:** Load one or multiple files at once; each file becomes its own map layer.
* **Custom Colors:** Use automatic distinct colors for each file, or pick Red, Blue, Purple, or Green before or after loading.
* **Adjustable Line Width:** Change line thickness (from 1 to 10) on the fly for all loaded tracks.
* **Tag Filtering:** Show or hide specific objects from your file using checkboxes (including an **All / None** toggle). Items containing `"mark"` in their name are automatically grouped under **Mark (group)**.
* **Custom Map Labels:** Choose which text property from your file is displayed as a label on the map (technical style tags are hidden automatically).
* **Layer Switcher Integration:** Each imported file is added to the standard WME Layers menu as **WME KML viewer 1**, **WME KML viewer 2**, etc., with its checkbox automatically enabled.

### How to Install

1. Install a userscript manager extension in your browser:
   * **Chrome / Edge / Brave:** [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/)
   * **Firefox:** [Tampermonkey](https://addons.mozilla.org/firefox/addon/tampermonkey/) or [Violentmonkey](https://addons.mozilla.org/firefox/addon/violentmonkey/)
2. Click the button below to open the script page on Greasy Fork and click **Install this script**:

   [![Install from Greasy Fork](https://img.shields.io/badge/Install-Greasy%20Fork-670000?style=for-the-badge&logo=greasyfork&logoColor=white)](https://greasyfork.org/en/scripts/609338-wme-kml-viewer)

3. Your browser extension will ask to confirm the installation — click **Install**.
4. Open or refresh **Waze Map Editor**.

### How to Use

1. In Waze Map Editor, open the **KML viewer** tab in the left sidebar.
2. *(Optional)* Choose a **Default color** (`Auto` assigns a unique color to each new file automatically).
3. Click **Choose File** and select your `.kml`, `.gpx`, `.geojson`, `.gml`, or `.wkt` file.
4. Your track or shapes will immediately appear on the map, and a card for the file will appear in the sidebar.

#### Managing Loaded Files

* **Change line thickness:** Adjust the **Line width** number (`1`–`10`) — the map updates immediately.
* **Change a file's color:** Use the color dropdown next to the file name.
* **Filter objects:** Check or uncheck items under **Show tags** to hide clutter on the map.
* **Change map labels:** Select a property under **Label property** to choose what text appears on the map.
* **Hide/Show a layer:** Open the standard WME Layers menu (top-right corner of the map) and toggle the **WME KML viewer 1** (etc.) checkbox — it is checked automatically when you load a file.
* **Remove files:** Click **Clear Line** to remove a single file, or **Clear All** to clear everything at once.

---

## 🇷🇺 Русский

**WME KML viewer** — это пользовательский скрипт для **Waze Map Editor (WME)**, который позволяет загружать и отображать GPS-треки, маршруты, точки и полигоны прямо поверх карты. Удобно для отрисовки новых дорог, проверки границ и работы с записанными треками поездок.

[![Установить с Greasy Fork](https://img.shields.io/badge/Установить-Greasy%20Fork-670000?style=for-the-badge&logo=greasyfork&logoColor=white)](https://greasyfork.org/ru/scripts/609338-wme-kml-viewer)

### Поддерживаемые форматы

* **KML** (`.kml`)
* **GPX** (`.gpx`)
* **GeoJSON** (`.geojson`)
* **GML** (`.gml`)
* **WKT** (`.wkt`)

*Поддерживаемые системы координат: EPSG:4326, EPSG:4269, EPSG:3857.*

### Основные возможности

* **Простой импорт:** загружайте один или несколько файлов — каждый файл добавляется как отдельный слой на карте.
* **Настройка цветов:** автоматический подбор разных цветов для каждого файла или ручной выбор (красный, синий, фиолетовый, зелёный) до и после загрузки.
* **Толщина линий:** настройка толщины от 1 до 10 с мгновенным обновлением на карте.
* **Фильтр по тегам:** включайте и отключайте отдельные объекты из файла галочками (есть общая кнопка **All / None**). Объекты со словом `"mark"` в названии автоматически объединяются в группу **Mark (group)**.
* **Выбор подписей:** выбирайте, какое поле из файла отображать текстом на карте (технические теги стилей скрываются автоматически).
* **Работа со слоями WME:** каждый загруженный файл появляется в стандартном меню слоёв WME под названием **WME KML viewer 1**, **WME KML viewer 2** и т. д. с автоматически включённой галочкой.

### Как установить

1. Установите в браузер расширение для запуска пользовательских скриптов:
   * **Chrome / Edge / Яндекс.Браузер / Brave:** [Tampermonkey](https://www.tampermonkey.net/) или [Violentmonkey](https://violentmonkey.github.io/)
   * **Firefox:** [Tampermonkey](https://addons.mozilla.org/firefox/addon/tampermonkey/) или [Violentmonkey](https://addons.mozilla.org/firefox/addon/violentmonkey/)
2. Нажмите на кнопку ниже, чтобы перейти на страницу скрипта на Greasy Fork, и нажмите **Установить этот скрипт**:

   [![Установить с Greasy Fork](https://img.shields.io/badge/Установить-Greasy%20Fork-670000?style=for-the-badge&logo=greasyfork&logoColor=white)](https://greasyfork.org/ru/scripts/609338-wme-kml-viewer)

3. Расширение предложит установить скрипт — нажмите **Установить** (**Install**).
4. Откройте или обновите страницу **Waze Map Editor**.

### Как пользоваться

1. В левой панели Waze Map Editor перейдите на вкладку **KML viewer**.
2. *(По желанию)* Выберите цвет по умолчанию в поле **Default color** (в режиме `Auto` каждому новому файлу назначается свой цвет).
3. Нажмите кнопку выбора файла и укажите нужный `.kml`, `.gpx`, `.geojson`, `.gml` или `.wkt` файл на компьютере.
4. Трек или фигуры сразу появятся на карте, а в боковой панели появится карточка загруженного файла.

#### Управление загруженными файлами

* **Изменить толщину линий:** поменяйте значение в поле **Line width** (от `1` до `10`) — линии на карте обновятся сразу.
* **Поменять цвет конкретного файла:** выберите нужный цвет в выпадающем списке рядом с названием файла.
* **Скрыть лишние объекты:** снимите галочки в блоке **Show tags**, чтобы оставить на карте только нужное.
* **Изменить подписи на карте:** выберите нужное поле в списке **Label property**.
* **Временно скрыть слой:** откройте стандартное меню слоёв WME (в правом верхнем углу карты) и снимите галочку напротив **WME KML viewer 1** (или другого нужного слоя) — при загрузке файла галочка ставится автоматически.
* **Удалить файлы:** нажмите **Clear Line**, чтобы удалить один конкретный файл, или **Clear All**, чтобы очистить карту полностью.

### License / Лицензия

MIT License © Autotourist
