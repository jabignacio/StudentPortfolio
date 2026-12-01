
/* =====================================
   PROJECT SHOWCASE CAROUSEL
===================================== */

const projectTrack = document.querySelector(".project-track");
const projectSlides = document.querySelectorAll(".project-slide");

const projectPrev = document.getElementById("project-prev");
const projectNext = document.getElementById("project-next");

const projectDots = document.querySelectorAll(".project-dot");

let currentProject = 0;

function showProject(index) {

    // Keep the index within the available projects
    if (index < 0) {
        index = projectSlides.length - 1;
    }

    if (index >= projectSlides.length) {
        index = 0;
    }

    currentProject = index;

    // Slide to the selected project
    projectTrack.style.transform =
        `translateX(-${currentProject * 100}%)`;

    // Update navigation indicators
    projectDots.forEach((dot, i) => {
        dot.classList.toggle("active", i === currentProject);
    });

}


// Previous project
projectPrev.addEventListener("click", () => {
    showProject(currentProject - 1);
});


// Next project
projectNext.addEventListener("click", () => {
    showProject(currentProject + 1);
});


// Direct project selection
projectDots.forEach((dot, index) => {

    dot.addEventListener("click", () => {
        showProject(index);
    });

});


// =====================================
// PROJECT IMAGE THUMBNAILS
// =====================================

projectSlides.forEach(slide => {

    const mainImage = slide.querySelector(".project-main-image img");
    const thumbnails = slide.querySelectorAll(".project-thumb");

    thumbnails.forEach(thumb => {

        thumb.addEventListener("click", () => {

            const thumbnailImage = thumb.querySelector("img");

            // Change the main preview
            mainImage.src = thumbnailImage.src;
            mainImage.alt = thumb.getAttribute("aria-label") || "Project image";

            // Update selected thumbnail
            thumbnails.forEach(item => {
                item.classList.remove("active");
            });

            thumb.classList.add("active");

        });

    });

});
