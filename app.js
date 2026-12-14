"use strict";

const STORAGE_KEY = "simanto-portfolio-config-v1";
const SESSION_KEY = "simanto-portfolio-admin-session";
const AUTHORIZED_EMAIL = "mbidhan474@gmail.com";
const SESSION_DURATION = 12 * 60 * 60 * 1000;

// EmailJS SERVICE_ID placeholder: replace with your service ID.
const EMAILJS_SERVICE_ID = "";
// EmailJS TEMPLATE_ID placeholder: replace with your template ID.
const EMAILJS_TEMPLATE_ID = "";
// EmailJS PUBLIC_KEY placeholder: replace with your public key.
const EMAILJS_PUBLIC_KEY = "";

const DEFAULT_CONFIG = {
  profile: {
    title: "Simanto Mondal",
    subtitle: "Empowering learners and brands through structured digital skill education, wellness initiatives, and high-impact video production.",
    about: "Based near Kolkata, West Bengal, I help learners build practical career paths in digital skills and wellness, while producing high-retention video content for creators and brands. My focus is on clear guidance, useful skills, and creative work that delivers real-world value.",
    whatsappNumber: "",
    email: AUTHORIZED_EMAIL,
    socials: {
      Instagram: "",
      Facebook: "",
      YouTube: "",
      Fiverr: "",
      Contra: ""
    }
  },
  courses: [
    { title: "Digital Marketing & AI", description: "Build a practical foundation in modern marketing and explore how AI can support smarter digital work.", highlights: ["Digital marketing fundamentals", "AI tools and workflows", "Practical growth strategies"] },
    { title: "Smart Skill-Up", description: "A guided skill-building path designed to turn curiosity into useful, confident capabilities.", highlights: ["Structured learning path", "Practical skill development", "Career-focused guidance"] },
    { title: "Graphics & Print Designing", description: "Learn visual communication for digital platforms and print-ready creative projects.", highlights: ["Design fundamentals", "Creative tools and layouts", "Digital and print projects"] },
    { title: "Spoken English", description: "Build confidence and clarity for everyday conversation, interviews, and professional settings.", highlights: ["Speaking confidence", "Useful vocabulary", "Real-world practice"] },
    { title: "Prime Nutrition & Nutri-Path", description: "Explore wellness and nutrition learning resources to support more informed everyday choices.", highlights: ["Wellness fundamentals", "Nutrition learning resources", "Healthy habit awareness"] }
  ],
  services: [
    { title: "YouTube Explainers", category: "Video Editing", description: "Clear, engaging edits that keep your audience watching and make your message easy to follow.", link: "" },
    { title: "Cinematic Instagram Reels", category: "Short-form Video", description: "Polished vertical edits with thoughtful pacing, subtitles, and a distinct visual rhythm.", link: "" },
    { title: "Motion Graphics", category: "Animation & Design", description: "Purposeful motion elements that add clarity, energy, and character to your content.", link: "" },
    { title: "Web Portfolios", category: "Digital Solutions", description: "A clean online home for your work, story, and next opportunity.", link: "" }
  ],
  gallery: []
};

const clone = (value) => JSON.parse(JSON.stringify(value));
const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

function readConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || typeof saved !== "object") return clone(DEFAULT_CONFIG);
    return {
      profile: { ...clone(DEFAULT_CONFIG.profile), ...(saved.profile || {}), socials: { ...DEFAULT_CONFIG.profile.socials, ...(saved.profile?.socials || {}) } },
      courses: Array.isArray(saved.courses) ? saved.courses : clone(DEFAULT_CONFIG.courses),
      services: Array.isArray(saved.services) ? saved.services : clone(DEFAULT_CONFIG.services),
      gallery: Array.isArray(saved.gallery) ? saved.gallery : []
    };
  } catch (error) {
    console.error("Could not read the saved portfolio configuration.", error);
    return clone(DEFAULT_CONFIG);
  }
}

let config = readConfig();
let activeTab = "profile";
let pendingOtp = "";
let editingItem = null;

function saveConfig() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    const status = document.getElementById("save-status");
    if (status) status.textContent = `Saved in this browser at ${new Date().toLocaleTimeString()}.`;
  } catch (error) {
    console.error("Could not save the portfolio configuration.", error);
    const status = document.getElementById("save-status");
    if (status) status.textContent = "Could not save. Check browser storage permissions and available space.";
  }
}

function safeUrl(value) {
  if (!value) return "";
  try {
    const parsed = new URL(value, window.location.href);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
  } catch {
    return "";
  }
}

