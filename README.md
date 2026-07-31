# Landing page · Psiconutrición

Landing page de una sola vista para una consulta de psiconutrición, construida con
HTML, CSS y JavaScript puros. Sin dependencias, sin build: se abre `index.html` y funciona.

```
psico/
├── index.html
├── assets/
│   ├── css/styles.css
│   ├── js/main.js
│   └── img/            ← aquí van las fotografías
└── README.md
```

## Cómo verla

Abre `index.html` en el navegador, o levanta un servidor local:

```bash
python3 -m http.server 8000
# → http://localhost:8000
```

## Qué incluye

| Sección | Contenido |
|---|---|
| Hero | Titular, propuesta de valor, doble CTA y señales de confianza |
| Cinta | Palabras clave en movimiento |
| ¿Te suena familiar? | Seis dolores del público objetivo |
| ¿Qué es la psiconutrición? | Explicación, tres pilares y diagrama nutrición + psicología |
| Proceso | Los cuatro momentos del acompañamiento |
| Beneficios | Resultados esperados + testimonio destacado |
| **Planes** | Mensual **$1,600 MXN** · 3 meses **$3,499 MXN** (ahorro de $1,301) |
| Testimonios | Tres reseñas breves |
| Sobre mí | Biografía y credenciales |
| Preguntas | Acordeón con seis dudas frecuentes |
| Contacto | Formulario que abre WhatsApp con el mensaje ya escrito |

## Personalización

Todo lo que hay que cambiar antes de publicar:

1. **Nombre y marca.** El sitio usa el nombre de ejemplo **Mariana Cordero**.
   Reemplázalo en `index.html` (`<title>`, metadatos, header, sección «Sobre mí» y footer).

2. **Número de WhatsApp.** Está en dos lugares:
   - `assets/js/main.js`, primera constante: `var WHATSAPP = '525500000000';`
   - `index.html`, en el botón flotante y en la lista de contacto (`https://wa.me/...`).

   Formato: sólo dígitos, con lada de país. Ejemplo para CDMX: `525512345678`.

3. **Correo, Instagram, dominio y cédula profesional.** Búscalos en `index.html`:
   `hola@tudominio.mx`, `@marianacordero.nutri`, `www.tudominio.mx`, `12345678`.

4. **Fotografías.** Coloca en `assets/img/`:
   - `retrato.jpg` — retrato vertical del hero (recomendado 900×1200 px)
   - `sobre-mi.jpg` — foto de la sección «Sobre mí» (800×1000 px)
   - `og-image.jpg` — imagen para redes sociales (1200×630 px)

   Mientras no existan, los marcos muestran un degradado con la leyenda
   «Coloca aquí la fotografía» — la maqueta no se rompe.

5. **Textos y testimonios.** Los testimonios son de ejemplo: sustitúyelos por
   reseñas reales con autorización de las pacientes.

6. **Aviso de privacidad y términos.** Los enlaces del footer apuntan a `#`.

### Paleta y tipografías

Los colores viven como variables CSS al inicio de `assets/css/styles.css`
(bloque `:root`). Cambiar `--terracota` reajusta acentos, botones y detalles
en todo el sitio.

| Token | Valor | Uso |
|---|---|---|
| `--crema` | `#FBF7F3` | Fondo principal |
| `--arena` | `#F4EAE2` | Fondo de secciones alternas |
| `--rosa` | `#EBD5CC` | Detalles y estados suaves |
| `--terracota` | `#C08272` | Acento, botones, caligrafía |
| `--salvia` | `#9BAB96` | Contrapunto verde |
| `--tinta` | `#3A322F` | Texto y footer |

Tipografías (Google Fonts): **Cormorant Garamond** para títulos,
**Jost** para texto y **Parisienne** para los remates caligráficos.

## Notas técnicas

- Diseño responsivo con un solo breakpoint mayor (860 px) para el menú móvil.
- Animaciones de entrada con `IntersectionObserver`; sin JavaScript la página
  se muestra completa y se respeta `prefers-reduced-motion`.
- Accesibilidad: enlace de salto al contenido, foco visible, menú con
  `aria-expanded`, textos alternativos y jerarquía correcta de encabezados.
- SEO: metadatos Open Graph, `canonical` y datos estructurados JSON-LD con los
  dos precios.
- El formulario no necesita backend: arma el mensaje y abre WhatsApp Web o la
  app. Si más adelante se quiere guardar los datos, se puede conectar a
  Formspree, Getform o una función serverless sin tocar el maquetado.
