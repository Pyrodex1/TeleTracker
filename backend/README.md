# Sistema de Marketing Attribution con Bot de Telegram

## 📋 Descripción del Proyecto

Este es un sistema completo de atribución de marketing digital que combina un bot de Telegram para captura de leads, integración con Meta Conversions API (Facebook), y un panel administrativo para gestión y difusión masiva de mensajes.

### 🎯 Propósito Principal

Cerrar la brecha entre la inversión publicitaria y el dato real mediante un sistema Servidor-a-Servidor (S2S) que garantiza que cada usuario que interactúa con nuestra publicidad sea atribuido correctamente a la campaña que lo atrajo.

## 🏗️ Arquitectura del Sistema

### 1. **Bot de Telegram** (El Frente)
- Captura información sensible del usuario (teléfono)
- Valida identidad mediante botón nativo de Telegram
- Asigna códigos de bono automáticamente

### 2. **Backend Node.js** (El Cerebro)
- Procesa y hashea datos para privacidad
- Integra con Meta Conversions API
- Gestiona base de datos SQLite
- API REST para panel administrativo

### 3. **Panel React** (La Administración)
- Interfaz para equipo de Marketing
- Estadísticas en tiempo real
- Difusión masiva con rate limiting
- Gestión de usuarios

## 🚀 Instalación y Configuración

### Prerrequisitos

- Node.js 16+ instalado
- Cuenta de Telegram Bot (BotFather)
- Meta Business Account con Conversions API
- Puerto 3000 disponible

### 1. Instalación de Dependencias

```bash
# Instalar dependencias del backend
npm install

# Instalar dependencias del panel React
cd panel
npm install
cd ..
```

### 2. Configuración del Archivo .env

Copia el archivo `.env` y completa las siguientes variables:

```env
# Telegram Bot Configuration
TELEGRAM_BOT_TOKEN=tu_token_de_telegram_bot

# Meta (Facebook) Conversions API Configuration
META_ACCESS_TOKEN=tu_access_token_de_meta
META_PIXEL_ID=tu_pixel_id
META_TEST_EVENT_CODE=tu_codigo_de_test (opcional)

# Admin Panel Authentication
ADMIN_USER=admin
ADMIN_PASS=tu_contraseña_segura

# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DB_PATH=./data/database.sqlite

# Rate Limiting Configuration (milliseconds between messages)
MESSAGE_DELAY=500
```

### 3. Obtener Credenciales

