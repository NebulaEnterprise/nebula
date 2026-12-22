import { api, getApiBase } from './api.js';
import { PERM } from './format.js';
import { openCall, sealCall } from './seal.js';
import { ui, toast, hasPerm, callTone, gateCall, postCallNote, sealCallStart, writeCallNote, guardPreview } from './state.svelte.js';
import { playEvent } from './sounds.js';

const ICE = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

let stream = null;
let screenStream = null;
export let localScreen = null;
export let remoteScreen = null;
let poll = null;
let peers = new Map();
let iceQueue = new Map();
let levelTimer = null;
let audioCtx = null;
let speaking = false;
let roomTicket = 0;
let syncTicket = 0;
let seenRev = 0;
let leaving = false;
let aloneSince = 0;
const callKeyWarned = new Set();

function directCall(voice = ui.voice) {
  return !!(voice && voice.serverId === 'call' && String(voice.channelId || '').startsWith('dm:'));
}

function newerRev(rev) {
  const n = Number(rev) || 0;
  if (!n) return true;
  if (n < seenRev) return false;
  seenRev = n;
  return true;
}

export function resetVoiceClock() {
  seenRev = 0;
}

function paintList(channelId, listed) {
  const mine = String(ui.me?.id || '');
  const here = !!(ui.voice && ui.voice.channelId === channelId);
  let rows = Array.isArray(listed) ? listed : [];
  if (!here && mine) rows = rows.filter((person) => String(person.id) !== mine);
  if (!here) return rows;
  rows = rows.map((person) => (
    String(person.id) === mine
      ? { ...person, sharing: !!ui.voice.sharing, speaking: !!ui.voice.speaking, muted: !!ui.voice.muted, deafened: !!ui.voice.deafened }
      : person
  ));
  if (mine && !rows.some((person) => String(person.id) === mine)) {
    rows = [{
      id: ui.me.id,
      displayName: ui.me.displayName || ui.me.username,
      username: ui.me.username,
      avatarUrl: ui.me.avatarUrl || '',
      avatarColor: ui.me.avatarColor,
      sharing: !!ui.voice.sharing,
      speaking: !!ui.voice.speaking,
      muted: !!ui.voice.muted,
      deafened: !!ui.voice.deafened,
    }, ...rows];
  }
  return rows;
}

function publishScreens() {
  ui.screen = { at: Date.now(), local: !!localScreen, remote: !!remoteScreen };
  if (!ui.voice) return;
  ui.voice.sharing = !!screenStream;
  ui.voice.screenTick = Date.now();
  const room = ui.voiceRooms[ui.voice.channelId];
  if (!room || !ui.me) return;
  ui.voiceRooms = {
    ...ui.voiceRooms,
    [ui.voice.channelId]: room.map((member) => (
      String(member.id) === String(ui.me.id) ? { ...member, sharing: !!screenStream } : member
    )),
  };
}

function bumpScreen() {
  publishScreens();
}

function dropScreenTracks() {
  const current = screenStream;
  screenStream = null;
  localScreen = null;
  if (!current) return;
  current.getTracks().forEach((track) => {
    track.onended = null;
    track.stop();
  });
}

function channelName() {
  const ch = ui.channels.find((item) => item.id === ui.voice?.channelId);
  return ch?.name || 'Voice';
}

function publishRoom(channelId, members) {
  const next = Object.assign({}, ui.voiceRooms);
  if (!members.length && !(ui.voice && ui.voice.channelId === channelId)) delete next[channelId];
  else next[channelId] = members;
  ui.voiceRooms = next;
}

function postLeave(voice) {
  if (!voice) return;
  const token = localStorage.getItem('dc_token') || '';
  const headers = {
    Authorization: 'Bearer ' + token,
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  };
  const body = JSON.stringify({ serverId: voice.serverId || '', channelId: voice.channelId || '' });
  const send = (path) => fetch(getApiBase() + path, { method: 'POST', keepalive: true, headers, body }).catch(() => {});
  send('/api/voice/leave');
  if (voice.channelId) send('/api/voice/' + encodeURIComponent(voice.channelId) + '/leave');
}

const callKeys = new Map();

function rememberCallKey(id, boxKey) {
  if (id && boxKey) callKeys.set(String(id), boxKey);
}

function knownCallKey(id) {
  const wanted = String(id || '');
  if (!wanted) return '';
  const lists = [
    ui.voiceRooms[ui.voice?.channelId] || [],
    ui.members || [],
    ui.group?.members || [],
    ui.friends || [],
  ];
  for (const list of lists) {
    const person = list.find((member) => member && String(member.id) === wanted);
    if (person?.boxKey) return person.boxKey;
  }
  if (ui.dmUser && String(ui.dmUser.id) === wanted && ui.dmUser.boxKey) return ui.dmUser.boxKey;
  for (const dm of ui.dms || []) {
    if (dm?.other && String(dm.other.id) === wanted && dm.other.boxKey) return dm.other.boxKey;
  }
  if (ui.voice?.person && String(ui.voice.person.id) === wanted && ui.voice.person.boxKey) return ui.voice.person.boxKey;
  return callKeys.get(wanted) || '';
}

async function callKey(id) {
  const known = knownCallKey(id);
  if (known) {
    rememberCallKey(id, known);
    return known;
  }
  if (callKeys.has(String(id))) return callKeys.get(String(id)) || '';
  try {
    const data = await api('/api/users/' + encodeURIComponent(id));
    const boxKey = data?.user?.boxKey || '';
    rememberCallKey(id, boxKey);
    if (!boxKey) callKeys.set(String(id), '');
    return boxKey;
  } catch (_) {
    return '';
  }
}

async function sendSignal(to, kind, payload) {
  const voice = ui.voice;
  if (!voice || !ui.me?.id) return;
  const boxKey = await callKey(to);
  if (!boxKey) {
    if (!callKeyWarned.has(String(to))) {
      callKeyWarned.add(String(to));
      toast('They have to open Nebula once before this call can be encrypted.');
    }
    throw new Error('missing call key');
  }
  const sealed = await sealCall({ kind, payload }, ui.me.id, boxKey);
  await api('/api/voice/' + encodeURIComponent(voice.channelId) + '/signal', {
    method: 'POST',
    body: { serverId: voice.serverId, to, kind, payload: sealed },
  });
}

let micDeviceId = '';
let speakerDeviceId = '';
let noiseOn = true;
let echoOn = true;
let gainOn = true;
let clipRecorder = null;
let clipChunks = [];
try {
  micDeviceId = localStorage.getItem('nebula-mic') || '';
  speakerDeviceId = localStorage.getItem('nebula-speaker') || '';
  noiseOn = localStorage.getItem('nebula-noise') !== 'off';
  echoOn = localStorage.getItem('nebula-echo') !== 'off';
  gainOn = localStorage.getItem('nebula-gain') !== 'off';
} catch (_) {}

