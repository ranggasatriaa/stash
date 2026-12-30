const $ = (id) => document.getElementById(id);
const say = (text) => ($("status").textContent = text);
let settings;
let tab;

async function init() {
    settings = await browser.storage.local.get(["url", "token"]);
    if (!settings.url || !settings.token) {
        await browser.runtime.openOptionsPage();
        window.close();
        return;
    }
    [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    $("title").value = tab.title ?? "";
    if (!/^https?:/.test(tab.url ?? "")) {
        $("save").disabled = true;
        say("Only http and https pages can be saved.");
    }
}

$("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    $("save").disabled = true;
    say("Saving…");
    const categories = [
        ...document.querySelectorAll("[name=category]:checked"),
    ].map((box) => box.value);
    const typed = $("tags")
        .value.split(",")
        .map((tag) => tag.trim().replace(/^#/, ""))
        .filter(Boolean);
    try {
        const response = await fetch(`${settings.url}/api/v1/resources`, {
            method: "POST",
            credentials: "omit",
            redirect: "error", // never forward the token to another address
            headers: {
                Authorization: `Bearer ${settings.token}`,
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                url: tab.url,
                title: $("title").value.trim() || null,
                tags: [...new Set([...categories, ...typed])],
                personal_notes: $("notes").value.trim() || null,
            }),
        });
        const body = await response.json().catch(() => ({}));
        if (response.ok) {
            say(
                body.meta?.duplicates?.length
                    ? "Saved. You already had a similar link."
                    : "Saved.",
            );
            return; // keep the button disabled so a second click cannot save twice
        }
        say(
            response.status === 401
                ? "Stash rejected the token. Update it in the extension settings."
                : (body.error?.message ??
                      body.message ??
                      `Stash returned error ${response.status}.`),
        );
    } catch {
        say(
            "Could not reach Stash. Check the address and site permission in the extension settings.",
        );
    }
    $("save").disabled = false;
});

init();
