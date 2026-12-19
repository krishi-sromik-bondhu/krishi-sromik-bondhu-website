import { initializeApp, getApps } from
"https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
  getFirestore,
  collection,
  getDocs,
  query,
  where
} from
"https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const config = {
  apiKey: "AIzaSyBnbfB0J4wRvLqh7i6QlSsKh8k_GpKjD2M",
  authDomain: "krishi-sromik-bondhu.firebaseapp.com",
  projectId: "krishi-sromik-bondhu",
  storageBucket: "krishi-sromik-bondhu.firebasestorage.app",
  messagingSenderId: "241843009147",
  appId: "1:241843009147:web:d6dbb70c02fe0ecdbb14de",
  measurementId: "G-MFPJPVYM07"
};

const existing = getApps().find(
  app => app.name === "ksbAdvertisementApp"
);

const adApp = existing ||
  initializeApp(config, "ksbAdvertisementApp");

const db = getFirestore(adApp);

let ads = [];
let registrationSucceeded = false;

const dismissedThisPage = new Set();

const params = new URLSearchParams(location.search);

const currentCategory =
  params.get("category") ||
  document.body.dataset.category ||
  "";

const isHomePage = (
  location.pathname.endsWith("/") ||
  location.pathname.endsWith("/index.html")
) && !location.pathname.endsWith("/workers.html");

/* =========================
   ADVERTISEMENT DESIGN
========================= */

const style = document.createElement("style");

style.textContent = `
.ksb-ad {
  position:relative;
  box-sizing:border-box;
  width:100%;
  margin:14px auto;
  padding:12px;
  background:#f4faf5;
  border:1px solid #cfe5d4;
  border-radius:12px;
  color:#245b37;
  font-family:Arial,sans-serif;
  text-align:left;
  overflow:hidden;
}

.ksb-ad-label {
  font-size:11px;
  color:#777;
  margin-bottom:8px;
  text-align:left;
  font-weight:bold;
}

.ksb-ad-content {
  display:grid;
  grid-template-columns:42% 1fr;
  gap:14px;
  align-items:start;
}

.ksb-ad-media {
  width:100%;
  min-width:0;
}

.ksb-ad-media img,
.ksb-ad-media video,
.ksb-ad-media iframe {
  display:block;
  width:100%;
  aspect-ratio:16 / 9;
  max-height:230px;
  object-fit:contain;
  border-radius:8px;
  background:#e5e5e5;
  border:0;
}

.ksb-ad-text {
  min-width:0;
  padding:3px 20px 3px 0;
}

.ksb-ad-title {
  font-weight:bold;
  font-size:16px;
  margin:0 0 8px;
  line-height:1.5;
  overflow-wrap:anywhere;
}

.ksb-ad-description {
  font-size:13px;
  line-height:1.7;
  overflow-wrap:anywhere;
}

.ksb-ad-price {
  margin-top:8px;
  font-weight:bold;
  font-size:14px;
}

.ksb-ad-contact {
  display:inline-block;
  margin-top:10px;
  padding:7px 12px;
  border-radius:6px;
  background:#087a45;
  color:white !important;
  text-decoration:none;
  font-size:13px;
  font-weight:bold;
}

.ksb-ad-close {
  position:absolute;
  top:7px;
  right:8px;
  z-index:5;
  border:0;
  background:transparent;
  color:#52675a;
  font-size:23px;
  line-height:1;
  cursor:pointer;
}

@media(max-width:520px) {
  .ksb-ad-content {
    grid-template-columns:1fr;
    gap:9px;
  }

  .ksb-ad-media img,
  .ksb-ad-media video,
  .ksb-ad-media iframe {
    max-height:240px;
  }

  .ksb-ad-text {
    padding-right:18px;
  }
}
`;

document.head.appendChild(style);

/* =========================
   PAGE DISMISS
========================= */

function dismissed(id) {
  return dismissedThisPage.has(id);
}

/* =========================
   YOUTUBE VIDEO LINK
========================= */

function getYoutubeEmbed(urlText) {
  if (!urlText) return "";

  try {
    const url = new URL(urlText);

    if (url.protocol !== "https:") return "";

    let videoId = "";

    if (
      url.hostname === "youtu.be" ||
      url.hostname === "www.youtu.be"
    ) {
      videoId = url.pathname.split("/")[1] || "";
    }

    if (
      url.hostname === "youtube.com" ||
      url.hostname === "www.youtube.com" ||
      url.hostname === "m.youtube.com"
    ) {
      if (url.pathname === "/watch") {
        videoId = url.searchParams.get("v") || "";
      } else if (
        url.pathname.startsWith("/shorts/") ||
        url.pathname.startsWith("/embed/")
      ) {
        videoId = url.pathname.split("/")[2] || "";
      }
    }

    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return "";
    }

    return "https://www.youtube-nocookie.com/embed/" +
      videoId + "?rel=0";

  } catch {
    return "";
  }
}