function audioConstraints() {
  const audio = {
    echoCancellation: echoOn,
    noiseSuppression: noiseOn,
    autoGainControl: gainOn,
    channelCount: { ideal: 1 },
    sampleRate: { ideal: 48000 },
  };
  if (micDeviceId) audio.deviceId = { exact: micDeviceId };
  return audio;
}

function tuneOpus(sdp) {
  if (!sdp) return sdp;
  return sdp.replace(/a=fmtp:(\d+) ([^\r\n]*)/g, (line, pt, params) => {
    if (!sdp.includes('a=rtpmap:' + pt + ' opus/48000')) return line;
    const bits = params.split(';').map((bit) => bit.trim()).filter(Boolean);
    const set = (key, value) => {
      const index = bits.findIndex((bit) => bit.startsWith(key + '='));
      if (index >= 0) bits[index] = key + '=' + value;
      else bits.push(key + '=' + value);
    };
    set('maxaveragebitrate', '64000');
    set('useinbandfec', '1');
    set('usedtx', '0');
    set('stereo', '0');
    return 'a=fmtp:' + pt + ' ' + bits.join(';');
  });
}

function preferHardwareVideo(pc) {
  if (!window.RTCRtpSender || !RTCRtpSender.getCapabilities) return;
  const caps = RTCRtpSender.getCapabilities('video');
  if (!caps || !caps.codecs || !caps.codecs.length) return;
  const rank = (codec) => {
    const mime = String(codec.mimeType || '').toLowerCase();
    if (mime === 'video/h264') return 0;
    if (mime === 'video/vp9') return 1;
    if (mime === 'video/vp8') return 2;
    if (mime === 'video/av1') return 3;
    return 4;
  };
  const codecs = caps.codecs.slice().sort((a, b) => rank(a) - rank(b));
  for (const transceiver of pc.getTransceivers()) {
    const kind = transceiver.sender?.track?.kind || transceiver.receiver?.track?.kind;
    if (kind !== 'video') continue;
    try { transceiver.setCodecPreferences(codecs); } catch (_) {}
  }
}

async function applySender(sender, encoding, degradationPreference) {
  const write = async (extra) => {
    const params = sender.getParameters();
    if (!params.encodings || !params.encodings.length) params.encodings = [{}];
    Object.assign(params.encodings[0], encoding);
    if (extra && degradationPreference) params.degradationPreference = degradationPreference;
    await sender.setParameters(params);
  };
  try { await write(true); }
  catch (_) {
    try { await write(false); } catch (_) {}
  }
}

export const streamResolutions = [
  { id: '480', label: '480p', width: 854, height: 480, rates: ['15', '30', '60'] },
  { id: '720', label: '720p', width: 1280, height: 720, rates: ['15', '30', '60'] },
  { id: '1080', label: '1080p', width: 1920, height: 1080, rates: ['15', '30', '60'] },
  { id: '1440', label: '1440p', width: 2560, height: 1440, rates: ['30', '60'] },
  { id: '2160', label: '4K', width: 3840, height: 2160, rates: ['30', '60'] },
  { id: 'source', label: 'Source', width: 0, height: 0, rates: ['auto'] },
];

let streamResId = '720';
let streamFpsId = '30';
try {
  const savedRes = localStorage.getItem('nebula-stream-res');
  const savedFps = localStorage.getItem('nebula-stream-fps');
  if (streamResolutions.some((row) => row.id === savedRes)) streamResId = savedRes;
  if (savedFps) streamFpsId = savedFps;
} catch (_) {}

function currentResolution() {
  return streamResolutions.find((row) => row.id === streamResId) || streamResolutions[1];
}

function allowedRates(resolution = currentResolution()) {
  return resolution.rates;
}

function normalizeFps() {
  const rates = allowedRates();
  if (!rates.includes(streamFpsId)) streamFpsId = rates.includes('30') ? '30' : rates[0];
}

normalizeFps();

export function streamResolution() {
  return currentResolution().id;
}

export function streamFrameRate() {
  normalizeFps();
  return streamFpsId;
}

export function frameRatesFor(resolutionId) {
  const resolution = streamResolutions.find((row) => row.id === resolutionId) || currentResolution();
  return resolution.rates;
}

function streamBitrate() {
  const rates = { '480': 700000, '720': 1500000, '1080': 2500000, '1440': 4500000, '2160': 8000000, source: 6000000 };
  const base = rates[streamResId] || rates['720'];
  if (streamFpsId === '15') return Math.round(base * 0.65);
  if (streamFpsId === '60') return Math.round(base * 1.6);
  return base;
}

function streamHint() {
  return streamFpsId === '60' || streamResId === '480' ? 'motion' : 'detail';
}

async function applyLiveQuality() {
  const resolution = currentResolution();
  const track = screenStream && screenStream.getVideoTracks()[0];
  if (track) {
    try { track.contentHint = streamHint(); } catch (_) {}
    const constraints = {};
    if (resolution.width) {
      constraints.width = { ideal: resolution.width };
      constraints.height = { ideal: resolution.height };
    }
    if (streamFpsId !== 'auto') constraints.frameRate = { ideal: Number(streamFpsId), max: Number(streamFpsId) };
    try { await track.applyConstraints(constraints); } catch (_) {}
  }
  for (const peer of peers.values()) await tuneSenders(peer.pc);
}

async function tuneSenders(pc) {
  const encoding = { maxBitrate: streamBitrate() };
  if (streamFpsId !== 'auto') encoding.maxFramerate = Number(streamFpsId);
  for (const sender of pc.getSenders()) {
    if (!sender.track) continue;
    if (sender.track.kind === 'video') {
      try { sender.track.contentHint = streamHint(); } catch (_) {}
      try { sender.degradationPreference = 'maintain-framerate'; } catch (_) {}
      await applySender(sender, encoding, 'maintain-framerate');
    } else if (sender.track.kind === 'audio') {
      await applySender(sender, { maxBitrate: 64000 });
    }
  }
}

function tuneReceivers(pc) {
  for (const receiver of pc.getReceivers()) {
    try {
      if ('jitterBufferTarget' in receiver) receiver.jitterBufferTarget = 120;
      else if ('playoutDelayHint' in receiver) receiver.playoutDelayHint = 0.12;
    } catch (_) {}
  }
}

async function captureScreen() {
  const resolution = currentResolution();
  const video = {};
  if (resolution.width) {
    video.width = { ideal: resolution.width };
    video.height = { ideal: resolution.height };
  }
  if (streamFpsId === 'auto') video.frameRate = { ideal: 30 };
  else video.frameRate = { ideal: Number(streamFpsId), max: Number(streamFpsId) };
  const next = await navigator.mediaDevices.getDisplayMedia({ audio: false, video });
  const track = next.getVideoTracks()[0];
  if (track) {
    try { track.contentHint = streamHint(); } catch (_) {}
  }
  return next;
}

export async function setStreamResolution(id) {
  if (!streamResolutions.some((row) => row.id === id)) return streamResolution();
  streamResId = id;
  normalizeFps();
  try {
    localStorage.setItem('nebula-stream-res', streamResId);
    localStorage.setItem('nebula-stream-fps', streamFpsId);
  } catch (_) {}
  await applyLiveQuality();
  return streamResId;
}

