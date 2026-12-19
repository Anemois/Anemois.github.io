// Four short CC0 recordings share the existing Web Audio mixer with the
// elemental layers. Missing or still-decoding samples never delay a cue.
export function combatAudio(sound){
    const bank = new Map();
    function load(name){
        if(bank.has(name) || !sound.context || !sound.volume("master"))
            return;
        bank.set(name, null);
        fetch(new URL(`audio/${name}.ogg`, import.meta.url))
            .then(response => {
                if(!response.ok) throw new Error(response.statusText);
                return response.arrayBuffer();
            })
            .then(data => sound.context.decodeAudioData(data))
            .then(buffer => {
                const samples = buffer.getChannelData(0);
                const onset = samples.findIndex(v => Math.abs(v) > .018);
                bank.set(name, {buffer, offset: Math.max(0, onset / buffer.sampleRate - .003)});
            })
            .catch(() => {}); // The synthesized layer also works on browsers without Ogg.
    }
    function sample(v, name, time, gain){
        load(name);
        const clip = bank.get(name);
        if(clip)
            v.sample(clip.buffer, {offset: clip.offset, time, gain});
    }
    function paper(){
        sound.play(v => {
            sample(v, "page", .14, .45);
            v.noise({freq: 1200, to: 2900, time: .055, gain: .065});
        }, {key: "paper"});
    }
    function release(hero, pan, flight, repeat){
        sound.play(v => {
            if(hero === "akane")
                sample(v, "slice", flight, .36);
            const freq = hero === "shiro" ? 1900 : hero === "homura" ? 460 : 1100;
            v.noise({freq, to: freq * 2.6, time: flight * .48, attack: flight * .38, gain: .11});
        }, {pan, gain: repeat ? .66 : .9});
    }
    function contact(hero, pan, big){
        sound.play(v => {
            const metal = hero === "akane" || hero === "shiro";
            sample(v, metal ? "metal" : "strike", big ? .19 : .11, .54);
            v.tone({freq: big ? 96 : 138, to: 49, time: big ? .16 : .085, gain: .19});
            if(hero === "shiro" || hero === "akane"){
                const f = hero === "shiro" ? 1440 : 865;
                v.tone({freq: f, to: f * .96, time: .14, gain: .075});
                v.tone({freq: f * 1.52, time: .09, gain: .045});
            }
            else if(hero === "veria"){
                v.noise({freq: 1850, to: 680, q: 2, time: .09, gain: .14});
                v.tone({type: "triangle", freq: 360, to: 175, time: .085, gain: .09});
            }
            else
                v.noise({type: "lowpass", freq: 3200, to: 240, time: .16, gain: .21});
        }, {pan, key: "contact-" + hero, gap: .045});
    }
    return {paper, release, contact, warm: () => ["page", "slice", "metal", "strike"].forEach(load)};
}