/* =========================
   CREATE AD
========================= */

function makeAd(ad) {
  if (dismissed(ad.id)) return null;

  const box = document.createElement("div");

  box.className = "ksb-ad";
  box.dataset.ksbAd = "yes";

  const label = document.createElement("div");
  label.className = "ksb-ad-label";
  label.textContent = "বিজ্ঞাপন";

  box.appendChild(label);

  const close = document.createElement("button");

  close.className = "ksb-ad-close";
  close.type = "button";
  close.textContent = "×";
  close.setAttribute(
    "aria-label",
    "বিজ্ঞাপন বন্ধ করুন"
  );

  close.addEventListener("click", () => {
    dismissedThisPage.add(ad.id);
    box.remove();
  });

  box.appendChild(close);

  const content = document.createElement("div");
  content.className = "ksb-ad-content";

  const media = document.createElement("div");
  media.className = "ksb-ad-media";

  const text = document.createElement("div");
  text.className = "ksb-ad-text";

  let hasMedia = false;

  const youtubeUrl = ad.youtubeUrl || "";

  const embedUrl = getYoutubeEmbed(youtubeUrl);

  if (embedUrl) {
    const iframe = document.createElement("iframe");

    iframe.src = embedUrl;
    iframe.title = ad.productName || "বিজ্ঞাপন ভিডিও";
    iframe.loading = "lazy";

    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";

    iframe.allowFullscreen = true;

    media.appendChild(iframe);
    hasMedia = true;

  } else if (ad.mediaUrl && ad.mediaType === "image") {

    const img = document.createElement("img");

    img.src = ad.mediaUrl;
    img.alt = ad.productName || "বিজ্ঞাপনের ছবি";
    img.loading = "lazy";

    media.appendChild(img);
    hasMedia = true;

  } else if (ad.mediaUrl && ad.mediaType === "video") {

    const video = document.createElement("video");

    video.src = ad.mediaUrl;
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";

    media.appendChild(video);
    hasMedia = true;
  }

  if (hasMedia) {
    content.appendChild(media);
  }

  if (ad.productName) {
    const title = document.createElement("div");

    title.className = "ksb-ad-title";
    title.textContent = ad.productName;

    text.appendChild(title);
  }

  if (ad.businessName) {
    const business = document.createElement("div");

    business.className = "ksb-ad-description";
    business.style.fontWeight = "bold";
    business.textContent = ad.businessName;

    text.appendChild(business);
  }

  if (ad.description) {
    const desc = document.createElement("div");

    desc.className = "ksb-ad-description";
    desc.textContent = ad.description;

    text.appendChild(desc);
  }

  if (ad.price) {
    const price = document.createElement("div");

    price.className = "ksb-ad-price";
    price.textContent = "মূল্য: " + ad.price;

    text.appendChild(price);
  }

  if (ad.phone) {
    const contact = document.createElement("a");

    contact.className = "ksb-ad-contact";
    contact.href = "tel:" + String(ad.phone).replace(/[^\d+]/g, "");
    contact.textContent = "ফোন করুন";

    text.appendChild(contact);
  }

  if (ad.whatsapp) {
    const whatsapp = document.createElement("a");

    whatsapp.className = "ksb-ad-contact";
    whatsapp.style.marginLeft = "6px";

    const number = String(ad.whatsapp).replace(/\D/g, "");

    whatsapp.href = "https://wa.me/" + number;
    whatsapp.target = "_blank";
    whatsapp.rel = "noopener noreferrer";
    whatsapp.textContent = "WhatsApp";

    text.appendChild(whatsapp);
  }

  if (text.children.length) {
    content.appendChild(text);
  }

  box.appendChild(content);

  return box;
}

/* =========================
   AD CATEGORY FILTER
========================= */

function matchesCategory(ad) {
  if (!currentCategory) return true;

  if (ad.category) {
    return ad.category === currentCategory;
  }

  if (Array.isArray(ad.categories)) {
    return ad.categories.includes(currentCategory);
  }

  // পুরোনো ক্যাটাগরিবিহীন বিজ্ঞাপন
  // সব ক্যাটাগরিতে দেখানো হবে না।
  return false;
}

/* =========================
   AD ROTATION
========================= */