export async function setStreamFrameRate(fps) {
  const next = String(fps);
  if (!allowedRates().includes(next)) return streamFrameRate();
  streamFpsId = next;
  try { localStorage.setItem('nebula-stream-fps', streamFpsId); } catch (_) {}
  await applyLiveQuality();
  return streamFpsId;
}

async function publishMic(track) {
  if (!stream || !track) return;
  stream.getAudioTracks().forEach((old) => { stream.removeTrack(old); old.stop(); });
  stream.addTrack(track);
  track.enabled = !ui.voice?.muted && !ui.voice?.deafened;
  for (const peer of peers.values()) {
    const sender = peer.pc.getSenders().find((item) => item.track && item.track.kind === 'audio');
    if (sender) {
      try { await sender.replaceTrack(track); } catch (_) {}
    }
    await tuneSenders(peer.pc);
  }
  if (levelTimer) clearInterval(levelTimer);
  if (audioCtx) audioCtx.close().catch(() => {});
  watchMic();
  startClip();
}

function stopClip() {
  clipChunks = [];
  const rec = clipRecorder;
  clipRecorder = null;
  if (!rec || rec.state === 'inactive') return;
  try { rec.ondataavailable = null; rec.stop(); } catch (_) {}
}

function startClip() {
  stopClip();
  if (!stream || typeof MediaRecorder === 'undefined') return;
  let rec = null;
  try { rec = new MediaRecorder(stream); } catch (_) { return; }
  clipRecorder = rec;
  rec.ondataavailable = (event) => {
    if (!event.data || !event.data.size) return;
    clipChunks.push({ at: Date.now(), blob: event.data });
    const cutoff = Date.now() - 30000;
    clipChunks = clipChunks.filter((row) => row.at >= cutoff);
  };
  try { rec.start(1000); } catch (_) { clipRecorder = null; }
}

export async function callDevices() {
  const all = await navigator.mediaDevices.enumerateDevices();
  return {
    mics: all.filter((row) => row.kind === 'audioinput'),
    speakers: all.filter((row) => row.kind === 'audiooutput'),
    micId: micDeviceId,
    speakerId: speakerDeviceId,
    noise: noiseOn,
    echo: echoOn,
  };
}

export async function setCallMic(deviceId) {
  micDeviceId = deviceId || '';
  try { localStorage.setItem('nebula-mic', micDeviceId); } catch (_) {}
  if (!stream || !ui.voice) return;
  const next = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints(), video: false });
  const track = next.getAudioTracks()[0];
  if (!track) return;
  await publishMic(track);
}

export async function setCallSpeaker(deviceId) {
  speakerDeviceId = deviceId || '';
  try { localStorage.setItem('nebula-speaker', speakerDeviceId); } catch (_) {}
  for (const peer of peers.values()) {
    if (peer.audio && speakerDeviceId && peer.audio.setSinkId) {
      try { await peer.audio.setSinkId(speakerDeviceId); } catch (_) {}
    }
  }
  if (botAudio && speakerDeviceId && botAudio.setSinkId) {
    try { await botAudio.setSinkId(speakerDeviceId); } catch (_) {}
  }
}

export async function setCallProcessing(next) {
  if (typeof next.noise === 'boolean') {
    noiseOn = next.noise;
    try { localStorage.setItem('nebula-noise', noiseOn ? 'on' : 'off'); } catch (_) {}
  }
  if (typeof next.echo === 'boolean') {
    echoOn = next.echo;
    try { localStorage.setItem('nebula-echo', echoOn ? 'on' : 'off'); } catch (_) {}
  }
  if (typeof next.gain === 'boolean') {
    gainOn = next.gain;
    try { localStorage.setItem('nebula-gain', gainOn ? 'on' : 'off'); } catch (_) {}
  }
  if (!stream || !ui.voice) return;
  const fresh = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints(), video: false });
  const track = fresh.getAudioTracks()[0];
  if (!track) return;
  await publishMic(track);
}

export async function takeClip() {
  const cutoff = Date.now() - 30000;
  const blobs = clipChunks.filter((row) => row.at >= cutoff).map((row) => row.blob);
  if (!blobs.length) return null;
  return new Blob(blobs, { type: blobs[0].type || 'audio/webm' });
}

function stopLocal() {
  stopClip();
  if (levelTimer) clearInterval(levelTimer);
  levelTimer = null;
  if (audioCtx) audioCtx.close().catch(() => {});
  audioCtx = null;
  if (stream) stream.getTracks().forEach((track) => track.stop());
  stream = null;
  dropScreenTracks();
  remoteScreen = null;
  publishScreens();
}

function closePeer(id) {
  const peer = peers.get(id);
  if (!peer) return;
  peer.pc.close();
  if (peer.audio) {
    peer.audio.srcObject = null;
    peer.audio.remove();
  }
  peers.delete(id);
  iceQueue.delete(id);
}

function closeAll() {
  for (const id of [...peers.keys()]) closePeer(id);
}

function volumeKey(id) {
  return 'nebula-user-vol-' + String(id || '');
}

export function userVolume(id) {
  const raw = localStorage.getItem(volumeKey(id));
  if (raw == null || raw === '') return 100;
  const saved = Number(raw);
  if (!Number.isFinite(saved)) return 100;
  return Math.max(0, Math.min(100, saved));
}

function peerSilenced(id) {
  if (ui.voice && ui.voice.deafened) return true;
  const room = ui.voiceRooms[ui.voice?.channelId] || [];
  const person = room.find((row) => String(row.id) === String(id));
  return !!(person && (person.serverMuted || person.serverDeafened));
}

function applyPeerAudio(id, peer) {
  if (!peer || !peer.audio) return;
  const level = userVolume(id) / 100;
  peer.audio.muted = peerSilenced(id);
  peer.audio.volume = Math.max(0, Math.min(1, level));
  if (peer.gain) peer.gain.gain.value = level > 1 ? level : 1;
}

export function setUserVolume(id, value) {
  const next = Math.max(0, Math.min(100, Number(value) || 0));
  localStorage.setItem(volumeKey(id), String(next));
  applyPeerAudio(id, peers.get(String(id)) || peers.get(id));
  return next;
}

function applyDeaf() {
  for (const [id, peer] of peers.entries()) applyPeerAudio(id, peer);
  applyBotMusicMute();
}

let botAudio = null;
let botMusicId = '';

function applyBotMusicMute() {
  if (!botAudio) return;
  botAudio.muted = !!(ui.voice && ui.voice.deafened);
}

function stopBotMusic() {
  botMusicId = '';
  if (botAudio) {
    botAudio.pause();
    botAudio.removeAttribute('src');
    botAudio.load();
    botAudio = null;
  }
}

