// Solo para el APK: reconoce los autos llamando a la IA con la clave que carga el usuario.
// Imita el `claude.use("sample")` que usa la página dentro de Claude.
(() => {
  const CLAVE = 'cazautos.clave';
  const fallo = (code, texto) => ({code, texto});
  const leerClave = () => (localStorage.getItem(CLAVE) || '').trim();

  const base64 = blob => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => mal(r.error); r.readAsDataURL(blob); });
  const aJson = texto => { try { return JSON.parse(texto.slice(texto.indexOf('{'), texto.lastIndexOf('}') + 1)); } catch { throw fallo('invalid_json', 'La IA respondió algo raro. Probá de nuevo.'); } };

  async function revisar(res){
    if (res.ok) return res.json();
    const cuerpo = await res.json().catch(() => null);
    const motivo = cuerpo?.error?.message || '';
    if (res.status === 401 || res.status === 403 || /api.?key/i.test(motivo)) throw fallo('clave', 'La clave no funciona. Revisala en el botón "Activar IA".');
    if (res.status === 429) throw fallo('rate_limited', 'Tu clave llegó al límite de uso. Probá más tarde.');
    throw fallo('upstream_error', 'El servicio de IA devolvió un error ' + res.status + '. ' + motivo.slice(0, 160));
  }

  async function claude(clave, pedido, datos, tipo, signal){
    const r = await revisar(await fetch('https://api.anthropic.com/v1/messages', {
      method:'POST', signal,
      headers:{'content-type':'application/json', 'x-api-key':clave, 'anthropic-version':'2026-10-21',
        'anthropic-beta':'server-side-fallback-2026-07-01', 'anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model:'claude-opus-5-6', max_tokens:8000, output_config:{effort:'low'}, fallbacks:'default',
        messages:[{role:'user', content:[...(datos ? [{type:'image', source:{type:'base64', media_type:tipo, data:datos}}] : []), {type:'text', text:pedido}]}]})
    }));
    if (r.stop_reason === 'refusal') throw fallo('refused', 'No se puede analizar esa foto. Probá con otra.');
    return aJson(r.content.filter(b => b.type === 'text').map(b => b.text).join(''));
  }

  // Los nombres de los modelos de Google cambian seguido: se pide la lista y se usan los "flash" más nuevos.
  let modelos = null;
  async function gemini(clave, pedido, datos, tipo, signal){
    const api = 'https://generativelanguage.googleapis.com/v1beta/';
    const headers = {'content-type':'application/json', 'x-goog-api-key':clave};
    if (!modelos) {
      const lista = await revisar(await fetch(api + 'models?pageSize=1000', {headers, signal}));
      const version = n => parseFloat(n.split('-')[1]) || 0;
      modelos = lista.models
        .filter(m => /^models\/gemini-[\d.]+-flash(-lite)?(-preview)?$/.test(m.name) && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => m.name)
        .sort((a, b) => version(b) - version(a) || a.length - b.length);
    }
    let ultimo = fallo('upstream_error', 'No encontré un modelo de Google disponible para tu clave.');
    for (const modelo of modelos.slice(0, 5)) {
      try {
        const r = await revisar(await fetch(api + modelo + ':generateContent', {method:'POST', signal, headers,
          body:JSON.stringify({contents:[{parts:[...(datos ? [{inline_data:{mime_type:tipo, data:datos}}] : []), {text:pedido}]}], generationConfig:{responseMimeType:'application/json'}})}));
        const texto = r.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
        if (!texto) throw fallo('refused', 'No se puede analizar esa foto. Probá con otra.');
        modelos = [modelo, ...modelos.filter(m => m !== modelo)];
        return aJson(texto);
      } catch (e) {
        if (e.code === 'clave' || e.code === 'refused' || e.name === 'AbortError') throw e;
        ultimo = e;
      }
    }
    throw ultimo;
  }

  const sample = () => {};
  sample.limits = async () => ({images:{}});
  sample.listo = () => !!leerClave();
  sample.json = async (pedido, {images, signal} = {}) => {
    const clave = leerClave();
    if (!clave) { pedirClave(); throw fallo('clave', 'Primero cargá tu clave de IA y volvé a sacar la foto.'); }
    const datos = images ? await base64(images) : null, tipo = images?.type || 'image/jpeg';
    try { return await (clave.startsWith('sk-ant-') ? claude : gemini)(clave, pedido, datos, tipo, signal); }
    catch (e) {
      if (e.name === 'AbortError') throw fallo('cancelled');
      if (e instanceof TypeError) throw fallo('upstream_error', 'No hay conexión a internet.');
      throw e;
    }
  };
  window.claude = {use: async nombre => nombre === 'sample' ? sample : null};

  let ventana;
  function pedirClave(){
    if (!ventana) {
      ventana = document.createElement('dialog');
      ventana.innerHTML = '<form method="dialog" class="cuerpo"><h2>Clave de IA</h2>'
        + '<p>Es opcional. Con una clave tuya y con internet, la IA reconoce el auto de la foto. Se guarda solo en este celular.</p>'
        + '<p><b>Google Gemini:</b> entrá a aistudio.google.com/apikey y creá una. Tiene un plan gratis con límites.</p>'
        + '<p><b>Claude:</b> se crea en platform.claude.com y se paga por uso.</p>'
        + '<input id="clave" type="password" autocomplete="off" aria-label="Tu clave" placeholder="Pegá tu clave acá" style="width:100%;padding:11px 14px">'
        + '<div class="botones"><button class="principal" value="ok">Guardar</button><button value="no">Cerrar</button></div></form>';
      ventana.onclose = () => { if (ventana.returnValue === 'ok') localStorage.setItem(CLAVE, ventana.querySelector('#clave').value.trim()); };
      document.body.append(ventana);
    }
    ventana.querySelector('#clave').value = leerClave();
    ventana.returnValue = '';
    if (!ventana.open) ventana.showModal();
  }

  addEventListener('DOMContentLoaded', () => {
    const boton = document.createElement('button');
    boton.textContent = 'Activar IA (opcional)'; boton.onclick = pedirClave; boton.style.cssText = 'display:block;margin:0 auto 16px';
    document.querySelector('.filete').after(boton);
  });
})();
