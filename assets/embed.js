"use strict";

(() => {
    const STORAGE_KEY = "yfw";
    const ACTIVE_CLASS = "yfw";
    const BUTTON_ID = "yfw_button";
    const SVG_NS = "http://www.w3.org/2000/svg";

    const ICON_OPEN = "M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M8 8h8v8H8z";
    const ICON_CLOSE = "M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6";

    const isWatchPage = () => /^\/(watch$|live\/)/.test(location.pathname);
    const isActive = () => document.body.classList.contains(ACTIVE_CLASS);

    // Remembered so the mode survives reloads and moving on to the next video.
    const isWanted = () => localStorage.getItem(STORAGE_KEY) === "true";
    const setWanted = (value) => localStorage.setItem(STORAGE_KEY, String(value));

    // Built with DOM methods: YouTube enforces Trusted Types, so no innerHTML.
    function createIcon() {
        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", "24");
        svg.setAttribute("height", "24");
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("class", "yfw-icon");
        svg.append(path);
        return svg;
    }

    function updateButton() {
        const button = document.getElementById(BUTTON_ID);
        if (!button) return;
        const active = isActive();
        const label = (active ? "Exit full windowed" : "Full windowed") + " (SHIFT + W)";
        button.querySelector(".yfw-tooltip").textContent = label;
        button.setAttribute("aria-label", label);
        button.setAttribute("aria-pressed", String(active));
        button.querySelector("path").setAttribute("d", active ? ICON_CLOSE : ICON_OPEN);
    }

    function render(active) {
        if (active !== isActive()) {
            document.body.classList.toggle(ACTIVE_CLASS, active);
            // Makes the YouTube player measure itself again.
            window.dispatchEvent(new Event("resize"));
        }
        updateButton();
    }

    function toggle(active) {
        setWanted(active);
        render(active);
    }

    function addButton() {
        if (document.getElementById(BUTTON_ID)) return true;
        const controls = document.querySelector("#movie_player .ytp-right-controls");
        const anchor = controls &&
            (controls.querySelector(".ytp-size-button") || controls.querySelector(".ytp-fullscreen-button"));
        if (!anchor) return false;

        const button = document.createElement("button");
        button.id = BUTTON_ID;
        button.type = "button";
        button.className = "ytp-button ytp-full-windowed-button";
        // A real element: YouTube styles the ::before and ::after of its buttons.
        const tooltip = document.createElement("span");
        tooltip.className = "yfw-tooltip";
        button.append(createIcon(), tooltip);
        button.addEventListener("click", () => {
            toggle(!isActive());
            // Otherwise the space bar would press this button instead of pausing.
            button.blur();
        });
        anchor.before(button);
        return true;
    }

    let observer = null;

    function sync() {
        if (location.pathname === "/") setWanted(false);
        render(isWatchPage() && isWanted());

        observer?.disconnect();
        observer = null;
        if (!isWatchPage() || addButton()) {
            updateButton();
            return;
        }
        // The player controls are created some time after the page.
        observer = new MutationObserver(() => {
            if (!addButton()) return;
            observer.disconnect();
            observer = null;
            updateButton();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    function isTyping(event) {
        const target = event.composedPath()[0];
        return target instanceof Element &&
            (target.isContentEditable || target.matches("input, textarea, select"));
    }

    document.addEventListener("keydown", (event) => {
        if (!isWatchPage() || event.repeat || isTyping(event)) return;
        if (event.ctrlKey || event.altKey || event.metaKey) return;

        if (event.key === "Escape") {
            // In real fullscreen, ESC only leaves fullscreen.
            if (isActive() && !document.fullscreenElement) toggle(false);
        } else if (event.shiftKey && event.key.toLowerCase() === "w") {
            toggle(!isActive());
        }
    });

    // YouTube is a single page app: this fires after every in-site navigation.
    document.addEventListener("yt-navigate-finish", sync);
    window.addEventListener("popstate", () => setTimeout(sync));
    sync();
})();
