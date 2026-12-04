const platno = document.getElementById("platno");
const ctx = platno?.getContext("2d");

function narisiZnak(barva) {
  document.querySelector("#svg path").setAttribute("fill", barva);
  if (!ctx) return;
  ctx.clearRect(0, 0, platno.width, platno.height);
  ctx.beginPath();
  ctx.moveTo(110, 356);

  // Vsaka krivulja ima dve kontrolni točki in eno končno točko.
  ctx.bezierCurveTo(68, 354, 39, 341, 22, 317);
  ctx.bezierCurveTo(-25, 258, 2, 157, 116, 32);
  ctx.bezierCurveTo(126, 21, 139, 6, 145, 0);
  ctx.bezierCurveTo(105, 65, 93, 125, 116, 160);
  ctx.bezierCurveTo(141, 205, 194, 218, 269, 200);
  ctx.bezierCurveTo(331, 184, 741, 75, 1000, 6);
  ctx.bezierCurveTo(794, 94, 526, 208, 296, 307);
  ctx.bezierCurveTo(225, 337, 168, 358, 110, 356);

  ctx.closePath();
  ctx.fillStyle = barva;
  ctx.fill();
}

const paleta = document.getElementById("paleta");
const rgb = document.getElementById("rgb");
const poMeri = paleta.querySelector('[value="po-meri"]');

function osveziBarvo() {
  const izbira = paleta.querySelector(":checked");
  narisiZnak(izbira === poMeri ? rgb.value : izbira.value);
}

paleta.addEventListener("change", osveziBarvo);
rgb.addEventListener("input", () => {
  poMeri.checked = true;
  osveziBarvo();
});
rgb.addEventListener("click", () => {
  poMeri.checked = true;
  osveziBarvo();
});
poMeri.addEventListener("click", () => rgb.click());
osveziBarvo();

const obrazec = document.getElementById("prijava");
const uporabnik = document.getElementById("uporabnisko-ime");
const geslo = document.getElementById("geslo");
const stanjePrijave = document.getElementById("stanje-prijave");

obrazec.addEventListener("input", (dogodek) => {
  dogodek.target.removeAttribute("aria-invalid");
  stanjePrijave.textContent = "";
});

obrazec.addEventListener("submit", async (dogodek) => {
  dogodek.preventDefault();
  stanjePrijave.textContent = "";

  const ime = uporabnik.value.trim().toLowerCase();
  const praznoGeslo = !geslo.value.trim();
  let sporocilo = "";
  let polje = null;

  if (!ime && praznoGeslo) {
    sporocilo = "Vnesi uporabniško ime in geslo.";
    polje = uporabnik;
    geslo.setAttribute("aria-invalid", "true");
  } else if (!ime) {
    sporocilo = "Manjka uporabniško ime.";
    polje = uporabnik;
  } else if (praznoGeslo) {
    sporocilo = "Manjka geslo.";
    polje = geslo;
  } else {
    try {
      const racun = preberiRacune().find((vnos) => vnos.uporabnik === ime);
      if (ime !== "nike" && !racun) {
        sporocilo = "Uporabniško ime je napačno.";
        polje = uporabnik;
      } else {
        const pravilnoGeslo = ime === "nike"
          ? geslo.value === "swoosh123"
          : racun.zgostitev === await zgostiGeslo(geslo.value, racun.sol);
        if (!pravilnoGeslo) {
          sporocilo = "Geslo je napačno.";
          polje = geslo;
        }
      }
    } catch {
      await obvestilo("error", "Prijava ni uspela", "Shrambe računov ni mogoče prebrati.");
      return;
    }
  }

  if (polje) {
    polje.setAttribute("aria-invalid", "true");
  } else {
    stanjePrijave.textContent = "Prijavljen si kot " + ime + ".";
    obrazec.reset();
  }

  const naslov = polje ? "Ups, prijava ni uspela" : "Prijava je uspela";
  await obvestilo(polje ? "error" : "success", naslov, sporocilo || stanjePrijave.textContent);
  polje?.focus();
});

const kljucShrambe = "nike-demo-racuni";
const registracija = document.getElementById("obrazec-registracije");

function preberiRacune() {
  return JSON.parse(localStorage.getItem(kljucShrambe) || "[]");
}

