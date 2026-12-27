[![Citedown. Conserva las fuentes. Informes de Deep Research de ChatGPT en Markdown, con cada cita enlazada.](docs/banner.png)](https://citedown.joan.engineer/es/)

# Citedown

[Sitio web](https://citedown.joan.engineer/es/) · [English](README.md) · Español · [中文](README.zh-CN.md)

Guarda los informes de Deep Research de ChatGPT en Markdown, con cada cita enlazada a su fuente. Para Chrome y Firefox.

![La ventana de Citedown junto al archivo Markdown que guarda](store/screenshot-1.png)

- **Al instante.** Lee el informe que ChatGPT ya cargó en la página, en vez de abrir las citas una por una.
- **Enlaces exactos.** Cada cita conserva todas sus fuentes, como enlaces en el texto o como notas al pie. Si falta una fuente, te avisa en vez de adivinar.
- **Markdown limpio.** Las tablas, el código y las fórmulas funcionan en Obsidian, GitHub, Typora y casi cualquier editor.
- **Privado.** Nada sale de tu navegador. Solo tiene acceso a ChatGPT.
- **51 idiomas.** Usa el idioma de tu navegador.

## Por qué

ChatGPT puede exportar un informe a Markdown, pero deja los enlaces atrás. Un informe viene en dos partes: el texto, donde cada cita es solo un código como `citeturn1search0`, y una lista aparte que dice a qué corresponde cada código. «Exportar a Markdown» y «Copiar contenido» guardan solo el texto. En un informe real, eso son 71 códigos y ninguno de sus 112 enlaces.

Citedown recupera la lista. [Míralo funcionar](https://citedown.joan.engineer/es/), con la ventana real dentro de la página.

## Cómo se usa

1. Abre un chat de ChatGPT que tenga un informe de Deep Research terminado, o un informe compartido.
2. Haz clic en el icono de Citedown.
3. Haz clic en **Descargar** o **Copiar**.

Si el chat tiene varios informes, elige uno de la lista. El que está abierto en pantalla completa sale primero. Si falta uno, desplázate hasta él en el chat para que ChatGPT lo cargue.

| Opción                                | Qué hace                                                                   |
| ------------------------------------- | -------------------------------------------------------------------------- |
| Enlaces: En el texto                  | `Los viajes subieron ([1](https://example.com), [2](https://example.org))` |
| Enlaces: Notas al pie                 | `Los viajes subieron[^1][^2]`, con la lista de fuentes al final            |
| Añadir título, fecha y enlace al chat | Empieza el archivo con esos datos en formato YAML                          |

## Cómo se instala

Mientras no esté en las tiendas, descarga el zip de tu navegador desde la última [ejecución de CI](https://github.com/sivefunc/citedown/actions/workflows/ci.yml), o [compílalo](README.md#develop).

- **Chrome, Edge, Brave:** descomprímelo, abre `chrome://extensions`, activa el **Modo de desarrollador** y elige **Cargar descomprimida**.
- **Firefox, Zen:** abre `about:debugging#/runtime/this-firefox`, elige **Cargar complemento temporal** y selecciona el zip. Dura hasta que cierres el navegador.

Necesita Chrome 123 o Firefox 142, o una versión más nueva.

## Colaborar

Las instrucciones para desarrollar están en el [README en inglés](README.md#develop). Para corregir una traducción basta con editar su archivo en `locales/`, sin tocar código.

ChatGPT no documenta los datos que lee Citedown, así que pueden cambiar sin aviso. Si pasa, la ventana dice que no puede leer el informe.

## Licencia

[MIT](LICENSE). Citedown es un proyecto independiente. No está afiliado a OpenAI ni cuenta con su respaldo o patrocinio. [Política de privacidad](PRIVACY.md) (en inglés).
