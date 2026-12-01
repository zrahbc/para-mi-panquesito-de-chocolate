
/* =====================================
   THE CORRUPTED WEBSITE
   ROOM 01 — THE MIRROR
===================================== */

const dialogue = document.getElementById("dialogue");
const mirror = document.getElementById("mirror");
const room = document.getElementById("room");

let lives = 3;
let mirrorVisits = 0;
let discoveredObjects = [];

const messages = {
  mirror: [
    "El espejo está cubierto de polvo.",
    "Espera... tu reflejo no está mirando hacia ti.",
    "Hay alguien detrás de tu reflejo.",
    "NO DEBERÍAS HABER MIRADO."
  ],

  television: [
    "La televisión está encendida.",
    "Solo muestra interferencias.",
    "Entre el ruido puedes distinguir una cara.",
    "La señal parece estar observándote."
  ],

  bed: [
    "La cama está desordenada.",
    "Hay algo debajo de las sábanas.",
    "Encuentras un pequeño papel.",
    "En él está escrito: 428."
  ],

  cabinet: [
    "El cajón está cerrado.",
    "Escuchas algo moverse en su interior.",
    "El cajón se abre lentamente.",
    "Dentro hay una fotografía antigua."
  ]
};

function showMessage(message) {
  dialogue.innerHTML = message;
}

function examine(object) {

  if (!messages[object]) return;

  if (!discoveredObjects.includes(object)) {
    discoveredObjects.push(object);
  }

  if (object === "mirror") {
    mirrorVisits++;

    if (mirrorVisits >= 3) {
      showMessage(messages.mirror[3]);
      mirror.classList.add("glitch");
      triggerScare();
      return;
    }

    showMessage(messages.mirror[mirrorVisits - 1]);
    return;
  }

  const index = Math.min(
    discoveredObjects.filter(item => item === object).length - 1,
    messages[object].length - 1
  );

  showMessage(messages[object][index]);
}

function triggerScare() {

  room.classList.add("glitch");

  showMessage(
    "¡¡¡NO MIRES!!!"
  );

  setTimeout(() => {
    room.classList.remove("glitch");
  }, 900);

}

function loseLife() {

  lives--;

  showMessage(
    "HAS PERDIDO UNA VIDA. VIDAS RESTANTES: " + lives
  );

  if (lives <= 0) {
    setTimeout(() => {
      location.reload();
    }, 2000);
  }

}

console.log("THE CORRUPTED WEBSITE — SYSTEM ONLINE");

