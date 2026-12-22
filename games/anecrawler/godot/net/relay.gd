class_name Relay
extends Line
# The way through the site's game server (server/server.js). It sleeps when nobody plays and takes up to a minute to wake,
# so a connection that fails before it ever stood is tried again for a while.

const PATIENCE := 75.0
const PAUSE := 2.0
# an attempt the sleeping server neither takes nor refuses
const HANGS := 30.0

# seconds spent trying, until the way is open
var waited := 0.0
var _url := ""
var _hello := ""
var _socket: WebSocketPeer
var _greeted := false
var _settled := false
var _over := false
var _attempt := 0.0
# for trying out a slow line on localhost: every message rests this long, both ways
var _lag := 0.0
var _time := 0.0
var _coming: Array[Array] = []
var _going: Array[Array] = []


func _init(url: String, hello: Dictionary, lag := 0.0) -> void:
	_url = url
	_hello = JSON.stringify(hello)
	_lag = lag
	_connect()


func _connect() -> void:
	_attempt = 0.0
	_greeted = false
	_socket = WebSocketPeer.new()
	_socket.inbound_buffer_size = 1 << 19
	_socket.outbound_buffer_size = 1 << 19
	_socket.connect_to_url(_url)


func poll(dt: float) -> void:
	if _over:
		return
	_time += dt
	_attempt += dt
	if not _settled:
		waited += dt
	_socket.poll()
	var state := _socket.get_ready_state()
	if state == WebSocketPeer.STATE_OPEN and not _greeted:
		_greeted = true
		_socket.send_text(_hello)
	while _socket.get_available_packet_count() > 0:
		_coming.append([_time + _lag, _socket.get_packet().get_string_from_utf8()])
	while not _coming.is_empty() and _coming[0][0] <= _time and not _over:
		_hear(_coming.pop_front()[1])
	while not _going.is_empty() and _going[0][0] <= _time and state == WebSocketPeer.STATE_OPEN:
		_socket.send_text(_going.pop_front()[1])
	if _over:
		return
	if state == WebSocketPeer.STATE_CLOSED:
		_closed()
	elif not _greeted and _attempt > HANGS and waited < PATIENCE:
		_socket.close()
		_connect()


func _closed() -> void:
	if _settled or _greeted and _socket.get_close_reason() != "":
		_end(_socket.get_close_reason())
	elif waited > PATIENCE:
		_end("no connection")
	elif _attempt > PAUSE:
		_connect()


func _end(reason: String) -> void:
	_over = true
	_news.append(["lost", reason])


func _hear(text: String) -> void:
	if text.begins_with("<"):
		_news.append(["text", "", text.substr(1)])
		return
	if text.begins_with("."):
		var gap := text.find(" ")
		_news.append(["text", text.substr(1, gap - 1), text.substr(gap + 1)])
		return
	var message: Variant = Wire.read(text)
	if message == null:
		return
	match message.get("t", ""):
		"room":
			_settled = true
			_news.append(["room", message.code])
		"joined":
			_settled = true
			_news.append(["joined"])
		"guest", "left":
			_news.append([message.t, message.id])
		"error":
			_end(message.reason)


func send(to: String, text: String) -> void:
	_push("^" + text if to == "" else ">%s %s" % [to, text])


func kick(id: String) -> void:
	_push(JSON.stringify({"t": "kick", "id": id}))


func _push(text: String) -> void:
	if _over:
		return
	if _lag > 0.0:
		_going.append([_time + _lag, text])
	elif _socket.get_ready_state() == WebSocketPeer.STATE_OPEN:
		_socket.send_text(text)


func close() -> void:
	_over = true
	_socket.close()
