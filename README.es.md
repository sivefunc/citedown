<div align="center">

[![Citedown: los informes de Deep Research de ChatGPT, guardados con sus enlaces. Una página con enlaces rotos, un clic y la misma página con sus enlaces.](docs/banner.png)](https://citedown.joan.engineer/es/)

**Guarda los informes de Deep Research de ChatGPT en Markdown, con cada cita enlazada a su fuente.**

[Sitio web](https://citedown.joan.engineer/es/) · [Instalar](#instalar) · [Privacidad](PRIVACY.md) · [Colaborar](CONTRIBUTING.md) · [Cambios](CHANGELOG.md)

[English](README.md) · Español · [中文](README.zh-CN.md)

[![CI](https://github.com/sivefunc/citedown/actions/workflows/ci.yml/badge.svg)](https://github.com/sivefunc/citedown/actions/workflows/ci.yml)
![Chrome 123 or newer](docs/badges/chrome.svg)
![Firefox 142 or newer](docs/badges/firefox.svg)
![51 languages](docs/badges/languages.svg)
[![MIT license](docs/badges/license.svg)](LICENSE)
<br>
![TypeScript](docs/badges/typescript.svg)
![Bun 1.5](docs/badges/bun.svg)
![Manifest V3](docs/badges/manifest.svg)
![Tested with Puppeteer 26](docs/badges/puppeteer.svg)
![Website on Cloudflare](docs/badges/cloudflare.svg)
![No dependencies](docs/badges/dependencies.svg)

</div>

## Qué hace

ChatGPT puede exportar un informe a Markdown, pero deja los enlaces atrás. Donde va cada cita, el archivo tiene un código que no significa nada fuera de ChatGPT. Citedown escribe el enlace en su lugar.

```diff
- Los viajes subieron en todas las ciudades. citeturn1search0turn1search4
+ Los viajes subieron en todas las ciudades. ([1](https://example.com), [2](https://example.org))
```

Si prefieres notas al pie, escribe `[^1][^2]` y pone la lista de fuentes al final.

En un informe real, lo que exporta ChatGPT conserva 71 códigos y ninguno de los 112 enlaces. Citedown conserva los 112. El [sitio web](https://citedown.joan.engineer/es/) muestra por qué pasa, con sus fuentes y la ventana real para probarla.

![La ventana de Citedown junto al archivo Markdown que guarda](store/screenshot-1.png)

Además:

- arregla las fórmulas, para que se vean en Obsidian, GitHub y casi cualquier editor
- cita por su nombre los archivos que subiste
- funciona con informes que alguien compartió contigo
- te avisa cuando ChatGPT no da la fuente de una cita, en vez de adivinar

## Instalar

Citedown está en revisión en la Chrome Web Store y en Firefox Add-ons. Mientras tanto, puedes instalarlo a mano en un minuto.

### <img src="site/static/browsers/chrome.svg" alt="" width="22"> Chrome

<img src="site/static/browsers/edge.svg" alt="" width="20"> <img src="site/static/browsers/brave.svg" alt="" width="20"> <img src="site/static/browsers/opera.svg" alt="" width="20"> <img src="site/static/browsers/vivaldi.svg" alt="" width="20"> También para Edge, Brave, Opera y Vivaldi. Versión 123 o más nueva.

1. **[Descárgalo para Chrome](https://github.com/sivefunc/citedown/releases/download/v1.0.0/citedown-chrome-1.0.0.zip)** y descomprímelo.
2. Abre `chrome://extensions` y activa el **Modo de desarrollador**.
3. Elige **Cargar descomprimida** y selecciona la carpeta.

### <img src="site/static/browsers/firefox.svg" alt="" width="22"> Firefox

<img src="site/static/browsers/zen.svg" alt="" width="20"> También para Zen. Versión 142 o más nueva.

1. **[Descárgalo para Firefox](https://github.com/sivefunc/citedown/releases/download/v1.0.0/citedown-firefox-1.0.0.zip)**, pero no lo descomprimas.
2. Abre `about:debugging#/runtime/this-firefox`.
3. Elige **Cargar complemento temporal** y selecciona el archivo. Firefox lo quita al cerrar el navegador.

## Usarlo

1. Abre un chat de ChatGPT con un informe de Deep Research terminado, o un informe compartido.
2. Haz clic en el icono de Citedown.
3. Haz clic en **Descargar** o **Copiar**.

Si el chat tiene varios informes, elige uno de la lista. El que está abierto en pantalla completa sale primero. Si falta uno, desplázate hasta él en el chat para que ChatGPT lo cargue.

Tiene dos opciones, y las recuerda:

- **Enlaces:** dentro del texto, o como notas al pie al final.
- **Añadir título, fecha y enlace al chat:** empieza el archivo con esos datos, en formato YAML.

Citedown usa el idioma de tu navegador.

## Con qué está hecho

La extensión no tiene dependencias: lo que instalas es solo el código de este repositorio.

- **[TypeScript](https://www.typescriptlang.org)** en modo estricto, con Manifest V3. Un solo código para Chrome y Firefox.
- **[Bun](https://bun.com)** para compilar, para las pruebas unitarias, los tipos, el lint y el formato.
- **[Puppeteer](https://pptr.dev)** para probar la extensión compilada en Chrome y Firefox reales.
- **HTML y CSS sin frameworks** para el sitio web, en [Cloudflare](https://workers.cloudflare.com).

Se prueba con informes inventados y con copias disfrazadas de 37 informes reales. [La guía para colaborar](CONTRIBUTING.md) (en inglés) explica cómo, y cómo corregir una traducción sin escribir código.

## Privacidad

Nada sale de tu navegador. Citedown no tiene servidor, estadísticas ni anuncios. Solo tiene acceso a ChatGPT, y solo lee un informe cuando haces clic en su icono. La [política de privacidad](PRIVACY.md) (en inglés) dice para qué necesita cada permiso.

## Licencia

Citedown es software libre, con la [licencia MIT](LICENSE). Puedes usarlo, cambiarlo y compartirlo, también en el trabajo, mientras conserves el aviso de derechos de autor.

Los logos de los navegadores son de sus dueños. Las fuentes tipográficas del sitio, STIX Two Text, Instrument Sans e IBM Plex Mono, tienen su propia [Open Font License](site/static/fonts/OFL.txt). El dibujo del banner se hizo con Codex.

## Quién lo hace

[Joan García](https://joan.engineer), como proyecto independiente. Citedown no está afiliado a OpenAI ni cuenta con su respaldo o patrocinio. ChatGPT y Deep Research se nombran aquí solo para decir con qué funciona.

¿Encontraste un problema? [Abre un issue](https://github.com/sivefunc/citedown/issues) y di qué navegador usas y qué esperabas. Por favor, no pegues informes privados.
