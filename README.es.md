<div align="center">

[![Citedown: los informes de Deep Research de ChatGPT, guardados con sus enlaces. Una página con enlaces rotos, un clic y la misma página con sus enlaces.](docs/banner.png)](https://citedown.joan.engineer/es/)

**Guarda los informes de Deep Research de ChatGPT en Markdown, con cada cita enlazada a su fuente.**

[Sitio web](https://citedown.joan.engineer/es/) · [Instalar](#instalar) · [Privacidad](PRIVACY.md) · [Colaborar](CONTRIBUTING.md) · [Cambios](CHANGELOG.md)

[English](README.md) · Español · [中文](README.zh-CN.md)

[![CI](https://github.com/sivefunc/citedown/actions/workflows/ci.yml/badge.svg)](https://github.com/sivefunc/citedown/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/sivefunc/citedown?color=1d4fc4)](https://github.com/sivefunc/citedown/releases/latest)
![Chrome 123 or newer](https://img.shields.io/badge/Chrome-123+-4285F4?logo=googlechrome&logoColor=white)
![Firefox 142 or newer](https://img.shields.io/badge/Firefox-142+-FF7139?logo=firefoxbrowser&logoColor=white)
![51 languages](https://img.shields.io/badge/languages-51-1d4fc4)
[![MIT license](https://img.shields.io/badge/license-MIT-555)](LICENSE)
<br>
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Bun 1.5](https://img.shields.io/badge/Bun-1.5-000000?logo=bun&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-1d4fc4)
![Tested with Puppeteer](https://img.shields.io/badge/tests-Puppeteer-40B5A4?logo=puppeteer&logoColor=white)
![Website on Cloudflare](https://img.shields.io/badge/website-Cloudflare-F38020?logo=cloudflare&logoColor=white)
![No dependencies](https://img.shields.io/badge/dependencies-0-555)

</div>

## Qué hace

ChatGPT puede exportar un informe a Markdown, pero deja los enlaces atrás. Donde va cada cita, el archivo tiene un código que no significa nada fuera de ChatGPT. Citedown escribe el enlace en su lugar.

|                               | En el archivo                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------- |
| Lo que exporta ChatGPT        | `Los viajes subieron en todas las ciudades. citeturn1search0turn1search4`                         |
| Citedown, enlaces en el texto | `Los viajes subieron en todas las ciudades. ([1](https://example.com), [2](https://example.org))` |
| Citedown, notas al pie        | `Los viajes subieron en todas las ciudades.[^1][^2]`, con la lista de fuentes al final            |

En un informe real, lo que exporta ChatGPT conserva 71 códigos y ninguno de los 112 enlaces. Citedown conserva los 112. El [sitio web](https://citedown.joan.engineer/es/) muestra por qué pasa, con sus fuentes y la ventana real para probarla.

![La ventana de Citedown junto al archivo Markdown que guarda](store/screenshot-1.png)

Además:

- arregla las fórmulas, para que se vean en Obsidian, GitHub y casi cualquier editor
- cita por su nombre los archivos que subiste
- funciona con informes que alguien compartió contigo
- te avisa cuando ChatGPT no da la fuente de una cita, en vez de adivinar

## Dónde está disponible

| Navegador                   | Estado                             | Necesita                 |
| --------------------------- | ---------------------------------- | ------------------------ |
| Chrome                      | En revisión en la Chrome Web Store | 123 o más nuevo          |
| Edge, Brave, Opera, Vivaldi | Igual que en Chrome                | Chromium 123 o más nuevo |
| Firefox                     | En revisión en Firefox Add-ons     | 142 o más nuevo          |
| Zen                         | Igual que en Firefox               | Firefox 142 o más nuevo  |
| Safari                      | No disponible                      |                          |

## Instalar

Mientras las tiendas lo aprueban, puedes instalarlo a mano.

**Chrome y otros navegadores Chromium**

1. Descarga [citedown-chrome-1.0.0.zip](https://github.com/sivefunc/citedown/releases/download/v1.0.0/citedown-chrome-1.0.0.zip) y descomprímelo.
2. Abre `chrome://extensions` y activa el **Modo de desarrollador**.
3. Elige **Cargar descomprimida** y selecciona la carpeta.

**Firefox y Zen**

1. Descarga [citedown-firefox-1.0.0.zip](https://github.com/sivefunc/citedown/releases/download/v1.0.0/citedown-firefox-1.0.0.zip). No lo descomprimas.
2. Abre `about:debugging#/runtime/this-firefox`.
3. Elige **Cargar complemento temporal** y selecciona el zip. Firefox lo quita al cerrar el navegador.

## Usarlo

1. Abre un chat de ChatGPT con un informe de Deep Research terminado, o un informe compartido.
2. Haz clic en el icono de Citedown.
3. Haz clic en **Descargar** o **Copiar**.

Si el chat tiene varios informes, elige uno de la lista. El que está abierto en pantalla completa sale primero. Si falta uno, desplázate hasta él en el chat para que ChatGPT lo cargue.

| Opción                                | Qué cambia                                         |
| ------------------------------------- | -------------------------------------------------- |
| Enlaces                               | Dentro del texto, o como notas al pie al final     |
| Añadir título, fecha y enlace al chat | Empieza el archivo con esos datos, en formato YAML |

Citedown usa el idioma de tu navegador y recuerda tus opciones.

## Con qué está hecho

La extensión no tiene dependencias: lo que instalas es solo el código de este repositorio.

|                                             |                                                                            |
| ------------------------------------------- | -------------------------------------------------------------------------- |
| Lenguaje                                    | [TypeScript](https://www.typescriptlang.org), en modo estricto             |
| Extensión                                   | Manifest V3, un solo código para Chrome y Firefox                          |
| Compilación, pruebas, tipos, lint y formato | [Bun](https://bun.com) 1.5                                                 |
| Pruebas en navegadores reales               | [Puppeteer](https://pptr.dev), con Chrome y Firefox                        |
| Sitio web                                   | HTML y CSS sin frameworks, en [Cloudflare](https://workers.cloudflare.com) |

Se prueba con informes inventados y con copias disfrazadas de 37 informes reales. [La guía para colaborar](CONTRIBUTING.md) (en inglés) explica cómo, y cómo corregir una traducción sin escribir código.

## Privacidad

Nada sale de tu navegador. Citedown no tiene servidor, estadísticas ni anuncios. Solo tiene acceso a ChatGPT, y solo lee un informe cuando haces clic en su icono. La [política de privacidad](PRIVACY.md) (en inglés) dice para qué necesita cada permiso.

## Licencia

Citedown es software libre, con la [licencia MIT](LICENSE). Puedes usarlo, cambiarlo y compartirlo, también en el trabajo, mientras conserves el aviso de derechos de autor.

Las fuentes tipográficas del sitio, STIX Two Text, Instrument Sans e IBM Plex Mono, tienen su propia [Open Font License](site/static/fonts/OFL.txt). El dibujo del banner se hizo con Codex.

## Quién lo hace

[Joan García](https://joan.engineer), como proyecto independiente. Citedown no está afiliado a OpenAI ni cuenta con su respaldo o patrocinio. ChatGPT y Deep Research se nombran aquí solo para decir con qué funciona.

¿Encontraste un problema? [Abre un issue](https://github.com/sivefunc/citedown/issues) y di qué navegador usas y qué esperabas. Por favor, no pegues informes privados.
