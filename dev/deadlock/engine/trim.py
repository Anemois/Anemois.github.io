#!/usr/bin/env python3
"""Takes out of Godot's source what the Deadlock office never uses, before build.sh compiles it: what no build option turns off.

    python3 trim.py <folder of the source>      once, on fresh source; stops if a line it looks for isn't there

Every megabyte of the engine is 0.25 MB to fetch and a fiftieth of a second of the start: a browser compiles each function when it first
runs, and Godot registers every method of every class before anything is drawn. If a script of the room needs something that is gone, the
browser's console says so by name ("nonexistent function"), and `room.py check` doesn't, as it runs the whole Godot.
"""

import re
import sys
from pathlib import Path

ROOT = Path(sys.argv[1])
WHY = "\t// Deadlock office: "


def edit(name, *pairs):
    file = ROOT / name
    text = file.read_text()
    for old, new in pairs:
        if text.count(old) != 1:
            sys.exit(f"{name}: {text.count(old)} times, not once: {old[:90]!r}")
        text = text.replace(old, new)
    file.write_text(text)


def body(text, head):
    """Where the body of the function that starts with `head` begins and ends."""
    at = text.index("{\n", text.index("\n" + head)) + 2
    return at, text.index("\n}\n", at) + 1


# ------------------------------------------------------------ classes that scripts never call: only their signals stay

SILENT = {
    "servers/rendering/rendering_server.cpp": ["RenderingServer"], "servers/rendering/rendering_device.cpp": ["RenderingDevice"], "servers/display/display_server.cpp": ["DisplayServer"],
    "servers/display/accessibility_server.cpp": ["AccessibilityServer"], "servers/display/native_menu.cpp": ["NativeMenu"], "servers/text/text_server.cpp": ["TextServer", "TextServerManager"],
    "servers/text/text_server_extension.cpp": ["TextServerExtension"], "servers/audio/audio_server.cpp": ["AudioServer"], "servers/camera/camera_server.cpp": ["CameraServer"],
    "core/io/http_client.cpp": ["HTTPClient"], "core/io/ip.cpp": ["IP"], "core/input/input.cpp": ["Input"], "core/input/input_map.cpp": ["InputMap"], "core/os/time.cpp": ["Time"], "core/math/expression.cpp": ["Expression"],
    "core/object/script_language_extension.cpp": ["ScriptExtension", "ScriptLanguageExtension"], "core/core_bind.cpp": ["Geometry2D", "Geometry3D", "Marshalls"], "main/performance.cpp": ["Performance"],
    "scene/main/window.cpp": ["Window"], "scene/main/canvas_item.cpp": ["CanvasItem"], "scene/gui/control.cpp": ["Control"], "scene/gui/label.cpp": ["Label"], "scene/resources/font.cpp": ["Font", "FontFile", "FontVariation"],
    "scene/resources/theme.cpp": ["Theme"], "scene/resources/text_line.cpp": ["TextLine"], "scene/resources/text_paragraph.cpp": ["TextParagraph"], "scene/resources/particle_process_material.cpp": ["ParticleProcessMaterial"],
}
for name, classes in SILENT.items():
    file = ROOT / name
    text = file.read_text()
    for c in classes:
        # (core_bind.cpp has them inside a namespace, by their plain names)
        a, b = body(text, f"void {c}::_bind_methods() {{")
        signals = re.findall(r"^\tADD_SIGNAL\(.*\);$", text[a:b], re.M)
        text = text[:a] + WHY + "only the signals\n" + "".join(s + "\n" for s in signals) + text[b:]
    file.write_text(text)


# ------------------------------------------------------------ constants by name (KEY_A, ERR_BUSY): no script of the room uses one

text = (ROOT / "core/core_constants.cpp").read_text()
a, b = body(text, "void register_global_constants() {")
(ROOT / "core/core_constants.cpp").write_text(text[:a] + WHY + "no script of the room names one\n" + text[b:])


# ------------------------------------------------------------ the renderers for Vulkan, which a call in the server's list kept in