function syncBotMusic(music) {
  if (!ui.voice) {
    stopBotMusic();
    return;
  }
  const track = music && music.id && music.stream ? music : null;
  ui.voice = { ...ui.voice, music: track };
  if (!track) {
    stopBotMusic();
    return;
  }
  if (botMusicId === track.id && botAudio) {
    applyBotMusicMute();
    return;
  }
  stopBotMusic();
  botMusicId = track.id;
  const audio = new Audio();
  botAudio = audio;
  audio.preload = 'auto';
  audio.crossOrigin = 'anonymous';
  audio.src = getApiBase() + track.stream;
  if (speakerDeviceId && typeof audio.setSinkId === 'function') {
    audio.setSinkId(speakerDeviceId).catch(() => {});
  }
  applyBotMusicMute();
  audio.onloadedmetadata = () => {
    if (botAudio !== audio) return;
    const elapsed = Math.max(0, (Date.now() - Number(track.started_at || 0)) / 1000);
    if (audio.duration && Number.isFinite(audio.duration)) {
      if (track.loop) audio.currentTime = elapsed % audio.duration;
      else if (elapsed >= audio.duration - 0.25) {
        stopBotMusic();
        return;
      } else audio.currentTime = elapsed;
    }
    audio.loop = !!track.loop;
    audio.play().catch(() => {});
  };
  audio.play().catch(() => {});
}

function ensurePeer(id) {
  let peer = peers.get(id);
  if (peer) return peer;
  const pc = new RTCPeerConnection({ iceServers: ICE });
  if (stream) stream.getAudioTracks().forEach((track) => pc.addTrack(track, stream));
  if (screenStream) {
    const screenTrack = screenStream.getVideoTracks()[0];
    if (screenTrack) pc.addTrack(screenTrack, screenStream);
  }
  pc.onicecandidate = (event) => {
    if (!event.candidate || !ui.voice) return;
    sendSignal(id, 'ice', event.candidate.toJSON()).catch(() => {});
  };
  pc.ontrack = (event) => {
    if (event.track && event.track.kind === 'video') {
      const show = () => {
        if (!event.track || event.track.readyState === 'ended' || event.track.muted) return;
        remoteScreen = (event.streams && event.streams[0]) || new MediaStream([event.track]);
        publishScreens();
      };
      const hide = () => {
        if (remoteScreen && remoteScreen.getVideoTracks().includes(event.track)) {
          remoteScreen = null;
          publishScreens();
        }
      };
      event.track.onunmute = show;
      event.track.onmute = () => {
        setTimeout(() => { if (event.track.muted || event.track.readyState === 'ended') hide(); }, 700);
      };
      event.track.onended = hide;
      show();
      let tries = 0;
      const watch = setInterval(() => {
        tries += 1;
        if (!event.track || event.track.readyState === 'ended' || tries > 12) {
          clearInterval(watch);
          return;
        }
        show();
      }, 400);
      return;
    }
    const audio = new Audio();
    audio.autoplay = true;
    audio.srcObject = event.streams[0];
    if (speakerDeviceId && audio.setSinkId) audio.setSinkId(speakerDeviceId).catch(() => {});
    audio.play().catch(() => {});
    const current = peers.get(id);
    if (current) {
      current.audio = audio;
      applyPeerAudio(id, current);
    }
  };
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed') closePeer(id);
    if (pc.connectionState === 'connected') {
      tuneSenders(pc);
      tuneReceivers(pc);
    }
  };
  peer = { pc, audio: null, offered: false };
  peers.set(id, peer);
  return peer;
}

async function flushIce(id) {
  const queued = iceQueue.get(id) || [];
  iceQueue.set(id, []);
  const peer = peers.get(id);
  if (!peer) return;
  for (const candidate of queued) {
    try { await peer.pc.addIceCandidate(candidate); } catch (_) {}
  }
}

async function handleSignal(signal) {
  if (!ui.voice || !signal || !ui.me?.id) return;
  const boxKey = await callKey(signal.from);
  if (!boxKey) return;
  let opened = null;
  try {
    opened = await openCall(signal.payload, ui.me.id, boxKey);
  } catch (_) {
    return;
  }
  if (!opened || opened.kind !== signal.kind) return;
  const plain = { ...signal, payload: opened.payload };
  if (plain.kind === 'offer') {
    await acceptOffer(plain);
    return;
  }
  if (plain.kind === 'answer') {
    const peer = peers.get(plain.from);
    if (!peer) return;
    if (peer.pc.signalingState !== 'have-local-offer') return;
    await peer.pc.setRemoteDescription(plain.payload);
    await flushIce(plain.from);
    tuneReceivers(peer.pc);
    await tuneSenders(peer.pc);
    return;
  }
  if (plain.kind === 'ice' && plain.payload) {
    const peer = peers.get(plain.from);
    if (peer && peer.pc.remoteDescription) {
      try { await peer.pc.addIceCandidate(plain.payload); } catch (_) {}
    } else {
      const queued = iceQueue.get(plain.from) || [];
      queued.push(plain.payload);
      iceQueue.set(plain.from, queued);
    }
  }
}

async function acceptOffer(signal, attempt = 0) {
  if (!ui.voice || !signal) return;
  const peer = ensurePeer(signal.from);
  if (!peer) return;
  if (peer.pc.signalingState === 'have-local-offer') {
    const polite = String(ui.me?.id || '') > String(signal.from);
    if (!polite) {
      if (attempt < 8) setTimeout(() => { acceptOffer(signal, attempt + 1).catch(() => {}); }, 250);
      return;
    }
    try { await peer.pc.setLocalDescription({ type: 'rollback' }); } catch (_) {}
  } else if (peer.pc.signalingState !== 'stable') {
    if (attempt < 8) setTimeout(() => { acceptOffer(signal, attempt + 1).catch(() => {}); }, 250);
    return;
  }
  await peer.pc.setRemoteDescription(signal.payload);
  await flushIce(signal.from);
  preferHardwareVideo(peer.pc);
  tuneReceivers(peer.pc);
  const answer = await peer.pc.createAnswer();
  await peer.pc.setLocalDescription({ type: answer.type, sdp: tuneOpus(answer.sdp) });
  await tuneSenders(peer.pc);
  await sendSignal(signal.from, 'answer', peer.pc.localDescription);
}

async function offerTo(id) {
  const peer = ensurePeer(id);
  if (peer.offered || peer.pc.signalingState !== 'stable') return;
  if (!(await callKey(id))) {
    if (!callKeyWarned.has(String(id))) {
      callKeyWarned.add(String(id));
      toast('They have to open Nebula once before this call can be encrypted.');
    }
    return;
  }
  peer.offered = true;
  try {
    preferHardwareVideo(peer.pc);
    const offer = await peer.pc.createOffer();
    await peer.pc.setLocalDescription({ type: offer.type, sdp: tuneOpus(offer.sdp) });
    await tuneSenders(peer.pc);
    await sendSignal(id, 'offer', peer.pc.localDescription);
  } catch (_) {
    peer.offered = false;
  }
}

