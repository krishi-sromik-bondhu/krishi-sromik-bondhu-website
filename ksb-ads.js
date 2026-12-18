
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

const style = document.createElement("style");
style.textContent = `
.ksb-ad {
  position:relative;
  box-sizing:border-box;
  width:100%;
  margin:12px auto;
  padding:12px;
  background:#f4faf5;
  border:1px solid #cfe5d4;
  border-radius:10px;
  color:#245b37;
  text-align:center;
  font-family:Arial,sans-serif;
}
.ksb-ad-label {
  font-size:11px;
  color:#777;
  margin-bottom:6px;
}
.ksb-ad-title {
  font-weight:bold;
  margin:5px 25px;
}
.ksb-ad-description {
  font-size:14px;
  line-height:1.6;
  overflow-wrap:anywhere;
}
.ksb-ad img {
  display:block;
  max-width:100%;
  max-height:150px;
  margin:8px auto;
  border-radius:7px;
  object-fit:contain;
}
.ksb-ad video {
  display:block;
  width:100%;
  max-height:180px;
  margin:8px auto;
  border-radius:7px;
}
.ksb-ad-close {
  position:absolute;
  top:5px;
  right:7px;
  border:0;
  background:transparent;
  color:#52675a;
  font-size:20px;
  cursor:pointer;
}
.ksb-ad-link {
  display:inline-block;
  margin-top:8px;
  color:#087a45;
  font-weight:bold;
}
`;
document.head.appendChild(style);

function dismissed(id) {
  try {
    return sessionStorage.getItem("ksb-ad-" + id) === "yes";
  } catch {
    return false;
  }
}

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
  close.setAttribute("aria-label", "বিজ্ঞাপন বন্ধ করুন");

  close.addEventListener("click", () => {
    try {
      sessionStorage.setItem("ksb-ad-" + ad.id, "yes");
    } catch {}
    box.remove();
  });

  box.appendChild(close);

  if (ad.productName) {
    const title = document.createElement("div");
    title.className = "ksb-ad-title";
    title.textContent = ad.productName;
    box.appendChild(title);
  }

  if (ad.mediaUrl && ad.mediaType === "image") {
    const img = document.createElement("img");
    img.src = ad.mediaUrl;
    img.alt = ad.productName || "বিজ্ঞাপন";
    img.loading = "lazy";
    box.appendChild(img);
  }

  if (ad.mediaUrl && ad.mediaType === "video") {
    const video = document.createElement("video");
    video.src = ad.mediaUrl;
    video.controls = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = "none";
    box.appendChild(video);
  }

  if (ad.description) {
    const desc = document.createElement("div");
    desc.className = "ksb-ad-description";
    desc.textContent = ad.description;
    box.appendChild(desc);
  }

  if (ad.price) {
    const price = document.createElement("div");
    price.textContent = "মূল্য: " + ad.price;
    box.appendChild(price);
  }

  const youtube = ad.youtubeUrl || "";

  if (youtube) {
    try {
      const url = new URL(youtube);

      const allowed =
        url.hostname === "youtube.com" ||
        url.hostname === "www.youtube.com" ||
        url.hostname === "youtu.be" ||
        url.hostname === "www.youtu.be";

      if (allowed && url.protocol === "https:") {
        const link = document.createElement("a");
        link.className = "ksb-ad-link";
        link.href = url.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "ভিডিও দেখুন";
        box.appendChild(link);
      }
    } catch {}
  }

  return box;
}

function getAds(placement) {
  return ads.filter(ad =>
    Array.isArray(ad.placements) &&
    ad.placements.includes(placement)
  );
}

function showTopAd() {
  const list = getAds("top");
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

function showSuccessAd() {
  if (!registrationSucceeded) return;

  const message = document.getElementById("successMessage");
  if (!message || document.getElementById("ksb-success-ad")) {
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
  const message = document.getElementById("successMessage");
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

function setupWorkerAds() {
  const list = document.getElementById("workerList");
  if (!list) return;

  const observer = new MutationObserver(() => {
    observer.disconnect();

    list.querySelectorAll(
      '[data-ksb-ad="yes"]'
    ).forEach(box => box.remove());

    const cards = Array.from(
      list.querySelectorAll(".worker, .worker-card")
    );

    const adList = getAds("betweenWorkers");
    let adIndex = 0;

    cards.forEach((card, index) => {
      if ((index + 1) % 4 !== 0) return;

      if (!adList.length) return;

      const ad = adList[adIndex % adList.length];
      adIndex++;

      const box = makeAd(ad);
      if (box) {
        card.insertAdjacentElement("afterend", box);
      }
    });

    observer.observe(list, {
      childList: true,
      subtree: true
    });
  });

  observer.observe(list, {
    childList: true,
    subtree: true
  });
}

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

      return start && end &&
        start <= now && end > now;
    });

    alert("Firebase থেকে সক্রিয় বিজ্ঞাপন পাওয়া গেছে: " + ads.length);

    showTopAd();
    showSuccessAd();
    setupWorkerAds();

  } catch (error) {
    alert("বিজ্ঞাপন লোডে সমস্যা: " + error.message);
    console.error("KSB advertisement error:", error);
  }
}

setupSuccessObserver();
loadKsbAds();
