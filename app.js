"use strict";

const STORAGE_KEY = "simanto-portfolio-config-v2";
const SESSION_KEY = "simanto-portfolio-admin-session-v2";
const SESSION_DURATION = 12 * 60 * 60 * 1000;
const EMAIL_ADDRESS = "mbidhan474@gmail.com";
// EmailJS browser credentials are public identifiers, not secret keys. Restrict the
// EmailJS service to this site's domain; client-side OTP is not strong authentication.
const EMAILJS_SERVICE_ID = "service_mlgyazg";
const EMAILJS_TEMPLATE_ID = "template_eezohki";
const EMAILJS_PUBLIC_KEY = "tbWrPEGftP371tQ8Y";
const OTP_LIFETIME = 10 * 60 * 1000;
const OTP_RESEND_DELAY = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const SOCIAL_NAMES = ["WhatsApp", "Instagram", "Facebook", "YouTube", "Fiverr"];
const CATEGORIES = ["Reels & Shorts", "YouTube", "Motion & AI"];

const DEFAULT_CONFIG = {
  profile: {
    title: "Simanto Mondal",
    subtitle: "I turn raw footage into high-retention YouTube explainers, scroll-stopping vertical reels, expressive motion graphics, and AI-powered video stories.",
    about: "I craft high-retention edits with sharp pacing, thoughtful color, layered sound design, and motion that serves the story. From Premiere Pro and After Effects to modern AI video workflows, I bring every moving part together to make content people remember.",
    whatsappNumber: "",
    email: EMAIL_ADDRESS,
    socials: {
      WhatsApp: "",
      Instagram: "",
      Facebook: "",
      YouTube: "",
      Fiverr: ""
    }
  },
  services: [
    { title: "Short-Form Viral Reels & Shorts", category: "01 / SHORT-FORM", description: "Retention-focused cuts, dynamic captions, punchy sound effects, and platform-ready vertical exports.", price: "Packages from ₹1,500" },
    { title: "YouTube Long-Form & Explainers", category: "02 / LONG-FORM", description: "Story-first editing with clean pacing, purposeful B-roll, and motion graphics that make ideas click.", price: "Packages from ₹5,000" },
    { title: "Motion Graphics & Brand Promos", category: "03 / MOTION DESIGN", description: "Distinctive 2D and 3D text animation, branded sequences, and polished commercial promos.", price: "Packages from ₹3,000" },
    { title: "AI Content & Video Repurposing", category: "04 / AI WORKFLOWS", description: "AI-enhanced visuals, smart clipping, and efficient versions of your best content for every platform.", price: "Custom quote" }
  ],
  projects: [
    { title: "The 30-Second Story", category: "Reels & Shorts", description: "A fast-paced vertical edit concept built around an immediate hook, bold subtitles, and a satisfying payoff.", thumbnailUrl: "https://images.unsplash.com/photo-1492619375914-88005aa9e8fb?auto=format&fit=crop&w=1200&q=85", videoUrl: "" },
    { title: "Ideas Made Clear", category: "YouTube", description: "An explainer edit concept using considered pacing, visual examples, and motion-led transitions.", thumbnailUrl: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1200&q=85", videoUrl: "" },
    { title: "Signal / Noise", category: "Motion & AI", description: "A visual study in typography, texture, and AI-assisted imagery—designed to give a brand a sharper point of view.", thumbnailUrl: "https://images.unsplash.com/photo-1535223289827-42f1e9919769?auto=format&fit=crop&w=1200&q=85", videoUrl: "" },
    { title: "A Better First Frame", category: "Reels & Shorts", description: "A short-form concept focused on thumb-stopping composition, quick visual rhythm, and clean sound design.", thumbnailUrl: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=85", videoUrl: "" }
  ]
};

const clone = (value) => JSON.parse(JSON.stringify(value));
const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const text = (value, fallback = "") => typeof value === "string" ? value : fallback;

function normalizeConfig(value) {
  const saved = value && typeof value === "object" ? value : {};
  const profile = saved.profile && typeof saved.profile === "object" ? saved.profile : {};
  const socials = profile.socials && typeof profile.socials === "object" ? profile.socials : {};
  return {
    profile: {
      ...clone(DEFAULT_CONFIG.profile),
      title: text(profile.title, DEFAULT_CONFIG.profile.title),
      subtitle: text(profile.subtitle, DEFAULT_CONFIG.profile.subtitle),
      about: text(profile.about, DEFAULT_CONFIG.profile.about),
      whatsappNumber: text(profile.whatsappNumber),
      email: text(profile.email, EMAIL_ADDRESS),
      socials: Object.fromEntries(SOCIAL_NAMES.map((name) => [name, text(socials[name])]))
    },
    services: Array.isArray(saved.services) ? saved.services.filter((item) => item && typeof item === "object").map((item) => ({
      title: text(item.title),
      category: text(item.category),
      description: text(item.description),
      price: text(item.price)
    })) : clone(DEFAULT_CONFIG.services),
    projects: Array.isArray(saved.projects) ? saved.projects.filter((item) => item && typeof item === "object").map((item) => ({
      title: text(item.title),
      category: CATEGORIES.includes(item.category) ? item.category : CATEGORIES[0],
      description: text(item.description),
      thumbnailUrl: text(item.thumbnailUrl),
      videoUrl: text(item.videoUrl)
    })) : clone(DEFAULT_CONFIG.projects)
  };
}

function readConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return saved ? normalizeConfig(saved) : clone(DEFAULT_CONFIG);
  } catch (error) {
    console.error("Could not read the saved portfolio configuration.", error);
    return clone(DEFAULT_CONFIG);
  }
}

