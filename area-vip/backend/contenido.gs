/* ===== Área VIP · Qué versión del contenido se sirve (accion=contenido) · v2 · 6/12/2026 =====
   Pegar al final del Apps Script «AREA VIP · Accesos (backend)» y añadir UNA línea al
   principio de doGet(e) (ver PUBLICAR.md, paso 3).

   Cada publicación crea en la carpeta de Drive «AREA VIP · Punteros de contenido» un archivo
   pequeño llamado «AREA VIP · puntero · <edicion> · <canal> · v<N>» con:
     {"edicion":"fp34","canal":"publicada","version":3,"url":"https://files.leadconnectorhq.com/...","fecha":"...","nota":"..."}
   Se sirve el MÁS RECIENTE de cada edición y canal. Volver atrás = crear un puntero nuevo con la url anterior.
   Nada se sobrescribe: la carpeta es también el registro de todo lo publicado.
   Responde {ok:true, edicion, canal, version, url} (o JSONP si llega ?callback=). */
var AREAVIP_CARPETA_PUNTEROS = '1bgkKSICo4zRUYpWz8q_l2yybYATx_XGG';

function contenidoVip_(e) {
  var p = (e && e.parameter) || {};
  var edicion = String(p.edicion || '').toLowerCase();
  var canal = p.canal === 'prueba' ? 'prueba' : 'publicada';
  var res = { ok: false, error: 'sin_contenido' };
  if (/^fp\d{2,3}$/.test(edicion)) {
    var key = 'contenido_' + edicion + '_' + canal;
    var cache = CacheService.getScriptCache();
    var hit = cache.get(key);
    if (hit) {
      res = JSON.parse(hit);
    } else {
      var prefijo = 'AREA VIP · puntero · ' + edicion + ' · ' + canal + ' · ';
      var it = DriveApp.getFolderById(AREAVIP_CARPETA_PUNTEROS).getFiles();
      var mejor = null, fechaMejor = 0;
      while (it.hasNext()) {
        var f = it.next();
        if (f.isTrashed() || f.getName().indexOf(prefijo) !== 0) continue;
        var t = f.getDateCreated().getTime();
        if (t > fechaMejor) { fechaMejor = t; mejor = f; }
      }
      if (mejor) {
        try {
          var d = JSON.parse(mejor.getBlob().getDataAsString('UTF-8'));
          if (d.edicion === edicion && d.canal === canal && /^https:\/\/files\.leadconnectorhq\.com\//.test(d.url || '')) {
            res = { ok: true, edicion: edicion, canal: canal, version: Number(d.version) || 0, url: d.url };
          } else res = { ok: false, error: 'puntero_invalido' };
        } catch (err) { res = { ok: false, error: 'puntero_ilegible' }; }
      }
      cache.put(key, JSON.stringify(res), 60); // como mucho 1 minuto de retraso al publicar
    }
  }
  var body = JSON.stringify(res);
  if (p.callback && /^[A-Za-z_$][\w$]*$/.test(p.callback)) {
    return ContentService.createTextOutput(p.callback + '(' + body + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}
