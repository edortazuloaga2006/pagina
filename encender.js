// Botón de encendido. Pide a GitHub que ejecute un programa de un repositorio privado,
// que es el que envía la señal. Aquí no hay datos del servidor ni claves: cada navegador
// guarda la suya desde /#encender, y solo sirve para ese repositorio.
const encendido = (() => {
  const CLAVE = "encender-github";
  const API = "https://api.github.com/repos/edortazuloaga2006/encender/actions/workflows/encender.yml";
  const $ = id => document.getElementById(id);
  const esperar = ms => new Promise(r => setTimeout(r, ms));
  let mostrar = false, rapido = 0, enviando = false;

  // Solo claves limitadas (fine-grained): las clásicas (ghp_) dan demasiado acceso
  const validar = texto => /^github_pat_[A-Za-z0-9_]{20,255}$/.test(texto) ? texto : null;

  function leer() {
    try { return validar(localStorage.getItem(CLAVE) ?? ""); } catch { return null; }
  }

  async function github(clave, ruta, opciones = {}) {
    let r;
    try {
      r = await fetch(API + ruta, {
        ...opciones, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
        headers: {
          Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28",
          Authorization: "Bearer " + clave, ...opciones.headers
        },
        signal: AbortSignal.timeout(15000)
      });
    } catch { throw new Error("No se ha podido conectar con GitHub."); }
    if (r.ok) return r;
    throw new Error({
      401: "La clave no es válida o ha caducado. Crea otra y guárdala en betisware.com/#encender.",
      403: "GitHub no permite hacerlo con esta clave. Revisa sus permisos.",
      404: "GitHub no encuentra el programa, o la clave no tiene acceso al repositorio.",
      422: "GitHub no puede ejecutar el programa. Revisa que esté en la rama main y activado.",
      429: "Demasiados intentos. Espera un poco."
    }[r.status] ?? `GitHub ha respondido con el error ${r.status}.`);
  }

  async function ejecuciones(clave) {
    const r = await github(clave, "/runs?event=workflow_dispatch&per_page=5");
    return (await r.json()).workflow_runs;
  }

  const aviso = t => { $("encender-aviso").textContent = t; };

  function pintar() {
    // mientras se envía no se esconde, para no perder el resultado
    $("encender").hidden = !(enviando || (mostrar && leer()));
    $("encender-boton").disabled = enviando;
  }

  // Espera a saber si el programa ha terminado bien. Devuelve el texto que se muestra.
  async function resultado(clave, anterior) {
    for (let i = 0; i < 36; i++) {
      await esperar(5000);
      let lista;
      try { lista = await ejecuciones(clave); } catch { continue; } // un fallo suelto no significa nada
      const e = lista.filter(x => x.id > anterior).sort((a, b) => a.id - b.id)[0];
      if (!e) continue;
      if (e.status !== "completed") { aviso("GitHub está enviando la señal…"); continue; }
      return e.conclusion === "success"
        ? "Señal enviada. El servidor puede tardar unos minutos en salir como encendido."
        : "GitHub no ha podido enviar la señal. Mira el error en la pestaña Actions del repositorio.";
    }
    return "GitHub está tardando. No vuelvas a pulsar: mira la pestaña Actions del repositorio.";
  }

  $("encender-boton").addEventListener("click", async () => {
    const clave = leer();
    if (!clave || enviando || !confirm("¿Encender el servidor?")) return;
    enviando = true;
    pintar();
    aviso("Conectando con GitHub…");
    try {
      const anterior = Math.max(0, ...(await ejecuciones(clave)).map(x => x.id));
      await github(clave, "/dispatches", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: "main" })
      });
      aviso("GitHub ha recibido la petición. Suele tardar menos de un minuto…");
      rapido = Date.now() + 8 * 60000;
      aviso(await resultado(clave, anterior));
    } catch (e) {
      aviso(e.message);
    } finally {
      enviando = false;
      pintar();
    }
  });

  function ajustes() {
    $("configurar").hidden = location.hash !== "#encender";
    if (!$("configurar").hidden) {
      $("configurar-aviso").textContent = leer() ? "Este navegador ya tiene una clave guardada." : "";
      $("configurar").scrollIntoView();
    }
  }

  $("configurar-form").addEventListener("submit", async ev => {
    ev.preventDefault();
    const boton = $("configurar-guardar"), clave = validar($("configurar-clave").value.trim());
    const decir = t => { $("configurar-aviso").textContent = t; };
    if (boton.disabled) return;
    if (!clave) return decir("Esa clave no es válida. Debe empezar por github_pat_.");
    boton.disabled = true;
    decir("Comprobando la clave…");
    try {
      await ejecuciones(clave); // solo lee: no enciende nada
      try { localStorage.setItem(CLAVE, clave); } catch { throw new Error("Este navegador no deja guardar datos."); }
      $("configurar-clave").value = "";
      decir("Clave guardada. El botón saldrá cuando el servidor no aparezca como encendido.");
    } catch (e) {
      decir(e.message + " No se ha guardado.");
    } finally {
      boton.disabled = false;
      pintar();
    }
  });

  $("configurar-quitar").addEventListener("click", () => {
    let t = "Clave quitada de este navegador. Para anularla del todo, bórrala también en GitHub.";
    try { localStorage.removeItem(CLAVE); } catch { t = "No se ha podido quitar."; }
    $("configurar-clave").value = "";
    $("configurar-aviso").textContent = t;
    pintar();
  });

  addEventListener("hashchange", ajustes);
  addEventListener("storage", pintar);
  ajustes();

  return {
    // lo llama estado.js tras cada consulta
    estado(valor) {
      mostrar = valor !== "up";
      if (!mostrar) { rapido = 0; if (!enviando) aviso(""); }
      pintar();
    },
    esperando: () => Date.now() < rapido
  };
})();
