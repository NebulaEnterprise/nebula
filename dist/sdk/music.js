import { Bot } from './nebula.js';

// Paste the token from Settings → Developer. Put this file next to nebula.js.
const bot = new Bot('nb_PASTE_YOUR_TOKEN');

async function voiceFor(msg) {
  const rooms = await bot.voice(msg.server_id);
  const sitting = rooms.find((row) => (row.user_ids || []).includes(msg.author_id));
  if (sitting) return sitting.channel_id;
  const channels = await bot.channels(msg.server_id, { type: 'voice' });
  return channels[0] && channels[0].id;
}

bot.command('play', 'Play a YouTube link in voice', async (msg) => {
  const url = msg.args;
  if (!url) return msg.reply('Paste a YouTube link after /play');
  const channelId = await voiceFor(msg);
  if (!channelId) return msg.reply('This server has no voice channel.');
  await msg.reply('Fetching that track…');
  try {
    const track = await bot.play(channelId, url);
    await msg.say('Now playing ' + (track.title || 'that video') + '.');
  } catch (err) {
    await msg.say(err.message || 'Could not play that');
  }
});

bot.command('stop', 'Stop the song', async (msg) => {
  const channelId = await voiceFor(msg);
  if (!channelId) return msg.reply('This server has no voice channel.');
  await bot.stop(channelId);
  await msg.reply('Stopped.');
});

bot.on('ready', (me) => console.log('music bot online as', me.username));
bot.on('error', (err) => console.error(err.status, err.code, err.message));
bot.start();
