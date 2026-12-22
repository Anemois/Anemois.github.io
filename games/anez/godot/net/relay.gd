class_name Relay
extends RefCounted
## The line to the relay (server/server.js): opens a room or joins one, keeps trying while the server wakes up,
## and passes texts along.

enum {CALLING, OPEN, GONE}

const SERVER := "wss://anemois-game-server.onrender.com/ws"
const LOCAL := "ws://localhost:8787/ws"
const PATIENCE := 100.0  # seconds a guest waits for the server; a host tries for ever
const ENOUGH := 48 * 1024  # bytes waiting on our side: the line is backed up

var state := CALLING
var code := ""
var hosting := false
var why := ""  # the reason it is GONE, in plain words
var waited := 0.0  # seconds without a line
var inbox: Array[Array] = []  # what ("room", "joined", "guest", "left", "text", "gone"), key, text

var _url := ""
var _socket: WebSocketPeer
var _pause := 0.0
var _try := 0.0
var _greeted := false


func _init(url: String, code_ := "") -> void:
	_url = url
	code = code_
	hosting = code.is_empty()
	_call()


func _call() -> void:
	_socket = WebSocketPeer.new()
	_socket.inbound_buffer_size = 1 << 20
	_socket.outbound_buffer_size = 1 << 20
	_socket.max_queued_packets = 4096
	_try = 0.0
	_greeted = false
	if _socket.connect_to_url(_url) != OK:
		_socket = null
		_pause = 3.0


func poll(dt: float) -> void:
	if state == GONE:
		return
	if state == CALLING:
		waited += dt
		if waited > PATIENCE and not hosting:
			_end("THE SERVER CAN'T BE REACHED. TRY AGAIN IN A MINUTE")
			return
	if not _socket:
		_pause -= dt
		if _pause <= 0.0:
			_call()
		return
	_try += dt
	_socket.poll()
	var now := _socket.get_ready_state()
	if now == WebSocketPeer.STATE_OPEN and not _greeted:  # on the web it opens between two polls
		_greeted = true
		_socket.send_text(JSON.stringify({"t": "host", "game": "anez", "v": 2} if hosting else {"t": "join", "code": code, "v": 2}))
	while _socket and _socket.get_available_packet_count() > 0:
		_read(_socket.get_packet().get_string_from_utf8())
	if not _socket or state == GONE:
		return
	if now == WebSocketPeer.STATE_CLOSED or (now == WebSocketPeer.STATE_CONNECTING and _try > 30.0):
		var reason := _socket.get_close_reason()
		_socket = null
		_pause = 2.0
		if state == OPEN:
			if hosting:  # a new room, with a new code
				inbox.append(["lost", "", ""])
				state = CALLING
				waited = 0.0
				code = ""
			else:
				_end("THE HOST LEFT" if reason == "the host left" else "THE LINE BROKE")


func _read(text: String) -> void:
	if text.begins_with("<"):
		inbox.append(["text", "", text.substr(1)])
	elif text.begins_with("."):
		var gap := text.find(" ")
		if gap > 1:
			inbox.append(["text", text.substr(1, gap - 1), text.substr(gap + 1)])
	else:
		var said := Wire.to_json(text)
		match said.get("t"):
			"room":
				code = str(said.get("code"))
				state = OPEN
				inbox.append(["room", "", ""])
			"joined":
				state = OPEN
				inbox.append(["joined", "", ""])
			"guest", "left":
				inbox.append([said.t, str(said.get("id")), ""])
			"error":
				var reason := str(said.get("reason")).to_upper().left(60)
				if hosting:
					_socket = null
					_pause = 5.0
				else:
					_end(reason)


func _end(reason: String) -> void:
	state = GONE
	why = reason
	inbox.append(["gone", "", reason])
	close()


func send(key: String, text: String) -> void:
	if _socket and state == OPEN:
		_socket.send_text((">%s %s" % [key, text]) if hosting else ("^" + text))


func kick(key: String) -> void:
	if _socket and state == OPEN:
		_socket.send_text(JSON.stringify({"t": "kick", "id": key}))


func free_line() -> bool:
	return _socket != null and _socket.get_current_outbound_buffered_amount() < ENOUGH


func close() -> void:
	if _socket:
		_socket.close()
		_socket = null
