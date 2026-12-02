import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onIdTokenChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCInE4wA8hcbYk8jZUPNTR09LLdPoK5V4g",
  authDomain: "login-59150.firebaseapp.com",
  projectId: "login-59150",
  storageBucket: "login-59150.firebasestorage.app",
  messagingSenderId: "302299593242",
  appId: "1:302299593242:web:c6571d9ba00c238dccefa3"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Texto para identificar al usuario: correo, teléfono o invitado
// Datos del proveedor con el que se inició sesión (google.com, github.com, phone, etc.)
const datosProveedor = (user) =>
  user.providerData.find((p) => p.providerId === "github.com") ||
  user.providerData.find((p) => p.providerId === "facebook.com") ||
  user.providerData.find((p) => p.providerId === "google.com") ||
  user.providerData[0] ||
  null;

// Correo (o teléfono, o nombre) que se muestra en pantalla
export const etiquetaUsuario = (user) => {
  if (user.isAnonymous) return "Invitado";
  const p = datosProveedor(user);
  return user.email || (p && p.email) || user.phoneNumber || (p && p.displayName) || "Usuario";
};

// Texto que indica con qué cuenta entró
export const proveedorUsuario = (user) => {
  if (user.isAnonymous) return "Cuenta de invitado";
  const p = datosProveedor(user);
  if (!p) return "";
  const nombres = {
    "github.com": "Cuenta de GitHub",
    "google.com": "Cuenta de Google",
    "phone": "Cuenta de teléfono",
    "password": "Correo y contraseña",
    "facebook.com": "Cuenta de Facebook"
  };
  return nombres[p.providerId] || p.providerId;
};

export const guardarToken = async (user) => {
  const r = await user.getIdTokenResult();
  localStorage.setItem("token", r.token);
  localStorage.setItem("refreshToken", user.refreshToken);
  localStorage.setItem("tokenExpira", r.expirationTime);
  localStorage.setItem("uid", user.uid);
  localStorage.setItem("email", etiquetaUsuario(user));
  if (user.phoneNumber) localStorage.setItem("telefono", user.phoneNumber);
};

export const registrarAcceso = async (user, tipo) => {
  await guardarToken(user);

  const clave = `accesos_${user.uid}`;
  const datos = JSON.parse(localStorage.getItem(clave)) || {
    email: etiquetaUsuario(user),
    total: 0,
    primerAcceso: new Date().toLocaleString("es-MX"),
    historial: []
  };

  const ahora = new Date().toLocaleString("es-MX");
  datos.total += 1;
  datos.ultimoAcceso = ahora;
  datos.historial.push({ tipo, fecha: ahora });
  datos.historial = datos.historial.slice(-20);

  localStorage.setItem(clave, JSON.stringify(datos));
  return datos;
};

export const limpiarSesion = () => {
  ["token", "refreshToken", "tokenExpira", "uid", "email", "telefono"].forEach((k) =>
    localStorage.removeItem(k)
  );
};

onIdTokenChanged(auth, async (user) => {
  if (user) await guardarToken(user);
});

export const traducirError = (code) => {
  const errores = {
    "auth/email-already-in-use": "Ese correo ya está registrado.",
    "auth/invalid-email": "El correo no es válido.",
    "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
    "auth/invalid-credential": "Correo o contraseña incorrectos.",
    "auth/user-not-found": "No existe una cuenta con ese correo.",
    "auth/wrong-password": "Contraseña incorrecta.",
    "auth/too-many-requests": "Demasiados intentos. Intenta más tarde.",
    "auth/network-request-failed": "Error de conexión.",
    "auth/configuration-not-found": "Authentication no está habilitado en Firebase.",
    "auth/operation-not-allowed": "Este método no está habilitado en Firebase.",
    "auth/popup-closed-by-user": "Cerraste la ventana de Google.",
    "auth/popup-blocked": "El navegador bloqueó la ventana emergente.",
    "auth/unauthorized-domain": "Dominio no autorizado en Firebase (agrega 127.0.0.1).",
    "auth/invalid-phone-number": "Número no válido. Usa +52 y 10 dígitos.",
    "auth/missing-phone-number": "Escribe tu número de teléfono.",
    "auth/invalid-verification-code": "El código es incorrecto.",
    "auth/code-expired": "El código expiró, solicita uno nuevo.",
    "auth/quota-exceeded": "Se agotó el límite de SMS. Intenta más tarde.",
    "auth/captcha-check-failed": "Falló la verificación reCAPTCHA.",
    "auth/billing-not-enabled": "Firebase requiere el plan Blaze para enviar SMS reales. Usa un número de prueba.",
    "auth/operation-not-allowed": "Método o región no habilitados en Firebase (revisa Teléfono y la política de regiones de SMS).",
    "auth/account-exists-with-different-credential": "Ya existe una cuenta con ese correo usando otro método (por ejemplo Google). Entra con ese método.",
  };
  return errores[code] || "Ocurrió un error: " + code;
};