// mundo.js: valida los argumentos, crea el objeto del mundo y lo guarda o lee (JSON).
const fs = require('fs');
const path = require('path');
const objectHash = require('object-hash');

// La ruta de data/ se construye desde este archivo, no desde donde se ejecuta el programa
const CARPETA_DATA = path.join(__dirname, '..', 'data');
const TOTAL_SENTIMIENTOS = 3;

const EJEMPLO_DE_USO =
  'Ejemplo de uso:\n' +
  'npm start -- "Una tormenta eléctrica amenaza la ciudad flotante" ' +
  '"Aerópolis, un archipiélago de islas que flotan sobre las nubes" ' +
  'nostalgia miedo esperanza';

// Crea un error de validación que incluye el ejemplo de uso
function errorDeUso(mensaje) {
  return new Error(`${mensaje}\n\n${EJEMPLO_DE_USO}`);
}

function validarArgumentos(args) {
  // Paso 1.1: deben llegar la situación, el mundo y los sentimientos
  const totalEsperado = 2 + TOTAL_SENTIMIENTOS;
  if (args.length !== totalEsperado) {
    throw errorDeUso(
      `Se esperaban ${totalEsperado} argumentos (situación, mundo y ${TOTAL_SENTIMIENTOS} sentimientos), ` +
        `pero llegaron ${args.length}. Revisa las comillas.`
    );
  }

  // Paso 1.2: ningún argumento puede estar vacío
  for (let i = 0; i < args.length; i++) {
    if (args[i].trim() === '') {
      throw errorDeUso(`El argumento número ${i + 1} está vacío o solo tiene espacios.`);
    }
  }

  // Paso 1.3: los sentimientos deben ser distintos, sin importar las mayúsculas
  const vistos = [];
  for (let i = 2; i < args.length; i++) {
    const sentimiento = args[i].trim().toLowerCase();
    if (vistos.includes(sentimiento)) {
      throw errorDeUso(`Los sentimientos deben ser distintos: "${sentimiento}" está repetido.`);
    }
    vistos.push(sentimiento);
  }
}

function crearMundo(args) {
  validarArgumentos(args);

  const situacion = args[0].trim();
  const mundo = args[1].trim();
  const sentimientos = args.slice(2).map((texto) => texto.trim());

  // Paso 1.4: el id NO incluye la fecha, así los mismos datos dan siempre el mismo id
  const id = objectHash({ situacion, mundo, sentimientos }).slice(0, 8);

  return { id, situacion, mundo, sentimientos, creadoEn: new Date().toISOString() };
}

// Paso 1.5: guarda el objeto como JSON y devuelve la ruta del archivo
function guardarMundo(mundo) {
  fs.mkdirSync(CARPETA_DATA, { recursive: true });
  const ruta = path.join(CARPETA_DATA, `mundo_${mundo.id}.json`);
  fs.writeFileSync(ruta, JSON.stringify(mundo, null, 2), 'utf-8');
  return ruta;
}

function leerMundo(ruta) {
  return JSON.parse(fs.readFileSync(ruta, 'utf-8'));
}

module.exports = { crearMundo, guardarMundo, leerMundo };
