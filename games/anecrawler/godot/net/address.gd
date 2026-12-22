class_name Address
extends RefCounted
# Where the relay is, and links that lead a friend straight into a game.

const RELAY := "wss://anemois-game-server.onrender.com/ws"
const LOCAL := "ws://localhost:8787/ws"
# the letters the relay makes codes from: nothing that looks like something else
const LETTERS := "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const LENGTH := 4


# On localhost another relay can be named with ?server=
static func relay(params: Dictionary) -> String:
	if params.has("server"):
		return str(params.server).uri_decode()
	return LOCAL if _here("['localhost','127.0.0.1'].includes(location.hostname) ? '1' : ''") != "" else RELAY


static func link(code: String) -> String:
	return _here("location.origin + location.pathname") + "?join=" + code


# The code in the page's own address, if a friend's link opened it.
static func invited() -> String:
	return code_in(_here("location.search")) if _here("new URLSearchParams(location.search).get('join') || ''") != "" else ""


# Finds a code in what someone typed or pasted: four letters, or a whole link.
static func code_in(text: String) -> String:
	var at := text.find("join=")
	if at >= 0:
		text = text.substr(at + 5, LENGTH)
	var out := ""
	for letter in text.strip_edges().to_upper():
		if LETTERS.contains(letter):
			out += letter
	return out.left(LENGTH)


# Calls back with whatever is pasted into the page. The engine swallows the keys for it, so they are kept from it.
# The result has to be held on to.
static func on_paste(callback: Callable) -> JavaScriptObject:
	if not OS.has_feature("web"):
		return null
	var held := JavaScriptBridge.create_callback(func(args: Array) -> void: callback.call(str(args[0])))
	JavaScriptBridge.eval("""window.anePaste = pasted => {
		window.addEventListener("keydown", e => { if((e.ctrlKey || e.metaKey) && e.code === "KeyV") e.stopImmediatePropagation(); }, true);
		window.addEventListener("paste", e => pasted(e.clipboardData.getData("text")));
	};""", true)
	JavaScriptBridge.get_interface("window").anePaste(held)
	return held


static func _here(script: String) -> String:
	return str(JavaScriptBridge.eval(script, true)) if OS.has_feature("web") else ""