async function renegotiate(id, attempt = 0) {
  const peer = peers.get(id);
  if (!peer) return;
  if (peer.pc.signalingState !== 'stable') {
    if (attempt < 6) setTimeout(() => { renegotiate(id, attempt + 1).catch(() => {}); }, 350);
    return;
  }
  if (!(await callKey(id))) return;
  peer.offered = true;
  try {
    preferHardwareVideo(peer.pc);
    const offer = await peer.pc.createOffer();
    await peer.pc.setLocalDescription({ type: offer.type, sdp: tuneOpus(offer.sdp) });
    await tuneSenders(peer.pc);
    await sendSignal(id, 'offer', peer.pc.localDescription);
  } catch (_) {
    peer.offered = false;
  }
}

function videoSender(pc) {
  const direct = pc.getSenders().find((sender) => sender.track && sender.track.kind === 'video');
  if (direct) return direct;
  const transceiver = (pc.getTransceivers?.() || []).find((item) => {
    const kind = item.sender?.track?.kind || item.receiver?.track?.kind;
    return kind === 'video';
  });
  return transceiver ? transceiver.sender : null;
}

async function postSharing(sharing) {
  const voice = ui.voice;
  if (!voice) return;
  try {
    await api('/api/voice/' + encodeURIComponent(voice.channelId) + '/state', {
      method: 'POST',
      body: { serverId: voice.serverId, sharing },
    });
  } catch (_) {}
}

async function sync() {
  const voice = ui.voice;
  if (!voice) return;
  const ticket = ++syncTicket;
  const data = await api('/api/voice/' + encodeURIComponent(voice.channelId) + '/sync?serverId=' + encodeURIComponent(voice.serverId));
  if (ticket !== syncTicket || !ui.voice || ui.voice.channelId !== voice.channelId) return;
  const fresh = newerRev(data.rev);
  if (fresh && data.joined === false && data.movedTo) {
    const next = (ui.channels || []).find((row) => row.id === data.movedTo) || { id: data.movedTo, name: data.movedName || 'Voice', type: 'voice' };
    toast('Moved to ' + (next.name || 'another channel'));
    await joinVoice(next);
    return;
  }
  if (fresh && data.joined === false && Date.now() - (voice.joinedAt || 0) > 1500) {
    const satTooLong = directCall(voice) && aloneSince && Date.now() - aloneSince >= 3 * 60 * 1000 - 8000;
    publishRoom(voice.channelId, (data.members || []).filter((member) => String(member.id) !== String(ui.me?.id)));
    for (const signal of data.signals || []) {
      try { await handleSignal(signal); } catch (_) {}
    }
    const serverCall = voice.serverId !== 'call';
    leaveVoice();
    if (satTooLong) toast('The call ended after 3 minutes alone');
    else if (serverCall) toast('You were disconnected');
    return;
  }
  const members = fresh ? paintList(voice.channelId, data.members || []) : (ui.voiceRooms[voice.channelId] || []);
  if (fresh) publishRoom(voice.channelId, members);
  if (fresh) applyDeaf();
  if (fresh && data.stage) ui.stages = { ...ui.stages, [voice.channelId]: data.stage };
  if (fresh) {
    const tracks = { ...ui.voiceMusic };
    if (data.music) tracks[voice.channelId] = data.music;
    else delete tracks[voice.channelId];
    ui.voiceMusic = tracks;
    syncBotMusic(data.music || null);
  }
  if (fresh && ui.voice) {
    const mine = (data.members || []).find((member) => String(member.id) === String(ui.me?.id));
    if (mine) {
      ui.voice.role = mine.role || '';
      ui.voice.hand = !!mine.hand;
      ui.voice.invited = !!mine.invited;
      ui.voice.serverMuted = !!mine.serverMuted;
      ui.voice.serverDeafened = !!mine.serverDeafened;
      if (mine.serverDeafened) {
        ui.voice.deafened = true;
        ui.voice.muted = true;
        if (stream) stream.getAudioTracks().forEach((track) => { track.enabled = false; });
        applyDeaf();
      } else if (mine.serverMuted) {
        ui.voice.muted = true;
        if (stream) stream.getAudioTracks().forEach((track) => { track.enabled = false; });
      }
      if (ui.voice.stage && mine.role !== 'speaker') {
        ui.voice.muted = true;
        if (stream) stream.getAudioTracks().forEach((track) => { track.enabled = false; });
      }
    }
  }
  const others = members.filter((member) => String(member.id) !== String(ui.me?.id));
  if (others.length && ui.voice) ui.voice.answered = true;
  const live = new Set(others.map((member) => String(member.id)));
  if (fresh) {
    for (const id of [...peers.keys()]) {
      if (!live.has(String(id))) closePeer(id);
    }
  }
  for (const signal of data.signals || []) {
    try { await handleSignal(signal); } catch (_) {}
  }
  for (const member of others) {
    if (member.bot) continue;
    if (ui.me.id < member.id) await offerTo(member.id);
  }
  if (speaking !== voice.speakingSent) {
    voice.speakingSent = speaking;
    api('/api/voice/' + encodeURIComponent(voice.channelId) + '/state', {
      method: 'POST',
      body: { serverId: voice.serverId, speaking },
    }).catch(() => {});
  }
}

function watchMic() {
  if (!stream || !window.AudioContext) return;
  const ctx = new AudioContext();
  audioCtx = ctx;
  ctx.resume().catch(() => {});
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.35;
  source.connect(analyser);
  const bins = new Uint8Array(analyser.fftSize);
  let loudUntil = 0;
  levelTimer = setInterval(() => {
    if (!ui.voice) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    let hot = false;
    if (!ui.voice.muted && !ui.voice.deafened && ctx.state === 'running') {
      analyser.getByteTimeDomainData(bins);
      let sum = 0;
      for (let i = 0; i < bins.length; i += 1) {
        const sample = (bins[i] - 128) / 128;
        sum += sample * sample;
      }
      hot = Math.sqrt(sum / bins.length) > 0.018;
    } else {
      loudUntil = 0;
    }
    if (hot) loudUntil = Date.now() + 300;
    const next = hot || Date.now() < loudUntil;
    speaking = next;
    if (ui.voice.speaking === next) return;
    ui.voice.speaking = next;
    if (ui.voice.speakingSent !== next) {
      ui.voice.speakingSent = next;
      api('/api/voice/' + encodeURIComponent(ui.voice.channelId) + '/state', {
        method: 'POST',
        body: { serverId: ui.voice.serverId, speaking: next },
      }).catch(() => {});
    }
    const room = ui.voiceRooms[ui.voice.channelId];
    if (!room || !ui.me) return;
    ui.voiceRooms = {
      ...ui.voiceRooms,
      [ui.voice.channelId]: room.map((member) => (
        String(member.id) === String(ui.me.id) ? { ...member, speaking: next } : member
      )),
    };
  }, 80);
}

async function dropOutgoing(missed) {
  const call = ui.outgoingCall;
  ui.outgoingCall = null;
  if (!call) return;
  try {
    await api('/api/calls/' + encodeURIComponent(call.id) + '/cancel', { method: 'POST', body: { drop: !missed } });
  } catch (_) {}
}

