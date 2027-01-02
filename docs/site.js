const views = [...document.querySelectorAll(".view")];
function navigate() {
    const active =
        views.find((section) => "#" + section.id === location.hash) || views[0];
    for (const section of views) section.hidden = section !== active;
    for (const link of document.querySelectorAll("nav a")) {
        if (link.hash === "#" + active.id)
            link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    }
    document.title =
        document.querySelector(".brand").textContent +
        " · " +
        document.querySelector("nav [aria-current]").textContent;
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event("viewchange"));
}
window.addEventListener("hashchange", navigate);
navigate();
const art = document.querySelector(".art canvas");
KanzoField.mount(art, {
    control: document.querySelector("#motion"),
    form: art.dataset.form,
    ink: getComputedStyle(document.body).getPropertyValue("--kp-ink"),
    accent: "#fff",
    period: 46,
});
