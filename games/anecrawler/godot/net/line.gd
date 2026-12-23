class_name Line
extends RefCounted
# One end of a connection between players. The relay is one kind; the tests have their own, inside one process.
#
# take() gives what happened since the last call:
#   ["room", code]   ["joined"]        the way is open, as host or as guest
#   ["guest", id]    ["left", id]      for a host: someone came or went
#   ["text", id, text]                 a message (a guest gets them from "")
#   ["lost", reason]                   the end. Nothing comes after it.

var _news: Array[Array] = []


func take() -> Array[Array]:
	var news := _news
	_news = []
	return news


func poll(_dt: float) -> void:
	pass


# A guest can only talk to the host, and leaves to empty.
func send(_to: String, _text: String) -> void:
	pass


func kick(_id: String) -> void:
	pass


func close() -> void:
	pass