function noteWhere(channelId) {
  const channel = String(channelId || '');
  if (channel.startsWith('group:')) return { mode: 'group', groupId: channel.slice(6) };
  if (!channel.startsWith('dm:') || !ui.me) return null;
  const other = channel.slice(3).split(':').find((id) => id && id !== String(ui.me.id));
  return other ? { mode: 'dm', dmUserId: other } : null;
}

async function connectCall(channelId, name, person, callId, callMessageId) {
  if (ui.voice && ui.voice.channelId === channelId && ui.voice.serverId === 'call') return;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints(), video: false });
  } catch (_) {
    await dropOutgoing(false);
    toast('Allow the microphone to start the call');
    return;
  }
  try {
    await api('/api/voice/' + encodeURIComponent(channelId) + '/join', {
      method: 'POST',
      body: { serverId: 'call' },
    });
  } catch (err) {
    stopLocal();
    await dropOutgoing(false);
    toast(err.message || 'Could not start the call');
    return;
  }
  const joinMuted = localStorage.getItem('nebula-join-muted') === '1' || localStorage.getItem('nebula-input') === 'ptt';
  ui.voice = {
    serverId: 'call',
    channelId,
    name,
    person: person || null,
    callId: callId || null,
    callMessageId: callMessageId || '',
    answered: false,
    muted: joinMuted,
    deafened: false,
    speakingSent: false,
    sharing: false,
    screenTick: 0,
    joinedAt: Date.now(),
  };
  if (ui.voice.muted && stream) stream.getAudioTracks().forEach((track) => { track.enabled = false; });
  ui.streamUi = { view: 'wide', watching: false, hideChat: false };
  watchMic();
  startClip();
  if (ui.voice.muted) {
    api('/api/voice/' + encodeURIComponent(channelId) + '/state', {
      method: 'POST',
      body: { serverId: 'call', muted: true, deafened: false },
    }).catch(() => {});
  }
  try { await sync(); } catch (_) {}
  poll = setInterval(() => { sync().catch(() => {}); }, 200);
}

export async function startCall(user) {
  const person = user && user.id ? user : (ui.mode === 'dm' ? ui.dmUser : null);
  let channelId = '';
  let name = 'Call';
  if (person && ui.me && String(person.id) !== String(ui.me.id)) {
    channelId = 'dm:' + [ui.me.id, person.id].sort().join(':');
    name = person.displayName || person.username || 'Call';
  } else if (ui.mode === 'group' && ui.group) {
    channelId = 'group:' + ui.group.id;
    name = ui.group.name || 'Group call';
  } else {
    return;
  }
  if (person && ui.me && String(person.id) !== String(ui.me.id)) {
    if (gateCall(person)) return;
    let sealed = null;
    try {
      sealed = await sealCallStart({ mode: 'dm', dmUserId: person.id });
    } catch (err) {
      toast(err.message || 'Set a recovery code before starting a call');
      return;
    }
    try {
      const data = await api('/api/calls', { method: 'POST', body: { userId: person.id, content: sealed.content, wraps: sealed.wraps } });
      ui.outgoingCall = data.call;
    } catch (err) {
      const tone = callTone(err.message);
      if (tone) {
        ui.dialog = { kind: 'start-call', user: person, tone };
        return;
      }
      toast(err.message || 'Could not start the call');
      return;
    }
  }
  const kept = ui.outgoingCall;
  let callMessageId = kept && kept.messageId;
  ui.outgoingCall = null;
  if (!person && ui.mode === 'group' && ui.group) {
    try {
      callMessageId = await postCallNote({ mode: 'group', groupId: ui.group.id }, '[[call:ring]]');
    } catch (err) {
      toast(err.message || 'Could not save the call');
      return;
    }
  }
  await leaveVoice();
  ui.outgoingCall = kept;
  await connectCall(channelId, name, person && person.id ? person : null, kept && kept.id, callMessageId);
}

export async function joinOpenCall() {
  let channelId = '';
  let name = 'Call';
  let person = null;
  if (ui.mode === 'dm' && ui.dmUser && ui.me && String(ui.dmUser.id) !== String(ui.me.id)) {
    channelId = 'dm:' + [ui.me.id, ui.dmUser.id].sort().join(':');
    name = ui.dmUser.displayName || ui.dmUser.username || 'Call';
    person = ui.dmUser;
  } else if (ui.mode === 'group' && ui.group) {
    channelId = 'group:' + ui.group.id;
    name = ui.group.name || 'Group call';
  } else {
    return;
  }
  await leaveVoice();
  await connectCall(channelId, name, person, null);
}

export async function answerCall() {
  const call = ui.incomingCall;
  if (!call) return;
  try {
    await api('/api/calls/' + encodeURIComponent(call.id) + '/answer', { method: 'POST', body: {} });
  } catch (err) {
    toast(err.message || 'Could not answer');
    return;
  }
  ui.incomingCall = null;
  await leaveVoice();
  await connectCall(call.channelId, call.from?.displayName || call.from?.username || 'Call', call.from || null, call.id);
}

export async function declineCall() {
  const call = ui.incomingCall;
  ui.incomingCall = null;
  if (!call) return;
  try {
    await api('/api/calls/' + encodeURIComponent(call.id) + '/decline', { method: 'POST', body: {} });
  } catch (_) {}
}

function canSpeakOnStage() {
  return ui.voice?.role === 'speaker';
}

export function canRunStage() {
  return hasPerm(PERM.MUTE_MEMBERS) || hasPerm(PERM.MANAGE_CHANNELS) || hasPerm(PERM.ADMIN);
}

export async function stageAct(channelId, body) {
  const data = await api('/api/voice/' + encodeURIComponent(channelId) + '/stage', {
    method: 'POST',
    body: { serverId: ui.serverId, ...body },
  });
  if (data.stage) ui.stages = { ...ui.stages, [channelId]: data.stage };
  if (Array.isArray(data.members)) publishRoom(channelId, paintList(channelId, data.members));
  return data;
}

