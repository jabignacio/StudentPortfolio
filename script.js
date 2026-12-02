/* =====================================
   PORTFOLIO CONTENT + PROJECT CAROUSEL
   Content is loaded from data/portfolio.json.
===================================== */

const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
}[character]));

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value ?? "";
}

function setImage(id, source, alt) {
    const element = document.getElementById(id);
    if (!element || !source) return;
    element.src = source;
    if (alt !== undefined) element.alt = alt;
}

function makeHeading(text, fallbackPrefix, fallbackHighlight) {
    const safeText = escapeHTML(text || `${fallbackPrefix} ${fallbackHighlight}`);
    const splitAt = safeText.lastIndexOf(" ");
    if (splitAt < 0) return safeText;
    return `${safeText.slice(0, splitAt)} <span class="highlight">${safeText.slice(splitAt + 1)}</span>`;
}

function renderAbout(profile) {
    const heading = document.getElementById("about-heading");
    if (heading) heading.innerHTML = makeHeading(profile.aboutHeading, "About", "Me");

    const paragraphs = document.getElementById("about-paragraphs");
    if (paragraphs) {
        paragraphs.innerHTML = (profile.aboutParagraphs || [])
            .map(paragraph => `<p>${escapeHTML(paragraph)}</p>`)
            .join("");
    }

    setImage("about-image", profile.aboutImage, "About me");
}

function renderSkills(skills) {
    const grid = document.getElementById("skills-grid");
    if (!grid) return;

    grid.innerHTML = (skills || []).map(skill => `
        <article class="skill-card" data-skill-id="${escapeHTML(skill.id)}">
            <div class="skill-card-content">
                <h3>${escapeHTML(skill.name)}</h3>
                <p>${escapeHTML(skill.description)}</p>
            </div>
            ${skill.image ? `<img src="${escapeHTML(skill.image)}" alt="" class="skill-image" loading="lazy">` : ""}
        </article>
    `).join("");
}

let currentProject = 0;

function renderProjects(projects) {
    const track = document.getElementById("project-track");
    const indicators = document.getElementById("project-indicators");
    const navigation = document.getElementById("project-navigation");
    if (!track || !indicators) return;

    const validProjects = projects || [];
    track.innerHTML = validProjects.map((project, index) => {
        const images = project.images || [];
        const mainImage = project.initialImage || images[0] || "";
        const thumbnails = images.map((image, imageIndex) => `
            <button class="project-thumb${image === mainImage ? " active" : ""}" type="button"
                aria-label="View ${escapeHTML(project.title)} image ${imageIndex + 1}"
                data-image="${escapeHTML(image)}">
                <img src="${escapeHTML(image)}" alt="" loading="lazy">
            </button>
        `).join("");
        const tags = (project.technologies || []).map(tag => `<span>${escapeHTML(tag)}</span>`).join("");

        return `
            <article class="project-slide" data-project-id="${escapeHTML(project.id)}">
                <div class="project-gallery">
                    <div class="project-main-image">
                        <img src="${escapeHTML(mainImage)}" alt="${escapeHTML(project.title)}" loading="lazy">
                    </div>
                    <div class="project-thumbnails">${thumbnails}</div>
                </div>
                <div class="project-description">
                    <p class="project-category">${escapeHTML(project.category)}</p>
                    <h3>${escapeHTML(project.title)}</h3>
                    <p>${escapeHTML(project.description)}</p>
                    <h4>${escapeHTML(project.technologyHeading || "Technologies Used")}</h4>
                    <div class="project-tags">${tags}</div>
                </div>
            </article>
        `;
    }).join("");

    indicators.innerHTML = validProjects.map((project, index) => `
        <button class="project-dot${index === 0 ? " active" : ""}" type="button"
            aria-label="Project ${index + 1}" data-project-index="${index}"></button>
    `).join("");

    currentProject = 0;
    if (navigation) navigation.hidden = validProjects.length < 2;
    updateProjectPosition();
}

function updateProjectPosition() {
    const track = document.getElementById("project-track");
    const dots = document.querySelectorAll(".project-dot");
    if (!track) return;

    track.style.transform = `translateX(-${currentProject * 100}%)`;
    dots.forEach((dot, index) => dot.classList.toggle("active", index === currentProject));
}

function showProject(index) {
    const slides = document.querySelectorAll(".project-slide");
    if (!slides.length) return;
    currentProject = (index + slides.length) % slides.length;
    updateProjectPosition();
}

function renderPortfolio(data) {
    const profile = data.profile || {};
    const headings = data.sectionHeadings || {};
    const contact = data.contact || {};
    const footer = data.footer || {};

    const heroName = document.getElementById("hero-name");
    if (heroName) {
        heroName.innerHTML = `${escapeHTML(profile.nameFirst || "")}<br><span class="highlight">${escapeHTML(profile.nameLast || "")}</span>`;
    }
    setText("hero-title", profile.title);
    setImage("hero-character", profile.heroCharacterImage, "Portfolio character artwork");

    renderAbout(profile);

    const skillsHeading = document.getElementById("skills-heading");
    if (skillsHeading) skillsHeading.innerHTML = makeHeading(headings.skills, "Technical", "Skills");
    renderSkills(data.skills);

    const projectsHeading = document.getElementById("projects-heading");
    if (projectsHeading) projectsHeading.innerHTML = makeHeading(headings.projects, "Featured", "Projects");
    renderProjects(data.projects);

    const contactHeading = document.getElementById("contact-heading");
    if (contactHeading) contactHeading.innerHTML = makeHeading(headings.contact, "My", "Contact");
    setText("contact-description", contact.description);

    const contactLink = document.getElementById("contact-link");
    if (contactLink) {
        contactLink.textContent = contact.linkText || "Visit My GitHub";
        contactLink.href = contact.url || "#";
    }

    setText("footer-copyright", footer.copyright);
    setText("footer-credit", footer.credit);
}

async function loadPortfolio() {
    try {
        const response = await fetch("data/portfolio.json", { cache: "no-store" });
        if (!response.ok) throw new Error(`Could not load portfolio data (${response.status}).`);
        const data = await response.json();
        renderPortfolio(data);
    } catch (error) {
        console.error("Portfolio loading error:", error);
        const content = document.getElementById("portfolio-content");
        if (content) {
            content.innerHTML = `<section class="section"><h2>Portfolio content could not be loaded.</h2><p>Please run this site through a local web server (such as VS Code Live Server) and confirm that <code>data/portfolio.json</code> exists.</p></section>`;
        }
    }
}

// Carousel arrows and project indicators.
document.getElementById("project-prev")?.addEventListener("click", () => showProject(currentProject - 1));
document.getElementById("project-next")?.addEventListener("click", () => showProject(currentProject + 1));
document.getElementById("project-indicators")?.addEventListener("click", event => {
    const dot = event.target.closest(".project-dot");
    if (dot) showProject(Number(dot.dataset.projectIndex));
});

// Project image thumbnail selection (event delegation supports dynamically rendered slides).
document.getElementById("project-track")?.addEventListener("click", event => {
    const thumbnail = event.target.closest(".project-thumb");
    if (!thumbnail) return;

    const slide = thumbnail.closest(".project-slide");
    const mainImage = slide?.querySelector(".project-main-image img");
    if (!mainImage) return;

    mainImage.src = thumbnail.dataset.image;
    mainImage.alt = `${slide.querySelector(".project-description h3")?.textContent || "Project"} preview`;
    slide.querySelectorAll(".project-thumb").forEach(item => item.classList.toggle("active", item === thumbnail));
});

loadPortfolio();