function vSestnajstisko(bajti) {
  return Array.from(bajti, (bajt) => bajt.toString(16).padStart(2, "0")).join("");
}

async function zgostiGeslo(vrednost, sol) {
  const kodirnik = new TextEncoder();
  const kljuc = await crypto.subtle.importKey("raw", kodirnik.encode(vrednost), "PBKDF2", false, ["deriveBits"]);
  const rezultat = await crypto.subtle.deriveBits({
    name: "PBKDF2", salt: kodirnik.encode(sol), iterations: 600000, hash: "SHA-256"
  }, kljuc, 256);
  return vSestnajstisko(new Uint8Array(rezultat));
}

async function obvestilo(icon, title, text) {
  if (window.Swal) {
    await Swal.fire({
      icon, title, text, confirmButtonText: "V redu", customClass: { popup: "nike-alert" }
    });
  } else {
    window.alert(title + "\n" + text);
  }
}

registracija.addEventListener("input", (dogodek) => {
  dogodek.target.removeAttribute("aria-invalid");
});

async function napakaRegistracije(polje, sporocilo) {
  polje.setAttribute("aria-invalid", "true");
  await obvestilo("error", "Registracija ni uspela", sporocilo);
  polje.focus();
}

registracija.addEventListener("submit", async (dogodek) => {
  dogodek.preventDefault();
  const polja = registracija.elements;
  const prazno = registracija.querySelectorAll("input[required]");
  const manjkajoce = Array.from(prazno).find((polje) => !polje.value.trim());
  if (manjkajoce) {
    await napakaRegistracije(manjkajoce, "Izpolni polje »" + manjkajoce.labels[0].textContent + "«.");
    return;
  }
  if (!polja.email.validity.valid) {
    await napakaRegistracije(polja.email, "Vnesi veljaven e-poštni naslov.");
    return;
  }
  if (polja.geslo.value.length < 8) {
    await napakaRegistracije(polja.geslo, "Geslo mora imeti vsaj 8 znakov.");
    return;
  }
  if (polja.geslo.value !== polja.potrditev.value) {
    await napakaRegistracije(polja.potrditev, "Gesli se ne ujemata.");
    return;
  }

  const ime = polja.uporabnik.value.trim().toLowerCase();
  const email = polja.email.value.trim().toLowerCase();
  const gumb = dogodek.submitter || registracija.querySelector("button");
  gumb.disabled = true;
  try {
    const sol = vSestnajstisko(crypto.getRandomValues(new Uint8Array(16)));
    const zgostitev = await zgostiGeslo(polja.geslo.value, sol);
    const racuni = preberiRacune();
    if (ime === "nike" || racuni.some((racun) => racun.uporabnik === ime)) {
      await napakaRegistracije(polja.uporabnik, "To uporabniško ime je že zasedeno.");
      return;
    }
    if (racuni.some((racun) => racun.email === email)) {
      await napakaRegistracije(polja.email, "Ta e-poštni naslov je že v uporabi.");
      return;
    }

    racuni.push({
      uporabnik: ime, email, sol, zgostitev,
      ime: polja.ime.value.trim(),
      priimek: polja.priimek.value.trim()
    });
    localStorage.setItem(kljucShrambe, JSON.stringify(racuni));
    registracija.reset();
    await obvestilo("success", "Račun je ustvarjen", "Zdaj se lahko prijaviš.");
    location.hash = "prijava";
    prikaziPogled();
    uporabnik.value = ime;
    geslo.value = "";
    geslo.focus();
  } catch {
    await obvestilo("error", "Registracija ni uspela", "Brskalnik ni mogel lokalno shraniti računa.");
  } finally {
    gumb.disabled = false;
  }
});

function prikaziPogled() {
  const odprta = location.hash === "#registracija";
  document.body.classList.toggle("registracijski-pogled", odprta);
  document.getElementById("registracija").hidden = !odprta;
  if (odprta) {
    window.scrollTo(0, 0);
    registracija.elements.ime.focus({ preventScroll: true });
  }
}

document.querySelector(".odpri-registracijo").addEventListener("click", () => {
  location.hash = "registracija";
});
window.addEventListener("hashchange", prikaziPogled);
prikaziPogled();
