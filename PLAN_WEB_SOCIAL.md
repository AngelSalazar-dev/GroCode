# Plan de reparación de la web social de GrowCode

**Estado:** Propuesto  
**Alcance:** `GroCodeWebsite/`  
**Objetivo:** convertir la web actual en una experiencia social confiable antes de añadir nuevas funcionalidades.

## Diagnóstico

La aplicación tiene una base amplia —autenticación, feed, perfiles, mentores, colaboración, chat, notificaciones y búsqueda—, pero la experiencia se percibe rota porque varios flujos críticos no tienen estados de error visibles, actualización inmediata, consistencia entre desktop y móvil o rutas claramente protegidas.

Los problemas principales a atender son:

- Navegación y protección de rutas no uniformes.
- Feed con interacciones que dependen de Server Actions sin feedback suficiente.
- Errores silenciosos en chat.
- Diseño desktop-first en pantallas pequeñas.
- Enlaces y destinos que deben verificarse de extremo a extremo.
- Falta de una validación funcional repetible para los flujos sociales.

## Prioridades

### P0 — Hacer usable el producto principal

1. **Autenticación y navegación**
   - Verificar login, registro, logout y recuperación de contraseña.
   - Uniformar redirecciones de usuarios autenticados y no autenticados.
   - Revisar navbar, perfil, notificaciones y enlaces de navegación.
   - Confirmar que cada ruta protegida exige sesión y que las rutas públicas funcionan sin sesión.

2. **Feed social**
   - Verificar carga inicial, estado vacío y filtros por canal.
   - Corregir publicación de posts y conservar el canal seleccionado.
   - Corregir likes, bookmarks y comentarios.
   - Corregir edición y eliminación con autorización por propietario.
   - Añadir estados de carga, éxito y error visibles.
   - Revalidar o actualizar el estado local después de cada interacción para evitar que la interfaz parezca no responder.

3. **Responsive**
   - Revisar navbar en móvil.
   - Evitar que el feed dependa de barras laterales ocultas sin alternativa móvil.
   - Ajustar formularios, tarjetas, modales y acciones para pantallas estrechas.
   - Garantizar que botones y campos tengan tamaños táctiles adecuados.

### P1 — Hacer confiable la comunicación

4. **Chat**
   - Mostrar errores de carga y envío al usuario.
   - Validar membresía del canal antes de leer o enviar mensajes.
   - Mantener la conversación seleccionada después de enviar.
   - Actualizar el preview del último mensaje en la lista.
   - Añadir estados vacíos, loading y retry.
   - Dejar tiempo real fuera de esta fase; primero estabilizar el flujo síncrono.

5. **Perfiles, mentores y colaboración**
   - Verificar que los CTAs lleven a una acción real.
   - Confirmar follow/unfollow y solicitudes de mentoría.
   - Revisar creación y aceptación de colaboraciones.
   - Corregir estados vacíos y errores de permisos.

6. **Notificaciones y búsqueda**
   - Verificar enlaces profundos desde cada notificación.
   - Mostrar estado leído/no leído correctamente.
   - Revisar búsqueda, resultados vacíos y navegación al perfil.

### P2 — Validación y operación

7. **Pruebas funcionales**
   - Crear una matriz de rutas públicas y protegidas.
   - Probar el flujo: registro → login → primer post → like → comentario → perfil → chat.
   - Probar permisos: usuario anónimo, propietario y usuario ajeno.
   - Probar desktop y viewport móvil.

8. **Calidad técnica**
   - Ejecutar `npm run typecheck`.
   - Ejecutar lint enfocado de código productivo.
   - Ejecutar `npm run build`.
   - Revisar warnings de workspace root y la migración de `middleware` a `proxy` como trabajo separado.

9. **Producción**
   - Desplegar solo después de pasar la matriz funcional.
   - Verificar homepage, login, feed, APIs principales y rutas protegidas.
   - Registrar regresiones y decisiones nuevas en `docs/decisions/PDR-HISTORY.md`.

## Fuera de alcance

- Chat en tiempo real.
- Subida de imágenes y archivos.
- Notificaciones push.
- Rediseño total de la identidad visual.
- Reescritura de la aplicación móvil.
- Migración de Prisma o cambio de proveedor de infraestructura.

## Criterios de aceptación

- Un usuario nuevo puede registrarse e iniciar sesión sin quedar en una pantalla rota.
- Un usuario autenticado puede publicar, filtrar, dar like, comentar, editar y eliminar su propio post.
- Las acciones fallidas muestran un mensaje entendible y no dejan la interfaz en estado de carga permanente.
- El usuario puede navegar y usar feed, perfiles y chat en desktop y móvil.
- Un usuario no puede leer o modificar recursos ajenos sin autorización.
- Las rutas y APIs críticas pasan typecheck, lint enfocado, build y smoke tests.
