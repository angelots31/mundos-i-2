# versos-ia

Programa de consola para un estudio de videojuegos. Recibe una situación, un mundo imaginario y 3 sentimientos; guarda esos datos en JSON, pide un verso literario a un modelo de lenguaje y lo convierte en audio.

```
argumentos → data/mundo_<id>.json → API de texto → versos/mundo_<id>.txt → API de voz → audios/mundo_<id>.wav
```

## Requisitos

- Node.js 20.12 o superior, npm y Git
- Una cuenta gratuita en el servicio elegido

## Configuración

1. Instala las dependencias: `npm install`
2. Copia `.env.example` como `.env` (`cp .env.example .env`; en Windows: `copy .env.example .env`).
3. Escribe tus claves en `.env`. **Nunca subas ese archivo a Git.**

## Uso

```bash
npm start -- "Una tormenta eléctrica amenaza la ciudad flotante" "Aerópolis, un archipiélago de islas que flotan sobre las nubes" nostalgia miedo esperanza
```

Las comillas son necesarias para que la situación y el mundo lleguen como un solo argumento cada uno.

Si el `.txt` o el `.wav` de ese mundo ya existen, el programa los reutiliza y no llama a la API. El id depende solo de la situación, el mundo y los sentimientos. Por eso, si cambias la voz, el idioma o el modelo, debes borrar los archivos de ese mundo para generarlos de nuevo. Si borras el verso, borra también su audio; si no, el audio anterior no coincidirá con el verso nuevo.

## Estructura

```
versos-ia/
├── src/
│   ├── index.js   # orquesta los pasos, reutiliza archivos y explica errores
│   ├── mundo.js   # valida, crea, guarda y lee el mundo (JSON)
│   ├── verso.js   # pide el verso al modelo de lenguaje
│   └── voz.js     # pide el audio al modelo de voz y valida que sea WAV
├── data/          # se crea al ejecutar (no va a Git)
├── versos/        # se crea al ejecutar (no va a Git)
├── audios/        # se crea al ejecutar (no va a Git)
├── .env.example
├── .gitignore
├── package.json
├── PROMPT.md
└── README.md
```

## Servicios elegidos

- **Texto:** Groq, modelo `openai/gpt-oss-20b` ([modelos](https://console.groq.com/docs/models), [límites](https://console.groq.com/docs/rate-limits), [claves](https://console.groq.com/keys))
- **Voz:** Groq Orpheus V1 English, `canopylabs/orpheus-v1-english`, voz `hannah` ([documentación](https://console.groq.com/docs/text-to-speech/orpheus)). El verso se escribe en inglés y admite máximo 200 caracteres.

El programa también admite Cloudflare Aura-2 en español ([documentación](https://developers.cloudflare.com/workers-ai/models/aura-2-es/)). Se activa cambiando las variables en `.env`; las líneas están comentadas en `.env.example`.

## Experimento con `npm publish --dry-run`

**Con `.gitignore`:** la lista incluye el código de `src/`, `package.json`, `README.md`, `PROMPT.md` y `.env.example` (y `evidencias/` si ya existe). No aparecen `.env`, `data/`, `versos/` ni `audios/`.

**Sin `.gitignore`** (renombrado a `.gitignore.off`): además aparecen `.env`, `data/`, `versos/`, `audios/` y `.gitignore.off`.

**Por qué es peligroso:** al no existir `.npmignore`, npm usa `.gitignore` para decidir qué excluir. Sin él, una publicación real incluiría el `.env`, y cualquiera que descargara el paquete podría leer las claves y gastar la cuota de la cuenta. Quitar el paquete después no garantiza que nadie lo haya copiado: habría que revocar las claves y crear otras.

## Preguntas de reflexión

> BORRADOR: comprueba cada respuesta, reescríbela con tus palabras y borra este aviso.

**1. ¿Por qué el id se calcula sin la fecha?**
Para que los mismos datos den siempre el mismo id y el programa encuentre los archivos ya generados. Con la fecha, cada ejecución tendría un id nuevo, se crearían archivos nuevos y se volvería a gastar cuota.

**2. ¿Por qué el idioma del verso debe coincidir con el de la voz?**
Cada modelo de voz está preparado para pronunciar ciertos idiomas. Si lee un texto en otro idioma, puede usar reglas de pronunciación equivocadas y sonar con un acento extraño o no entenderse.
Mi prueba: [COMPLETAR: qué escuchaste, o indica que no hiciste la prueba]

**3. ¿Qué diferencia hay entre una respuesta JSON y una con los bytes de un audio? ¿Qué es base64?**
El JSON es texto con estructura y se lee con `respuesta.json()`. El audio son datos binarios y se leen con `respuesta.arrayBuffer()`. Base64 representa bytes con caracteres de texto para poder enviarlos dentro de un JSON; ocupa cerca de un 33 % más y se decodifica con `Buffer.from(texto, 'base64')`. No es cifrado.

**4. ¿Qué pasaría si guardas el audio con 'utf-8'?**
El daño ocurre si los bytes se tratan como texto (por ejemplo, con `respuesta.text()` o `bytes.toString('utf-8')`): las secuencias que no son UTF-8 válido se reemplazan por otro carácter y el audio original se pierde. Si a `writeFileSync` se le pasa un `Buffer`, Node ignora la opción `'utf-8'` y escribe los bytes intactos; aun así no se pone, porque no tiene sentido para un archivo binario.

**5. ¿Qué pasos consumen cuota y cómo se evita repetirlos?**
El paso 2 (texto) y el paso 3 (voz). Antes de cada llamada se usa `fs.existsSync`: si el archivo ya está, se reutiliza. Además, solo se guarda una respuesta después de validarla, para no reutilizar un archivo dañado.

**6. Si usaste IA: ¿qué fue lo más difícil de pedirle y qué parte tuviste que corregir tú?**
[COMPLETAR con tu experiencia]
