// voz.js: consulta al modelo de voz y devuelve los bytes del audio (WAV).
// Funciona con Groq (Orpheus) y con Cloudflare (Aura-2), según VOZ_URL.

// Las URL de Cloudflare Workers AI contienen /ai/run/
function esCloudflare(url) {
  return url.includes('/ai/run/');
}

// Paso 3.1: comprueba que el .env tenga todo lo necesario
function revisarConfiguracion() {
  const necesarias = ['VOZ_API_KEY', 'VOZ_URL', 'VOZ_NOMBRE'];
  for (const nombre of necesarias) {
    if (!process.env[nombre]) {
      throw new Error(`Falta la variable ${nombre} en tu archivo .env.`);
    }
  }
  if (!esCloudflare(process.env.VOZ_URL) && !process.env.VOZ_MODELO) {
    throw new Error('Falta la variable VOZ_MODELO en tu archivo .env.');
  }
}

// Paso 3.2: cada servicio pide el cuerpo de una forma distinta
function crearCuerpo(verso) {
  if (esCloudflare(process.env.VOZ_URL)) {
    return {
      text: verso,
      speaker: process.env.VOZ_NOMBRE,
      encoding: 'linear16',
      container: 'wav',
    };
  }
  return {
    model: process.env.VOZ_MODELO,
    input: verso,
    voice: process.env.VOZ_NOMBRE,
    response_format: 'wav',
  };
}

// Paso 3.4: el audio puede llegar como bytes o como texto base64 dentro de un JSON
async function obtenerBytes(respuesta) {
  const tipo = respuesta.headers.get('content-type') || '';

  if (tipo.includes('application/json')) {
    const datos = await respuesta.json();
    const textoBase64 = (datos.result && datos.result.audio) || datos.audio;
    if (typeof textoBase64 !== 'string') {
      throw new Error('El servicio de voz respondió un JSON sin audio. Revisa tu configuración.');
    }
    return Buffer.from(textoBase64, 'base64');
  }

  return Buffer.from(await respuesta.arrayBuffer());
}

async function generarVoz(verso) {
  revisarConfiguracion();

  // Paso 3.3: petición al modelo de voz (se espera hasta 60 segundos)
  const respuesta = await fetch(process.env.VOZ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.VOZ_API_KEY}`,
    },
    body: JSON.stringify(crearCuerpo(verso)),
    signal: AbortSignal.timeout(60000),
  });

  if (!respuesta.ok) {
    // El detalle solo se revisa; no se imprime, para no mostrar datos sensibles
    const detalle = await respuesta.text();
    const error = new Error(`El servicio de voz respondió con el estado ${respuesta.status}.`);
    error.status = respuesta.status;
    error.retryAfter = respuesta.headers.get('retry-after');
    if (detalle.includes('terms')) {
      error.pista = 'Revisa en la consola de Groq si debes aceptar los términos del modelo de voz.';
    }
    throw error;
  }

  // Paso 3.5: valida que de verdad sea un audio WAV
  const bytes = await obtenerBytes(respuesta);
  if (bytes.length === 0) {
    throw new Error('El servicio de voz devolvió un audio vacío.');
  }
  if (bytes.toString('ascii', 0, 4) !== 'RIFF') {
    throw new Error('Lo que devolvió el servicio de voz no es un audio WAV válido. No se guardó.');
  }

  return bytes;
}

module.exports = { generarVoz };