edit("servers/rendering/rendering_device.cpp", ("RenderingDevice *RenderingDevice::create_local_device() {\n", "RenderingDevice *RenderingDevice::create_local_device() {\n#if 1 // Deadlock office\n\treturn nullptr;\n#else\n"))
text = (ROOT / "servers/rendering/rendering_device.cpp").read_text()
a, b = body(text, "RenderingDevice *RenderingDevice::create_local_device() {")
(ROOT / "servers/rendering/rendering_device.cpp").write_text(text[:b] + "#endif\n" + text[b:])


# ------------------------------------------------------------ no theme: no fonts, icons and boxes are made or linked

text = (ROOT / "scene/theme/default_theme.cpp").read_text()
a, b = body(text, "void make_default_theme(")
(ROOT / "scene/theme/default_theme.cpp").write_text(text[:a] + WHY + "it has no interface\n\tRef<Theme> t;\n\tt.instantiate();\n\tThemeDB::get_singleton()->set_default_theme(t);\n" + text[b:])


# ------------------------------------------------------------ shaders: 54 programs were compiled before the first picture, of which it drew with a dozen

edit("drivers/gles3/shader_gles3.cpp",
     # each when it is first drawn with (_version_bind_shader does that already)
     ("\t\tVersion::Specialization spec;\n\t\t_compile_specialization(spec, i, p_version, specialization_default_mask);\n\t\tp_version->variants[i].insert(specialization_default_mask, spec);\n", "\t" + WHY + "compiled when it is first drawn with, as most never are\n"),
     # asking for each stage waits for the driver twice; a broken stage fails the link, which is asked
     *[(f"\t\tglGetShaderiv(spec.{stage}, GL_COMPILE_STATUS, &status);\n", "\t" + WHY + "only the link is asked for\n\t\tstatus = GL_TRUE;\n") for stage in ("vert_id", "frag_id")])
# and four that are bound once at the start and never drawn with
for name, line in {
    "drivers/gles3/rasterizer_scene_gles3.cpp": "\t\tmaterial_storage->shaders.scene_shader.version_bind_shader(scene_globals.shader_default_version, SceneShaderGLES3::MODE_COLOR);\n",
    "drivers/gles3/effects/copy_effects.cpp": "\tcopy.shader.version_bind_shader(copy.shader_version, CopyShaderGLES3::MODE_DEFAULT);\n",
    "drivers/gles3/effects/post_effects.cpp": "\tpost.shader.version_bind_shader(post.shader_version, PostShaderGLES3::MODE_DEFAULT);\n",
    "drivers/gles3/effects/feed_effects.cpp": "\tfeed.shader.version_bind_shader(feed.shader_version, FeedShaderGLES3::MODE_DEFAULT);\n",
}.items():
    edit(name, (line, ""))

# and what ready-made materials say that nothing here uses: each was read and translated at every start
for name, shaders in {
    "drivers/gles3/storage/particles_storage.cpp": ["particles_shader.default"], "drivers/gles3/storage/texture_storage.cpp": ["tex_blit_shader.default"],
    "drivers/gles3/rasterizer_canvas_gles3.cpp": ["default_canvas_group", "default_clip_children"], "drivers/gles3/rasterizer_scene_gles3.cpp": ["scene_globals.overdraw"],
}.items():
    text = (ROOT / name).read_text()
    for one in shaders:
        for part in (r'\t\tmaterial_storage->shader_set_code\(%s_shader, R"\(.*?\)"\);\n', r"\t\tmaterial_storage->material_set_shader\(%s_material, %s_shader\);\n"):
            part = part.replace("%s", re.escape(one))
            if len(re.findall(part, text, re.S)) != 1:
                sys.exit(f"{name}: no {part!r}")
            text = re.sub(part, "", text, flags=re.S)
    (ROOT / name).write_text(text)
edit("scene/register_scene_types.cpp", ("\t\tColorPickerShape::init_shaders();\n\t\tGraphEdit::init_shaders();\n", ""))
# the page has an icon of its own: Godot's was written as a picture and put in its place
text = (ROOT / "platform/web/display_server_web.cpp").read_text()
a, b = body(text, "void DisplayServerWeb::set_icon(")
(ROOT / "platform/web/display_server_web.cpp").write_text(text[:a] + WHY + "the page has its own\n" + text[b:])


