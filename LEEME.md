# Arte Creativo — Plataforma Web Modular + Panel `/admin`

Arquitectura profesional organizada por capas, optimizada en **WebP** para datos móviles en Bolivia, con **Catálogo Corporativo PDF** y **Panel de Administración Privado (`/admin`)**.

---

## 1. Accesos Rápidos

- **Prender para todo el mundo (Internet HTTPS):** doble clic en `PRENDER_WEB_PUBLICA.bat`
- **Prender solo en tu PC / Wi-Fi:** doble clic en `PRENDER_WEB_LOCAL.bat`
- **Página pública:** `http://localhost:8080`
- **Catálogo Corporativo A4 / PDF:** `http://localhost:8080/catalogo`
- **Panel Administrador (con clave):** `http://localhost:8080/admin`
  - **Contraseña inicial:** `ArteCreativo2026` *(puedes cambiarla dentro del panel en la pestaña "Contraseña")*.

---

## 2. Qué puedes hacer desde `/admin` (sin tocar código)

1. **Cotizaciones recibidas:** ver medidas, `m²`, notas del cliente y **abrir en grande la foto del local o boceto** que el cliente adjuntó desde su celular; marcar como atendida o eliminar.
2. **Portafolio de Trabajos:** subir nuevos proyectos desde tu celular o PC (se comprimen solos a `.webp` ligero y **regeneran automáticamente el Catálogo PDF**), editar textos o quitar proyectos antiguos.
3. **Empresa, Google Maps y Chatbot IA:** actualizar tu número de WhatsApp, horarios, dirección escrita, pegar el enlace de **"Cómo llegar en Google Maps"**, editar la lista de marcas atendidas y **activar tu Chatbot de IA** apenas lo tengas listo.
4. **Contraseña:** cambiar tu clave privada de acceso cuando quieras.

---

## 3. Estructura de Carpetas

```text
arte-creativo/
├── PRENDER_WEB_PUBLICA.bat        # Doble clic: publica tu web a internet
├── PRENDER_WEB_LOCAL.bat          # Doble clic: abre tu web localmente
├── package.json                   # Scripts Node.js (npm start / npm run public)
├── LEEME.md                       # Guía general del proyecto
├── data/                          # Datos del negocio y almacenamiento local
│   ├── company.json               # Empresa, clientes, Google Maps, redes y Chatbot IA
│   ├── portfolio.json             # Proyectos del portafolio (con imágenes WebP + respaldo JPG)
│   ├── services-materials.json    # Servicios, materiales y opciones del cotizador
│   └── storage/                   # Cotizaciones, sesión cifrada y fotos subidas por clientes
├── public/                        # Frontend público, catálogo A4 y panel /admin
│   ├── index.html                 # Página principal
│   ├── catalogo/index.html        # Dossier corporativo A4 imprimible/PDF
│   ├── admin/                     # Interfaz del Panel Administrador
│   ├── css/                       # Estilos modulares
│   ├── js/                        # Módulos ES (incluye chatbot-hook.js y compresor WebP)
│   └── assets/                    # Imágenes WebP, respaldos JPG y PDF descargable (/docs)
├── src/                           # Servidor HTTP, API REST, seguridad y repositorios BD
└── scripts/                       # Publicador Cloudflare Tunnel
```
