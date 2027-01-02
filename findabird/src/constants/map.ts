// La page web de la carte (Leaflet, affichée dans une WebView par app/(tabs)/carte.tsx).

// Centre par défaut si la localisation est refusée : Metz
export const DEFAULT_CENTER = { lat: 49.1193, lng: 6.1757 };

export const MAP_HTML = `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>
html,body,#map{height:100%;margin:0;padding:0;background:#E6EBE3}
.leaflet-control-attribution{font-size:9px}
.wrap{position:relative;width:44px;height:44px}
.lbl{position:absolute;top:47px;left:50%;transform:translateX(-50%);background:#fff;border-radius:10px;padding:2px 8px;font:700 11px sans-serif;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.3);color:#222}
.far .lbl,.far .zone-label{display:none}
.pin{width:44px;height:44px;border-radius:50%;background:#fff;border:3px solid #fff;box-sizing:border-box;
 box-shadow:0 2px 6px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font-size:22px}
.badge{position:absolute;top:-5px;right:-5px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:10px;background:#E8554A;color:#fff;font:800 12px/20px sans-serif;text-align:center}
.pin.sel{border-color:#E8C84A;transform:scale(1.2)}
.cluster{width:46px;height:46px;border-radius:50%;background:#4455CC;border:4px solid rgba(255,255,255,.65);
 box-sizing:border-box;color:#fff;font:800 16px sans-serif;display:flex;align-items:center;justify-content:center}
.zone-label{position:absolute;transform:translate(-50%,-50%);background:#fff;border-radius:12px;padding:4px 10px;
 font:700 11px sans-serif;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.25)}
</style></head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script src="https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js"></script>
<script>
function send(o){window.ReactNativeWebView.postMessage(JSON.stringify(o))}
if (typeof L === 'undefined') { send({type:'error'}); }
else {
  var map = L.map('map',{zoomControl:false}).setView([${DEFAULT_CENTER.lat},${DEFAULT_CENTER.lng}],14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    {maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
  var cluster = L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:50,
    iconCreateFunction:function(c){return L.divIcon({html:'<div class="cluster">'+c.getChildCount()+'</div>',className:'',iconSize:[46,46]})}}).addTo(map);
  var zones = L.layerGroup().addTo(map);
  var me = null, centered = false;
  function esc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;')}
  function updateFar(){map.getContainer().classList.toggle('far', map.getZoom() < 14)}
  map.on('zoomend', updateFar); updateFar();
  // Les oiseaux vus au même endroit sont regroupés en UN seul repère (avec leur nombre) :
  // on touche le repère, et la liste du bas détaille les oiseaux.
  window.setData = function(list){
    cluster.clearLayers(); zones.clearLayers();
    var groups = {};
    list.forEach(function(o){
      var k = (o.zone > 0 ? 'z' : 'm') + o.lat.toFixed(4) + ',' + o.lng.toFixed(4);
      if (!groups[k]) groups[k] = {zone:o.zone, lat:o.lat, lng:o.lng, items:[]};
      groups[k].items.push(o);
    });
    Object.keys(groups).forEach(function(k){
      var g = groups[k], n = g.items.length, ids = [], names = [], sel = false;
      g.items.forEach(function(o){
        ids.push(o.id); if (names.indexOf(o.name) < 0) names.push(o.name); if (o.sel) sel = true;
      });
      var label = names.length === 1 ? names[0] + (n > 1 ? ' ×' + n : '') : n + ' oiseaux';
      var pick = function(){ send({type:'select', id:ids[0], ids:ids}) };
      if (g.zone > 0) {
        // Observation d'un autre utilisateur : une zone, pas un point.
        L.circle([g.lat,g.lng],{radius:g.zone,color:'#4455CC',weight:sel?3:1.5,fillColor:'#4455CC',fillOpacity:.15})
          .addTo(zones).on('click', pick);
        L.marker([g.lat,g.lng],{icon:L.divIcon({className:'',iconSize:[0,0],
          html:'<div class="zone-label">' + esc(label) + '</div>'})}).on('click', pick).addTo(zones);
      } else {
        // Mes observations : l'épingle, avec le nom (ou le nombre d'oiseaux) dessous.
        var badge = n > 1 ? '<div class="badge">' + n + '</div>' : '';
        L.marker([g.lat,g.lng],{icon:L.divIcon({className:'',iconSize:[44,44],iconAnchor:[22,22],
          html:'<div class="wrap"><div class="pin' + (sel ? ' sel' : '') + '">' + g.items[0].emoji + '</div>' + badge +
               '<div class="lbl">' + esc(label) + '</div></div>'})}).on('click', pick).addTo(cluster);
      }
    });
  };
  window.setUser = function(lat,lng){
    if (me) me.setLatLng([lat,lng]);
    else me = L.circleMarker([lat,lng],{radius:8,color:'#fff',weight:3,fillColor:'#2D6CDF',fillOpacity:1}).addTo(map);
    if (!centered) { map.setView([lat,lng],14); centered = true; }
  };
  window.recenter = function(){ if (me) map.flyTo(me.getLatLng(),15); };
  window.flyTo = function(lat,lng){ map.flyTo([lat,lng],16,{duration:.6}); };
}
</script></body></html>`;