function getWhatsAppUrl(message) {
  const number = String(config.profile.whatsappNumber || "").replace(/\D/g, "");
  if (!number) return "";
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

function openWhatsApp(message) {
  const url = getWhatsAppUrl(message);
  if (!url) {
    window.alert("Add your WhatsApp number in Admin → Profile & Settings before using WhatsApp inquiries.");
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

function renderCourses() {
  const target = document.getElementById("course-list");
  target.innerHTML = config.courses.map((course) => `
    <article class="content-card">
      <span class="card-kicker">Course &amp; mentorship</span>
      <h3>${escapeHTML(course.title)}</h3>
      <p>${escapeHTML(course.description)}</p>
      <ul class="highlight-list">${(Array.isArray(course.highlights) ? course.highlights : []).map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul>
      <a class="card-action" href="#" data-whatsapp="${escapeHTML(`Hi Simanto, I'm interested in the ${course.title} course. Could you share more details?`)}">Inquire on WhatsApp <span aria-hidden="true">↗</span></a>
    </article>
  `).join("") || '<p class="empty-state">Course details are coming soon.</p>';
}

function renderServices() {
  const target = document.getElementById("service-list");
  target.innerHTML = config.services.map((service) => {
    const link = safeUrl(service.link);
    const media = link && /\.(?:png|jpe?g|gif|webp|avif)(?:[?#].*)?$/i.test(link)
      ? `<a class="project-link" href="${escapeHTML(link)}" target="_blank" rel="noopener noreferrer"><img src="${escapeHTML(link)}" alt="${escapeHTML(service.title)} project preview" loading="lazy"></a>`
      : link && /\.(?:mp4|webm|ogg)(?:[?#].*)?$/i.test(link)
        ? `<div class="project-link"><video controls preload="metadata" aria-label="${escapeHTML(service.title)} project video"><source src="${escapeHTML(link)}"></video></div>`
        : link
          ? `<a class="project-link project-url" href="${escapeHTML(link)}" target="_blank" rel="noopener noreferrer">View project ↗</a>`
          : `<div class="project-link no-image" aria-hidden="true">✦</div>`;
    return `<article class="content-card service-card">${media}<span class="card-kicker">${escapeHTML(service.category)}</span><h3>${escapeHTML(service.title)}</h3><p>${escapeHTML(service.description)}</p><a class="card-action" href="#" data-whatsapp="${escapeHTML(`Hi Simanto, I'm interested in your ${service.title} service. Could you share more details?`)}">Discuss a project <span aria-hidden="true">↗</span></a></article>`;
  }).join("") || '<p class="empty-state">Services and projects will appear here.</p>';
}

function renderGallery() {
  const target = document.getElementById("gallery-list");
  target.innerHTML = config.gallery.map((item) => {
    const image = safeUrl(item.image);
    if (!image) return "";
    return `<article class="gallery-item"><img src="${escapeHTML(image)}" alt="${escapeHTML(item.title || item.caption || "Portfolio highlight")}" loading="lazy"><div class="gallery-caption"><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.caption)}</p></div></article>`;
  }).join("") || '<p class="empty-state">Highlights and achievements will appear here soon.</p>';
}

function renderProfile() {
  const title = String(config.profile.title || "Simanto Mondal");
  const [firstName, ...rest] = title.trim().split(/\s+/);
  document.getElementById("hero-title").innerHTML = `${escapeHTML(firstName || "Simanto")} <span class="gold-text">${escapeHTML(rest.join(" ") || "Mondal")}</span>`;
  document.getElementById("hero-subtitle").textContent = config.profile.subtitle || "";
  document.getElementById("about-text").textContent = config.profile.about || "";
  const email = String(config.profile.email || AUTHORIZED_EMAIL).trim();
  const emailLink = document.getElementById("contact-email");
  emailLink.href = `mailto:${encodeURIComponent(email)}`;
  emailLink.innerHTML = `${escapeHTML(email)} <span aria-hidden="true">↗</span>`;
  const socialTarget = document.getElementById("social-links");
  socialTarget.innerHTML = Object.entries(config.profile.socials || {}).map(([name, value]) => {
    const url = safeUrl(value);
    return url ? `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(name)} <span aria-hidden="true">↗</span></a>` : "";
  }).join("");
  renderInterestOptions();
}

function renderInterestOptions() {
  const select = document.getElementById("visitor-interest");
  const choices = [...config.courses.map((item) => item.title), ...config.services.map((item) => item.title), "Other"];
  select.innerHTML = '<option value="" selected disabled>Choose an area</option>' + choices.map((name) => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join("");
}

function renderSite() {
  renderProfile();
  renderCourses();
  renderServices();
  renderGallery();
}

function openAdmin() {
  document.getElementById("admin-modal").hidden = false;
  document.body.classList.add("modal-open");
  document.getElementById("login-error").textContent = "";
  if (isSessionActive()) showDashboard();
  else showLogin();
}

function closeAdmin() {
  document.getElementById("admin-modal").hidden = true;
  document.body.classList.remove("modal-open");
}

function showLogin() {
  document.getElementById("login-view").hidden = false;
  document.getElementById("dashboard-view").hidden = true;
}

function showDashboard() {
  document.getElementById("login-view").hidden = true;
  document.getElementById("dashboard-view").hidden = false;
  renderAdminPanel();
}

function isSessionActive() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    return session?.email === AUTHORIZED_EMAIL && Number(session.expiresAt) > Date.now();
  } catch {
    return false;
  }
}

function startSession() {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ email: AUTHORIZED_EMAIL, expiresAt: Date.now() + SESSION_DURATION }));
}

function createOtp() {
  const digits = new Uint32Array(1);
  crypto.getRandomValues(digits);
  return String(digits[0] % 1000000).padStart(6, "0");
}

function loadEmailJs() {
  if (window.emailjs) return Promise.resolve(window.emailjs);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js";
    script.onload = () => resolve(window.emailjs);
    script.onerror = () => reject(new Error("EmailJS could not be loaded."));
    document.head.appendChild(script);
  });
}

async function sendOtp() {
  const email = document.getElementById("admin-email").value.trim().toLowerCase();
  const error = document.getElementById("login-error");
  error.textContent = "";
  if (email !== AUTHORIZED_EMAIL) {
    error.textContent = "Unauthorized email.";
    return;
  }
  pendingOtp = createOtp();
  if (EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY) {
    try {
      const emailjs = await loadEmailJs();
      emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
        to_email: AUTHORIZED_EMAIL,
        email: AUTHORIZED_EMAIL,
        otp: pendingOtp,
        passcode: pendingOtp
      });
    } catch (sendError) {
      console.error("EmailJS could not send the verification code.", sendError);
      error.textContent = "Could not send the verification email. Check EmailJS settings and try again.";
      pendingOtp = "";
      return;
    }
    window.alert(`A verification code has been sent to ${AUTHORIZED_EMAIL}.`);
  } else {
    console.info(`[Portfolio demo OTP for ${AUTHORIZED_EMAIL}] ${pendingOtp}`);
    window.alert(`Demo mode: your verification code is ${pendingOtp}. Configure EmailJS keys in app.js to send it by email.`);
  }
  document.getElementById("email-form").hidden = true;
  document.getElementById("otp-form").hidden = false;
  document.getElementById("admin-otp").focus();
}

function field(label, name, value, options = {}) {
  const id = `admin-${name.replace(/[^a-z0-9-]/gi, "-")}`;
  const wideClass = options.wide ? " field-wide" : "";
  const control = options.multiline
    ? `<textarea id="${id}" name="${escapeHTML(name)}" ${options.required ? "required" : ""}>${escapeHTML(value)}</textarea>`
    : `<input id="${id}" name="${escapeHTML(name)}" type="${options.type || "text"}" value="${escapeHTML(value)}" ${options.required ? "required" : ""}>`;
  return `<div class="field${wideClass}"><label for="${id}">${escapeHTML(label)}</label>${control}</div>`;
}

function renderProfilePanel() {
  const profile = config.profile;
  return `<form class="admin-form" id="profile-settings">
    ${field("Hero title", "title", profile.title, { required: true })}
    ${field("Contact email", "email", profile.email, { type: "email", required: true })}
    ${field("WhatsApp number (include country code)", "whatsappNumber", profile.whatsappNumber, { type: "tel" })}
    ${field("Hero subtitle", "subtitle", profile.subtitle, { wide: true, multiline: true })}
    ${field("About me", "about", profile.about, { wide: true, multiline: true })}
    ${Object.entries(profile.socials).map(([name, value]) => field(`${name} URL`, `social-${name}`, value, { type: "url" })).join("")}
    <div class="field field-wide"><button class="button button-primary button-small" type="submit">Save Profile &amp; Settings</button></div>
  </form>`;
}

function itemSummary(type, item) {
  if (type === "courses") return `${(item.highlights || []).length} highlights`;
  if (type === "services") return item.category || "Service";
  return item.caption || item.image || "Gallery highlight";
}

function renderCollectionPanel(type) {
  const items = config[type];
  const labels = { courses: "course", services: "service or project", gallery: "gallery item" };
  const editor = editingItem?.type === type ? renderCollectionEditor(type, editingItem.item) : "";
  return `<p class="admin-description">Add, edit, reorder, or remove ${type === "gallery" ? "highlights" : type} shown on your site. Changes save automatically.</p>
    <ul class="admin-list">${items.map((item, index) => `<li class="admin-list-item"><div><strong>${escapeHTML(item.title || "Untitled")}</strong><small>${escapeHTML(itemSummary(type, item))}</small></div><div class="item-actions"><button type="button" data-action="up" data-type="${type}" data-index="${index}" aria-label="Move up">↑</button><button type="button" data-action="down" data-type="${type}" data-index="${index}" aria-label="Move down">↓</button><button type="button" data-action="edit" data-type="${type}" data-index="${index}">Edit</button><button class="delete-item" type="button" data-action="delete" data-type="${type}" data-index="${index}">Delete</button></div></li>`).join("") || '<li class="empty-state">Nothing here yet. Add your first item below.</li>'}</ul>
    ${editingItem?.type !== type ? `<button class="add-item-button" type="button" data-action="add" data-type="${type}">+ Add ${labels[type]}</button>` : ""}
    ${editor}`;
}

function renderAdminPanel() {
  const panel = document.getElementById("admin-panel");
  panel.innerHTML = activeTab === "profile" ? renderProfilePanel() : renderCollectionPanel(activeTab);
  document.querySelectorAll(".admin-tabs [role=tab]").forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.tab === activeTab)));
}

function renderCollectionEditor(type, item) {
  let fields;
  if (type === "courses") {
    fields = field("Course title", "title", item.title, { required: true }) +
      field("Short description", "description", item.description, { wide: true, multiline: true, required: true }) +
      field("Key highlights (one per line)", "highlights", (item.highlights || []).join("\n"), { wide: true, multiline: true });
  } else if (type === "services") {
    fields = field("Project / service title", "title", item.title, { required: true }) +
      field("Category", "category", item.category, { required: true }) +
      field("Description", "description", item.description, { wide: true, multiline: true, required: true }) +
      field("Thumbnail image or video / project URL", "link", item.link, { wide: true, type: "url" });
  } else {
    fields = field("Highlight title", "title", item.title, { required: true }) +
      field("Image URL (https://)", "image", item.image, { type: "url", required: true }) +
      field("Caption", "caption", item.caption, { wide: true, multiline: true });
  }
  return `<form class="collection-editor admin-form" id="collection-editor"><h3 class="field-wide">${item.title ? "Edit item" : "Add item"}</h3>${fields}<div class="field field-wide editor-actions"><button class="button button-primary button-small" type="submit">Save item</button><button class="button button-outline button-small" type="button" data-action="cancel">Cancel</button></div></form>`;
}

function handleCollectionAction(button) {
  const { action, type, index: rawIndex } = button.dataset;
  const index = Number(rawIndex);
  if (action === "add") {
    editingItem = {
      type,
      index: -1,
      item: type === "courses" ? { title: "", description: "", highlights: [] }
        : type === "services" ? { title: "", category: "", description: "", link: "" }
          : { title: "", image: "", caption: "" }
    };
  } else if (action === "edit") {
    editingItem = { type, index, item: clone(config[type][index]) };
  } else if (action === "delete") {
    if (window.confirm(`Delete "${config[type][index].title}"? This cannot be undone.`)) config[type].splice(index, 1);
  } else if (action === "cancel") {
    editingItem = null;
  } else if (action === "up" && index > 0) {
    [config[type][index - 1], config[type][index]] = [config[type][index], config[type][index - 1]];
  } else if (action === "down" && index < config[type].length - 1) {
    [config[type][index + 1], config[type][index]] = [config[type][index], config[type][index + 1]];
  }
  if (action !== "add" && action !== "edit" && action !== "cancel") saveConfig();
  renderSite();
  renderAdminPanel();
}

async function exportConfig() {
  saveConfig();
  const json = JSON.stringify(config, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = "simanto-portfolio-config.json";
  link.click();
  URL.revokeObjectURL(downloadUrl);
  try {
    await navigator.clipboard.writeText(json);
    document.getElementById("save-status").textContent = "Saved locally, downloaded, and copied to clipboard. Update DEFAULT_CONFIG in app.js to publish defaults.";
  } catch (error) {
    console.warn("Clipboard access is unavailable; the JSON backup was downloaded.", error);
    document.getElementById("save-status").textContent = "Saved locally and downloaded. Clipboard access was unavailable.";
  }
}

document.addEventListener("click", (event) => {
  const whatsapp = event.target.closest("[data-whatsapp]");
  if (whatsapp) {
    event.preventDefault();
    openWhatsApp(whatsapp.dataset.whatsapp);
  }
});

document.querySelector(".menu-toggle").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const expanded = button.getAttribute("aria-expanded") === "true";
  button.setAttribute("aria-expanded", String(!expanded));
  button.setAttribute("aria-label", expanded ? "Open navigation menu" : "Close navigation menu");
  document.getElementById("primary-menu").classList.toggle("is-open", !expanded);
});
document.querySelectorAll(".nav-links a").forEach((link) => link.addEventListener("click", () => {
  document.querySelector(".menu-toggle").setAttribute("aria-expanded", "false");
  document.querySelector(".menu-toggle").setAttribute("aria-label", "Open navigation menu");
  document.getElementById("primary-menu").classList.remove("is-open");
}));

document.getElementById("inquiry-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const message = [
    "Hello Simanto, I'd like to make an inquiry.",
    "",
    `Name: ${form.get("name")}`,
    `Phone / WhatsApp: ${form.get("phone")}`,
    `Interested in: ${form.get("interest")}`,
    `Message: ${form.get("message")}`
  ].join("\n");
  openWhatsApp(message);
});

document.getElementById("admin-open").addEventListener("click", openAdmin);
document.getElementById("admin-close").addEventListener("click", closeAdmin);
document.getElementById("admin-modal").addEventListener("click", (event) => {
  if (event.target.id === "admin-modal") closeAdmin();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !document.getElementById("admin-modal").hidden) closeAdmin();
});
document.getElementById("email-form").addEventListener("submit", (event) => {
  event.preventDefault();
  sendOtp();
});
document.getElementById("resend-code").addEventListener("click", sendOtp);
document.getElementById("otp-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const entered = document.getElementById("admin-otp").value.trim();
  if (entered !== pendingOtp || !pendingOtp) {
    document.getElementById("login-error").textContent = "Incorrect verification code. Please try again.";
    return;
  }
  startSession();
  pendingOtp = "";
  document.getElementById("otp-form").reset();
  showDashboard();
});

document.querySelector(".admin-tabs").addEventListener("click", (event) => {
  const tab = event.target.closest("[data-tab]");
  if (!tab) return;
  activeTab = tab.dataset.tab;
  renderAdminPanel();
});
document.getElementById("admin-panel").addEventListener("submit", (event) => {
  if (event.target.id === "collection-editor") {
    event.preventDefault();
    const values = new FormData(event.target);
    const item = { title: values.get("title").trim() };
    if (activeTab === "courses") {
      item.description = values.get("description").trim();
      item.highlights = values.get("highlights").split(/[\n,]/).map((part) => part.trim()).filter(Boolean);
    } else if (activeTab === "services") {
      item.category = values.get("category").trim();
      item.description = values.get("description").trim();
      item.link = values.get("link").trim();
    } else {
      item.image = values.get("image").trim();
      item.caption = values.get("caption").trim();
    }
    const { type, index } = editingItem;
    if (index < 0) config[type].push(item);
    else config[type][index] = item;
    editingItem = null;
    saveConfig();
    renderSite();
    renderAdminPanel();
    return;
  }
  if (event.target.id !== "profile-settings") return;
  event.preventDefault();
  const values = new FormData(event.target);
  config.profile.title = values.get("title").trim();
  config.profile.email = values.get("email").trim();
  config.profile.whatsappNumber = values.get("whatsappNumber").trim();
  config.profile.subtitle = values.get("subtitle").trim();
  config.profile.about = values.get("about").trim();
  Object.keys(config.profile.socials).forEach((name) => {
    config.profile.socials[name] = values.get(`social-${name}`).trim();
  });
  saveConfig();
  renderSite();
  renderAdminPanel();
});
document.getElementById("admin-panel").addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (button) handleCollectionAction(button);
});
document.getElementById("export-config").addEventListener("click", exportConfig);
document.getElementById("preview-site").addEventListener("click", () => {
  closeAdmin();
  window.location.hash = "#home";
  window.location.reload();
});
document.getElementById("admin-logout").addEventListener("click", () => {
  localStorage.removeItem(SESSION_KEY);
  pendingOtp = "";
  showLogin();
  document.getElementById("email-form").hidden = false;
  document.getElementById("otp-form").hidden = true;
  document.getElementById("login-error").textContent = "You have been logged out.";
});

renderSite();
