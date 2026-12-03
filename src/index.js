// index.js: orquesta los pasos 1 (mundo), 2 (verso) y 3 (audio).
const fs = require('fs');
const path = require('path');
const { crearMundo, guardarMundo, leerMundo } = require('./mundo');
const { escribirVerso } = require('./verso');
const { generarVoz } = require('./voz');

const RAIZ = path.join(__dirname, '..');
const CARPETA_VERSOS = path.join(RAIZ, 'versos');
const CARPETA_AUDIOS = path.join(RAIZ, 'audios');

// Carga las variables del archivo .env
function cargarEnv() {
  try {
    process.loadEnvFile(path.join(RAIZ, '.env'));
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error('No se encontró el archivo .env. Copia .env.example como .env y pon tus claves.');
    }
    throw error;
  }
}

// Convierte un error técnico en un mensaje claro en español
function explicarError(error) {
  if (error.status === 401 || error.status === 403) {
    return 'La API key no es válida. Revisa tu archivo .env.';
  }
  if (error.status === 402 || error.status === 429) {
    const espera = error.retryAfter
      ? `El servicio indica retry-after: ${error.retryAfter} (segundos).`
      : 'Revisa el encabezado retry-after si existe.';
    return `Superaste el límite gratuito. Espera un momento. ${espera}`;
  }
  if (error.status === 404 || error.status === 410) {
    return 'El modelo o la URL no existen. Revisa tu configuración.';
  }
  if (error.status === 400) {
    const mensaje =
      'El servicio rechazó la petición. Revisa el modelo, la voz o que el verso no supere los 200 caracteres.';
    return error.pista ? `${mensaje} ${error.pista}` : mensaje;
  }
  if (error.status) {
    return `${error.message} Intenta de nuevo más tarde.`;
  }
  if (error.name === 'TimeoutError') {
    return 'El servicio tardó demasiado en responder.';
  }
  // No se imprime el mensaje original del TypeError: podría contener la clave
  if (error.name === 'TypeError') {
    return 'No se pudo conectar. Revisa tu internet o la URL.';
  }
  if (error.name === 'SyntaxError') {
    return 'El servicio no respondió con un JSON válido. Revisa la URL.';
  }
  return error.message;
}

async function main() {
  let paso = 1;

  try {
    // Paso 1: crear y guardar el mundo
    const mundoNuevo = crearMundo(process.argv.slice(2));
    const rutaJson = guardarMundo(mundoNuevo);
    console.log(`Paso 1: mundo guardado en data/mundo_${mundoNuevo.id}.json`);

    // Paso 2: consultar el JSON guardado y obtener el verso
    paso = 2;
    const mundo = leerMundo(rutaJson);
    const nombre = `mundo_${mundo.id}`;
    const rutaVerso = path.join(CARPETA_VERSOS, `${nombre}.txt`);
    const rutaAudio = path.join(CARPETA_AUDIOS, `${nombre}.wav`);
    cargarEnv();

    if (fs.existsSync(rutaVerso)) {
      console.log('Paso 2: el verso ya existía, no se llamó al modelo de texto.');
    } else {
      const verso = await escribirVerso(mundo);
      fs.mkdirSync(CARPETA_VERSOS, { recursive: true });
      fs.writeFileSync(rutaVerso, verso, 'utf-8');
      console.log(`Paso 2: verso guardado en versos/${nombre}.txt`);
    }

    // Paso 3: leer el verso del .txt y generar el audio
    paso = 3;
    if (fs.existsSync(rutaAudio)) {
      console.log('Paso 3: el audio ya existía, no se llamó al modelo de voz.');
    } else {
      const versoGuardado = fs.readFileSync(rutaVerso, 'utf-8').trim();
      const bytes = await generarVoz(versoGuardado);
      fs.mkdirSync(CARPETA_AUDIOS, { recursive: true });
      fs.writeFileSync(rutaAudio, bytes); // son bytes: se guardan SIN 'utf-8'
      console.log(`Paso 3: audio guardado en audios/${nombre}.wav`);
      console.log('Listo. Escucha la carpeta audios/');
    }
  } catch (error) {
    console.error(`Error en el Paso ${paso}: ${explicarError(error)}`);
    process.exitCode = 1;
  }
}

main();
