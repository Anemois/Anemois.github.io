class_name Awake
extends RefCounted
# A browser draws nothing in a hidden tab, and Godot stops with it. The world of a shared game has to go on, so while the
# page is hidden a small worker, whose clock the browser leaves alone, calls the game about 30 times a second.

signal hidden(away: bool)
signal tick

const SCRIPT := """
window.aneAwake = (tick, hidden) => {
	const beat = "let timer = 0; onmessage = e => { clearInterval(timer); if(e.data) timer = setInterval(() => postMessage(0), 33); };";
	let worker = null;
	try{
		worker = new Worker(URL.createObjectURL(new Blob([beat], {type: "text/javascript"})));
		worker.onmessage = () => { if(document.hidden) tick(); };
	}
	catch{}
	document.addEventListener("visibilitychange", () => {
		worker?.postMessage(document.hidden);
		hidden(document.hidden);
	});
};
"""

# JavaScript only keeps what is still held here
var _tick: JavaScriptObject
var _hidden: JavaScriptObject


func _init() -> void:
	if not OS.has_feature("web"):
		return
	_tick = JavaScriptBridge.create_callback(func(_args: Array) -> void: tick.emit())
	_hidden = JavaScriptBridge.create_callback(func(args: Array) -> void: hidden.emit(bool(args[0])))
	JavaScriptBridge.eval(SCRIPT, true)
	JavaScriptBridge.get_interface("window").aneAwake(_tick, _hidden)
