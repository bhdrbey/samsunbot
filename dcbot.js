import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import { Client, GatewayIntentBits, Partials, AttachmentBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { createCanvas, loadImage } from '@napi-rs/canvas';

const TOKEN = process.env.DISCORD_TOKEN;
const GUILD_ID = process.env.GUILD_ID;
const CONFESSION_CHANNEL_ID = process.env.CONFESSION_CHANNEL_ID;
const OWNER_ID = process.env.OWNER_ID;
const PREFIX = '.';
const PORT = process.env.PORT || 3000;

// Express sunucu (Render için)
const app = express();
app.get('/', (req, res) => res.send('Bot çalışıyor!'));
app.listen(PORT, () => console.log(`Sunucu port ${PORT} üzerinde çalışıyor`));

// Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel, Partials.Message],
});

// Yardımcı fonksiyonlar
function rnd(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

async function avatar(user) {
  return await loadImage(user.displayAvatarURL({ extension: 'png', size: 256 }));
}

async function drawBlackFramedCard({ width = 900, height = 480, title = '', subtitle = '', leftImg, rightImg, centerImg, footer = '', attachImg }) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, width, height);

  const pad = 16;
  ctx.fillStyle = '#1c1c1c';
  ctx.fillRect(pad, pad, width - pad * 2, height - pad * 2);

  ctx.lineWidth = 24;
  ctx.strokeStyle = '#000';
  ctx.strokeRect(12, 12, width - 24, height - 24);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, width / 2, 70);

  if (subtitle) {
    ctx.font = 'bold 32px sans-serif';
    ctx.fillStyle = '#ddd';
    ctx.fillText(subtitle, width / 2, 120);
  }

  const avatarSize = 200;
  const y = height / 2 + 10;
  if (leftImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(190, y - 10, avatarSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(leftImg, 90, y - 110, avatarSize, avatarSize);
    ctx.restore();
  }
  if (rightImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(width - 190, y - 10, avatarSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(rightImg, width - 290, y - 110, avatarSize, avatarSize);
    ctx.restore();
  }
  if (centerImg) {
    ctx.drawImage(centerImg, (width - 140) / 2, y - 75, 140, 140);
  }

  if (attachImg) {
    const aw = width - pad * 4;
    const ah = 120;
    const ax = (width - aw) / 2;
    const ay = height - ah - 24;
    ctx.fillStyle = '#0b0b0b';
    ctx.fillRect(ax, ay, aw, ah);
    const ratio = Math.min(aw / attachImg.width, ah / attachImg.height);
    const iw = attachImg.width * ratio;
    const ih = attachImg.height * ratio;
    ctx.drawImage(attachImg, ax + (aw - iw) / 2, ay + (ah - ih) / 2, iw, ih);
  }

  if (footer) {
    ctx.font = '24px sans-serif';
    ctx.fillStyle = '#bbb';
    ctx.fillText(footer, width / 2, height - 12);
  }

  return canvas;
}

// Doğruluk / Cesaretlik +18
const TRUTH_18 = [
  'Bize kendinde en seksi bulduğun yeri söyle.',
  'Hiç birini kıskanıp da sakladın mı?',
  'Herkesten sakladığın gerçeği itiraf et.',
  'En karaktersiz anını anlat.',
  'Burda beğenediğin en güzel kadın/erkek söyle.',
  'Bize en komik anını anlat.',
  'En utanç verici anını bizimle paylaş.',
  'Burda ki herhangi biriyle yatmak istesen kim olurdu (karşı cins)'
];

const DARE_18 = [
  'Birini etiketle ve ona aşkını ilan et.',
  'Ayaklarının resmini burda bulunan birine at.',
  'Burda bulunan birine nude at (nude atılınca silinecek).',
  'Burda ki birini öldür birini çöpe at biri ile yat.',
  'Birine özelden onun 1 günlük kölesi olduğunu söyle.',
  'Birine anlık yüzünün resmini at.',
  'Burda bulunan herhangi birine ağır küfürler et (ddk mdk yasak).',
  'Birisi ile sevgili ol 1 günlük (karşı cins).',
  'Burda olmayan birine seni kölem yaptım yaz (ssleri göster).'
];


function pickDC18(type) {
  if(type === 'truth') return TRUTH_18[rnd(0,TRUTH_18.length-1)];
  if(type === 'dare') return DARE_18[rnd(0,DARE_18.length-1)];
  return Math.random() < 0.5 ? TRUTH_18[rnd(0,TRUTH_18.length-1)] : DARE_18[rnd(0,DARE_18.length-1)];
}

// Bot hazır
client.once('ready', () => console.log(`${client.user.tag} olarak giriş yapıldı!`));

// Mesaj komutları
client.on('messageCreate', async msg => {
  if(msg.author.bot) return;

  // DM ile itiraf
  if(msg.channel?.isDMBased?.()) {
    const content = msg.content.trim();
    if(content.toLowerCase().startsWith('.itiraf')) {
      const text = content.replace(/^\.itiraf\s*/i,'').trim();
      if(!text && msg.attachments.size===0) return msg.reply('Mesaj veya görsel ekleyin.');

      const attachImg = msg.attachments.first() ? await loadImage(msg.attachments.first().url) : null;
      const canvas = await drawBlackFramedCard({title:'İTİRAF', attachImg});
      const ctx = canvas.getContext('2d');
      ctx.fillStyle='#fff';
      ctx.font='bold 32px sans-serif';
      ctx.textAlign='center';
      ctx.fillText(text||'(Görsel itiraf)', canvas.width/2, 160);

      const file = new AttachmentBuilder(await canvas.encode('png'), {name:'itiraf.png'});
      const channel = await client.channels.fetch(CONFESSION_CHANNEL_ID);
      if(!channel?.isTextBased()) return msg.reply('İtiraf kanalı bulunamadı.');
      await channel.send({files:[file], embeds:[new EmbedBuilder().setTitle('Anonim İtiraf').setColor(0x000000)]});
      return msg.reply('İtiraf gönderildi. 🖤');
    }
  }

  if(!msg.content.startsWith(PREFIX)) return;
  const args = msg.content.slice(PREFIX.length).trim().split(/\s+/);
  const command = args.shift().toLowerCase();

  // .ship
  if(command==='ship'){
    const guild = await client.guilds.fetch(GUILD_ID);
    await guild.members.fetch();
    let userA = msg.author;
    let userB = msg.mentions.users.first() || guild.members.cache.filter(m=>!m.user.bot && m.id!==userA.id).random().user;
    const score = rnd(1,100);
    const [leftImg,rightImg] = await Promise.all([avatar(userA), avatar(userB)]);
    const canvas = await drawBlackFramedCard({title:`${userA.username} ❤ ${userB.username}`, subtitle:`Uyum: ${score}%`, leftImg,rightImg});
    const file = new AttachmentBuilder(await canvas.encode('png'), {name:'ship.png'});
    return msg.reply({content:`${userA.tag} × ${userB.tag} = ${score}%`, files:[file]});
  }

  // .dc18
  if(command==='dc'){
    const type = args[0]?.toLowerCase()||'mix';
    const q = pickDC18(type);
    return msg.reply({content:q});
  }
});

// Bot giriş
client.login(TOKEN);



