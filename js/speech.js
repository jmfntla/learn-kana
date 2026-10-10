// Japanese text-to-speech through the browser. Silent where unsupported.
let voice = null;

function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const voices = window.speechSynthesis.getVoices();
  voice = voices.find(v => v.lang === 'ja-JP' && /google|kyoko|otoya|haruka|nanami/i.test(v.name))
    || voices.find(v => v.lang && v.lang.toLowerCase().startsWith('ja'))
    || null;
}

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function primeVoices() {
  if (!('speechSynthesis' in window)) return;
  pickVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export function speak(text) {
  if (!text || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    if (voice) u.voice = voice;
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  } catch (e) {
    // speech unavailable
  }
}
