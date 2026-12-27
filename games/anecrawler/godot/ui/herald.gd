class_name Herald
extends RefCounted
# What is called out at the top edge: the name of a place, what a relic or a feed is, what happened to a friend. One at a time,
# so that no two ever lie on each other, and the game stays free below.

# while others wait, each is cut to this
const HURRY := 1.5
const MOST := 3

# {text, more, left, seconds, place}
var lines: Array[Dictionary] = []


# more: a second, smaller line. place: only a greeting, that a fight sends away.
func call_out(text: String, more := "", seconds := 2.6, place := false) -> void:
	if lines.any(func(line: Dictionary) -> bool: return line.text == text and line.more == more):
		return
	lines.append({"text": text, "more": more, "left": seconds, "seconds": seconds, "place": place})
	while lines.size() > MOST:
		lines.pop_front()


# Trouble with the line stays for as long as it lasts.
func hold(text: String) -> void:
	if lines.is_empty() or lines[0].text != text:
		lines.push_front({"text": text, "more": "", "left": 0.5, "seconds": 0.5, "place": false})
	lines[0].left = maxf(lines[0].left, 0.5)


func advance(dt: float, fighting: bool) -> void:
	if fighting:
		lines = lines.filter(func(line: Dictionary) -> bool: return not line.place)
	if lines.is_empty():
		return
	lines[0].left -= dt
	if lines.size() > 1:
		lines[0].left = minf(lines[0].left, maxf(0.0, HURRY - (lines[0].seconds - lines[0].left)) + 0.2)
	if lines[0].left <= 0.0:
		lines.pop_front()


# lower: a boss's name already stands up there.
func draw(hud: Hud, lower: bool) -> void:
	if lines.is_empty():
		return
	var line := lines[0]
	var a := minf(1.0, minf(line.left * 3.0, (line.seconds - line.left) * 6.0 + 0.2))
	var middle := hud.size.x * 0.5
	var y := 100.0 if lower else 38.0
	var big: bool = line.more != ""
	var font: Font = Type.wide if big else Type.bold
	var words: String = line.text.to_upper() if big else line.text
	var tall := 24 if big else 21
	var wide := maxf(font.get_string_size(words, HORIZONTAL_ALIGNMENT_LEFT, -1, tall).x, Type.bold.get_string_size(line.more, HORIZONTAL_ALIGNMENT_LEFT, -1, 18).x)
	hud._plate(Vector2(middle, y + (4.0 if big else -7.0)), Vector2(wide + 150.0, 64.0 if big else 38.0), a)
	Type.write(hud, words, Vector2(middle, y), tall, Color(Art.BONE if big else Art.EMBER, a), 0.5, font)
	if big:
		Type.write(hud, line.more, Vector2(middle, y + 25), 18, Color(Art.EMBER, a))
