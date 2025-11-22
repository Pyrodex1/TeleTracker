# 📊 Panel Administrativo - Marketing Attribution Bot

Panel de administración React para el sistema de Marketing Attribution Bot. Interfaz moderna y responsive para gestión de usuarios, estadísticas y broadcast masivo.

## 🎯 Descripción

Este panel administrativo proporciona una interfaz web completa para:
- **Dashboard con estadísticas** en tiempo real
- **Gestión de usuarios** registrados via Telegram
- **Sistema de broadcast** masivo con rate limiting
- **Autenticación segura** con JWT tokens
- **Interfaz responsive** optimizada para desktop y móvil

## 🏗️ Arquitectura del Frontend

### Componentes Principales

#### 1. **App.js** - Componente Raíz
- Manejo del estado de autenticación
- Routing entre Login y Dashboard
- Gestión de tokens JWT
- Interceptores de API

#### 2. **Login.js** - Autenticación
- Formulario de login con validación
- Manejo de errores de autenticación
- Almacenamiento seguro de tokens
- Redirección automática

#### 3. **Dashboard.js** - Panel Principal
- **Pestaña Resumen**: Estadísticas y métricas
- **Pestaña Usuarios**: Lista paginada de usuarios
- **Pestaña Difusión**: Sistema de broadcast masivo
- **Logout**: Cierre de sesión seguro

### Estado y Datos
```javascript
// Estado principal de la aplicación
{
  isAuthenticated: boolean,
  token: string,
  user: { username: string },
  stats: {
    totalUsers: number,
    newUsersToday: number,
    newUsersThisWeek: number,
    totalCodes: number,
    usedCodes: number,
    unusedCodes: number
  },
  users: Array,
  loading: boolean,
  error: string
}
```

## 🚀 Instalación y Desarrollo

### Prerrequisitos
- Node.js 16+
- npm 8+
- Backend API ejecutándose en puerto 3000

### Instalación
```bash
# Desde la carpeta panel/
npm install
```

### Scripts Disponibles

#### Desarrollo
```bash
# Iniciar en modo desarrollo (puerto 3001)
npm start

# Iniciar sin abrir navegador automáticamente
BROWSER=none npm start
```

#### Producción
```bash
# Build para producción
npm run build

# Servir build localmente (testing)
npx serve -s build
```

#### Testing
```bash
# Ejecutar tests
npm test

# Coverage de tests
npm run test -- --coverage
```

#### Análisis
```bash
# Analizar bundle size
npm run build
npx webpack-bundle-analyzer build/static/js/*.js
```

## 🎨 Interfaz de Usuario

### Pantalla de Login
- **Campos**: Usuario y contraseña
- **Validación**: Campos requeridos
- **Feedback**: Mensajes de error claros
- **Seguridad**: No almacena credenciales

### Dashboard Principal

#### 📈 Pestaña Resumen
```
┌─────────────────────────────────────────┐
│  📊 Estadísticas del Sistema            │
├─────────────────────────────────────────┤
│  👥 Total Usuarios: 1,234               │
│  📅 Nuevos Hoy: 45                      │
│  📊 Nuevos Esta Semana: 312             │
│  🎁 Códigos Totales: 1,234              │
│  ✅ Códigos Usados: 567                 │
│  ⏳ Códigos Pendientes: 667             │
└─────────────────────────────────────────┘
```

#### 👥 Pestaña Usuarios
- **Lista paginada** de usuarios registrados
- **Información mostrada**:
  - ID de Telegram
  - Nombre de usuario
  - Nombre completo
  - Fecha de registro
- **Paginación**: 50 usuarios por página
- **Actualización**: Botón de refresh manual

#### 📢 Pestaña Difusión
- **Editor de mensaje** con contador de caracteres
- **Límite**: 4096 caracteres (límite de Telegram)
- **Vista previa** del mensaje
- **Confirmación** antes de envío
- **Feedback**: Estado del broadcast en tiempo real

### Flujo de Autenticación
```
1. Usuario ingresa credenciales
2. Frontend valida campos
3. POST /api/login al backend
4. Backend valida y retorna JWT
5. Frontend almacena token
6. Todas las requests incluyen Authorization header
7. Auto-logout si token expira
```

## 🔧 Configuración

### Variables de Entorno
```env
# .env en carpeta panel/
REACT_APP_API_URL=http://localhost:3000
REACT_APP_VERSION=1.0.0
```

### Configuración de Proxy (desarrollo)
```json
// package.json
{
  "proxy": "http://localhost:3000"
}
```

### Configuración de Build
```json
// package.json
{
  "homepage": ".",
  "scripts": {
    "build": "react-scripts build"
  }
}
```

## 🌐 API Integration

### Endpoints Utilizados

#### Autenticación
```javascript
POST /api/login
{
  username: string,
  password: string
}
```

#### Estadísticas
```javascript
GET /api/stats
Headers: { Authorization: 'Bearer <token>' }
```

#### Usuarios
```javascript
GET /api/users?page=1&limit=50
Headers: { Authorization: 'Bearer <token>' }
```

