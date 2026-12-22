class_name Page
extends RefCounted
## What only the web page around the game can do. Elsewhere all of it does nothing.

# Browsers stop requestAnimationFrame in a hidden tab, which would freeze everybody when the host looks at
# another one. The engine looks it up at every frame, so while the page is hidden a worker's timer calls back.
# One tick is asked for at a time: a slow page would never get through a queue of them.
const KEEP_RUNNING := """(() => {
	if(window.anezAwake) return;
	window.anezAwake = true;
	const real = window.requestAnimationFrame.bind(window), cancel = window.cancelAnimationFrame.bind(window);
	const waiting = new Map();
	let made = 0;
	const timer = new Worker(URL.createObjectURL(new Blob(["onmessage = () => setTimeout(() => postMessage(0), 33)"])));
	const call = id => {
		const one = waiting.get(id);
		if(!one) return;
		waiting.delete(id);
		cancel(one.real);
		one.back(performance.now());
	};
	window.requestAnimationFrame = back => {
		const id = ++made;
		waiting.set(id, {back, real: real(() => call(id))});
		return id;
	};
	window.cancelAnimationFrame = id => {
		cancel(waiting.get(id)?.real);
		waiting.delete(id);
	};
	timer.onmessage = () => {
		if(!document.hidden) return;
		for(const id of [...waiting.keys()]) call(id);
		timer.postMessage(0);
	};
	document.addEventListener("visibilitychange", () => { if(document.hidden) timer.postMessage(0); });
	if(document.hidden) timer.postMessage(0);
})()"""

# The engine swallows every key, so the browser never gets to paste. Ctrl+V is kept from it.
const LISTEN := """(() => {
	window.anezPasted = "";
	window.addEventListener("keydown", e => { if((e.ctrlKey || e.metaKey) && e.code === "KeyV") e.stopImmediatePropagation(); }, true);
	window.addEventListener("paste", e => { window.anezPasted = e.clipboardData?.getData("text") ?? ""; });
})()"""


static func run(code: String) -> Variant:
	return JavaScriptBridge.eval(code, true) if OS.has_feature("web") else null


static func keep_running() -> void:
	run(KEEP_RUNNING)


static func hidden() -> bool:
	return str(run("String(document.hidden)")) == "true"


static func listen() -> void:
	run(LISTEN)


## What was pasted since the last call.
static func pasted() -> String:
	var text: Variant = run("(() => { const t = window.anezPasted; window.anezPasted = ''; return t; })()")
	return text if text is String else ""


static func invite(code: String) -> String:
	var page: Variant = run("location.origin + location.pathname")
	return "%s?room=%s" % [page if page is String else "", code]


static func is_local() -> bool:
	return not OS.has_feature("web") or str(run("location.hostname")) in ["localhost", "127.0.0.1"]


## The code out of whatever somebody typed or pasted, also out of a whole invite link.
static func code_in(text: String) -> String:
	var at := text.find("room=")
	if at >= 0:
		text = text.substr(at + 5, 4)
	var out := ""
	for c in text.to_upper():
		if (c >= "A" and c <= "Z") or (c >= "0" and c <= "9"):
			out += c
	return out.left(4)