let config = readConfig();
let activeTab = "profile";
let editingItem = null;
let activeFilter = "All";
let pendingOtp = "";
let otpExpiresAt = 0;
let otpLastSentAt = 0;
let otpAttempts = 0;
let emailJsPromise;

function saveConfig() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    const status = document.getElementById("save-status");
    if (status) status.textContent = `Saved in this browser at ${new Date().toLocaleTimeString()}.`;
    return true;
  } catch (error) {
    console.error("Could not save the portfolio configuration.", error);
    const status = document.getElementById("save-status");
    if (status) status.textContent = "Could not save. Check browser storage permissions and available space.";
    return false;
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
  const path = number ? `/${number}` : "";
  return `https://wa.me${path}?text=${encodeURIComponent(message)}`;
}

function openWhatsApp(message) {
  window.open(getWhatsAppUrl(message), "_blank", "noopener,noreferrer");
}

function renderServices() {
  const target = document.getElementById("service-list");
  target.innerHTML = config.services.map((service, index) => `
    <article class="service-card glass-card" data-tilt>
      <div class="service-card-top"><span class="service-number">0${index + 1}</span><span class="service-arrow" aria-hidden="true">↗</span></div>
      <p class="card-kicker">${escapeHTML(service.category)}</p>
      <h3>${escapeHTML(service.title)}</h3>
      <p class="service-description">${escapeHTML(service.description)}</p>
      <div class="service-card-bottom"><span>${escapeHTML(service.price)}</span><a href="#contact" aria-label="Discuss ${escapeHTML(service.title)}">Discuss <span aria-hidden="true">↗</span></a></div>
    </article>
  `).join("") || '<p class="empty-state">Services are being updated.</p>';
  renderInterestOptions();
  observeReveals();
  enableTilt();
}

function renderInterestOptions() {
  const select = document.getElementById("visitor-type");
  select.innerHTML = '<option value="" selected disabled>Choose one</option>' +
    config.services.map((service) => `<option value="${escapeHTML(service.title)}">${escapeHTML(service.title)}</option>`).join("") +
    '<option value="Other">Other / not sure yet</option>';
}

function renderPortfolio() {
  const target = document.getElementById("portfolio-list");
  const visible = config.projects.filter((project) => activeFilter === "All" || project.category === activeFilter);
  target.innerHTML = visible.map((project, index) => {
    const originalIndex = config.projects.indexOf(project);
    const image = safeUrl(project.thumbnailUrl);
    return `<button class="project-card glass-card reveal" type="button" data-project="${originalIndex}" data-tilt aria-label="Preview ${escapeHTML(project.title)}">
      <span class="project-image">${image ? `<img src="${escapeHTML(image)}" alt="" loading="lazy">` : '<span class="project-placeholder">SM<span>.</span></span>'}
        <span class="project-play" aria-hidden="true">▶</span><span class="project-duration">PROJECT 0${index + 1}</span>
      </span>
      <span class="project-copy"><span class="project-category">${escapeHTML(project.category)}</span><strong>${escapeHTML(project.title)}</strong><span>${escapeHTML(project.description)}</span></span>
      <span class="project-open" aria-hidden="true">↗</span>
    </button>`;
  }).join("") || '<p class="empty-state">No projects in this category yet.</p>';
  document.querySelectorAll(".filter-button").forEach((button) => {
    const category = button.dataset.filter;
    const count = category === "All" ? config.projects.length : config.projects.filter((project) => project.category === category).length;
    button.querySelector("span").textContent = String(count).padStart(2, "0");
    button.classList.toggle("is-active", category === activeFilter);
    button.setAttribute("aria-pressed", String(category === activeFilter));
  });
  observeReveals();
  enableTilt();
}

