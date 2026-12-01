/**
 * Voice rooms for Nebula.
 * Put this file next to server.js, then add this line ABOVE the
 * "API route not found" handler:
 *
 *   require('./voice')(app, { auth, guilds, users, findChannel, can, PERM, publicUser });
 */
module.exports = function mountVoice(app, ctx) {
  const { auth, guilds, users, findChannel, can, PERM, publicUser } = ctx;
  const rooms = new Map();

  function key(serverId, channelId) {
    return String(serverId) + '\n' + String(channelId);
  }

  function roomFor(serverId, channelId) {
    const id = key(serverId, channelId);
    if (!rooms.has(id)) rooms.set(id, { members: new Map(), signals: [] });
    return rooms.get(id);
  }

  function prune(room) {
    const now = Date.now();
    for (const [id, member] of room.members) {
      if (now - member.seen > 20000) room.members.delete(id);
    }
    room.signals = room.signals.filter((signal) => now - signal.at < 20000);
  }

  function present(member) {
    const user = publicUser(users[member.userId]) || {
      id: member.userId,
      username: 'Someone',
      displayName: 'Someone',
    };
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName || user.username,
      avatarUrl: user.avatarUrl || '',
      avatarColor: user.avatarColor || '#7c5cff',
      muted: !!member.muted,
      deafened: !!member.deafened,
      speaking: !!member.speaking && !member.muted && !member.deafened && member.role !== 'audience',
      role: member.role || '',
      hand: !!member.hand,
      invited: !!member.invited,
    };
  }

  function stageMod(found, user) {
    return can(found.guild, user, PERM.MUTE_MEMBERS)
      || can(found.guild, user, PERM.MANAGE_CHANNELS)
      || can(found.guild, user, PERM.ADMIN);
  }

  function stageView(room) {
    return { live: !!(room && room.live), topic: (room && room.topic) || '' };
  }

  function quietStage(room) {
    if (!room) return;
    if (room.members.size) return;
    room.live = false;
    room.topic = '';
  }

  function locate(req, res) {
    const serverId = String((req.body && req.body.serverId) || req.query.serverId || '');
    const found = findChannel(String(req.params.channelId || ''), serverId);
    if (!found || found.channel.type !== 'voice') {
      res.status(404).json({ error: 'Voice channel not found' });
      return null;
    }
    if (!found.guild.members || !found.guild.members[req.user.id]) {
      res.status(403).json({ error: 'You are not in this server' });
      return null;
    }
    if (!can(found.guild, req.user, PERM.VIEW, found.channel)) {
      res.status(403).json({ error: 'You cannot join this channel' });
      return null;
    }
    return found;
  }

  function dropUser(userId, exceptKey) {
    for (const [id, room] of rooms) {
      if (id === exceptKey) continue;
      room.members.delete(userId);
    }
  }

  app.get('/api/voice/overview', auth, (req, res) => {
    const serverId = String(req.query.serverId || '');
    const guild = guilds.servers[serverId];
    if (!guild || !guild.members || !guild.members[req.user.id]) {
      return res.status(403).json({ error: 'You are not in this server' });
    }
    const out = {};
    const stages = {};
    for (const channel of guild.channels || []) {
      if (channel.type !== 'voice') continue;
      const room = rooms.get(key(serverId, channel.id));
      if (!room) continue;
      prune(room);
      quietStage(room);
      if (room.members.size) out[channel.id] = [...room.members.values()].map(present);
      if (channel.stage) stages[channel.id] = stageView(room);
    }
    res.json({ ok: true, rooms: out, stages });
  });

  app.post('/api/voice/:channelId/join', auth, (req, res) => {
    const found = locate(req, res);
    if (!found) return;
    const id = key(found.guild.id, found.channel.id);
    dropUser(req.user.id, id);
    const room = roomFor(found.guild.id, found.channel.id);
    const prev = room.members.get(req.user.id);
    const stage = !!found.channel.stage;
    const asSpeaker = stage && String(req.body?.as || '') === 'speaker' && stageMod(found, req.user);
    if (stage && !room.live && !asSpeaker) {
      return res.status(400).json({ error: 'This stage has not started' });
    }
    if (stage && asSpeaker) {
      room.live = true;
      const topic = String(req.body?.topic || '').trim().slice(0, 120);
      if (topic) room.topic = topic;
    }
    const speaker = !stage || asSpeaker || (prev && prev.role === 'speaker');
    room.members.set(req.user.id, {
      userId: req.user.id,
      muted: stage ? !speaker : (prev ? prev.muted : false),
      deafened: prev ? prev.deafened : false,
      speaking: false,
      role: stage ? (speaker ? 'speaker' : 'audience') : '',
      hand: prev && !speaker ? !!prev.hand : false,
      invited: false,
      seen: Date.now(),
    });
    res.json({ ok: true, members: [...room.members.values()].map(present), stage: stageView(room) });
  });

  app.post('/api/voice/:channelId/leave', auth, (req, res) => {
    const serverId = String((req.body && req.body.serverId) || '');
    const room = rooms.get(key(serverId, req.params.channelId));
    if (room) {
      room.members.delete(req.user.id);
      quietStage(room);
    }
    res.json({ ok: true, stage: stageView(room) });
  });

  app.post('/api/voice/:channelId/state', auth, (req, res) => {
    const serverId = String((req.body && req.body.serverId) || '');
    const room = rooms.get(key(serverId, req.params.channelId));
    const member = room && room.members.get(req.user.id);
    if (!member) return res.status(404).json({ error: 'You are not in this call' });
    if (req.body.muted != null) member.muted = member.role === 'audience' ? true : !!req.body.muted;
    if (req.body.deafened != null) member.deafened = !!req.body.deafened;
    if (req.body.speaking != null) member.speaking = member.role === 'audience' ? false : !!req.body.speaking;
    member.seen = Date.now();
    res.json({ ok: true });
  });

  app.post('/api/voice/:channelId/signal', auth, (req, res) => {
    const serverId = String((req.body && req.body.serverId) || '');
    const room = rooms.get(key(serverId, req.params.channelId));
    if (!room || !room.members.has(req.user.id)) {
      return res.status(404).json({ error: 'You are not in this call' });
    }
    const to = String(req.body.to || '');
    if (!room.members.has(to)) return res.status(404).json({ error: 'That person left the call' });
    const kind = String(req.body.kind || '');
    const payload = req.body && req.body.payload;
    const iv = payload && String(payload.iv || '');
    const data = payload && String(payload.data || '');
    const sealed = payload && payload.v === 1
      && iv.length >= 8 && iv.length <= 40 && data.length >= 16 && data.length <= 48000
      && /^[A-Za-z0-9+/]+={0,2}$/.test(iv) && /^[A-Za-z0-9+/]+={0,2}$/.test(data);
    if ((kind !== 'offer' && kind !== 'answer' && kind !== 'ice') || !sealed) {
      return res.status(400).json({ error: 'Call setup must be encrypted' });
    }
    room.signals.push({
      from: req.user.id,
      to,
      kind,
      payload: { v: 1, iv, data },
      at: Date.now(),
    });
    if (room.signals.length > 500) room.signals.splice(0, room.signals.length - 500);
    room.members.get(req.user.id).seen = Date.now();
    res.json({ ok: true });
  });

  app.get('/api/voice/:channelId/sync', auth, (req, res) => {
    const found = locate(req, res);
    if (!found) return;
    const room = roomFor(found.guild.id, found.channel.id);
    prune(room);
    const member = room.members.get(req.user.id);
    if (member) member.seen = Date.now();
    const mine = room.signals.filter((signal) => signal.to === req.user.id);
    room.signals = room.signals.filter((signal) => signal.to !== req.user.id);
    res.json({
      ok: true,
      joined: !!member,
      members: [...room.members.values()].map(present),
      stage: found.channel.stage ? stageView(room) : null,
      signals: mine.map((signal) => ({ from: signal.from, kind: signal.kind, payload: signal.payload })),
    });
  });

  app.post('/api/voice/:channelId/stage', auth, (req, res) => {
    const found = locate(req, res);
    if (!found) return;
    if (!found.channel.stage) return res.status(400).json({ error: 'This is not a stage' });
    const room = roomFor(found.guild.id, found.channel.id);
    const action = String(req.body?.action || '');
    const mod = stageMod(found, req.user);
    const me = room.members.get(req.user.id);
    const targetId = String(req.body?.userId || '');
    const target = targetId ? room.members.get(targetId) : null;

    if (action === 'start') {
      if (!mod) return res.status(403).json({ error: 'Only a moderator can start the stage' });
      room.live = true;
      room.topic = String(req.body?.topic || '').trim().slice(0, 120);
    } else if (action === 'end') {
      if (!mod) return res.status(403).json({ error: 'Only a moderator can end the stage' });
      room.members.clear();
      room.signals = [];
      room.live = false;
      room.topic = '';
    } else if (action === 'hand') {
      if (!me || me.role === 'speaker') return res.status(400).json({ error: 'Speakers do not raise a hand' });
      me.hand = !!req.body?.up;
      me.seen = Date.now();
    } else if (action === 'answer') {
      if (!me || !me.invited) return res.status(400).json({ error: 'You were not invited to speak' });
      me.invited = false;
      if (req.body?.accept) {
        me.role = 'speaker';
        me.hand = false;
        me.muted = true;
      }
      me.seen = Date.now();
    } else if (action === 'invite' || action === 'speak' || action === 'audience' || action === 'disconnect') {
      if (!mod) return res.status(403).json({ error: 'Only a moderator can do that' });
      const person = action === 'speak' && !targetId ? me : target;
      if (!person) return res.status(404).json({ error: 'That person is not in the stage' });
      if (action === 'invite') person.invited = person.role !== 'speaker';
      if (action === 'speak') {
        person.role = 'speaker';
        person.hand = false;
        person.invited = false;
        person.muted = true;
      }
      if (action === 'audience') {
        person.role = 'audience';
        person.muted = true;
        person.speaking = false;
        person.hand = false;
        person.invited = false;
      }
      if (action === 'disconnect') room.members.delete(person.userId);
      if (person.seen) person.seen = Date.now();
      quietStage(room);
    } else {
      return res.status(400).json({ error: 'Unknown stage action' });
    }
    res.json({
      ok: true,
      stage: stageView(room),
      members: [...room.members.values()].map(present),
    });
  });
};
