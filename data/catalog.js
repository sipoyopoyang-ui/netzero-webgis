window.GIS_CATALOG=[
 {
  "id": "county",
  "name": "縣市界",
  "group": "行政界線",
  "type": "line",
  "source": "內政部國土測繪中心（由村里界合併）",
  "year": "113年8月",
  "style": {
   "color": "#333333",
   "width": 1.8
  },
  "numFields": [],
  "textFields": [
   "縣市"
  ],
  "count": 22,
  "sizeMB": 0.1
 },
 {
  "id": "town",
  "name": "鄉鎮市區界",
  "group": "行政界線",
  "type": "line",
  "source": "內政部國土測繪中心（由村里界合併）",
  "year": "113年8月",
  "style": {
   "color": "#666666",
   "width": 1.0,
   "dash": true
  },
  "numFields": [
   "wantedLocation",
   "location2",
   "Remote areas",
   "target",
   "RR area",
   "人口數",
   "65歲以上人口",
   "65歲以上比例"
  ],
  "textFields": [
   "縣市",
   "鄉鎮市區",
   "鄉鎮代碼"
  ],
  "count": 368,
  "sizeMB": 1.1
 },
 {
  "id": "villbound",
  "name": "村里界",
  "group": "行政界線",
  "type": "line",
  "source": "內政部國土測繪中心 村(里)界（TWD97）；金門、連江、澎湖為112年",
  "year": "113年8月",
  "style": {
   "color": "#9a9a9a",
   "width": 0.5
  },
  "numFields": [],
  "textFields": [
   "縣市",
   "鄉鎮市區",
   "村里",
   "村里代碼"
  ],
  "count": 7966,
  "sizeMB": 4.6,
  "parts": 3
 },
 {
  "id": "town_remote",
  "name": "鄉鎮偏遠類別（RR area）",
  "group": "行政界線",
  "type": "fill",
  "source": "使用者提供：鄉鎮偏遠類別表",
  "year": "—",
  "style": {
   "mode": "categorized",
   "field": "RR area",
   "opacity": 0.55,
   "outline": "#ffffff",
   "outlineWidth": 0.4
  },
  "numFields": [],
  "textFields": [
   "縣市",
   "鄉鎮市區",
   "鄉鎮代碼",
   "wantedLocation",
   "location2",
   "Remote areas",
   "target",
   "RR area"
  ],
  "count": 368,
  "sizeMB": 1.1
 },
 {
  "id": "carbon_town",
  "name": "基本移動碳排粗估（鄉鎮，屏東、苗栗）",
  "group": "碳排地圖與合作分析",
  "type": "fill",
  "source": "本計畫試算：最小統計區中心至醫院、車站之 OSRM 道路距離 × 每月趟次 × 機車 53.161 gCO2/km，人口加權",
  "year": "2026/11（人口 113年12月）",
  "style": {
   "mode": "graduated",
   "field": "基本移動碳排_kgCO2e人月",
   "ramp": "YlOrRd",
   "classes": 5,
   "method": "jenks",
   "opacity": 0.75,
   "outline": "#ffffff",
   "outlineWidth": 0.6
  },
  "numFields": [
   "基本移動碳排_kgCO2e人月",
   "人口_113年12月",
   "至最近醫院km",
   "至最近區域醫院km",
   "至最近車站轉運站km",
   "距道路500m以上人口"
  ],
  "textFields": [
   "縣市",
   "鄉鎮市區",
   "分級"
  ],
  "count": 51,
  "sizeMB": 0.2
 },
 {
  "id": "carbon_village",
  "name": "基本移動碳排粗估（村里，屏東、苗栗）",
  "group": "碳排地圖與合作分析",
  "type": "fill",
  "source": "本計畫試算：村里聚落點至醫院、車站之 OSRM 道路距離 × 每月趟次 × 機車 53.161 gCO2/km",
  "year": "2026/11",
  "style": {
   "mode": "graduated",
   "field": "基本移動碳排_kgCO2e人月",
   "ramp": "YlOrRd",
   "classes": 5,
   "method": "jenks",
   "opacity": 0.75,
   "outline": "#ffffff",
   "outlineWidth": 0.3
  },
  "numFields": [
   "基本移動碳排_kgCO2e人月",
   "每月必要移動里程km",
   "至最近醫院km",
   "至最近區域醫院km",
   "至最近車站km"
  ],
  "textFields": [
   "縣市",
   "鄉鎮市區",
   "村里",
   "村里代碼",
   "最近醫院",
   "最近區域醫院",
   "最近車站"
  ],
  "count": 716,
  "sizeMB": 0.9
 },
 {
  "id": "town_access",
  "name": "鄉鎮公運人口涵蓋率與交通脆弱度（試算）",
  "group": "碳排地圖與合作分析",
  "type": "fill",
  "source": "本平台計算：114年12月最小統計區人口中心點距 TDX 站牌（2026/12）≤500m 之人口比例；交通脆弱度＝65歲以上比例與500m外人口比例之百分位等權平均",
  "year": "2026年12月",
  "style": {
   "mode": "graduated",
   "field": "交通脆弱度指數",
   "ramp": "RdPu",
   "classes": 5,
   "method": "quantile",
   "opacity": 0.75,
   "outline": "#ffffff",
   "outlineWidth": 0.4
  },
  "numFields": [
   "65歲以上比例",
   "人口_114年12月",
   "站牌500m內人口",
   "地形修正可達人口",
   "人口加權距最近站牌m",
   "公運人口涵蓋率_500m",
   "公運人口涵蓋率_地形修正",
   "涵蓋率落差",
   "站牌500m外人口",
   "交通脆弱度指數"
  ],
  "textFields": [
   "縣市",
   "鄉鎮市區",
   "交通脆弱度分級"
  ],
  "count": 368,
  "sizeMB": 1.1
 },
 {
  "id": "village",
  "name": "村里人口與社會經濟指標",
  "group": "人口與社會經濟",
  "type": "fill",
  "source": "社會經濟資料服務平台：行政區常用資料集（村里）",
  "year": "112年12月",
  "style": {
   "mode": "graduated",
   "field": "老化指數",
   "ramp": "OrRd",
   "classes": 5,
   "method": "quantile",
   "opacity": 0.7,
   "outline": "#ffffff",
   "outlineWidth": 0.3
  },
  "numFields": [
   "人口數",
   "戶數",
   "人口密度",
   "65歲以上人口",
   "65歲以上比例",
   "老化指數",
   "扶老比",
   "原住民人口比率",
   "戶量",
   "單獨生活戶比例"
  ],
  "textFields": [
   "縣市",
   "鄉鎮市區",
   "村里",
   "V_ID",
   "TOWN_ID",
   "COUNTY_ID",
   "綜合所得中位數"
  ],
  "count": 7948,
  "sizeMB": 6.9,
  "parts": 3
 },
 {
  "id": "minstat",
  "name": "最小統計區人口與站牌可達（苗栗、屏東、臺中）",
  "group": "人口與社會經濟",
  "type": "fill",
  "source": "內政部統計區人口統計（最小統計區）",
  "year": "114年12月",
  "style": {
   "mode": "graduated",
   "field": "人口密度",
   "ramp": "YlGnBu",
   "classes": 5,
   "method": "quantile",
   "opacity": 0.7,
   "outline": "#ffffff",
   "outlineWidth": 0.2
  },
  "numFields": [
   "戶數",
   "人口數",
   "男",
   "女",
   "人口密度",
   "距最近站牌m"
  ],
  "textFields": [
   "縣市",
   "鄉鎮市區",
   "統計區代碼",
   "站牌500m內",
   "地形修正可達"
  ],
  "count": 31891,
  "sizeMB": 18.4,
  "parts": 6
 },
 {
  "id": "buffer500",
  "name": "公共運輸空間涵蓋範圍",
  "group": "公共運輸",
  "type": "fill",
  "source": "本平台以交通部 TDX 全台站牌（2026年12月）環域 500 公尺計算",
  "year": "2026年12月",
  "style": {
   "mode": "single",
   "color": "#3182bd",
   "opacity": 0.35,
   "outline": "#3182bd",
   "outlineWidth": 0.5
  },
  "numFields": [
   "涵蓋面積_km2",
   "鄉鎮面積_km2",
   "面積涵蓋率"
  ],
  "textFields": [
   "縣市",
   "鄉鎮市區"
  ],
  "count": 363,
  "sizeMB": 1.6
 },
 {
  "id": "coverage",
  "name": "公共運輸空間涵蓋範圍（步行距離與地形修正，缺新北市）",
  "group": "公共運輸",
  "type": "fill",
  "source": "本團隊（地理弱勢移動平權計畫）",
  "year": "2025/11",
  "style": {
   "mode": "single",
   "color": "#31a354",
   "opacity": 0.45,
   "outline": "#31a354",
   "outlineWidth": 0.3
  },
  "numFields": [],
  "textFields": [
   "縣市",
   "鄉鎮市區"
  ],
  "count": 3024,
  "sizeMB": 1.7
 },
 {
  "id": "routes",
  "name": "公車與公路客運路線（經過苗栗、屏東、臺中）",
  "group": "公共運輸",
  "type": "line",
  "source": "交通部 TDX",
  "year": "2026年12月",
  "style": {
   "mode": "categorized",
   "field": "類別",
   "width": 1.2
  },
  "numFields": [],
  "textFields": [
   "路線名稱",
   "RouteUID",
   "類別",
   "起點",
   "迄點"
  ],
  "count": 670,
  "sizeMB": 5.6,
  "parts": 3
 },
 {
  "id": "stops",
  "name": "公車與公路客運站牌（全台）",
  "group": "公共運輸",
  "type": "circle",
  "source": "交通部 TDX",
  "year": "2026年12月",
  "style": {
   "mode": "categorized",
   "field": "類別",
   "radius": 2.5,
   "paletteOffset": 9
  },
  "numFields": [],
  "textFields": [
   "站名",
   "類別",
   "鄉鎮市區"
  ],
  "count": 165659,
  "sizeMB": 7.2,
  "parts": 3
 },
 {
  "id": "farmroads",
  "name": "農路",
  "group": "公共運輸",
  "type": "line",
  "source": "農業部農村發展及水土保持署",
  "year": "2025年",
  "style": {
   "mode": "single",
   "color": "#a6761d",
   "width": 1.0
  },
  "numFields": [],
  "textFields": [
   "農路名稱",
   "縣市",
   "鄉鎮",
   "長度_公尺"
  ],
  "count": 8678,
  "sizeMB": 3.6
 },
 {
  "id": "schools",
  "name": "學校（苗栗縣、屏東縣牡丹鄉）",
  "group": "弱勢與服務據點",
  "type": "circle",
  "source": "教育部／使用者整理",
  "year": "2025年",
  "style": {
   "mode": "categorized",
   "field": "教育階段",
   "radius": 5
  },
  "numFields": [],
  "textFields": [
   "教育階段",
   "學校名稱",
   "縣市",
   "鄉鎮市區",
   "地址"
  ],
  "count": 169,
  "sizeMB": 0.0
 },
 {
  "id": "wenjian",
  "name": "原住民族文化健康站（概略位置）",
  "group": "弱勢與服務據點",
  "type": "circle",
  "source": "原住民族委員會（本平台依地址推估至村里中心）",
  "year": "110年",
  "style": {
   "mode": "single",
   "color": "#d95f02",
   "radius": 5
  },
  "numFields": [],
  "textFields": [
   "縣市",
   "鄉鎮",
   "站名",
   "執行單位",
   "服務地點地址",
   "定位精度"
  ],
  "count": 429,
  "sizeMB": 0.1
 },
 {
  "id": "tribes",
  "name": "原住民族部落",
  "group": "弱勢與服務據點",
  "type": "circle",
  "source": "原住民族委員會",
  "year": "113年",
  "style": {
   "mode": "categorized",
   "field": "族別",
   "radius": 4
  },
  "numFields": [],
  "textFields": [
   "縣市",
   "鄉鎮市區",
   "村里",
   "部落名稱",
   "部落傳統名制_羅馬拼音",
   "族別"
  ],
  "count": 739,
  "sizeMB": 0.2
 },
 {
  "id": "debris_area",
  "name": "土石流潛勢溪流影響範圍",
  "group": "災害潛勢",
  "type": "fill",
  "source": "農業部農村發展及水土保持署",
  "year": "113年",
  "style": {
   "mode": "categorized",
   "field": "風險等級",
   "opacity": 0.55,
   "outline": "#8c510a",
   "outlineWidth": 0.3
  },
  "numFields": [
   "保全住戶"
  ],
  "textFields": [
   "編號",
   "縣市",
   "鄉鎮",
   "村里",
   "風險等級"
  ],
  "count": 1870,
  "sizeMB": 0.9
 },
 {
  "id": "debris_stream",
  "name": "土石流潛勢溪流",
  "group": "災害潛勢",
  "type": "line",
  "source": "農業部農村發展及水土保持署",
  "year": "113年",
  "style": {
   "mode": "single",
   "color": "#8c510a",
   "width": 1.2
  },
  "numFields": [],
  "textFields": [
   "編號",
   "縣市",
   "鄉鎮",
   "村里",
   "風險等級"
  ],
  "count": 1736,
  "sizeMB": 1.2
 },
 {
  "id": "landslide_pot",
  "name": "大規模崩塌警戒發布區—潛勢範圍",
  "group": "災害潛勢",
  "type": "fill",
  "source": "農業部農村發展及水土保持署",
  "year": "113年",
  "style": {
   "mode": "single",
   "color": "#e31a1c",
   "opacity": 0.5,
   "outline": "#99000d",
   "outlineWidth": 0.6
  },
  "numFields": [
   "戶數"
  ],
  "textFields": [
   "編號",
   "聚落名稱",
   "縣市",
   "鄉鎮",
   "村里",
   "類型",
   "風險等級"
  ],
  "count": 65,
  "sizeMB": 0.1
 },
 {
  "id": "landslide_imp",
  "name": "大規模崩塌警戒發布區—影響範圍",
  "group": "災害潛勢",
  "type": "fill",
  "source": "農業部農村發展及水土保持署",
  "year": "113年",
  "style": {
   "mode": "single",
   "color": "#fd8d3c",
   "opacity": 0.4,
   "outline": "#d94801",
   "outlineWidth": 0.6
  },
  "numFields": [
   "保全住戶"
  ],
  "textFields": [
   "編號",
   "縣市",
   "鄉鎮",
   "村里",
   "風險等級",
   "舊編號"
  ],
  "count": 65,
  "sizeMB": 0.1
 },
 {
  "id": "groundwater",
  "name": "地下水補注地質敏感區（屏東平原）",
  "group": "災害潛勢",
  "type": "fill",
  "source": "經濟部地質調查及礦業管理中心",
  "year": "—",
  "style": {
   "mode": "single",
   "color": "#41b6c4",
   "opacity": 0.35,
   "outline": "#225ea8",
   "outlineWidth": 0.8
  },
  "numFields": [],
  "textFields": [
   "名稱"
  ],
  "count": 2,
  "sizeMB": 0.1
 }
];