function renderProfile() {
  const title = config.profile.title.trim().split(/\s+/);
  document.getElementById("hero-title").innerHTML = `${escapeHTML(title.shift() || "Simanto")} <span class="accent-text">${escapeHTML(title.join(" ") || "Mondal")}</span>`;
  document.getElementById("hero-subtitle").textContent = config.profile.subtitle;
  document.getElementById("about-text").textContent = config.profile.about;
  const email = config.profile.email.trim() || EMAIL_ADDRESS;
  const emailLink = document.getElementById("contact-email");
  emailLink.href = `mailto:${encodeURIComponent(email)}`;
  emailLink.innerHTML = `${escapeHTML(email)} <span aria-hidden="true">↗</span>`;
  const icons = {
    WhatsApp: '<path d="M20.5 11.8a8.6 8.6 0 0 1-12.7 7.5L3 20.5l1.3-4.6a8.6 8.6 0 1 1 16.2-4.1Z"/><path d="M8.2 7.8c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.8 1.8c.1.3.1.5-.1.7l-.6.7c-.2.2-.2.4 0 .7.6 1 1.4 1.8 2.4 2.3.3.2.5.2.7-.1l.8-.9c.2-.2.4-.3.7-.2l1.8.8c.3.1.4.3.4.5 0 .3-.2 1.3-.9 1.8-.6.5-1.3.7-2.1.5-.7-.2-1.6-.5-2.7-1.2-1.5-1-2.6-2.4-3-3.1-.4-.7-.9-1.9-.1-3.2Z"/>',
    Instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
    Facebook: '<path d="M14 21v-8h3l.5-4H14V7c0-1.2.4-2 2-2h1.7V1.4C17 1.2 15.8 1 14.4 1 11.4 1 9.5 2.8 9.5 6.1V9H6v4h3.5v8H14Z"/>',
    YouTube: '<path d="M22 12s0-3.2-.4-4.8a2.8 2.8 0 0 0-2-2C17.9 4.7 12 4.7 12 4.7s-5.9 0-7.6.5a2.8 2.8 0 0 0-2 2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.8 2.8 0 0 0 2 2c1.7.5 7.6.5 7.6.5s5.9 0 7.6-.5a2.8 2.8 0 0 0 2-2c.4-1.6.4-4.8.4-4.8Z"/><path d="m10 15.5 5-3.5-5-3.5v7Z"/>',
    Fiverr: '<path d="M18 7h-3V5c0-.7.4-1 1.2-1H18V1h-2.5C12.8 1 11 2.5 11 5v2H8v3h3v11h4V10h3V7Z"/><path d="M4.5 7H2v3h2.5v11h4V7H4.5Z"/>'
  };
  document.getElementById("social-links").innerHTML = SOCIAL_NAMES.map((name) => {
    const url = name === "WhatsApp" && config.profile.whatsappNumber
      ? safeUrl(getWhatsAppUrl("Hi Simanto, I found your portfolio."))
      : safeUrl(config.profile.socials[name]);
    return url ? `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" aria-label="${name}" title="${name}"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg></a>` : "";
  }).join("");
}

function renderSite() {
  renderProfile();
  renderServices();
  renderPortfolio();
}

