// FlixStream for IINA: the sidebar searches the add-on; this file hands it the settings and opens streams.
const { core, sidebar, event, preferences, menu, console } = iina;

const cfg = () => ({
  server: String(preferences.get("server") || "").replace(/\/+$/, ""),
  user: encodeURIComponent(preferences.get("username") || ""),
  pass: encodeURIComponent(preferences.get("password") || ""),
});

// The sidebar fetches from the add-on itself: IINA blocks plain-http requests made from this side
// (App Transport Security) but lets its web views load anything. This side hands it the settings
// and opens the streams it picks.
function setup() {
  sidebar.loadFile("sidebar.html"); // message handlers are registered after it, like IINA's own plugins
  sidebar.onMessage("config", () => sidebar.postMessage("config", cfg()));
  // The add-on redirects these links to the actual stream; mpv follows the redirect.
  sidebar.onMessage("play", ({ kind, id, title }) => {
    const { server, user, pass } = cfg();
    core.osd("Finding a stream for " + title + "…");
    core.open(`${server}/${kind === "movie" ? "movie" : "series"}/${user}/${pass}/${id}.m3u8`);
  });
}
event.on("iina.window-loaded", setup);
// A plugin installed or reloaded while a player is open never sees window-loaded; with no window
// yet loadFile throws, and the event above does the setup instead.
try { setup(); } catch (e) {}

menu.addItem(menu.item("Show FlixStream", () => sidebar.show()));
console.log("FlixStream plugin loaded");
