// El servidor avisa cada minuto a Healthchecks.io; aquí solo se lee el resultado
const URL_ESTADO = "https://healthchecks.io/b/2/f92a9f00-2706-4dc1-8997-9ec1db006dc1.json";
const TEXTOS = { up: ["Encendido", "si"], down: ["Apagado o sin conexión", "no"] };

async function actualizar() {
  if (document.hidden) return;
  let texto = "Estado desconocido", clase = "";
  try {
    const r = await fetch(URL_ESTADO, {
      cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(8000)
    });
    const estado = r.ok ? (await r.json()).status : "";
    if (Object.hasOwn(TEXTOS, estado)) [texto, clase] = TEXTOS[estado];
  } catch { /* sin respuesta: estado desconocido */ }
  const e = document.getElementById("estado");
  if (e.textContent !== texto) e.textContent = texto;
  e.className = ("estado " + clase).trim();
}

actualizar();
setInterval(actualizar, 60000);
document.addEventListener("visibilitychange", actualizar);

// El botón de encendido está ahora en admin.betisware.com, con login:
// se borra la clave que usaba el antiguo en este navegador
try { localStorage.removeItem("encender-github"); } catch { /* sin acceso */ }
