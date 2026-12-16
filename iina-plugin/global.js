// Runs once for all of IINA: the FlixStream window, which works with no video open.
const { global, menu, standaloneWindow, preferences } = iina;

const cfg = () => ({
  server: String(preferences.get("server") || "").replace(/\/+$/, ""),
  user: encodeURIComponent(preferences.get("username") || ""),
  pass: encodeURIComponent(preferences.get("password") || ""),
});

function showWindow() {
  standaloneWindow.loadFile("sidebar.html");
  standaloneWindow.setProperty({ title: "FlixStream", resizable: true, fullSizeContentView: false, hideTitleBar: false });
  standaloneWindow.setFrame(420, 560);
  standaloneWindow.onMessage("config", () => standaloneWindow.postMessage("config", cfg()));
  // Only the global entry can open a new player window; the add-on redirects this link to the stream.
  standaloneWindow.onMessage("play", ({ kind, id, title }) => {
    const { server, user, pass } = cfg();
    standaloneWindow.postMessage("status", { text: "Opening " + title + "…" });
    try {
      global.createPlayerInstance({ url: `${server}/${kind === "movie" ? "movie" : "series"}/${user}/${pass}/${id}.m3u8` });
    } catch (e) {
      standaloneWindow.postMessage("status", { text: "Couldn't open a player: " + e });
    }
  });
  standaloneWindow.open();
}

menu.addItem(menu.item("Open FlixStream Window", showWindow));
global.onMessage("showWindow", showWindow);