export async function joinVoice(channel, opts = {}) {
  if (!channel || channel.type !== 'voice') return;
  if (guardPreview()) return;
  const stage = !!channel.stage;
  const same = ui.voice && ui.voice.channelId === channel.id && ui.voice.serverId === ui.serverId;
  if (stage && !opts.speaker) opts = { ...opts, muted: true };
  if (!same && !stage && !opts.muted && localStorage.getItem('nebula-join-muted') === '1') opts = { ...opts, muted: true };
  if (!same && !stage && !opts.muted && localStorage.getItem('nebula-input') === 'ptt') opts = { ...opts, muted: true };
  if (same && stream) {
    ui.streamUi = { ...(ui.streamUi || {}), view: 'wide', hideChat: !stage };
    if (opts.muted || opts.deafened) {
      ui.voice.deafened = !!opts.deafened;
      ui.voice.muted = true;
      stream.getAudioTracks().forEach((track) => { track.enabled = false; });
      applyDeaf();
    }
    return;
  }
  await leaveVoice(true);
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints(), video: false });
  } catch (_) {
    if (!(stage && !opts.speaker)) {
      toast('Allow the microphone to join the call');
      return;
    }
    stream = null;
  }
  try {
    await api('/api/voice/' + encodeURIComponent(channel.id) + '/join', {
      method: 'POST',
      body: {
        serverId: ui.serverId,
        as: stage ? (opts.speaker ? 'speaker' : 'audience') : '',
        topic: opts.topic || '',
      },
    });
  } catch (err) {
    stopLocal();
    const missing = /not found/i.test(err.message || '');
    toast(missing ? 'Update server.js with voice.js, then restart it' : err.message);
    return;
  }
  ui.voice = {
    serverId: ui.serverId,
    channelId: channel.id,
    name: channel.name,
    stage,
    role: stage ? (opts.speaker ? 'speaker' : 'audience') : '',
    hand: false,
    invited: false,
    muted: !!(opts.muted || opts.deafened || (stage && !opts.speaker)),
    deafened: !!opts.deafened,
    speakingSent: false,
    sharing: false,
    screenTick: 0,
    joinedAt: Date.now(),
  };
  if (ui.voice.muted && stream) stream.getAudioTracks().forEach((track) => { track.enabled = false; });
  if (ui.voice.deafened) applyDeaf();
  ui.streamUi = { view: 'wide', watching: false, hideChat: true };
  if (stream) {
    watchMic();
    startClip();
  }
  if (ui.voice.muted || ui.voice.deafened) {
    api('/api/voice/' + encodeURIComponent(channel.id) + '/state', {
      method: 'POST',
      body: { serverId: ui.serverId, muted: ui.voice.muted, deafened: ui.voice.deafened },
    }).catch(() => {});
  }
  try { await sync(); } catch (_) {}
  poll = setInterval(() => { sync().catch(() => {}); }, 200);
  if (!stage) playEvent('voice-join');
}

export async function leaveVoice(silent = false) {
  if (leaving) return;
  if (!silent && ui.voice && !ui.voice.stage) playEvent('voice-leave');
  leaving = true;
  roomTicket += 1;
  syncTicket += 1;
    const voice = ui.voice;
    const answered = !!(voice && voice.answered);
    const callMessageId = voice && voice.callMessageId;
    const noteChannel = voice && voice.channelId;
    try {
    if (poll) clearInterval(poll);
    poll = null;
    closeAll();
    stopLocal();
    stopBotMusic();
    speaking = false;
    aloneSince = 0;
    callKeyWarned.clear();
    ui.voice = null;
    ui.streamUi = { view: 'auto', watching: false, hideChat: false };
    if (voice) {
      publishRoom(voice.channelId, (ui.voiceRooms[voice.channelId] || []).filter((member) => String(member.id) !== String(ui.me?.id)));
      postLeave(voice);
    }
    if (voice && voice.callId) {
      try { await api('/api/calls/' + encodeURIComponent(voice.callId) + '/end', { method: 'POST', body: {} }); } catch (_) {}
    }
    await dropOutgoing(!answered);
    const where = noteWhere(noteChannel);
    if (where && callMessageId) {
      const seconds = answered ? Math.max(1, Math.round((Date.now() - (voice.joinedAt || Date.now())) / 1000)) : 0;
      writeCallNote(where, seconds ? '[[call:' + seconds + ']]' : '[[call:missed]]', callMessageId).catch(() => {});
    }
    if (!voice) return;
    try {
      await api('/api/voice/leave', {
        method: 'POST',
        body: { serverId: voice.serverId, channelId: voice.channelId },
      });
    } catch (_) {
      try {
        await api('/api/voice/' + encodeURIComponent(voice.channelId) + '/leave', {
          method: 'POST',
          body: { serverId: voice.serverId },
        });
      } catch (_) {}
    }
    publishRoom(voice.channelId, (ui.voiceRooms[voice.channelId] || []).filter((member) => String(member.id) !== String(ui.me?.id)));
    await refreshVoiceRooms().catch(() => null);
  } finally {
    leaving = false;
  }
}

let sharingBusy = false;

export async function toggleShare() {
  if (!ui.voice || sharingBusy) return;
  sharingBusy = true;
  try {
  if (screenStream) {
    const current = screenStream;
    dropScreenTracks();
    for (const peer of peers.values()) {
      const sender = peer.pc.getSenders().find((item) => item.track && current.getTracks().includes(item.track)) || videoSender(peer.pc);
      if (sender) {
        try { await sender.replaceTrack(null); } catch (_) {}
      }
    }
    bumpScreen();
    postSharing(false);
    return;
  }
  let next = null;
  try {
    next = await captureScreen();
  } catch (_) {
    toast('Allow screen sharing to show your screen');
    return;
  }
  screenStream = next;
  localScreen = next;
  const track = next.getVideoTracks()[0];
  if (track) track.onended = () => { toggleShare().catch(() => {}); };
  for (const [id, peer] of peers) {
    const sender = videoSender(peer.pc);
    if (sender && track) {
      const transceiver = (peer.pc.getTransceivers?.() || []).find((item) => item.sender === sender);
      if (transceiver) transceiver.direction = 'sendrecv';
      try { await sender.replaceTrack(track); } catch (_) {}
    } else if (track) {
      peer.pc.addTrack(track, next);
    }
    await renegotiate(id);
  }
  bumpScreen();
  postSharing(true);
  } finally {
    sharingBusy = false;
  }
}

export async function changeShare() {
  if (!ui.voice || !screenStream || sharingBusy) return;
  let next = null;
  try {
    next = await captureScreen();
  } catch (_) {
    return;
  }
  const track = next.getVideoTracks()[0];
  if (!track) {
    next.getTracks().forEach((item) => item.stop());
    return;
  }
  sharingBusy = true;
  try {
    screenStream.getTracks().forEach((item) => { item.onended = null; item.stop(); });
    screenStream = next;
    localScreen = next;
    track.onended = () => { toggleShare().catch(() => {}); };
    for (const [id, peer] of peers) {
      const sender = videoSender(peer.pc);
      if (sender) {
        try { await sender.replaceTrack(track); } catch (_) {}
      } else {
        peer.pc.addTrack(track, next);
      }
      await renegotiate(id);
    }
    bumpScreen();
  } finally {
    sharingBusy = false;
  }
}

export async function setWatching(on) {
  const voice = ui.voice;
  if (!voice || voice.watchingSent === on) return;
  voice.watchingSent = on;
  try {
    await api('/api/voice/' + encodeURIComponent(voice.channelId) + '/state', {
      method: 'POST',
      body: { serverId: voice.serverId, watching: on },
    });
  } catch (_) {
    voice.watchingSent = !on;
  }
}

