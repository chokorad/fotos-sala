# Deploy

GitHub Pages serves the root of the main branch. No build step is required. The clip editor uses the existing Firestore fields and size limit. The repository rules template already accepts GIF data URLs.

Keep the service worker cache name and the visible version in index.html in sync. After deployment, reopen the phone app online and check the footer. Reopen the slideshow on the iPad to load the latest version.

## Activar el PIN familiar

1. Desde `pin-worker/`, iniciar sesión con `npx wrangler login`.
2. Crear el Worker con `npx wrangler deploy`. El endpoint devuelve un error de configuración hasta cargar los secretos.
3. Ejecutar `npx wrangler secret put FAMILY_CODE` y pegar el código existente de `CODIGO_FAMILIAR.txt` en el diálogo privado. Ejecutar `npx wrangler secret put FAMILY_PIN` y escribir el PIN acordado.
4. Configurar `pinEndpoint` en `config.js` con la URL HTTPS del Worker más `/pin` y publicar GitHub Pages. Dejar el valor vacío hasta que el Worker esté listo.
5. Abrir la página en un perfil nuevo, verificar que un PIN incorrecto se rechaza y que el PIN correcto abre la galería existente. Recargar para verificar que el acceso se recuerda.

El Worker admite cinco intentos incorrectos en una ventana móvil de una hora para toda la familia. Los dispositivos ya vinculados y los enlaces completos siguen abriendo el álbum directamente. La colección y las reglas de Firestore se conservan.