#### Broadcast
```javascript
POST /api/broadcast
Headers: { Authorization: 'Bearer <token>' }
{
  message: string,
  userIds?: number[] // opcional
}
```

### Manejo de Errores
```javascript
// Interceptor de respuestas
axios.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      // Token expirado - logout automático
      localStorage.removeItem('token');
      window.location.reload();
    }
    return Promise.reject(error);
  }
);
```

## 🎨 Estilos y Diseño

### CSS Modular
- **App.css**: Estilos globales y layout principal
- **Componentes**: Estilos inline para componentes específicos
- **Responsive**: Media queries para móvil y tablet

### Paleta de Colores
```css
:root {
  --primary: #007bff;
  --success: #28a745;
  --warning: #ffc107;
  --danger: #dc3545;
  --light: #f8f9fa;
  --dark: #343a40;
}
```

### Componentes UI
- **Botones**: Estilos consistentes con estados hover/active
- **Formularios**: Validación visual y feedback
- **Tablas**: Responsive con scroll horizontal
- **Modales**: Confirmaciones para acciones críticas

## 📱 Responsive Design

### Breakpoints
```css
/* Mobile */
@media (max-width: 768px) {
  .dashboard-tabs {
    flex-direction: column;
  }
}

/* Tablet */
@media (max-width: 1024px) {
  .users-table {
    font-size: 0.9rem;
  }
}
```

### Optimizaciones Móvil
- **Navegación**: Tabs apiladas verticalmente
- **Tablas**: Scroll horizontal automático
- **Formularios**: Inputs de tamaño táctil
- **Botones**: Área de toque ampliada

## 🔒 Seguridad Frontend

### Medidas Implementadas
- **Token Storage**: localStorage con expiración
- **Auto-logout**: Cuando token expira
- **Input Sanitization**: Prevención XSS
- **HTTPS Only**: En producción
- **CSP Headers**: Content Security Policy

### Validaciones
```javascript
// Validación de mensaje de broadcast
const validateMessage = (message) => {
  if (!message.trim()) return 'Mensaje requerido';
  if (message.length > 4096) return 'Mensaje muy largo';
  return null;
};
```

## 📊 Performance

### Optimizaciones
- **Code Splitting**: Lazy loading de componentes
- **Memoization**: React.memo para componentes pesados
- **Debouncing**: En búsquedas y filtros
- **Compression**: Gzip en build de producción

### Métricas Objetivo
- **First Contentful Paint**: < 1.5s
- **Time to Interactive**: < 3s
- **Bundle Size**: < 500KB gzipped

## 🧪 Testing

### Estructura de Tests
```
src/
├── components/
│   ├── Login.test.js
│   ├── Dashboard.test.js
│   └── __mocks__/
├── utils/
│   └── api.test.js
└── App.test.js
```

### Tipos de Tests
- **Unit Tests**: Componentes individuales
- **Integration Tests**: Flujos completos
- **API Tests**: Mocking de endpoints
- **E2E Tests**: Cypress (opcional)

## 🚀 Despliegue

### Build de Producción
```bash
# Generar build optimizado
npm run build

# Archivos generados en build/
build/
├── static/
│   ├── css/
│   ├── js/
│   └── media/
├── index.html
└── manifest.json
```

### Despliegue con Backend
```bash
# Desde la raíz del proyecto
npm run build

# El backend sirve automáticamente los archivos estáticos
# desde panel/build/ en producción
```

### Variables de Producción
```env
NODE_ENV=production
REACT_APP_API_URL=https://tu-dominio.com
```

## 🐛 Troubleshooting

### Problemas Comunes

#### Panel no carga
```bash
# Verificar dependencias
npm install

# Limpiar cache
npm start -- --reset-cache
```

#### Error de CORS
```javascript
// Verificar proxy en package.json
"proxy": "http://localhost:3000"
```

#### Build falla
```bash
# Verificar memoria disponible
export NODE_OPTIONS="--max-old-space-size=4096"
npm run build
```

#### API no responde
```javascript
// Verificar URL en .env
console.log(process.env.REACT_APP_API_URL);
```

## 📈 Monitoreo

### Métricas Frontend
- **Bundle Size**: Tamaño de archivos JS/CSS
- **Load Time**: Tiempo de carga inicial
- **API Response Time**: Latencia de requests
- **Error Rate**: Errores de JavaScript

### Logging
```javascript
// Error boundary para capturar errores
class ErrorBoundary extends React.Component {
  componentDidCatch(error, errorInfo) {
    console.error('Frontend Error:', error, errorInfo);
    // Enviar a servicio de logging
  }
}
```

## 🔄 Actualizaciones

### Versionado
- **Semantic Versioning**: MAJOR.MINOR.PATCH
- **Changelog**: Documentar cambios importantes
- **Migration Guides**: Para breaking changes

### Proceso de Update
1. Actualizar dependencias: `npm update`
2. Ejecutar tests: `npm test`
3. Build de producción: `npm run build`
4. Deploy y verificación

---

**Panel desarrollado con React 18 y Create React App**

Para más información sobre el sistema completo, consulta el [README principal](../README.md).
