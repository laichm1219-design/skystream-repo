// FlixStream for IINA: the sidebar asks, this file talks to the add-on and opens the stream.
const { core, sidebar, event, http, preferences, menu, console } = iina;

const cfg = () => ({
  server: String(preferences.get("server") || "").replace(/\/+$/, ""),
  user: encodeURIComponent(preferences.get("username") || ""),
  pass: encodeURIComponent(preferences.get("password") || ""),
});

async function api(action, extra) {
  const { server, user, pass } = cfg();
  if (!server || !user) throw new Error("Set the server, username and password in IINA Settings → Plugins → FlixStream.");
  const res = await http.get(`${server}/player_api.php?username=${user}&password=${pass}&action=${action}${extra}`);
  const data = typeof res.data === "object" && res.data !== null ? res.data : JSON.parse(res.text || "null");
  if (res.statusCode !== 200) throw new Error("Server answered " + res.statusCode);
  if (data && data.user_info && data.user_info.auth === 0) throw new Error("Wrong username or password.");
  return data;
}

// Replies carry the request id so a slow old search can't overwrite a newer one.
function reply(name, id, work) {
  work.then(
    (data) => sidebar.postMessage(name, { id, data }),
    (e) => sidebar.postMessage(name, { id, error: String(e.message || e) }),
  );
}

event.on("iina.window-loaded", () => {
  sidebar.loadFile("sidebar.html");

  sidebar.onMessage("search", ({ id, query }) =>
    reply("search", id, api("search", "&query=" + encodeURIComponent(query))));

  sidebar.onMessage("seasons", ({ id, show }) =>
    reply("seasons", id, api("get_series_info", "&series_id=" + show).then((d) => {
      const eps = d.episodes || {};
      return Object.keys(eps).map((s) => ({ season: +s, episodes: eps[s].map((e) => ({ id: e.id, num: e.episode_num, title: e.title })) }));
    })));

  // The add-on redirects these links to the actual stream; mpv follows the redirect.
  sidebar.onMessage("play", ({ kind, id, title }) => {
    const { server, user, pass } = cfg();
    core.osd("Finding a stream for " + title + "…");
    core.open(`${server}/${kind === "movie" ? "movie" : "series"}/${user}/${pass}/${id}.m3u8`);
  });
});

menu.addItem(menu.item("Show FlixStream", () => sidebar.show(), { keyBinding: "Meta+Shift+f" }));
console.log("FlixStream plugin loaded");
