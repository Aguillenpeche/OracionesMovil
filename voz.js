import { $, el, tool, plain } from './utilidades.js';
export const SCREEN_READER = 'oraciones:leer-pantalla';
export const voiceId = (v) => v.voiceURI || 'nombre:' + v.lang + ':' + v.name;
export const spanishVoices = (synth) =>
  (synth?.getVoices() || []).filter((v) => /^es(?:[-_]|$)/i.test(v.lang));

// Se elige una sola vez. Si el usuario dejó la voz del teléfono, nunca
// asignamos utterance.voice, ni siquiera al llegar la lista de voces.
export function speechSession(synth, id, Utterance) {
  const selected = id
    ? spanishVoices(synth).find((v) => voiceId(v) === id)
    : null;
  if (id && !selected) return null;
  return (text, rate) => {
    const sentence = new Utterance(text);
    sentence.lang = selected?.lang || 'es-ES';
    if (selected) sentence.voice = selected;
    sentence.rate = rate;
    return sentence;
  };
}
const missingVoice =
  'La voz elegida no está disponible. Revisa Aa → Interlineado y voz.';
const sample = ['El Señor esté con vosotros.', 'Y con tu espíritu.'];

export function createPlayer({
  notice,
  scrollInto,
  currentPage,
  prayerBlocks,
  preferences,
  showScreen,
  previewStatus,
  continuous = false,
}) {
  const synth = window.speechSynthesis;
  let voice = null,
    preview = null;
  if (preferences().voice && preferences().voice !== SCREEN_READER)
    synth?.getVoices();
  function stopVoice() {
    stopPreview();
    if (voice) {
      voice = null;
      synth?.cancel();
    }
    $('.speaking', currentPage() || document)?.classList.remove('speaking');
    el('player').hidden = true;
    el('player').replaceChildren();
  }
  function chunks(text) {
    const parts = [];
    let rest = text;
    while (rest.length > 165) {
      const piece = rest.slice(0, 164);
      let split = Math.max(
        piece.lastIndexOf('. '),
        piece.lastIndexOf('? '),
        piece.lastIndexOf('! '),
        piece.lastIndexOf(', '),
        piece.lastIndexOf('; '),
      );
      if (split < 65) split = piece.lastIndexOf(' ');
      if (split < 1) split = 163;
      parts.push(rest.slice(0, split + 1));
      rest = rest.slice(split + 1).trim();
    }
    if (rest) parts.push(rest);
    return parts;
  }
  function voiceControls() {
    if (!voice) return;
    el('player').hidden = false;
    el('player').innerHTML =
      tool('rewind', 'Párrafo anterior', 'skip-back') +
      tool(
        'pause',
        voice.paused ? 'Reanudar' : 'Pausar',
        voice.paused ? 'play' : 'pause',
      ) +
      tool('forward', 'Párrafo siguiente', 'skip-forward') +
      tool('stop', 'Detener', 'square');
  }
  function markParagraph(node) {
    if (!node.classList.contains('speaking')) {
      $('.speaking', currentPage())?.classList.remove('speaking');
      node.classList.add('speaking');
      const box = node.getBoundingClientRect();
      if (
        box.top < el('barra').offsetHeight + 61 ||
        box.bottom > innerHeight - 172
      )
        scrollInto(node, false);
    }
  }

  function speakNext() {
    const state = voice;
    if (!state || state.paused) return;
    const { queue, pos } = state;
    if (!queue[pos]) return stopVoice();
    markParagraph(queue[pos].node);
    // En iOS una llamada a speak() por frase puede cambiar la voz del
    // sistema. Cada lectura se envía de una vez y el cursor sigue los límites
    // de las palabras que el dispositivo comunica mientras está hablando.
    let text = queue[pos].phrase;
    const offsets = [0];
    if (continuous) {
      for (let i = pos + 1; i < queue.length; i++) {
        offsets.push(text.length + 2);
        text += '\n\n' + queue[i].phrase;
      }
    }
    const sentence = state.sentence(text, preferences().rate);
    state.current = sentence;
    if (continuous)
      sentence.onboundary = ({ charIndex }) => {
        if (voice !== state || state.current !== sentence || state.paused)
          return;
        const previous = state.pos;
        while (
          state.pos + 1 < queue.length &&
          charIndex >= offsets[state.pos + 1 - pos]
        )
          state.pos++;
        if (previous !== state.pos) markParagraph(queue[state.pos].node);
      };
    sentence.onend = () => {
      if (voice !== state || state.current !== sentence) return;
      if (continuous) return stopVoice();
      state.pos++;
      speakNext();
    };
    sentence.onerror = () => {
      if (voice !== state || state.current !== sentence) return;
      stopVoice();
      notice(
        'No se pudo leer. Comprueba las voces en español del dispositivo.',
      );
    };
    try {
      synth.speak(sentence);
    } catch {
      sentence.onerror();
    }
  }
  function startVoice() {
    stopVoice();
    const nodes = prayerBlocks();
    const content = nodes.map((node) => ({
      node,
      text: plain(node.innerText || node.textContent),
    }));
    const selected = preferences().voice;
    if (selected === SCREEN_READER) {
      const paragraphs = content.map((item) => item.text).filter(Boolean);
      if (!paragraphs.length) return notice('No hay texto para leer.');
      return showScreen(paragraphs);
    }
    if (!synth || !window.SpeechSynthesisUtterance) {
      notice('Este navegador no dispone de lectura en voz alta.');
      return;
    }
    const sentence = speechSession(
      synth,
      selected,
      window.SpeechSynthesisUtterance,
    );
    if (!sentence) return notice(missingVoice);
    const queue = content.flatMap(({ node, text }) =>
      (continuous ? [text] : chunks(text))
        .filter(Boolean)
        .map((phrase) => ({ node, phrase })),
    );
    if (!queue.length) return notice('No hay texto para leer.');
    voice = {
      queue,
      pos: 0,
      current: null,
      paused: false,
      sentence,
    };
    voiceControls();
    synth.resume();
    speakNext();
  }
  // La prueba usa la misma forma de reproducción que la lectura.
  // Los eventos tardíos de una prueba cancelada no pueden reactivar el audio.
  function stopPreview() {
    if (!preview) return;
    preview = null;
    synth.cancel();
    previewStatus(false);
  }
  function testVoice() {
    if (preview) return stopPreview();
    if (voice && !voice.paused) pauseVoice();
    if (voice?.current) {
      // No reanudar por accidente la lectura pausada al probar otra voz.
      voice.current = null;
      synth.cancel();
    }
    const selected = preferences().voice;
    if (selected === SCREEN_READER) return showScreen(sample, true);
    const sentence = speechSession(
      synth,
      selected,
      window.SpeechSynthesisUtterance,
    );
    if (!sentence) return previewStatus(false, missingVoice);
    const parts = continuous ? [sample.join(' ')] : sample;
    function play(index) {
      if (index === parts.length) {
        preview = null;
        previewStatus(false);
        return;
      }
      const part = sentence(parts[index], preferences().rate);
      preview = part;
      part.onend = () => {
        if (preview === part) play(index + 1);
      };
      part.onerror = () => {
        if (preview !== part) return;
        preview = null;
        previewStatus(false, 'No se ha podido reproducir esta voz.');
      };
      try {
        synth.speak(part);
      } catch {
        part.onerror();
      }
    }
    previewStatus(true);
    synth.resume();
    play(0);
  }

  function moveVoice(n) {
    stopPreview();
    if (!voice) return;
    const { queue, pos } = voice;
    let j = pos;
    while (queue[j]?.node === queue[pos]?.node && j >= 0 && j < queue.length)
      j += n;
    if (n < 0) {
      while (j > 0 && queue[j - 1]?.node === queue[j]?.node) j--;
    }
    voice.pos = Math.max(j, 0);
    voice.current = null;
    synth.cancel();
    voice.paused = false;
    voiceControls();
    synth.resume();
    speakNext();
  }
  function pauseVoice() {
    stopPreview();
    if (!voice) return;
    voice.paused = !voice.paused;
    if (voice.paused) {
      if (continuous && voice.current && typeof synth.pause === 'function')
        synth.pause();
      else {
        voice.current = null;
        synth.cancel();
      }
    } else {
      const current = voice.current;
      synth.resume();
      if (!current) speakNext();
    }
    voiceControls();
  }

  return {
    stop: stopVoice,
    testVoice,
    stopPreview,
    play: startVoice,
    pause: pauseVoice,
    move: moveVoice,
    active: () => Boolean(voice),
  };
}