function getVideoSource(url) {
  const safe = safeUrl(url);
  if (!safe) return null;
  const parsed = new URL(safe);
  const youtubeId = parsed.hostname.includes("youtu.be")
    ? parsed.pathname.slice(1)
    : parsed.hostname.includes("youtube.com")
      ? parsed.searchParams.get("v") || parsed.pathname.match(/\/(?:embed|shorts)\/([^/]+)/)?.[1]
      : "";
  if (youtubeId && /^[\w-]{11}$/.test(youtubeId)) return { type: "embed", url: `https://www.youtube-nocookie.com/embed/${youtubeId}` };
  if (parsed.hostname === "drive.google.com" || parsed.hostname === "docs.google.com") {
    const id = parsed.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || parsed.searchParams.get("id");
    if (id) return { type: "embed", url: `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview` };
  }
  if (/\.(mp4|webm|ogg)(?:$|[?#])/i.test(safe)) return { type: "video", url: safe };
  return { type: "link", url: safe };
}

function openProject(index) {
  const project = config.projects[index];
  if (!project) return;
  const modal = document.getElementById("preview-modal");
  const media = document.getElementById("preview-media");
  const source = getVideoSource(project.videoUrl);
  if (source?.type === "embed") {
    media.innerHTML = `<iframe src="${escapeHTML(source.url)}" title="${escapeHTML(project.title)} video preview" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
  } else if (source?.type === "video") {
    media.innerHTML = `<video controls playsinline preload="metadata" poster="${escapeHTML(safeUrl(project.thumbnailUrl))}"><source src="${escapeHTML(source.url)}"></video>`;
  } else if (source?.type === "link") {
    media.innerHTML = `<div class="preview-placeholder"><span>↗</span><p>This project opens in a new tab.</p><a class="button button-primary" href="${escapeHTML(source.url)}" target="_blank" rel="noopener noreferrer">Open project</a></div>`;
  } else {
    const image = safeUrl(project.thumbnailUrl);
    media.innerHTML = image ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(project.title)} preview">` : '<div class="preview-placeholder"><span>SM.</span></div>';
  }
  document.getElementById("preview-category").textContent = project.category;
  document.getElementById("preview-title").textContent = project.title;
  document.getElementById("preview-description").textContent = project.description || "A selected video project.";
  modal.hidden = false;
  document.body.classList.add("modal-open");
  document.getElementById("preview-close").focus();
}

function closePreview() {
  document.getElementById("preview-modal").hidden = true;
  document.getElementById("preview-media").replaceChildren();
  if (document.getElementById("admin-modal").hidden) document.body.classList.remove("modal-open");
}

function isSessionActive() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    return Number(session?.expiresAt) > Date.now();
  } catch {
    return false;
  }
}

function openAdmin() {
  const modal = document.getElementById("admin-modal");
  if (!modal.hidden) return;
  modal.hidden = false;
  document.body.classList.add("modal-open");
  document.getElementById("login-error").textContent = "";
  if (isSessionActive()) showDashboard();
  else showLogin();
}

function closeAdmin() {
  document.getElementById("admin-modal").hidden = true;
  if (document.getElementById("preview-modal").hidden) document.body.classList.remove("modal-open");
  if (location.hash === "#admin") history.replaceState(null, "", `${location.pathname}${location.search}#home`);
}

function showLogin() {
  pendingOtp = "";
  document.getElementById("login-view").hidden = false;
  document.getElementById("dashboard-view").hidden = true;
  document.getElementById("otp-form").hidden = true;
  document.getElementById("send-code").disabled = false;
  document.getElementById("login-error").textContent = "";
  document.getElementById("send-code").focus();
}

function showDashboard() {
  document.getElementById("login-view").hidden = true;
  document.getElementById("dashboard-view").hidden = false;
  pendingOtp = "";
  renderAdminPanel();
}

function createOtp() {
  const randomValues = new Uint32Array(1);
  crypto.getRandomValues(randomValues);
  return String(randomValues[0] % 1_000_000).padStart(6, "0");
}

function loadEmailJs() {
  if (window.emailjs) return Promise.resolve(window.emailjs);
  if (emailJsPromise) return emailJsPromise;
  emailJsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js";
    script.async = true;
    script.onload = () => window.emailjs ? resolve(window.emailjs) : reject(new Error("EmailJS loaded without its client library."));
    script.onerror = () => reject(new Error("EmailJS could not be loaded."));
    document.head.appendChild(script);
  });
  return emailJsPromise;
}