export async function toggleMute() {
  if (!ui.voice || !stream) return;
  if (ui.voice.stage && ui.voice.role !== 'speaker' && ui.voice.muted) {
    toast('Raise your hand and wait for a moderator to bring you up');
    return;
  }
  if ((ui.voice.serverMuted || ui.voice.serverDeafened) && ui.voice.muted) {
    toast(ui.voice.serverDeafened ? 'You are server deafened' : 'You are server muted');
    return;
  }
  ui.voice.muted = !ui.voice.muted;
  playEvent(ui.voice.muted ? 'mute' : 'unmute');
  stream.getAudioTracks().forEach((track) => { track.enabled = !ui.voice.muted && !ui.voice.deafened; });
  if (ui.voice.muted) speaking = false;
  try {
    await api('/api/voice/' + encodeURIComponent(ui.voice.channelId) + '/state', {
      method: 'POST',
      body: { serverId: ui.voice.serverId, muted: ui.voice.muted },
    });
  } catch (_) {}
}

export async function moderateVoice(userId, action, opts = {}) {
  const voiceChannel = opts.channelId || ui.voice?.channelId;
  const voiceServer = opts.serverId || ui.serverId;
  if (!voiceChannel || !userId) return;
  await api('/api/voice/' + encodeURIComponent(voiceChannel) + '/moderate', {
    method: 'POST',
    body: { serverId: voiceServer, userId, action, channelId: opts.toChannelId || '' },
  });
}

export async function toggleDeafen() {
  if (!ui.voice || !stream) return;
  if (ui.voice.serverDeafened && ui.voice.deafened) {
    toast('You are server deafened');
    return;
  }
  ui.voice.deafened = !ui.voice.deafened;
  playEvent(ui.voice.deafened ? 'deafen' : 'undeafen');
  ui.voice.muted = ui.voice.deafened || (ui.voice.stage && ui.voice.role !== 'speaker');
  stream.getAudioTracks().forEach((track) => { track.enabled = !ui.voice.muted; });
  applyDeaf();
  if (ui.voice.deafened) speaking = false;
  try {
    await api('/api/voice/' + encodeURIComponent(ui.voice.channelId) + '/state', {
      method: 'POST',
      body: { serverId: ui.voice.serverId, muted: ui.voice.muted, deafened: ui.voice.deafened },
    });
  } catch (_) {}
}

export function applyVoiceSnapshot(snap) {
  if (!snap || typeof snap !== 'object' || !newerRev(snap.rev)) return;
  const next = { ...ui.voiceRooms };
  const call = snap.call || {};
  for (const id of Object.keys(next)) {
    if ((id.startsWith('dm:') || id.startsWith('group:')) && !call[id]) delete next[id];
  }
  for (const [id, listed] of Object.entries(call)) next[id] = paintList(id, listed);
  if (ui.mode === 'chat' && ui.serverId && snap.servers && typeof snap.servers === 'object') {
    const serverRooms = snap.servers[ui.serverId] || {};
    for (const channel of ui.channels || []) {
      if (channel.type !== 'voice') continue;
      const listed = serverRooms[channel.id] || [];
      if (listed.length) next[channel.id] = paintList(channel.id, listed);
      else delete next[channel.id];
    }
  }
  ui.voiceRooms = next;
  if (snap.music && ui.serverId && snap.music[ui.serverId] && typeof snap.music[ui.serverId] === 'object') {
    ui.voiceMusic = { ...ui.voiceMusic, ...snap.music[ui.serverId] };
  }
}

export function syncCall() {
  if (!ui.voice) return Promise.resolve();
  return sync().catch(() => null);
}

export async function refreshVoiceRooms() {
  const ticket = ++roomTicket;
  const dmSide = ui.mode === 'dm' || ui.mode === 'group' || ui.mode === 'friends' || ui.mode === 'add';
  if (dmSide) {
    const data = await api('/api/voice/overview?serverId=call');
    if (ticket !== roomTicket || !newerRev(data.rev)) return data;
    const next = { ...ui.voiceRooms };
    for (const id of Object.keys(next)) {
      if ((id.startsWith('dm:') || id.startsWith('group:')) && !(data.rooms && data.rooms[id])) delete next[id];
    }
    for (const [id, listed] of Object.entries(data.rooms || {})) next[id] = paintList(id, listed);
    ui.voiceRooms = next;
    return data;
  }
  if (!ui.serverId || ui.mode !== 'chat') return null;
  const data = await api('/api/voice/overview?serverId=' + encodeURIComponent(ui.serverId));
  if (ticket !== roomTicket || !newerRev(data.rev)) return data;
  const next = { ...ui.voiceRooms };
  for (const channel of ui.channels || []) {
    if (channel.type !== 'voice') continue;
    next[channel.id] = paintList(channel.id, (data.rooms && data.rooms[channel.id]) || []);
  }
  ui.voiceRooms = next;
  if (data.stages && typeof data.stages === 'object') ui.stages = data.stages;
  if (data.music && typeof data.music === 'object') {
    const nextMusic = { ...ui.voiceMusic };
    for (const channel of ui.channels || []) {
      if (channel.type !== 'voice') continue;
      if (data.music[channel.id]) nextMusic[channel.id] = data.music[channel.id];
      else delete nextMusic[channel.id];
    }
    ui.voiceMusic = nextMusic;
  }
  if (ui.voice && ui.voice.serverId !== 'call') ui.voice.name = channelName();
  return data;
}

export function partnerInCall(user) {
  if (!user || !ui.me) return false;
  const id = 'dm:' + [ui.me.id, user.id].sort().join(':');
  return (ui.voiceRooms[id] || []).some((person) => String(person.id) === String(user.id));
}

export function pokeVoice() {
  const jobs = [refreshVoiceRooms().catch(() => null)];
  if (ui.voice) jobs.push(sync().catch(() => null));
  return Promise.all(jobs);
}

export function isLive(userId) {
  if (!userId) return false;
  if (ui.voice && ui.voice.sharing && String(ui.me?.id) === String(userId)) return true;
  for (const room of Object.values(ui.voiceRooms || {})) {
    if ((room || []).some((person) => String(person.id) === String(userId) && person.sharing)) return true;
  }
  return false;
}

if (typeof window !== 'undefined') {
  setInterval(() => {
    if (!ui.voice || !ui.me) {
      aloneSince = 0;
      return;
    }
    if (!directCall()) {
      aloneSince = 0;
      return;
    }
    const room = ui.voiceRooms[ui.voice.channelId] || [];
    const others = room.some((person) => String(person.id) !== String(ui.me.id));
    if (others) {
      aloneSince = 0;
      return;
    }
    if (!aloneSince) aloneSince = Date.now();
    const waiting = !ui.voice.answered;
    const limit = waiting ? 30000 : 3 * 60 * 1000;
    if (Date.now() - aloneSince < limit) return;
    aloneSince = 0;
    toast(waiting ? 'No answer' : 'The call ended after 3 minutes alone');
    leaveVoice();
  }, 5000);
  window.addEventListener('pagehide', () => {
    if (ui.voice) postLeave(ui.voice);
  });
}