#### Telegram Bot Token:
1. Habla con [@BotFather](https://t.me/BotFather) en Telegram
2. Ejecuta `/newbot` y sigue las instrucciones
3. Copia el token proporcionado

#### Meta Conversions API:
1. Ve a [Meta Business](https://business.facebook.com)
2. Selecciona tu cuenta publicitaria
3. Ve a "Configuración" → "Conversions API"
4. Genera un token de acceso
5. Copia tu Pixel ID

### 4. Configuración del Bot de Telegram

Una vez que tengas tu bot creado:

1. Configura los comandos del bot enviando esto a BotFather:
```
/setcommands

start - Iniciar el bot y registrarse
help - Mostrar ayuda
status - Ver estado actual
```

2. Habilita el acceso a mensajes (opcional):
```
/setprivacy
Disable
```

## 🎮 Ejecución

### Modo Desarrollo

```bash
# Ejecutar solo el backend
npm run dev

# En otra terminal, ejecutar el panel React
npm run panel
```

### Modo Producción

```bash
# Ejecutar todo el sistema
npm start
```

El sistema estará disponible en:
- **Backend API**: http://localhost:3000
- **Panel Admin**: http://localhost:3000 (producción) o http://localhost:3001 (desarrollo)
- **Bot de Telegram**: Busca tu bot en Telegram

## 📊 Uso del Sistema

### Para Usuarios (Telegram)

1. **Iniciar**: Envía `/start` al bot
2. **Registrarse**: Presiona "📱 Compartir mi teléfono"
3. **Recibir Bono**: Automáticamente recibirás tu código
4. **Estado**: Usa `/status` para ver tu información

### Para Administradores (Panel Web)

1. **Acceder**: Ve a http://localhost:3000
2. **Login**: Usa las credenciales configuradas en `.env`
3. **Estadísticas**: Ve el resumen en la pestaña "Resumen"
4. **Usuarios**: Consulta la lista en "Usuarios"
5. **Difusión**: Envía mensajes masivos en "Difusión"

## 🔧 Estructura del Proyecto

```
DemoTecnica/
├── src/                     # Backend Node.js
│   ├── index.js            # Punto de entrada principal
│   ├── bot.js              # Lógica del bot de Telegram
│   ├── server.js           # Servidor Express
│   ├── db.js               # Conexión y modelos de base de datos
│   ├── security.js         # Funciones de seguridad y hash
│   ├── metaService.js      # Integración con Meta CAPI
│   └── bonus.js            # Sistema de códigos de bono
├── panel/                   # Panel administrativo React
│   ├── src/
│   │   ├── components/
│   │   │   ├── Login.js    # Componente de login
│   │   │   └── Dashboard.js # Panel principal
│   │   ├── App.js          # Componente principal
│   │   └── App.css         # Estilos
│   └── package.json
├── data/                    # Base de datos SQLite
├── config/                  # Archivos de configuración
├── .env                     # Variables de entorno
├── package.json            # Dependencias del backend
└── README.md               # Este archivo
```

## 🛡️ Seguridad y Privacidad

### Protección de Datos
- **Hashing SHA256**: Todos los números de teléfono se hashean inmediatamente
- **No almacenamiento en texto plano**: Los datos sensibles nunca se guardan sin encriptar
- **Cumplimiento Meta**: Los datos se envían hasheados según estándares de Meta

### Autenticación
- **Token-based**: Sistema de tokens para el panel administrativo
- **Rate Limiting**: Protección contra spam en difusión masiva
- **Validación**: Verificación de entrada en todos los endpoints

## 📈 Monitoreo y Logs

### Logs del Sistema
El sistema genera logs detallados para:
- Registro de nuevos usuarios
- Eventos enviados a Meta CAPI
- Errores y excepciones
- Difusión de mensajes

### Métricas Disponibles
- Total de usuarios registrados
- Nuevos usuarios por día/semana
- Códigos de bono generados y utilizados
- Tasa de conversión

## 🚨 Solución de Problemas

### Bot no responde
1. Verifica que `TELEGRAM_BOT_TOKEN` sea correcto
2. Asegúrate de que el bot esté iniciado (`npm start`)
3. Revisa los logs para errores

### Meta CAPI no funciona
1. Verifica `META_ACCESS_TOKEN` y `META_PIXEL_ID`
2. Usa `META_TEST_EVENT_CODE` para testing
3. Revisa el "Event Manager" en Meta Business

### Panel no carga
1. Verifica que el puerto 3000 esté disponible
2. Comprueba las credenciales `ADMIN_USER` y `ADMIN_PASS`
3. Revisa la consola del navegador para errores

### Base de datos
1. Verifica que la carpeta `data/` exista
2. Comprueba permisos de escritura
3. La base de datos se crea automáticamente

## 🔄 Actualizaciones y Mantenimiento

### Backup de Base de Datos
```bash
# Crear backup
cp data/database.sqlite data/backup_$(date +%Y%m%d).sqlite
```

### Actualizar Dependencias
```bash
# Backend
npm update

# Panel
cd panel && npm update
```

### Logs de Producción
Se recomienda usar un gestor de procesos como PM2:
```bash
npm install -g pm2
pm2 start src/index.js --name "marketing-bot"
pm2 logs marketing-bot
```

## 📞 Soporte

Para soporte técnico o preguntas sobre el sistema:

1. **Logs**: Revisa siempre los logs primero
2. **Documentación**: Consulta este README
3. **Configuración**: Verifica el archivo `.env`

## 🎯 Roadmap Futuro

- [ ] Dashboard con gráficos avanzados
- [ ] Integración con más plataformas publicitarias
- [ ] Sistema de A/B testing para mensajes
- [ ] API webhooks para integraciones externas
- [ ] Soporte para múltiples idiomas

---

**Versión**: 1.0.0  
**Última actualización**: Noviembre 2024  
**Licencia**: Propietaria

¡El sistema está listo para convertir tu inversión publicitaria en jugadores rastreables! 🎰🚀
