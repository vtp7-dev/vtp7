// legacy mode
function sayLegacy(str) {
    let utterance =
        new SpeechSynthesisUtterance(str);
    utterance.rate = 0.6;
    utterance.lang = "de";
    console.log(window.speechSynthesis.getVoices());
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
}

// new mode coming soon
// step -1: use python to make sound .mp3 or .ogg, for every ID
//          note: readout field alr exists in json
// step 0: generate order
// step 1: cache next 5 readOuts somewhere
// step 1.5: read out next readOut
// step 2: adjust order and cache again
// step ???: cache builds up over time,
//           so readOuts come faster
function say(str) {

}