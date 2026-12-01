// El servidor avisa cada minuto a Healthchecks.io; aquí solo se lee el resultado
const URL_ESTADO = "https://healthchecks.io/b/2/f92a9f00-2706-4dc1-8997-9ec1db006dc1.json";
const TEXTOS = { up: ["Encendido", "si"], down: ["Apagado o sin conexión", "no"] };

async function actualizar() {
  if (document.hidden) return;
  let texto = "Estado desconocido", clase = "", estado = "";
  try {
    const r = await fetch(URL_ESTADO, {
      cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(8000)
    });
    if (r.ok) estado = (await r.json()).status;
    if (Object.hasOwn(TEXTOS, estado)) [texto, clase] = TEXTOS[estado];
  } catch { /* sin respuesta: estado desconocido */ }
  const e = document.getElementById("estado");
  if (e.textContent !== texto) e.textContent = texto;
  e.className = ("estado " + clase).trim();
  encendido.estado(estado);
}

actualizar();
setInterval(actualizar, 60000);
// después de pulsar Encender, se consulta más a menudo durante 8 minutos
setInterval(() => { if (encendido.esperando()) actualizar(); }, 10000);
document.addEventListener("visibilitychange", actualizar);