# ------------------------------------------------------------ tables that travel with every engine and are never looked up (0.3 MB zipped)

# rectangular lights' two pictures: a point each in their place
edit("drivers/gles3/rasterizer_scene_gles3.cpp", ("int dimensions = LTC_LUT_DIMENSIONS;", "int dimensions = 1; // Deadlock office: it has no rectangular light"),
     *[(f"memcpy(lut{n}_data.ptrw(), LTC_LUT{n}, lut{n}_size);", f"memset(lut{n}_data.ptrw(), 0, lut{n}_size);") for n in (1, 2)])
# the old encodings of Chinese, Japanese and Korean text: all text is the page's
text = (ROOT / "drivers/unix/os_unix.cpp").read_text()
for head, nothing in (("String OS_Unix::multibyte_to_string(", "String()"), ("PackedByteArray OS_Unix::string_to_multibyte(", "PackedByteArray()")):
    a, b = body(text, head)
    text = text[:a] + WHY + f"all text is the page's\n\treturn {nothing};\n" + text[b:]
(ROOT / "drivers/unix/os_unix.cpp").write_text(text)
# the world's languages, countries and scripts by name, and the buttons of every gamepad
text = (ROOT / "core/string/locales.h").read_text()
for table in ("country_names", "language_list", "language_script_list", "script_list", "plural_rules"):
    a, b = (lambda at: (text.index("\n", at) + 1, text.index("\n};", at) + 1))(text.index(f"static const char *{table}[]"))
    kept = [x for x in text[a:b].splitlines() if re.match(r'\t\{ (nullptr|"(en|US|Latn)[" ])', x)]
    text = text[:a] + "\n".join(kept) + "\n" + text[b:]
(ROOT / "core/string/locales.h").write_text(text)
edit("core/input/input.cpp", ("while (DefaultControllerMappings::mappings[i]) {", "while (false) { // Deadlock office: no gamepads"))


# ------------------------------------------------------------ what an error says: the words written for it stay, not the line of source and its file

file = ROOT / "core/error/error_macros.h"
text = file.read_text().replace("__FILE__, __LINE__", '"", 0').replace("_STR(", "_NO_STR(").replace("#define FUNCTION_STR __FUNCTION__", '#define FUNCTION_STR ""')
at = text.index("void _err_print_error(")
at = text.rindex("\n", 0, at) + 1
file.write_text(text[:at] + '#define _NO_STR(m_x) "" // Deadlock office\n' + text[at:])
# and in the shaders the words for whoever reads them; "//ubo:2" and its like are read by the build
for file in (ROOT / "drivers/gles3/shaders").rglob("*.glsl"):
    file.write_text(re.sub(r"[ \t]*//(?! ?(?:ubo|texunit|tfb):)[^\n]*", "", re.sub(r"/\*.*?\*/", "", file.read_text(), flags=re.S)))


# ------------------------------------------------------------ the names of all C++ types (build.sh compiles without them): the few places that ask for one

for name in ("scene/resources/packed_scene.cpp", "core/object/undo_redo.cpp", "core/extension/gdextension_interface.cpp", "servers/rendering/renderer_rd/storage_rd/material_storage.cpp"):
    file = ROOT / name
    # (saving a scene, undoing, extensions and Vulkan: nothing the office does)
    file.write_text(re.sub(r"dynamic_cast<([^>]+)>\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)", r"static_cast<\1>(nullptr)", file.read_text()))
edit("drivers/gles3/storage/material_storage.cpp", ("dynamic_cast<SceneShaderData *>(material->shader->data)", "material->shader->mode == RSE::SHADER_SPATIAL ? static_cast<SceneShaderData *>(material->shader->data) : nullptr"))
for name in ("core/templates/rid_owner.h", "core/templates/paged_allocator.h"):
    file = ROOT / name
    file.write_text(file.read_text().replace("typeid(T).name()", '"a thing"'))
print("trimmed")