async function sendVerificationCode() {
  const error = document.getElementById("login-error");
  const sendButton = document.getElementById("send-code");
  error.textContent = "";
  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
    error.textContent = "Email verification is not configured. Add the EmailJS service ID, template ID, and public key in app.js.";
    return;
  }
  if (Date.now() - otpLastSentAt < OTP_RESEND_DELAY) {
    const seconds = Math.ceil((OTP_RESEND_DELAY - (Date.now() - otpLastSentAt)) / 1000);
    error.textContent = `Please wait ${seconds} seconds before requesting another code.`;
    return;
  }

  sendButton.disabled = true;
  sendButton.textContent = "Sending verification code…";
  try {
    const code = createOtp();
    const emailjs = await loadEmailJs();
    emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
    await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
      to_email: EMAIL_ADDRESS,
      email: EMAIL_ADDRESS,
      recipient: EMAIL_ADDRESS,
      otp: code,
      passcode: code
    });
    pendingOtp = code;
    otpExpiresAt = Date.now() + OTP_LIFETIME;
    otpLastSentAt = Date.now();
    otpAttempts = 0;
    document.getElementById("otp-email").textContent = EMAIL_ADDRESS;
    document.getElementById("otp-form").hidden = false;
    document.getElementById("admin-code").value = "";
    document.getElementById("admin-code").focus();
  } catch (sendError) {
    if (!window.emailjs) emailJsPromise = undefined;
    console.error("EmailJS could not send the admin verification code.", sendError);
    error.textContent = "The verification email could not be sent. Check the EmailJS IDs, template variables, and email service settings.";
  } finally {
    sendButton.disabled = false;
    sendButton.textContent = otpLastSentAt ? "Send a new code" : "Email me a verification code";
  }
}

function field(label, name, value, options = {}) {
  const id = `admin-${name.replace(/[^a-z0-9-]/gi, "-")}`;
  const wideClass = options.wide ? " field-wide" : "";
  const required = options.required ? " required" : "";
  const control = options.multiline
    ? `<textarea id="${id}" name="${escapeHTML(name)}"${required}>${escapeHTML(value)}</textarea>`
    : `<input id="${id}" name="${escapeHTML(name)}" type="${options.type || "text"}" value="${escapeHTML(value)}"${required}>`;
  return `<div class="field${wideClass}"><label for="${id}">${escapeHTML(label)}</label>${control}</div>`;
}

function renderProfilePanel() {
  const profile = config.profile;
  return `<form class="admin-form" id="profile-settings">
    ${field("Hero name", "title", profile.title, { required: true })}
    ${field("Contact email", "email", profile.email, { type: "email", required: true })}
    ${field("WhatsApp number (country code, digits only)", "whatsappNumber", profile.whatsappNumber, { type: "tel" })}
    ${field("Hero headline", "subtitle", profile.subtitle, { wide: true, multiline: true, required: true })}
    ${field("About bio", "about", profile.about, { wide: true, multiline: true, required: true })}
    ${SOCIAL_NAMES.filter((name) => name !== "WhatsApp").map((name) => field(`${name} URL`, `social-${name}`, profile.socials[name], { type: "url" })).join("")}
    <div class="field field-wide"><button class="button button-primary button-small" type="submit">Save profile &amp; links</button></div>
  </form>`;
}

function renderCollectionPanel(type) {
  const items = config[type];
  const label = type === "projects" ? "project" : "service";
  const editor = editingItem?.type === type ? renderCollectionEditor(type, editingItem.item) : "";
  return `<p class="admin-description">Add, edit, reorder, and remove ${type === "projects" ? "portfolio projects" : "services"}. Updates save in this browser as you go.</p>
    <ul class="admin-list">${items.map((item, index) => `<li class="admin-list-item"><div><strong>${escapeHTML(item.title || "Untitled")}</strong><small>${escapeHTML(type === "projects" ? `${item.category} · ${item.videoUrl ? "Preview link set" : "Thumbnail preview"}` : `${item.category} · ${item.price || "No pricing"}`)}</small></div><div class="item-actions"><button type="button" data-action="up" data-type="${type}" data-index="${index}" aria-label="Move up">↑</button><button type="button" data-action="down" data-type="${type}" data-index="${index}" aria-label="Move down">↓</button><button type="button" data-action="edit" data-type="${type}" data-index="${index}">Edit</button><button class="delete-item" type="button" data-action="delete" data-type="${type}" data-index="${index}">Delete</button></div></li>`).join("") || '<li class="empty-state">Nothing here yet. Add your first item below.</li>'}</ul>
    ${editingItem?.type !== type ? `<button class="add-item-button" type="button" data-action="add" data-type="${type}">+ Add ${label}</button>` : ""}
    ${editor}`;
}

