========================================================================
   PRESTAMOSPRO PORTABLE - SISTEMA DE CONTROL DE PRÉSTAMOS Y COBRANZA
========================================================================

¡Bienvenido a PrestamosPro Portable!

Esta aplicación es 100% PORTABLE, CLIENT-SIDE y OFFLINE. Funciona en cualquier
computador, tablet o teléfono móvil simplemente abriendo el archivo "index.html".

------------------------------------------------------------------------
INSTRUCCIONES DE USO RÁPIDO
------------------------------------------------------------------------

1. CÓMO EJECUTAR LA APLICACIÓN:
   - Descomprime esta carpeta en cualquier ubicación (Computador, USB, etc.).
   - Haz doble clic sobre el archivo "index.html".
   - Se abrirá inmediatamente en tu navegador web predeterminado.
   - ¡No requiere conexión a Internet, ni terminal, ni instalación de programas!

2. DÓNDE SE GUARDAN MIS DATOS:
   - Todos los datos (clientes, préstamos, estado de cuotas y abonos) se guardan
     automáticamente en la memoria de tu navegador (localStorage).
   - Nada se envía a servidores externos. Tu información es 100% privada.

3. COPIAS DE SEGURIDAD Y RESPALDOS:
   - Puedes hacer clic en el botón de Respaldo (💾) en la barra superior.
   - Presiona "Descargar Respaldo JSON" para guardar una copia de todos tus préstamos.
   - Para llevar tus datos a otro computador, usa el botón "Restaurar Copia de Seguridad"
     y selecciona tu archivo JSON guardado.

4. COBRANZA POR WHATSAPP Y COMPROBANTES:
   - Al hacer clic en un cliente, puedes ver su tabla de amortización completa.
   - Presiona el botón de WhatsApp (💬) para enviar un recordatorio formal.
   - Presiona el botón de Impresión (📄) para generar un ticket / recibo de pago oficial.

5. ASISTENTE CON INTELIGENCIA ARTIFICIAL GEMINI (OPCIONAL):
   - Si deseas usar el asistente de IA, ingresa a Ajustes (⚙️) y escribe tu API Key de Gemini.
   - La llamada se realiza directamente desde tu navegador con fetch(), manteniendo la portabilidad.

------------------------------------------------------------------------
ESTRUCTURA DEL PROYECTO
------------------------------------------------------------------------

Proyecto/
│
├── index.html       --> Punto de entrada principal (Haz doble clic aquí)
├── css/
│   └── style.css    --> Estilos visuales adaptables y modo oscuro
├── js/
│   ├── config.js    --> Configuración inicial y clave de API Gemini
│   ├── storage.js   --> Motor de almacenamiento local en localStorage
│   ├── funciones.js --> Cálculos financieros, amortización, PDF y WhatsApp
│   └── app.js       --> Controlador principal de interfaz y eventos
├── assets/
│   ├── img/         --> Imágenes
│   ├── icons/       --> Iconos
│   └── fonts/       --> Fuentes
└── README.txt       --> Manual de instrucciones

------------------------------------------------------------------------
SOPORTE Y CARACTERÍSTICAS
------------------------------------------------------------------------
- Sistemas de Amortización: Francés (Cuota Fija), Alemán (Abono Constante), Americano.
- Frecuencias de Pago: Diario, Semanal, Quincenal, Mensual.
- Generación de Reportes en PDF e Impresión de Recibos.
- Exportación a Excel (CSV).
- Modo Claro y Oscuro.
- PIN de Seguridad para acciones sensibles (PIN por defecto: 1234).
========================================================================
