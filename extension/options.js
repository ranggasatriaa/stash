const $ = (id) => document.getElementById(id);

browser.storage.local.get(["url", "token"]).then(({ url = "", token = "" }) => {
    $("url").value = url;
    $("token").value = token;
});

$("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const url = new URL($("url").value);
    if (url.protocol !== "https:") {
        $("status").textContent = "The address must start with https://";
        return;
    }
    // Must be the first await: Firefox only shows the prompt directly after a click.
    const granted = await browser.permissions.request({
        origins: [`https://${url.hostname}/*`],
    });
    if (!granted) {
        $("status").textContent =
            "Not saved: the extension needs access to this address.";
        return;
    }
    await browser.storage.local.set({
        url: url.origin,
        token: $("token").value.trim(),
    });
    $("status").textContent = "Saved. Open a page and click the Stash button.";
});