function renderCollectionEditor(type, item) {
  const fields = type === "services"
    ? field("Service title", "title", item.title, { required: true }) +
      field("Eyebrow / category", "category", item.category, { required: true }) +
      field("Starting price / package note", "price", item.price) +
      field("Description", "description", item.description, { wide: true, multiline: true, required: true })
    : field("Project title", "title", item.title, { required: true }) +
      `<div class="field"><label for="admin-category">Category</label><select id="admin-category" name="category" required>${CATEGORIES.map((category) => `<option value="${escapeHTML(category)}"${item.category === category ? " selected" : ""}>${escapeHTML(category)}</option>`).join("")}</select></div>` +
      field("Thumbnail image URL", "thumbnailUrl", item.thumbnailUrl, { wide: true, type: "url" }) +
      field("YouTube / Drive / video / project URL", "videoUrl", item.videoUrl, { wide: true, type: "url" }) +
      field("Description", "description", item.description, { wide: true, multiline: true });
  return `<form class="collection-editor admin-form" id="collection-editor"><h3 class="field-wide">${item.title ? "Edit item" : "Add item"}</h3>${fields}<div class="field field-wide editor-actions"><button class="button button-primary button-small" type="submit">Save item</button><button class="button button-outline button-small" type="button" data-action="cancel">Cancel</button></div></form>`;
}

function renderAdminPanel() {
  const panel = document.getElementById("admin-panel");
  panel.innerHTML = activeTab === "profile" ? renderProfilePanel() : renderCollectionPanel(activeTab);
  document.querySelectorAll(".admin-tabs [role=tab]").forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.tab === activeTab)));
}

function handleCollectionAction(button) {
  const { action, type, index: rawIndex } = button.dataset;
  const index = Number(rawIndex);
  if (action === "add") {
    editingItem = { type, index: -1, item: type === "services"
      ? { title: "", category: "", description: "", price: "" }
      : { title: "", category: CATEGORIES[0], description: "", thumbnailUrl: "", videoUrl: "" } };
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
  if (!["add", "edit", "cancel"].includes(action)) saveConfig();
  renderSite();
  renderAdminPanel();
}

function exportConfig() {
  if (!saveConfig()) return;
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = "simanto-portfolio-config.json";
  link.click();
  URL.revokeObjectURL(downloadUrl);
  document.getElementById("save-status").textContent = "Backup downloaded. To publish these defaults, update DEFAULT_CONFIG in app.js.";
}

async function importConfig(file) {
  if (!file) return;
  if (file.size > 1024 * 1024) {
    document.getElementById("save-status").textContent = "Import failed: JSON backups must be smaller than 1 MB.";
    return;
  }
  try {
    const imported = JSON.parse(await file.text());
    if (!imported || typeof imported !== "object" || Array.isArray(imported)) throw new Error("The backup must contain a JSON object.");
    config = normalizeConfig(imported);
    if (!saveConfig()) return;
    editingItem = null;
    renderSite();
    renderAdminPanel();
    document.getElementById("save-status").textContent = "Backup imported and saved in this browser.";
  } catch (error) {
    console.error("Could not import portfolio configuration.", error);
    document.getElementById("save-status").textContent = `Import failed: ${error.message || "invalid JSON file"}`;
  }
}

document.addEventListener("click", (event) => {
  const whatsapp = event.target.closest("[data-whatsapp]");
  if (whatsapp) {
    event.preventDefault();
    openWhatsApp(whatsapp.dataset.whatsapp);
    return;
  }
  const project = event.target.closest("[data-project]");
  if (project) openProject(Number(project.dataset.project));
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
  document.getElementById("primary-menu").classList.remove("is-open");
}));

document.getElementById("portfolio-filters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  renderPortfolio();
});

document.getElementById("inquiry-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const values = new FormData(event.currentTarget);
  const message = [
    "Hi Simanto, I'd like to discuss a project.",
    "",
    `Name: ${values.get("name")}`,
    `Project type: ${values.get("projectType")}`,
    `Budget / timeline: ${values.get("budget") || "Not specified"}`,
    `Brief: ${values.get("message")}`
  ].join("\n");
  openWhatsApp(message);
});

