// profile.yml reste local (non versionné) ; le site en ligne utilise directement profile.example.yml.
const isLocal = ["localhost", "127.0.0.1", ""].includes(location.hostname);
const publicProfile = "assets/data/profile.example.yml";
fetch(isLocal ? "assets/data/profile.yml" : publicProfile)
  .then((response) => (response.ok || !isLocal ? response : fetch(publicProfile)))
  .then((response) => {
    if (!response.ok) throw new Error("Impossible de charger le profil");
    return response.text();
  })
  .then((yaml) => applyProfile(window.jsyaml.load(yaml)))
  .catch((error) => console.error("Profil non chargé :", error));

function applyProfile(data) {
  const personal = data.personal || {};
  const social = data.social || {};

  setText("name", personal.name);
  setText("initials", personal.initials);
  setText("title", personal.title);
  setText("casquette", personal.casquette);
  setText("bio", personal.bio);
  setText("location", personal.location);

  document.querySelectorAll("[data-availability]").forEach((badge) => {
    const text = badge.querySelector("[data-availability-text]");
    if (personal.availability) {
      text.textContent = personal.availability;
      badge.hidden = false;
    } else badge.hidden = true;
  });

  document.querySelectorAll("[data-cv]").forEach((link) => {
    if (personal.cv) {
      link.href = personal.cv;
      link.hidden = false;
    } else link.hidden = true;
  });

  document.querySelectorAll("[data-email]").forEach((link) => {
    if (!personal.email) {
      link.hidden = true;
      return;
    }
    link.href = `mailto:${personal.email}`;
    if (link.dataset.showValue === "true") link.textContent = personal.email;
  });

  document.querySelectorAll("[data-social]").forEach((link) => {
    const url = social[link.dataset.social];
    if (!url) {
      link.hidden = true;
      return;
    }
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });

  if (personal.name) {
    document.title = document.title.replace("Serigne MBAYE", personal.name);
  }
}

function setText(field, value) {
  document.querySelectorAll(`[data-personal="${field}"]`).forEach((element) => {
    if (value) element.textContent = value;
    else element.hidden = true;
  });
}
