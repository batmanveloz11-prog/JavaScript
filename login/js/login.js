import { auth, registrarAcceso, traducirError } from "./firebase.js";
import {
  signInWithEmailAndPassword,
  signInAnonymously,
  signInWithPopup,
  GoogleAuthProvider,
  GithubAuthProvider,
  FacebookAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const entrar = async (user, tipo, mensaje) => {
  const datos = await registrarAcceso(user, tipo);
  await Swal.fire({
    icon: "success",
    title: mensaje,
    text: `Has entrado ${datos.total} ${datos.total === 1 ? "vez" : "veces"}`,
    timer: 1500,
    showConfirmButton: false
  });
  window.location.href = "inicio.html";
};

const mostrarError = (error) => {
  console.error(error.code, error.message);
  Swal.fire("Error", error.code ? traducirError(error.code) : (error.message || "Error desconocido"), "error");
};

// ---------- Email y contraseña ----------
document.getElementById("btnLogin").addEventListener("click", async () => {
  const email = document.getElementById("Email").value.trim();
  const password = document.getElementById("Password").value;

  if (!email || !password) {
    Swal.fire("Campos vacíos", "Completa correo y contraseña", "warning");
    return;
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await entrar(cred.user, "login", "Bienvenido");
  } catch (error) {
    mostrarError(error);
  }
});

// ---------- Invitado ----------
document.getElementById("btnInvitado").addEventListener("click", async () => {
  try {
    const cred = await signInAnonymously(auth);
    await entrar(cred.user, "invitado", "Bienvenido, invitado");
  } catch (error) {
    mostrarError(error);
  }
});

// ---------- Google ----------
document.getElementById("google").addEventListener("click", async () => {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const cred = await signInWithPopup(auth, provider);
    await entrar(cred.user, "google", "Bienvenido");
  } catch (error) {
    mostrarError(error);
  }
});
// ---------- GitHub ----------
document.getElementById("github").addEventListener("click", async () => {
  try {
    const provider = new GithubAuthProvider();
    provider.addScope("user:email"); // para obtener el correo
    const cred = await signInWithPopup(auth, provider);
    await entrar(cred.user, "github", "Bienvenido");
  } catch (error) {
    mostrarError(error);
  }
});
// ---------- Facebook ----------
document.getElementById("facebook").addEventListener("click", async () => {
  try {
    const provider = new FacebookAuthProvider();
    provider.addScope("email");
    const cred = await signInWithPopup(auth, provider);
    await entrar(cred.user, "facebook", "Bienvenido");
  } catch (error) {
    mostrarError(error);
  }
});

// ---------- Teléfono (SMS) ----------
let verificador = null;

const reiniciarVerificador = () => {
  if (verificador) {
    try { verificador.clear(); } catch (e) {}
    verificador = null;
  }
  // Contenedor nuevo para evitar "already been rendered"
  const viejo = document.getElementById("recaptcha-container");
  const nuevo = document.createElement("div");
  nuevo.id = "recaptcha-container";
  viejo.replaceWith(nuevo);

  verificador = new RecaptchaVerifier(auth, "recaptcha-container", { size: "invisible" });
};

document.getElementById("btnSMS").addEventListener("click", async () => {
  let telefono = document.getElementById("telefono").value.trim().replace(/[\s-]/g, "");

  if (!telefono) {
    Swal.fire("Falta el teléfono", "Escribe tu número de teléfono", "warning");
    return;
  }
  if (!telefono.startsWith("+")) telefono = "+52" + telefono;

  try {
    reiniciarVerificador();

    // 1) Firebase envía el SMS
    const confirmacion = await signInWithPhoneNumber(auth, telefono, verificador);

    // 2) El usuario escribe el código
    const { value: codigo } = await Swal.fire({
      title: "Código de verificación",
      text: `Enviamos un SMS a ${telefono}`,
      input: "text",
      inputAttributes: { maxlength: 6, inputmode: "numeric", autocomplete: "one-time-code" },
      showCancelButton: true,
      confirmButtonText: "Verificar",
      cancelButtonText: "Cancelar",
      inputValidator: (v) => (!v || v.length !== 6 ? "Ingresa los 6 dígitos" : null)
    });
    if (!codigo) return;

    // 3) Firebase valida el código
    const cred = await confirmacion.confirm(codigo);
    await entrar(cred.user, "sms", "Bienvenido");
  } catch (error) {
    mostrarError(error);
    reiniciarVerificador();
  }
});