function shuffled(list) {
  const result = [...list];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [result[i], result[j]] =
      [result[j], result[i]];
  }

  return result;
}

function getAds(placement) {
  return shuffled(
    ads.filter(ad =>
      Array.isArray(ad.placements) &&
      ad.placements.includes(placement) &&
      matchesCategory(ad)
    )
  );
}

/* =========================
   TOP ADVERTISEMENT
========================= */

function showTopAd() {

  let list = [];

  if (isHomePage) {
    list = getAds("homePromotion");

    if (!list.length) {
      list = getAds("top");
    }

  } else if (currentCategory) {

    list = getAds("categoryTop");

    if (!list.length) {
      list = getAds("top");
    }

  } else {

    list = getAds("top");
  }

  const header = document.querySelector("header");

  const experienceBanner =
    document.querySelector(".experience-banner");

  const target = experienceBanner || header;

  if (!target) return;

  const old = document.getElementById("ksb-top-ad");

  if (old) old.remove();

  for (const ad of list) {
    const box = makeAd(ad);

    if (!box) continue;

    box.id = "ksb-top-ad";

    target.insertAdjacentElement("afterend", box);

    break;
  }
}

/* =========================
   REGISTRATION SUCCESS AD
========================= */

function showSuccessAd() {

  if (!registrationSucceeded) return;

  const message =
    document.getElementById("successMessage");

  if (!message) return;

  if (document.getElementById("ksb-success-ad")) {
    return;
  }

  for (const ad of getAds("afterRegistration")) {

    const box = makeAd(ad);

    if (!box) continue;

    box.id = "ksb-success-ad";

    message.insertAdjacentElement("afterend", box);

    break;
  }
}

function setupSuccessObserver() {

  const message =
    document.getElementById("successMessage");

  if (!message) return;

  const check = () => {

    if (message.textContent.trim()) {

      registrationSucceeded = true;

      showSuccessAd();
    }
  };

  const observer = new MutationObserver(check);

  observer.observe(message, {
    childList: true,
    subtree: true,
    characterData: true
  });

  check();
}

/* =========================
   WORKER LIST ADS
========================= */

function setupWorkerAds() {

  const list =
    document.getElementById("workerList");

  if (!list) return;

  let rendering = false;

  function renderWorkerAds() {

    if (rendering) return;

    rendering = true;

    const cards = Array.from(
      list.querySelectorAll(
        ".worker, .worker-card"
      )
    );

    list.querySelectorAll(
      '[data-ksb-ad="yes"]'
    ).forEach(box => box.remove());

    const adList = getAds("betweenWorkers");

    if (!adList.length) {
      rendering = false;
      return;
    }

    const interval = Math.max(
      1,
      Math.min(
        20,
        Number(adList[0].insertEvery) || 4
      )
    );

    let adIndex = 0;

    cards.forEach((card, index) => {

      if ((index + 1) % interval !== 0) {
        return;
      }

      const ad = adList[
        adIndex % adList.length
      ];

      adIndex++;

      const box = makeAd(ad);

      if (box) {
        card.insertAdjacentElement(
          "afterend",
          box
        );
      }
    });

    rendering = false;
  }

  const observer = new MutationObserver(records => {

    const onlyAdChanges = records.every(record => {

      const changedNodes = [
        ...record.addedNodes,
        ...record.removedNodes
      ];

      return changedNodes.length > 0 &&
        changedNodes.every(node =>
          node.nodeType === 1 &&
          (
            node.dataset?.ksbAd === "yes" ||
            node.closest?.('[data-ksb-ad="yes"]')
          )
        );
    });

    if (onlyAdChanges) return;

    observer.disconnect();

    renderWorkerAds();

    observer.observe(list, {
      childList: true,
      subtree: true
    });
  });

  renderWorkerAds();

  observer.observe(list, {
    childList: true,
    subtree: true
  });
}

/* =========================
   LOAD FIREBASE ADS
========================= */

async function loadKsbAds() {

  try {

    const now = new Date();

    const adQuery = query(
      collection(db, "publicAds"),
      where("status", "==", "published")
    );

    const snapshot = await getDocs(adQuery);

    ads = snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    })).filter(ad => {

      const start = ad.startAt?.toDate();
      const end = ad.expiresAt?.toDate();

      return start &&
        end &&
        start <= now &&
        end > now;
    });

    showTopAd();

    showSuccessAd();

    setupWorkerAds();

  } catch (error) {

    console.error(
      "KSB advertisement error:",
      error
    );
  }
}

setupSuccessObserver();

loadKsbAds();