document.getElementById("admin-open").addEventListener("click", () => {
  history.replaceState(null, "", `${location.pathname}${location.search}#admin`);
  openAdmin();
});
document.getElementById("admin-close").addEventListener("click", closeAdmin);
document.getElementById("admin-modal").addEventListener("click", (event) => {
  if (event.target.id === "admin-modal") closeAdmin();
});
document.getElementById("preview-close").addEventListener("click", closePreview);
document.getElementById("preview-modal").addEventListener("click", (event) => {
  if (event.target.id === "preview-modal") closePreview();
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!document.getElementById("preview-modal").hidden) closePreview();
  else if (!document.getElementById("admin-modal").hidden) closeAdmin();
});
window.addEventListener("hashchange", () => {
  if (location.hash === "#admin") openAdmin();
});
document.getElementById("send-code").addEventListener("click", sendVerificationCode);
document.getElementById("resend-code").addEventListener("click", sendVerificationCode);
document.getElementById("otp-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const error = document.getElementById("login-error");
  if (!pendingOtp || Date.now() >= otpExpiresAt) {
    pendingOtp = "";
    error.textContent = "This code has expired. Request a new verification code.";
    return;
  }
  const enteredCode = document.getElementById("admin-code").value.trim();
  if (enteredCode !== pendingOtp) {
    otpAttempts += 1;
    if (otpAttempts >= OTP_MAX_ATTEMPTS) {
      pendingOtp = "";
      error.textContent = "Too many incorrect attempts. Request a new verification code.";
      return;
    }
    error.textContent = `That code didn't match. ${OTP_MAX_ATTEMPTS - otpAttempts} attempts remaining.`;
    return;
  }
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ expiresAt: Date.now() + SESSION_DURATION }));
  } catch (error) {
    console.error("Could not persist the admin session.", error);
  }
  showDashboard();
});
document.querySelector(".admin-tabs").addEventListener("click", (event) => {
  const tab = event.target.closest("[data-tab]");
  if (!tab) return;
  activeTab = tab.dataset.tab;
  editingItem = null;
  renderAdminPanel();
});
document.getElementById("admin-panel").addEventListener("submit", (event) => {
  if (event.target.id === "collection-editor") {
    event.preventDefault();
    const values = new FormData(event.target);
    const item = Object.fromEntries(["title", "category", "description", "price", "thumbnailUrl", "videoUrl"].map((key) => [key, String(values.get(key) || "").trim()]));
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
  config.profile.title = String(values.get("title")).trim();
  config.profile.email = String(values.get("email")).trim();
  config.profile.whatsappNumber = String(values.get("whatsappNumber")).trim();
  config.profile.subtitle = String(values.get("subtitle")).trim();
  config.profile.about = String(values.get("about")).trim();
  SOCIAL_NAMES.forEach((name) => {
    if (name !== "WhatsApp") config.profile.socials[name] = String(values.get(`social-${name}`) || "").trim();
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
document.getElementById("import-config-button").addEventListener("click", () => document.getElementById("import-config").click());
document.getElementById("import-config").addEventListener("change", (event) => {
  importConfig(event.currentTarget.files[0]);
  event.currentTarget.value = "";
});
document.getElementById("preview-site").addEventListener("click", closeAdmin);
document.getElementById("admin-logout").addEventListener("click", () => {
  localStorage.removeItem(SESSION_KEY);
  showLogin();
  document.getElementById("login-error").textContent = "Dashboard locked.";
});

function observeReveals() {
  const elements = document.querySelectorAll(".reveal:not(.is-visible)");
  if (!("IntersectionObserver" in window)) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  elements.forEach((element) => observer.observe(element));
}

function enableTilt() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(pointer: fine)").matches) return;
  document.querySelectorAll("[data-tilt]:not([data-tilt-ready])").forEach((card) => {
    card.dataset.tiltReady = "true";
    card.addEventListener("pointermove", (event) => {
      const bounds = card.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      card.style.setProperty("--tilt-x", `${(0.5 - y) * 5}deg`);
      card.style.setProperty("--tilt-y", `${(x - 0.5) * 5}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  });
}

renderSite();
observeReveals();
enableTilt();
if (location.hash === "#admin") openAdmin();
